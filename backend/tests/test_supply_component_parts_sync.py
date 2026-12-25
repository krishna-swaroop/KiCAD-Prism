"""Regression tests for ``component_parts.sync_main`` batching and parity.

Verifies O(1) steady-state SQL query count regardless of catalog size, exact DB-state and
return-value parity across mutated/edge cases, and savepoint isolation when a component
fails mid-batch. Runs on a full catalog database migrated by the production ledger.
"""

from __future__ import annotations

import sys
import tempfile
import unittest
from pathlib import Path
from typing import Any
from unittest import mock

import psycopg
from psycopg.rows import dict_row

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
sys.path.insert(0, str(Path(__file__).resolve().parent))

from app.services.component_catalog_service_postgres import ComponentCatalogPostgresService  # noqa: E402
from app.services.supply import component_parts, makers, parts  # noqa: E402
from app.services.supply.identity import match_key  # noqa: E402
from support.postgres import APPLICATION_URL, connect, unique_name  # noqa: E402


class _CountingCursor(psycopg.Cursor):
    """Cursor subclass that counts executed SQL statements on its connection."""

    def execute(self, query, params=None, **kwargs):  # type: ignore[override]
        self.connection._sql_count += 1  # type: ignore[attr-defined]
        return super().execute(query, params, **kwargs)

    def executemany(self, query, params_seq, **kwargs):  # type: ignore[override]
        self.connection._sql_count += 1  # type: ignore[attr-defined]
        return super().executemany(query, params_seq, **kwargs)


def _baseline_sync_main(conn, component_ids=None, *, actor: str = component_parts.SYSTEM) -> dict[str, int]:
    """Reference pre-optimization per-component ``sync_main`` used for parity assertions."""

    counts = {"changed": 0, "ambiguous": 0}
    if not component_parts.library_present(conn):
        return counts
    wanted = None if component_ids is None else sorted({str(item) for item in component_ids if item})
    rows = conn.execute(
        """
        SELECT c.id, r.manufacturer, r.mpn
        FROM components c JOIN component_revisions r ON r.id = c.current_revision_id
        WHERE c.is_active = 1 AND (%s::text[] IS NULL OR c.id = ANY(%s::text[]))
        ORDER BY c.id
        """,
        (wanted, wanted),
    ).fetchall()
    for row in rows:
        part_id = None
        if match_key(row["mpn"]):
            try:
                with conn.transaction():
                    part_id = parts.ensure_part(conn, row["manufacturer"], row["mpn"], actor).id
            except parts.UnknownManufacturer:
                counts["ambiguous"] += 1
                continue
        counts["changed"] += int(component_parts._set_main(conn, row["id"], part_id))  # noqa: SLF001
    return counts


