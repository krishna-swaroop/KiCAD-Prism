"""Regression tests for batched ``tracking.sync_projects``, ``tracking.recompute``, and ``admission.sync``.

Needs ``PRISM_DATABASE_URL``. Uses a disposable schema so every assertion is deterministic
(SQL statement counts, EXPLAIN plan checks, and exact DB-state parity — no timing assertions).
"""

from __future__ import annotations

import os
import sys
import unittest
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path
from types import SimpleNamespace
from typing import Any
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
sys.path.insert(0, str(Path(__file__).resolve().parent))

from supply_api_helpers import request as _request  # noqa: E402

POSTGRES_URL = os.environ.get("PRISM_DATABASE_URL", "").strip()
ACTOR = "ana@example.com"
NOW = datetime(2026, 3, 1, 12, 0, tzinfo=timezone.utc)


class _SpyConn:
    """Forwards calls to a psycopg connection while recording every SQL statement executed."""

    def __init__(self, conn: Any) -> None:
        self._conn = conn
        self.statements: list[tuple[str, Any]] = []

    def execute(self, sql: str, params: Any = None):
        self.statements.append((str(sql), params))
        return self._conn.execute(sql, params)

    def transaction(self, *args: Any, **kwargs: Any):
        return self._conn.transaction(*args, **kwargs)

    def __getattr__(self, name: str) -> Any:
        return getattr(self._conn, name)