def _snapshot(conn) -> dict[str, list[tuple[Any, ...]]]:
    """Semantic snapshot of every table ``sync_main`` can touch, independent of random UUIDs."""

    component_rows = [
        (r["component_id"], r["name_key"], r["match_key"], r["role"], r["approval"], r["decided_by"])
        for r in conn.execute(
            """
            SELECT cp.component_id, m.name_key, p.match_key, cp.role, cp.approval, cp.decided_by
            FROM component_parts cp
            JOIN supply_parts p ON p.id = cp.part_id
            JOIN supply_manufacturers m ON m.id = p.manufacturer_id
            ORDER BY cp.component_id, m.name_key, p.match_key, cp.role
            """
        ).fetchall()
    ]
    part_rows = [
        (r["name_key"], r["match_key"], r["mpn"])
        for r in conn.execute(
            """
            SELECT m.name_key, p.match_key, p.mpn
            FROM supply_parts p
            JOIN supply_manufacturers m ON m.id = p.manufacturer_id
            ORDER BY m.name_key, p.match_key
            """
        ).fetchall()
    ]
    spelling_rows = [
        (r["name_key"], r["match_key"], r["alias_key"], r["alias_text"], r["source"])
        for r in conn.execute(
            """
            SELECT m.name_key, p.match_key, s.alias_key, s.alias_text, s.source
            FROM supply_part_spellings s
            JOIN supply_parts p ON p.id = s.part_id
            JOIN supply_manufacturers m ON m.id = p.manufacturer_id
            ORDER BY m.name_key, p.match_key, s.alias_key
            """
        ).fetchall()
    ]
    maker_rows = [
        (r["name_key"], r["name"], bool(r["provisional"]))
        for r in conn.execute(
            "SELECT name_key, name, provisional FROM supply_manufacturers ORDER BY name_key"
        ).fetchall()
    ]
    alias_rows = [
        (r["alias_key"], r["alias_text"], r["maker_key"], r["status"])
        for r in conn.execute(
            """
            SELECT a.alias_key, a.alias_text, COALESCE(m.name_key, '') AS maker_key, a.status
            FROM supply_manufacturer_aliases a
            LEFT JOIN supply_manufacturers m ON m.id = a.manufacturer_id
            ORDER BY a.alias_key
            """
        ).fetchall()
    ]
    audit_rows = [
        (r["actor"], r["action"], r["subject_kind"], r["mpn"], r["alternates"])
        for r in conn.execute(
            """
            SELECT actor, action, subject_kind,
                   COALESCE(detail->>'mpn', '') AS mpn,
                   COALESCE(detail->>'alternates', '') AS alternates
            FROM supply_audit_events
            ORDER BY actor, action, subject_kind, mpn, alternates
            """
        ).fetchall()
    ]
    return {
        "component_parts": component_rows,
        "supply_parts": part_rows,
        "supply_part_spellings": spelling_rows,
        "supply_manufacturers": maker_rows,
        "supply_manufacturer_aliases": alias_rows,
        "supply_audit_events": audit_rows,
    }


@unittest.skipUnless(APPLICATION_URL, "PRISM_DATABASE_URL is required for PostgreSQL supply tests")
class ComponentPartsSyncMainTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.db_name = unique_name("test_sync_main")
        base_url = APPLICATION_URL.rsplit("/", 1)[0]
        cls.db_url = f"{base_url}/{cls.db_name}"
        cls.admin = connect(url=APPLICATION_URL, autocommit=True)
        cls.admin.execute(f'CREATE DATABASE "{cls.db_name}"')
        cls.tmp = tempfile.TemporaryDirectory()
        cls.service = ComponentCatalogPostgresService(store_root=Path(cls.tmp.name), database_url=cls.db_url)
        cls.service.initialize()

    @classmethod
    def tearDownClass(cls) -> None:
        try:
            cls.service.close()
        finally:
            cls.admin.execute(f'DROP DATABASE IF EXISTS "{cls.db_name}" WITH (FORCE)')
            cls.admin.close()
            cls.tmp.cleanup()

    def _connect_counting(self):
        conn = psycopg.connect(self.db_url, row_factory=dict_row, cursor_factory=_CountingCursor)
        conn._sql_count = 0  # type: ignore[attr-defined]
        conn.execute("SET search_path TO catalog, public")
        conn.commit()
        self.addCleanup(conn.close)
        return conn

    def _reset_tables(self, conn) -> None:
        for table in (
            "supply_audit_events",
            "supply_part_spellings",
            "component_parts",
            "supply_parts",
            "supply_manufacturer_aliases",
            "supply_manufacturers",
        ):
            conn.execute(f"DELETE FROM {table}")
        # Components are append-only in the catalog trigger; deactivate any from earlier tests.
        conn.execute("UPDATE components SET is_active = 0")
        conn.commit()

    def _seed_component(
        self,
        conn,
        comp_id: str,
        manufacturer: str,
        mpn: str,
        *,
        active: int = 1,
        main_part_id: str | None = None,
    ) -> None:
        rev_id = f"rev_{comp_id}"
        conn.execute(
            """
            INSERT INTO components (
                id, slug, identity_kind, normalized_manufacturer, normalized_part_number,
                is_active, current_revision_id, released_revision_id, created_at, updated_at
            ) VALUES (%s, %s, 'mpn', %s, %s, %s, '', '', '2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z')
            """,
            (comp_id, comp_id, manufacturer.lower(), mpn.lower(), active),
        )
        conn.execute(
            """
            INSERT INTO component_revisions (
                id, component_id, version, name, value, description, datasheet_url,
                manufacturer, mpn, normalized_manufacturer, normalized_mpn,
                release_status, created_at, updated_at, extra_fields
            ) VALUES (%s, %s, 1, %s, '', '', '', %s, %s, %s, %s, 'draft',
                      '2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z', '{}')
            """,
            (rev_id, comp_id, f"Part {comp_id}", manufacturer, mpn, manufacturer.lower(), mpn.lower()),
        )
        conn.execute("UPDATE components SET current_revision_id = %s WHERE id = %s", (rev_id, comp_id))
        if main_part_id is not None:
            conn.execute(
                "INSERT INTO component_parts (component_id, part_id, role, approval, created_by) "
                "VALUES (%s, %s, 'main', 'approved', 'seed')",
                (comp_id, main_part_id),
            )

    def _seed_steady_components(self, conn, prefix: str, start: int, count: int) -> list[str]:
        ids: list[str] = []
        for idx in range(start, start + count):
            maker_id = f"{prefix}_m{idx % 10}"
            maker_name = f"Bench Maker {idx % 10}"
            maker_key = f"bench maker {idx % 10}"
            conn.execute(
                "INSERT INTO supply_manufacturers (id, name, name_key) VALUES (%s, %s, %s) ON CONFLICT DO NOTHING",
                (maker_id, maker_name, maker_key),
            )
            part_id = f"{prefix}_p{idx:04d}"
            mpn = f"MPN-{prefix}-{idx:04d}"
            mkey = match_key(mpn)
            conn.execute(
                "INSERT INTO supply_parts (id, manufacturer_id, mpn, match_key) VALUES (%s, %s, %s, %s)",
                (part_id, maker_id, mpn, mkey),
            )
            comp_id = f"{prefix}_c{idx:04d}"
            self._seed_component(conn, comp_id, maker_name, mpn, main_part_id=part_id)
            ids.append(comp_id)
        conn.commit()
        return ids

    def test_steady_state_sync_main_executes_constant_sql_regardless_of_component_count(self) -> None:
        conn = self._connect_counting()
        self._reset_tables(conn)
        prefix = unique_name("steady")
        ids_small = self._seed_steady_components(conn, prefix, 0, 20)
        # Warm makers cache once so both measurements see the same steady state.
        makers.refresh(conn, force=True)
        conn.commit()

        conn._sql_count = 0
        res_small = component_parts.sync_main(conn)
        sql_small = conn._sql_count
        conn.commit()

        # Grow the active catalog by 10x (20 -> 200 components).
        self._seed_steady_components(conn, prefix, 20, 180)
        conn._sql_count = 0
        res_large = component_parts.sync_main(conn)
        sql_large = conn._sql_count
        conn.commit()

        self.assertEqual(res_small, {"changed": 0, "ambiguous": 0})
        self.assertEqual(res_large, {"changed": 0, "ambiguous": 0})
        self.assertEqual(sql_small, sql_large, "steady-state SQL count must be O(1) as component count grows")
        self.assertLessEqual(sql_large, 6, f"expected constant SQL count <= 6, got {sql_large}")

        # Empty component_ids list does no component scan or known-keys lookup.
        conn._sql_count = 0
        self.assertEqual(component_parts.sync_main(conn, []), {"changed": 0, "ambiguous": 0})
        self.assertLessEqual(conn._sql_count, 1)

        # Single unchanged component skips ensure_part and _set_main.
        conn._sql_count = 0
        self.assertEqual(component_parts.sync_main(conn, [ids_small[0]]), {"changed": 0, "ambiguous": 0})
        self.assertLessEqual(conn._sql_count, 6)
        conn.commit()

    def test_sync_main_parity_on_mutated_and_edge_cases(self) -> None:
        conn = self._connect_counting()
        self._reset_tables(conn)
        p = unique_name("par")

        # Seed canonical makers, a confirmed alias, a pending alias, and shared-number parts.
        conn.execute(
            "INSERT INTO supply_manufacturers (id, name, name_key) VALUES "
            "(%s, 'Texas Instruments', 'texas instruments'), "
            "(%s, 'Analog Devices', 'analog devices'), "
            "(%s, 'Vishay', 'vishay')",
            (f"{p}_ti", f"{p}_adi", f"{p}_vishay"),
        )
        conn.execute(
            "INSERT INTO supply_manufacturer_aliases (alias_key, alias_text, manufacturer_id, status) VALUES "
            "('ti', 'TI', %s, 'confirmed'), "
            "('pending co', 'Pending Co', NULL, 'pending')",
            (f"{p}_ti",),
        )
        for pid, mid, mpn in (
            (f"{p}_p_ti_1", f"{p}_ti", "LM358D"),
            (f"{p}_p_ti_shared", f"{p}_ti", "SHARED-100"),
            (f"{p}_p_vishay_shared", f"{p}_vishay", "SHARED-100"),
            (f"{p}_p_adi_1", f"{p}_adi", "AD8605"),
            (f"{p}_p_alt", f"{p}_vishay", "ALT-999"),
        ):
            conn.execute(
                "INSERT INTO supply_parts (id, manufacturer_id, mpn, match_key) VALUES (%s, %s, %s, %s)",
                (pid, mid, mpn, match_key(mpn)),
            )

        # Background steady components (40 unchanged) so we exercise a mixed batch too.
        self._seed_steady_components(conn, f"{p}_bg", 0, 40)

        # 1. Unchanged canonical + raw MPN formatting/casing & legal-form variant (same match_key + alias_key).
        self._seed_component(conn, f"{p}_c_fmt", "Texas Instruments Inc.", "lm 358-d", main_part_id=f"{p}_p_ti_1")
        # 2. Unchanged via confirmed alias ("TI" -> Texas Instruments).
        self._seed_component(conn, f"{p}_c_alias", "TI", "LM358D", main_part_id=f"{p}_p_ti_1")
        # 3. Same match_key, unconfirmed spelling matched via same_maker ("ADI" -> Analog Devices) => must record spelling!
        self._seed_component(conn, f"{p}_c_spell", "ADI", "AD8605", main_part_id=f"{p}_p_adi_1")
        # 4. Changed MPN with an approved alternate (alternate must reopen to pending + audit event).
        self._seed_component(conn, f"{p}_c_chg_mpn", "Texas Instruments", "LM358-NEW", main_part_id=f"{p}_p_ti_1")
        conn.execute(
            "INSERT INTO component_parts (component_id, part_id, role, approval, created_by, decided_by) "
            "VALUES (%s, %s, 'alternate', 'approved', 'eng', 'qa')",
            (f"{p}_c_chg_mpn", f"{p}_p_alt"),
        )
        # 5. Changed manufacturer (same MPN, different known maker).
        self._seed_component(conn, f"{p}_c_chg_maker", "Vishay", "LM358D", main_part_id=f"{p}_p_ti_1")
        # 6. Blank MPN on previously linked component (must unlink and reopen alternate).
        self._seed_component(conn, f"{p}_c_blank_was_linked", "Texas Instruments", "   ", main_part_id=f"{p}_p_ti_1")
        conn.execute(
            "INSERT INTO component_parts (component_id, part_id, role, approval, created_by, decided_by) "
            "VALUES (%s, %s, 'alternate', 'approved', 'eng', 'qa')",
            (f"{p}_c_blank_was_linked", f"{p}_p_alt"),
        )
        # 7. Blank MPN on already unlinked component (no-op).
        self._seed_component(conn, f"{p}_c_blank_unlinked", "Texas Instruments", "", main_part_id=None)
        # 8. Unlinked component for existing part.
        self._seed_component(conn, f"{p}_c_unlinked", "Analog Devices", "AD8605", main_part_id=None)
        # 9. Two components sharing a brand-new unknown manufacturer (second reuses provisional maker from first).
        self._seed_component(conn, f"{p}_c_new_maker_1", "Brand New Maker Co.", "BNM-100", main_part_id=None)
        self._seed_component(conn, f"{p}_c_new_maker_2", "Brand New Maker", "BNM-200", main_part_id=None)
        # 10. Component naming a pending alias (must create provisional maker and confirm pending alias).
        self._seed_component(conn, f"{p}_c_pending_alias", "Pending Co", "PEND-1", main_part_id=None)
        # 11. Ambiguous: blank maker on shared MPN.
        self._seed_component(conn, f"{p}_c_ambig_blank", "", "SHARED-100", main_part_id=None)
        # 12. Ambiguous: unknown maker on shared MPN.
        self._seed_component(conn, f"{p}_c_ambig_unknown", "Mystery Corp", "SHARED-100", main_part_id=None)
        # 13. Non-ambiguous: known maker on shared MPN.
        self._seed_component(conn, f"{p}_c_shared_known", "Texas Instruments", "SHARED-100", main_part_id=f"{p}_p_ti_shared")
        # 14. Inactive component (must be ignored).
        self._seed_component(conn, f"{p}_c_inactive", "Texas Instruments", "INACTIVE-9", active=0, main_part_id=None)
        conn.commit()

        # Run baseline and optimized inside force-rolled-back transactions on the exact same DB state.
        with conn.transaction(force_rollback=True):
            res_base = _baseline_sync_main(conn)
            snap_base = _snapshot(conn)

        with conn.transaction(force_rollback=True):
            res_fast = component_parts.sync_main(conn)
            snap_fast = _snapshot(conn)

        self.assertEqual(res_fast, res_base)
        self.assertEqual(res_fast["ambiguous"], 2)
        self.assertGreater(res_fast["changed"], 0)
        for table in snap_base:
            self.assertEqual(snap_fast[table], snap_base[table], f"mismatch in table {table}")

        # Specifically verify the raw same_maker spelling ("ADI" -> "adi") was still recorded on AD8605!
        self.assertIn(
            ("analog devices", "AD8605", "adi", "ADI", "bom"),
            snap_fast["supply_part_spellings"],
        )
        # Verify the brand-new maker was created only once for both components.
        bnm_makers = [row for row in snap_fast["supply_manufacturers"] if row[0] == "brand new maker"]
        self.assertEqual(len(bnm_makers), 1)

    def test_savepoint_isolation_when_component_fails_mid_batch(self) -> None:
        conn = self._connect_counting()
        self._reset_tables(conn)
        p = unique_name("sp")

        conn.execute(
            "INSERT INTO supply_manufacturers (id, name, name_key) VALUES (%s, 'Acme', 'acme')",
            (f"{p}_acme",),
        )
        self._seed_component(conn, f"{p}_c1_before", "Acme", "ACME-1", main_part_id=None)
        self._seed_component(conn, f"{p}_c2_fails", "Acme", "ACME-FAIL", main_part_id=None)
        self._seed_component(conn, f"{p}_c3_after", "Acme", "ACME-3", main_part_id=None)
        conn.commit()

        real_ensure = parts.ensure_part

        def flaky_ensure(c, manufacturer_name, mpn, actor, **kwargs):
            if mpn == "ACME-FAIL":
                # Write a sentinel manufacturer inside the savepoint, then fail with UnknownManufacturer.
                c.execute(
                    "INSERT INTO supply_manufacturers (id, name, name_key) VALUES (%s, 'Rolled Back', 'rolled back')",
                    (f"{p}_rolled_back",),
                )
                raise parts.UnknownManufacturer("simulated mid-batch failure")
            return real_ensure(c, manufacturer_name, mpn, actor, **kwargs)

        with mock.patch.object(parts, "ensure_part", side_effect=flaky_ensure):
            counts = component_parts.sync_main(conn)
        conn.commit()

        self.assertEqual(counts, {"changed": 2, "ambiguous": 1})
        # Savepoint rolled back the partial write from c2_fails without aborting c1_before or c3_after.
        leaked = conn.execute(
            "SELECT 1 FROM supply_manufacturers WHERE id = %s", (f"{p}_rolled_back",)
        ).fetchone()
        self.assertIsNone(leaked, "failed component savepoint must roll back its partial writes")
        synced = {
            r["component_id"]
            for r in conn.execute("SELECT component_id FROM component_parts WHERE role = 'main'").fetchall()
        }
        self.assertEqual(synced, {f"{p}_c1_before", f"{p}_c3_after"})


if __name__ == "__main__":
    unittest.main()