@unittest.skipUnless(POSTGRES_URL, "PRISM_DATABASE_URL is required for supply tracking tests")
class TrackingBatchTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        from app.services.supply import admission, parts, tracking, watches
        from app.services.supply.connectors import ConnectorService
        from app.services.supply.providers import registry
        from app.services.supply.providers.base import ProviderSpec
        from app.services.supply.providers.fake import FakeProvider
        from app.services.supply.store import SupplyStore
        from app.services.trackers.secrets import CredentialKeyring

        cls.admission, cls.parts, cls.tracking, cls.watches = admission, parts, tracking, watches
        cls.registry = registry
        cls.store = type("TestTrackingStore", (SupplyStore,), {"schema": f"supply_track_batch_{uuid.uuid4().hex[:8]}"})()
        cls.store.initialize()
        ring = CredentialKeyring({"t": os.urandom(32)}, "t")
        cls.connectors = ConnectorService(cls.store, keyring_factory=lambda: ring, allow_dev=lambda: True)

        # Metered provider with 1 SKU/call so admission budgets and tie-breaking are exact and easy to assert.
        cls.tight_spec = ProviderSpec(
            key="demo_track_tight", label="Demo tight", capabilities=frozenset({"offers"}), max_batch=1,
            stock_pooling="separate", credential_fields=(), factory=lambda config: FakeProvider(config),
            default_daily_budget=10,
        )
        registry.register(cls.tight_spec, replace=True)

    @classmethod
    def tearDownClass(cls) -> None:
        cls.registry.unregister("demo_track_tight")
        from support.postgres import APPLICATION_URL, drop_schema

        drop_schema(cls.store.schema, url=APPLICATION_URL)

    def setUp(self) -> None:
        with self.store.connection() as conn:
            for table in (
                "supply_admissions", "supply_part_tiers", "supply_poll_state", "supply_packaging_picks",
                "supply_listings", "supply_watches", "supply_tracked_projects", "supply_bom_usage",
                "supply_bom_usage_projects", "supply_part_numbers", "supply_part_spellings",
                "supply_parts", "supply_manufacturer_aliases", "supply_manufacturers",
                "supply_connectors", "supply_accounts", "supply_audit_events", "supply_dirty",
            ):
                conn.execute(f"DELETE FROM {table}")

    def _seed_dataset(self, conn, *, n_projects: int, n_parts: int, parts_per_project: int = 10) -> tuple[list[str], list[str]]:
        conn.execute("INSERT INTO supply_manufacturers (id, name, name_key) VALUES ('m1', 'Acme', 'acme')")
        conn.execute(
            "INSERT INTO supply_parts (id, manufacturer_id, mpn, match_key) "
            "SELECT 'p' || lpad(g::text, 5, '0'), 'm1', 'MPN-' || lpad(g::text, 5, '0'), 'MPN' || lpad(g::text, 5, '0') "
            "FROM generate_series(1, %s) g",
            (n_parts,),
        )
        conn.execute("INSERT INTO supply_accounts (id, provider, account_key, daily_budget) VALUES ('a1', 'fake', 'k', 100000)")
        conn.execute(
            "INSERT INTO supply_connectors (id, provider, storefront, display_name, currency, account_id, enabled) "
            "VALUES ('c1', 'fake', 'A', 'Fake A', 'USD', 'a1', TRUE), ('c2', 'fake', 'B', 'Fake B', 'USD', 'a1', TRUE)"
        )
        conn.execute(
            "INSERT INTO supply_listings (id, connector_id, sku, part_id, raw_mpn, raw_manufacturer, match_state) "
            "SELECT 'l-' || c.id || '-' || p.id, c.id, c.id || '-' || p.mpn, p.id, p.mpn, 'Acme', 'exact' "
            "FROM supply_parts p CROSS JOIN supply_connectors c"
        )
        conn.execute(
            "INSERT INTO supply_poll_state (listing_id, tier, next_poll_at, last_polled_at) "
            "SELECT id, 'weekly', %s, %s FROM supply_listings",
            (NOW + timedelta(days=7), NOW),
        )
        project_ids = [f"prj{i:04d}" for i in range(1, n_projects + 1)]
        for pid in project_ids:
            conn.execute(
                "INSERT INTO supply_bom_usage_projects (project_id, project_name, revision_key, line_count, updated_at) "
                "VALUES (%s, %s, 'rev1', %s, %s)",
                (pid, f"Board {pid}", parts_per_project, NOW),
            )
            conn.execute(
                "INSERT INTO supply_tracked_projects (project_id, variants, tracked_by, tracked_at, build_quantity) "
                "VALUES (%s, '{\"\"}', %s, %s, 100)",
                (pid, ACTOR, NOW),
            )
        # Assign every part to at least one project so all parts are tracked.
        conn.execute(
            "INSERT INTO supply_bom_usage (project_id, variant, line_key, manufacturer, mpn, alias_key, match_key, quantity, refs) "
            "SELECT DISTINCT ON (proj, p.id) 'prj' || lpad(proj::text, 4, '0'), '', 'L' || p.id, 'Acme', p.mpn, 'acme', p.match_key, 1, 'U1' "
            "FROM ("
            "  SELECT p.id, p.mpn, p.match_key, 1 + ((substr(p.id, 2)::int - 1) %% %s) AS proj FROM supply_parts p "
            "  UNION ALL "
            "  SELECT p.id, p.mpn, p.match_key, g AS proj "
            "  FROM generate_series(1, %s) g "
            "  JOIN LATERAL (SELECT id, mpn, match_key FROM supply_parts WHERE substr(id, 2)::int <= LEAST(%s, %s)) p ON TRUE"
            ") p",
            (n_projects, n_projects, parts_per_project, n_parts),
        )
        part_ids = [f"p{i:05d}" for i in range(1, n_parts + 1)]
        return project_ids, part_ids

    def test_sync_projects_recompute_and_admission_run_in_constant_sql_count(self) -> None:
        counts: dict[str, dict[str, int]] = {}
        for label, n_projects, n_parts in (("small", 2, 10), ("large", 25, 150)):
            self.setUp()
            with self.store.connection() as conn:
                self._seed_dataset(conn, n_projects=n_projects, n_parts=n_parts, parts_per_project=4)

                # 1. Full rebuild (all tiers inserted, poll states rescheduled, admissions inserted)
                spy = _SpyConn(conn)
                res = self.tracking.sync_projects(spy)
                self.assertEqual(res, {"parts_created": 0})
                rebuild_sql = len(spy.statements)

                # 2. Steady state (0 changes)
                spy = _SpyConn(conn)
                self.tracking.sync_projects(spy)
                steady_sql = len(spy.statements)

                # 3. Tier updates + removals + admission demotions/removals
                conn.execute("UPDATE supply_part_tiers SET tier = 2, rate = 'weekly', reasons = '[]'::jsonb")
                conn.execute("DELETE FROM supply_tracked_projects WHERE project_id = 'prj0001'")
                spy = _SpyConn(conn)
                self.tracking.recompute(spy)
                recompute_sql = len(spy.statements)

                # 4. Admission demote in one sync (budget=0 forces every remaining admitted pair to demote)
                remaining_admitted = conn.execute(
                    "SELECT COUNT(*) AS n FROM supply_admissions WHERE state = 'admitted'"
                ).fetchone()["n"]
                self.assertGreater(remaining_admitted, 0)
                conn.execute("UPDATE supply_accounts SET daily_budget = 0 WHERE id = 'a1'")
                spy = _SpyConn(conn)
                demote_res = self.admission.sync(spy, now=NOW + timedelta(minutes=5))
                self.assertEqual(demote_res["demoted"], remaining_admitted)
                demote_sql = len(spy.statements)

                # 5. Admission promote in one sync (restore budget -> promotes all waiting pairs back)
                conn.execute("UPDATE supply_accounts SET daily_budget = 100000 WHERE id = 'a1'")
                spy = _SpyConn(conn)
                promote_res = self.admission.sync(spy, now=NOW + timedelta(minutes=10))
                self.assertEqual(promote_res["promoted"], remaining_admitted)
                promote_sql = len(spy.statements)

                counts[label] = {
                    "rebuild": rebuild_sql,
                    "steady": steady_sql,
                    "recompute": recompute_sql,
                    "demote": demote_sql,
                    "promote": promote_sql,
                }

        # O(1) statement count: scaling 12.5x projects and 15x parts must not add per-project or per-part queries.
        self.assertEqual(counts["small"]["steady"], counts["large"]["steady"])
        self.assertEqual(counts["small"]["rebuild"], counts["large"]["rebuild"])
        self.assertEqual(counts["small"]["recompute"], counts["large"]["recompute"])
        self.assertEqual(counts["small"]["demote"], counts["large"]["demote"])
        self.assertEqual(counts["small"]["promote"], counts["large"]["promote"])
        self.assertLessEqual(counts["large"]["steady"], 20)
        self.assertLessEqual(counts["large"]["rebuild"], 25)
        self.assertLessEqual(counts["large"]["recompute"], 25)
        self.assertLessEqual(counts["large"]["demote"], 15)
        self.assertLessEqual(counts["large"]["promote"], 15)

    def test_sync_projects_plan_avoids_seq_scan_on_supply_parts(self) -> None:
        with self.store.connection() as conn:
            # Seed 2,000 parts + 500 aliases, but only 1 tracked project with 15 BOM lines (selective probe)
            # so the planner chooses index lookups on both supply_parts and supply_part_numbers.
            self._seed_dataset(conn, n_projects=1, n_parts=2000, parts_per_project=15)
            conn.execute("DELETE FROM supply_bom_usage WHERE substr(match_key, 4)::int > 15")
            conn.execute(
                "INSERT INTO supply_part_numbers (part_id, mpn, match_key) "
                "SELECT 'p' || lpad(g::text, 5, '0'), 'ALT-' || g, 'ALT' || g FROM generate_series(1, 500) g"
            )
            for table in ("supply_parts", "supply_part_numbers", "supply_manufacturers", "supply_bom_usage", "supply_tracked_projects"):
                conn.execute(f"ANALYZE {table}")

            spy = _SpyConn(conn)
            self.tracking.sync_projects(spy)
            anti_join_sql, anti_join_params = spy.statements[0]
            self.assertIn("NOT EXISTS", anti_join_sql)

            plan = "\n".join(
                row["QUERY PLAN"] for row in conn.execute("EXPLAIN (FORMAT TEXT) " + anti_join_sql, anti_join_params).fetchall()
            )
            self.assertNotIn("Seq Scan on supply_parts", plan, f"Unexpected Seq Scan on supply_parts:\n{plan}")
            self.assertIn("idx_supply_parts_match_key", plan, f"Expected index scan on supply_parts:\n{plan}")
            self.assertIn("idx_supply_part_numbers_key", plan, f"Expected index scan on supply_part_numbers:\n{plan}")

    def test_empty_sets_and_zero_change_paths(self) -> None:
        with self.store.connection() as conn:
            self.assertEqual(self.tracking.sync_projects(conn), {"parts_created": 0})
            self.assertEqual(self.tracking.recompute(conn), {"added": 0, "changed": 0, "removed": 0})
            self.assertEqual(self.tracking.recompute(conn, []), {"added": 0, "changed": 0, "removed": 0})
            self.assertEqual(self.admission.sync(conn, now=NOW), {"admitted": 0, "waiting": 0, "promoted": 0, "demoted": 0, "removed": 0})

    def test_alias_matches_cap_enforcement_shared_missing_and_tier_transitions(self) -> None:
        with self.store.connection() as conn:
            conn.execute("INSERT INTO supply_manufacturers (id, name, name_key) VALUES ('m1', 'Acme', 'acme')")
            conn.execute(
                "INSERT INTO supply_parts (id, manufacturer_id, mpn, match_key) VALUES "
                "('p_main', 'm1', 'MAIN-1', 'MAIN1'), ('p_down', 'm1', 'DOWN-1', 'DOWN1'), ('p_gone', 'm1', 'GONE-1', 'GONE1')"
            )
            # Alias MPN in supply_part_numbers: BOM line using ALT-999 must NOT create a new part.
            conn.execute("INSERT INTO supply_part_numbers (part_id, mpn, match_key) VALUES ('p_main', 'ALT-999', 'ALT999')")
            conn.execute("INSERT INTO supply_accounts (id, provider, account_key, daily_budget) VALUES ('a1', 'fake', 'k', 10000)")
            conn.execute(
                "INSERT INTO supply_connectors (id, provider, storefront, display_name, currency, account_id, enabled) "
                "VALUES ('c1', 'fake', 'A', 'Fake A', 'USD', 'a1', TRUE)"
            )
            for pid in ("p_main", "p_down", "p_gone"):
                lid = f"l-{pid}"
                conn.execute(
                    "INSERT INTO supply_listings (id, connector_id, sku, part_id, raw_mpn, raw_manufacturer, match_state) "
                    "VALUES (%s, 'c1', %s, %s, 'x', 'Acme', 'exact')",
                    (lid, f"SKU-{pid}", pid),
                )
            # p_main starts weekly due in +7d (will upgrade to daily -> brought forward to +1d).
            # p_down starts daily due in +1d (will downgrade to weekly -> keeps +1d via LEAST).
            conn.execute(
                "INSERT INTO supply_poll_state (listing_id, tier, next_poll_at, last_polled_at) VALUES "
                "('l-p_main', 'weekly', %s, %s), ('l-p_down', 'daily', %s, %s), ('l-p_gone', 'daily', %s, %s)",
                (NOW + timedelta(days=7), NOW, NOW + timedelta(days=1), NOW, NOW + timedelta(days=1), NOW),
            )
            conn.execute(
                "INSERT INTO supply_part_tiers (part_id, tier, rate, reasons) VALUES "
                "('p_main', 2, 'weekly', '[]'::jsonb), ('p_down', 1, 'daily', '[]'::jsonb), ('p_gone', 1, 'daily', '[]'::jsonb)"
            )
            # Watch on p_down at tier 2 weekly so it downgrades rather than being removed.
            conn.execute(
                "INSERT INTO supply_watches (id, part_id, tier, rate, origin, owner, created_by) VALUES ('w1', 'p_down', 2, 'weekly', 'person', %s, %s)",
                (ACTOR, ACTOR),
            )

            # Two projects: prj1 has alias ALT-999 + p_main + 5 missing MPNs; prj2 shares one missing MPN.
            for pid in ("prj1", "prj2"):
                conn.execute(
                    "INSERT INTO supply_bom_usage_projects (project_id, project_name, revision_key, line_count, updated_at) "
                    "VALUES (%s, %s, 'rev1', 10, %s)",
                    (pid, pid, NOW),
                )
                conn.execute(
                    "INSERT INTO supply_tracked_projects (project_id, variants, tracked_by, tracked_at, build_quantity) "
                    "VALUES (%s, '{\"\"}', %s, %s, 100)",
                    (pid, ACTOR, NOW),
                )
            bom_rows = [
                ("prj1", "L_main", "Acme", "MAIN-1", "acme", "MAIN1"),
                ("prj1", "L_alias", "Acme", "ALT-999", "acme", "ALT999"),
                ("prj1", "L_m5", "Acme", "MISS-E", "acme", "MISSE"),
                ("prj1", "L_m2", "Acme", "MISS-B", "acme", "MISSB"),
                ("prj1", "L_m4", "Acme", "MISS-D", "acme", "MISSD"),
                ("prj1", "L_m1", "Acme", "MISS-A", "acme", "MISSA"),
                ("prj1", "L_m3", "Acme", "MISS-C", "acme", "MISSC"),
                # Shared missing part on prj2 (must not double-count parts_created)
                ("prj2", "L_shared", "Acme", "MISS-A", "acme", "MISSA"),
            ]
            for proj, lkey, maker, mpn, akey, mkey in bom_rows:
                conn.execute(
                    "INSERT INTO supply_bom_usage (project_id, variant, line_key, manufacturer, mpn, alias_key, match_key, quantity, refs) "
                    "VALUES (%s, '', %s, %s, %s, %s, %s, 1, 'U1')",
                    (proj, lkey, maker, mpn, akey, mkey),
                )

            conn.execute("DELETE FROM supply_dirty")
            with mock.patch.object(self.tracking, "MAX_PROJECT_PARTS", 3):
                result = self.tracking.sync_projects(conn, actor=ACTOR)

            # Cap of 3 on prj1 -> creates MISS-A, MISS-B, MISS-C (in deterministic order); ALT-999 not created; MISS-A on prj2 not double-counted.
            self.assertEqual(result, {"parts_created": 3})
            created_mpns = sorted(
                row["mpn"] for row in conn.execute("SELECT mpn FROM supply_parts WHERE mpn LIKE 'MISS-%%' OR mpn = 'ALT-999'").fetchall()
            )
            self.assertEqual(created_mpns, ["MISS-A", "MISS-B", "MISS-C"])

            # Verify tiers: p_main upgraded to tier 1 daily, p_down downgraded to tier 2 weekly, p_gone removed.
            tiers = {
                row["part_id"]: (int(row["tier"]), row["rate"])
                for row in conn.execute("SELECT part_id, tier, rate FROM supply_part_tiers").fetchall()
            }
            self.assertEqual(tiers["p_main"], (1, "daily"))
            self.assertEqual(tiers["p_down"], (2, "weekly"))
            self.assertNotIn("p_gone", tiers)

            # Verify poll_state rescheduling: p_main brought forward to +1d, p_down kept at +1d with tier='weekly'.
            polls = {
                row["listing_id"]: (row["tier"], row["next_poll_at"])
                for row in conn.execute("SELECT listing_id, tier, next_poll_at FROM supply_poll_state").fetchall()
            }
            self.assertEqual(polls["l-p_main"], ("daily", NOW + timedelta(days=1)))
            self.assertEqual(polls["l-p_down"], ("weekly", NOW + timedelta(days=1)))

            # Verify supply_dirty marks fired from batched writes for rollup & summary.
            dirty = {(row["kind"], row["key"]) for row in conn.execute("SELECT kind, key FROM supply_dirty").fetchall()}
            self.assertIn(("rollup", "p_main"), dirty)
            self.assertIn(("summary", "p_main"), dirty)
            self.assertIn(("rollup", "p_down"), dirty)
            self.assertIn(("summary", "p_down"), dirty)
            self.assertIn(("rollup", "p_gone"), dirty)

    def test_admission_quota_tie_breaking_demotion_promotion_and_stale_pick_cleanup(self) -> None:
        with self.store.connection() as conn:
            conn.execute("INSERT INTO supply_manufacturers (id, name, name_key) VALUES ('m1', 'Acme', 'acme')")
            for pid in ("p0", "p1", "p2", "p3"):
                conn.execute("INSERT INTO supply_parts (id, manufacturer_id, mpn, match_key) VALUES (%s, 'm1', %s, %s)", (pid, pid.upper(), pid.upper()))
            # Tight provider (max_batch=1, 0% reserve): daily_budget=4 -> committed capacity=3 (90% cap).
            # p1, p2, p3 each have 1 listing (tier 1 daily, cost ~1.033).
            # p0 has 10 listings (tier 2 weekly, cost 10/7 + 1/90 ~1.44): alphabetically first, but tier 2 loses to tier 1!
            conn.execute("INSERT INTO supply_accounts (id, provider, account_key, daily_budget, interactive_reserve_pct) VALUES ('at', 'demo_track_tight', 'k', 4, 0)")
            conn.execute(
                "INSERT INTO supply_connectors (id, provider, storefront, display_name, currency, account_id, enabled) "
                "VALUES ('ct', 'demo_track_tight', 'T', 'Tight', 'USD', 'at', TRUE)"
            )
            for pid in ("p1", "p2", "p3"):
                conn.execute(
                    "INSERT INTO supply_listings (id, connector_id, sku, part_id, raw_mpn, raw_manufacturer, match_state) "
                    "VALUES (%s, 'ct', %s, %s, %s, 'Acme', 'exact')",
                    (f"l-{pid}", f"SKU-{pid}", pid, pid.upper()),
                )
            for idx in range(10):
                conn.execute(
                    "INSERT INTO supply_listings (id, connector_id, sku, part_id, raw_mpn, raw_manufacturer, match_state) "
                    "VALUES (%s, 'ct', %s, 'p0', 'P0', 'Acme', 'exact')",
                    (f"l-p0-{idx}", f"SKU-p0-{idx}"),
                )
            # Stale packaging pick on a 'gone' listing must be dropped by admission.sync.
            conn.execute(
                "INSERT INTO supply_listings (id, connector_id, sku, part_id, raw_mpn, raw_manufacturer, match_state) "
                "VALUES ('l-gone', 'ct', 'GONE-SKU', 'p1', 'P1', 'Acme', 'gone')"
            )
            conn.execute(
                "INSERT INTO supply_packaging_picks (part_id, connector_id, listing_id, picked_by) VALUES ('p1', 'ct', 'l-gone', 'auto')"
            )
            conn.execute(
                "INSERT INTO supply_part_tiers (part_id, tier, rate, reasons) VALUES "
                "('p0', 2, 'weekly', '[{\"kind\":\"person\",\"ref\":\"w0\"}]'::jsonb),"
                "('p1', 1, 'daily', '[{\"kind\":\"person\",\"ref\":\"w1\"}]'::jsonb),"
                "('p2', 1, 'daily', '[{\"kind\":\"person\",\"ref\":\"w2\"}]'::jsonb),"
                "('p3', 1, 'daily', '[{\"kind\":\"person\",\"ref\":\"w3\"}]'::jsonb)"
            )

            # 1. Initial sync: capacity=3 admits tier-1 p1, p2 (2.067 -> ceil 3), leaving p3 (1.033) and tier-2 p0 (1.44) waiting.
            c1 = self.admission.sync(conn, now=NOW)
            self.assertEqual(c1, {"admitted": 2, "waiting": 2, "promoted": 0, "demoted": 0, "removed": 0})
            self.assertEqual(conn.execute("SELECT COUNT(*) AS n FROM supply_packaging_picks").fetchone()["n"], 0)
            states = {r["part_id"]: r["state"] for r in conn.execute("SELECT part_id, state FROM supply_admissions").fetchall()}
            self.assertEqual(states, {"p0": "waiting", "p1": "admitted", "p2": "admitted", "p3": "waiting"})

            # Give distinct timestamps so newest-out demotion and oldest-in promotion are uniquely ordered.
            conn.execute("UPDATE supply_admissions SET since = %s WHERE part_id = 'p1'", (NOW - timedelta(hours=4),))
            conn.execute("UPDATE supply_admissions SET since = %s WHERE part_id = 'p2'", (NOW - timedelta(hours=1),))
            conn.execute("UPDATE supply_admissions SET since = %s WHERE part_id = 'p3'", (NOW - timedelta(hours=2),))
            conn.execute("UPDATE supply_admissions SET since = %s WHERE part_id = 'p0'", (NOW - timedelta(hours=3),))

            # 2. Lower budget to 3 (capacity=2 -> fits 1 tier-1 part): newest admitted (p2) is demoted to waiting.
            conn.execute("UPDATE supply_accounts SET daily_budget = 3 WHERE id = 'at'")
            c2 = self.admission.sync(conn, now=NOW + timedelta(minutes=10))
            self.assertEqual(c2, {"admitted": 0, "waiting": 0, "promoted": 0, "demoted": 1, "removed": 0})
            states = {r["part_id"]: r["state"] for r in conn.execute("SELECT part_id, state FROM supply_admissions").fetchall()}
            self.assertEqual(states, {"p0": "waiting", "p1": "admitted", "p2": "waiting", "p3": "waiting"})

            # 3. Remove p1 while keeping budget=3 (capacity=2): oldest waiting p0 (-3h, cost ~1.44 -> ceil=2) is promoted;
            # p3 (-2h, +1.033 -> ceil=3 > 2) and p2 (+10m, +1.033 -> ceil=3 > 2) stay waiting.
            conn.execute("DELETE FROM supply_part_tiers WHERE part_id = 'p1'")
            c3 = self.admission.sync(conn, now=NOW + timedelta(minutes=20))
            self.assertEqual(c3, {"admitted": 0, "waiting": 0, "promoted": 1, "demoted": 0, "removed": 1})
            states = {r["part_id"]: r["state"] for r in conn.execute("SELECT part_id, state FROM supply_admissions").fetchall()}
            self.assertEqual(states, {"p0": "admitted", "p2": "waiting", "p3": "waiting"})

    def test_put_tracking_project_route_works_and_batches_recompute(self) -> None:
        from fastapi import FastAPI

        from app.api import supply_tracking
        from app.core.errors import install_error_handlers
        from app.core.security import AuthenticatedUser

        app = FastAPI()
        install_error_handlers(app)
        app.include_router(supply_tracking.router)
        admin = AuthenticatedUser(email=ACTOR, name="Ana", role="admin")

        with self.store.connection() as conn:
            self._seed_dataset(conn, n_projects=5, n_parts=40, parts_per_project=20)
            # Untrack prj0005 and clear tiers/admissions so PUT /projects/prj0005 populates them.
            conn.execute("DELETE FROM supply_tracked_projects WHERE project_id = 'prj0005'")
            conn.execute("DELETE FROM supply_part_tiers")
            conn.execute("DELETE FROM supply_admissions")

        recompute_sql: list[int] = []
        orig_recompute = self.tracking.recompute

        def counting_recompute(conn, part_ids=None):
            spy = _SpyConn(conn)
            out = orig_recompute(spy, part_ids)
            recompute_sql.append(len(spy.statements))
            return out

        with (
            mock.patch.object(supply_tracking, "_store", return_value=self.store),
            mock.patch.object(supply_tracking, "get_project_for_role_or_404", return_value=SimpleNamespace(id="prj0005")),
            mock.patch.object(supply_tracking, "_read_project_bom", return_value="unchanged"),
            mock.patch.object(self.tracking, "recompute", side_effect=counting_recompute),
        ):
            resp = _request(app, "PUT", "/api/supply/tracking/projects/prj0005", user=admin, body={"variants": [""]})

        self.assertEqual(resp.status, 200, resp.text)
        payload = resp.json
        self.assertEqual(payload["tracked"]["project_id"], "prj0005")
        self.assertFalse(payload["fits_nowhere"])
        self.assertEqual(len(recompute_sql), 1)
        self.assertLessEqual(recompute_sql[0], 25, f"recompute executed {recompute_sql[0]} SQL statements")
        with self.store.connection() as conn:
            self.assertEqual(conn.execute("SELECT COUNT(*) AS n FROM supply_part_tiers").fetchone()["n"], 40)
            self.assertEqual(conn.execute("SELECT COUNT(*) AS n FROM supply_admissions WHERE state = 'admitted'").fetchone()["n"], 80)

    def test_sync_projects_maker_aliases_spellings_blank_maker_and_deduped_parts_created(self) -> None:
        from app.services.supply import component_parts

        with self.store.connection() as conn:
            conn.execute(
                "INSERT INTO supply_manufacturers (id, name, name_key) VALUES "
                "('m_ti', 'Texas Instruments', 'texas instruments'), ('m_acme', 'Acme', 'acme')"
            )
            conn.execute(
                "INSERT INTO supply_manufacturer_aliases (alias_key, alias_text, manufacturer_id, status, confirmed_by) "
                "VALUES ('ti', 'TI', 'm_ti', 'confirmed', %s)",
                (ACTOR,),
            )
            conn.execute(
                "INSERT INTO supply_parts (id, manufacturer_id, mpn, match_key) VALUES "
                "('p_ti', 'm_ti', 'LM358', 'LM358'), ('p_spelled', 'm_acme', 'SPELLED-1', 'SPELLED1'), ('p_blank', 'm_acme', 'BLANK-1', 'BLANK1')"
            )
            conn.execute(
                "INSERT INTO supply_part_spellings (part_id, alias_key, alias_text, source) "
                "VALUES ('p_spelled', 'acme corp', 'Acme Corp', 'bom')"
            )
            for pid in ("prj1", "prj2"):
                conn.execute(
                    "INSERT INTO supply_bom_usage_projects (project_id, project_name, revision_key, line_count, updated_at) "
                    "VALUES (%s, %s, 'rev1', 10, %s)",
                    (pid, pid, NOW),
                )
                conn.execute(
                    "INSERT INTO supply_tracked_projects (project_id, variants, tracked_by, tracked_at, build_quantity) "
                    "VALUES (%s, '{\"\"}', %s, %s, 100)",
                    (pid, ACTOR, NOW),
                )
            bom_rows = [
                # Existing parts matched via confirmed alias, part spelling, and blank maker must NOT be created again.
                ("prj1", "L_ti_exist", "TI", "LM358", "ti", "LM358"),
                ("prj1", "L_spell_exist", "Acme Corp", "SPELLED-1", "acme corp", "SPELLED1"),
                ("prj1", "L_blank_exist", "", "BLANK-1", "", "BLANK1"),
                # Missing part shared across projects via confirmed alias vs canonical maker name.
                ("prj1", "L_miss_ti_1", "TI", "MISS-TI", "ti", "MISSTI"),
                ("prj2", "L_miss_ti_2", "Texas Instruments", "MISS-TI", "texas instruments", "MISSTI"),
                # Missing part shared across projects via named maker then blank maker.
                ("prj1", "L_miss_bl_1", "Acme", "MISS-BL", "acme", "MISSBL"),
                ("prj2", "L_miss_bl_2", "", "MISS-BL", "", "MISSBL"),
                # Missing part shared across projects via blank maker then named maker (reverse order).
                ("prj1", "L_miss_rb_1", "", "MISS-RB", "", "MISSRB"),
                ("prj2", "L_miss_rb_2", "Acme", "MISS-RB", "acme", "MISSRB"),
            ]
            for proj, lkey, maker, mpn, akey, mkey in bom_rows:
                conn.execute(
                    "INSERT INTO supply_bom_usage (project_id, variant, line_key, manufacturer, mpn, alias_key, match_key, quantity, refs) "
                    "VALUES (%s, '', %s, %s, %s, %s, %s, 1, 'U1')",
                    (proj, lkey, maker, mpn, akey, mkey),
                )

            # Simulate catalog single-part resolution for MISS-RB when blank maker precedes named maker.
            orig_lp = component_parts.library_part
            called: list[tuple[str, str]] = []

            def wrapped_lp(c, manufacturer: str, mpn: str, actor: str, *, may_create: bool = True):
                called.append((manufacturer, mpn))
                if mpn == "MISS-RB":
                    return orig_lp(c, "Acme", mpn, actor, may_create=may_create)
                return orig_lp(c, manufacturer, mpn, actor, may_create=may_create)

            with mock.patch.object(component_parts, "library_part", side_effect=wrapped_lp):
                result = self.tracking.sync_projects(conn, actor=ACTOR)

            # Exactly 3 unique missing parts (MISS-TI, MISS-BL, MISS-RB), even though MISS-TI and MISS-RB are called under two spellings.
            self.assertEqual(result, {"parts_created": 3})
            self.assertNotIn(("TI", "LM358"), called)
            self.assertNotIn(("Acme Corp", "SPELLED-1"), called)
            self.assertNotIn(("", "BLANK-1"), called)
            self.assertNotIn(("", "MISS-BL"), called)
            self.assertEqual(conn.execute("SELECT COUNT(*) AS n FROM supply_parts WHERE match_key = 'MISSTI'").fetchone()["n"], 1)
            self.assertEqual(conn.execute("SELECT COUNT(*) AS n FROM supply_parts WHERE match_key = 'MISSBL'").fetchone()["n"], 1)
            self.assertEqual(conn.execute("SELECT COUNT(*) AS n FROM supply_parts WHERE match_key = 'MISSRB'").fetchone()["n"], 1)
            self.assertEqual(conn.execute("SELECT COUNT(*) AS n FROM supply_parts WHERE match_key = 'LM358'").fetchone()["n"], 1)
            self.assertEqual(conn.execute("SELECT COUNT(*) AS n FROM supply_parts WHERE match_key = 'SPELLED1'").fetchone()["n"], 1)
            self.assertEqual(conn.execute("SELECT COUNT(*) AS n FROM supply_parts WHERE match_key = 'BLANK1'").fetchone()["n"], 1)

    def test_track_project_connector_change_without_tier_change_syncs_admission(self) -> None:
        with self.store.connection() as conn:
            self._seed_dataset(conn, n_projects=1, n_parts=4, parts_per_project=4)
            self.tracking.track_project(conn, "prj0001", [""], actor=ACTOR, connector_ids=["c1", "c2"])
            initial = {
                (r["part_id"], r["connector_id"])
                for r in conn.execute("SELECT part_id, connector_id FROM supply_admissions").fetchall()
            }
            self.assertEqual(len(initial), 8)

            orig_sync = self.admission.sync
            sync_calls = 0

            def counting_sync(c, now=None):
                nonlocal sync_calls
                sync_calls += 1
                return orig_sync(c, now=now)

            with mock.patch.object(self.admission, "sync", side_effect=counting_sync):
                self.tracking.track_project(conn, "prj0001", [""], actor=ACTOR, connector_ids=["c1"])

            self.assertEqual(sync_calls, 1)
            after = {
                (r["part_id"], r["connector_id"])
                for r in conn.execute("SELECT part_id, connector_id FROM supply_admissions").fetchall()
            }
            self.assertEqual(len(after), 4)
            self.assertTrue(all(cid == "c1" for _pid, cid in after))

    def test_admission_single_sync_demote_insert_promote_together(self) -> None:
        sync_now = NOW + timedelta(minutes=30)
        with self.store.connection() as conn:
            conn.execute("INSERT INTO supply_manufacturers (id, name, name_key) VALUES ('m1', 'Acme', 'acme')")
            for pid in ("p_old", "p_mid", "p_bounce", "p_new_big"):
                conn.execute(
                    "INSERT INTO supply_parts (id, manufacturer_id, mpn, match_key) VALUES (%s, 'm1', %s, %s)",
                    (pid, pid.upper(), pid.upper()),
                )
            # Tight provider (max_batch=1, 0% reserve): daily_budget=6 -> committed capacity=5 (90%).
            conn.execute(
                "INSERT INTO supply_accounts (id, provider, account_key, daily_budget, interactive_reserve_pct) "
                "VALUES ('at', 'demo_track_tight', 'k', 6, 0)"
            )
            conn.execute(
                "INSERT INTO supply_connectors (id, provider, storefront, display_name, currency, account_id, enabled) "
                "VALUES ('ct', 'demo_track_tight', 'T', 'Tight', 'USD', 'at', TRUE)"
            )
            # Costs (tier 1 daily): 3 listings = 3.0333, 1 listing = 1.0333.
            for pid, n_listings in (("p_old", 3), ("p_mid", 3), ("p_bounce", 1), ("p_new_big", 3)):
                for idx in range(n_listings):
                    conn.execute(
                        "INSERT INTO supply_listings (id, connector_id, sku, part_id, raw_mpn, raw_manufacturer, match_state) "
                        "VALUES (%s, 'ct', %s, %s, %s, 'Acme', 'exact')",
                        (f"l-{pid}-{idx}", f"SKU-{pid}-{idx}", pid, pid.upper()),
                    )
            conn.execute(
                "INSERT INTO supply_part_tiers (part_id, tier, rate, reasons) VALUES "
                "('p_old', 1, 'daily', '[{\"kind\":\"person\",\"ref\":\"w1\"}]'::jsonb),"
                "('p_mid', 1, 'daily', '[{\"kind\":\"person\",\"ref\":\"w2\"}]'::jsonb),"
                "('p_bounce', 1, 'daily', '[{\"kind\":\"person\",\"ref\":\"w3\"}]'::jsonb),"
                "('p_new_big', 1, 'daily', '[{\"kind\":\"person\",\"ref\":\"w4\"}]'::jsonb)"
            )
            # Start with p_old, p_mid, and p_bounce admitted (7.1 > 5).
            # In one sync: p_bounce (T-1h, 1.0333) and p_mid (T-2h, 3.0333) demote to used=3.0333;
            # p_new_big (3.0333) inserts as waiting; p_bounce (sorts before p_mid at since=sync_now, fits ceil(4.0666)=5) re-promotes.
            conn.execute(
                "INSERT INTO supply_admissions (part_id, connector_id, state, since) VALUES "
                "('p_old', 'ct', 'admitted', %s), ('p_mid', 'ct', 'admitted', %s), ('p_bounce', 'ct', 'admitted', %s)",
                (NOW - timedelta(hours=4), NOW - timedelta(hours=2), NOW - timedelta(hours=1)),
            )

            counts = self.admission.sync(conn, now=sync_now)
            self.assertEqual(counts, {"admitted": 0, "waiting": 1, "promoted": 1, "demoted": 2, "removed": 0})
            rows = {
                r["part_id"]: (r["state"], r["since"])
                for r in conn.execute("SELECT part_id, state, since FROM supply_admissions").fetchall()
            }
            self.assertEqual(
                rows,
                {
                    "p_old": ("admitted", NOW - timedelta(hours=4)),
                    "p_bounce": ("admitted", sync_now),
                    "p_mid": ("waiting", sync_now),
                    "p_new_big": ("waiting", sync_now),
                },
            )


if __name__ == "__main__":
    unittest.main()
