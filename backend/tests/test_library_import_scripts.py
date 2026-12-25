"""Regression tests for CLI library import scripts: savepoints and derived symbols."""

from __future__ import annotations

import importlib.util
import json
import sqlite3
import sys
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from typing import Any
from unittest.mock import patch

from app.services import project_component_bundle_assets
from app.services.catalog.metadata_csv import CatalogMetadataCsv  # noqa: E402
from app.services.catalog.metadata_descriptors import BUILTIN_METADATA_DESCRIPTORS  # noqa: E402
from app.services.catalog.asset_files import CatalogAssetFiles
from app.services.catalog.normalization import sanitize_name
from app.services.catalog.postgres_runtime import CatalogPostgresConnection
from app.services.catalog.runtime import CatalogRuntime
from app.services.kicad_library_reader import symbol_names

REPO_ROOT = Path(__file__).resolve().parents[2]
SCRIPTS_DIR = REPO_ROOT / "scripts"


def _load_script_module(module_name: str, filename: str) -> Any:
    path = SCRIPTS_DIR / filename
    spec = importlib.util.spec_from_file_location(module_name, path)
    assert spec and spec.loader
    module = importlib.util.module_from_spec(spec)
    sys.modules[module_name] = module
    spec.loader.exec_module(module)
    return module


DERIVED_SYMBOL_LIB = """(kicad_symbol_lib (version 20231120) (generator "tests")
  (symbol "BUF1" (in_bom yes) (on_board yes)
    (property "Reference" "U" (at 0 5.08 0) (effects (font (size 1.27 1.27))))
    (property "Value" "BUF1" (at 0 -5.08 0) (effects (font (size 1.27 1.27))))
    (property "Footprint" "Logic:SOT-23-5" (at 0 0 0) (effects (font (size 1.27 1.27)) hide))
    (property "Datasheet" "https://example.com/buf1.pdf" (at 0 0 0) (effects (font (size 1.27 1.27)) hide))
    (symbol "BUF1_0_1"
      (rectangle (start -2.54 2.54) (end 2.54 -2.54) (stroke (width 0.254) (type default)) (fill (type background)))
    )
    (symbol "BUF1_1_1"
      (pin input line (at -5.08 0 0) (length 2.54) (name "A" (effects (font (size 1.27 1.27)))) (number "1" (effects (font (size 1.27 1.27)))))
      (pin output line (at 5.08 0 180) (length 2.54) (name "Y" (effects (font (size 1.27 1.27)))) (number "2" (effects (font (size 1.27 1.27)))))
    )
  )
  (symbol "BUF1X" (extends "BUF1")
    (property "Reference" "U" (at 0 5.08 0) (effects (font (size 1.27 1.27))))
    (property "Value" "BUF1X" (at 0 -5.08 0) (effects (font (size 1.27 1.27))))
    (property "Datasheet" "" (at 0 0 0) (effects (font (size 1.27 1.27)) hide))
  )
)
"""

ORPHAN_DERIVED_SYMBOL_LIB = DERIVED_SYMBOL_LIB.replace(
    '\n)\n',
    """
  (symbol "ORPHAN" (extends "MISSING_PARENT")
    (property "Reference" "U" (at 0 5.08 0) (effects (font (size 1.27 1.27))))
    (property "Value" "ORPHAN" (at 0 -5.08 0) (effects (font (size 1.27 1.27))))
  )
)
""",
)

MINIMAL_FOOTPRINT = """(footprint "TEST_FP" (version 20241229) (generator "tests") (layer "F.Cu")
  (property "Reference" "REF**" (at 0 -2 0) (layer "F.SilkS") (effects (font (size 1 1) (thickness 0.15))))
  (property "Value" "TEST_FP" (at 0 2 0) (layer "F.Fab") (effects (font (size 1 1) (thickness 0.15))))
  (pad "1" smd roundrect (at 0 0) (size 0.8 1) (layers "F.Cu" "F.Paste" "F.Mask") (roundrect_rratio 0.25))
)
"""


class PostgresLikeSQLiteConnection:
    """SQLite connection enforcing PostgreSQL's InFailedSqlTransaction abort rules.

    Any SQLite operational/integrity error marks the current transaction aborted;
    all subsequent statements fail until ``ROLLBACK TO SAVEPOINT`` or ``ROLLBACK``
    clears the aborted state, and ``commit()`` on an aborted transaction rolls it
    back instead of persisting changes (matching psycopg/PostgreSQL).
    """

    def __init__(self) -> None:
        self._conn = sqlite3.connect(":memory:", isolation_level=None)
        self._conn.row_factory = sqlite3.Row
        self.aborted = False
        self.in_tx = False
        self.commits = 0
        self.rollbacks = 0
        self.savepoints_created = 0
        self.savepoints_rolled_back = 0

    def ensure_tx(self) -> None:
        if not self.in_tx:
            self._conn.execute("BEGIN")
            self.in_tx = True

    def execute(self, sql: str, params: Any = None) -> sqlite3.Cursor:
        normalized = " ".join(sql.strip().upper().split())
        if normalized.startswith("ROLLBACK TO SAVEPOINT"):
            cursor = self._conn.execute(sql)
            self.aborted = False
            self.savepoints_rolled_back += 1
            return cursor
        if normalized == "ROLLBACK":
            self.rollback()
            return self._conn.execute("SELECT 1")
        if self.aborted:
            raise sqlite3.OperationalError(
                "current transaction is aborted, commands ignored until end of transaction block"
            )
        if normalized.startswith("SAVEPOINT "):
            self.ensure_tx()
            self.savepoints_created += 1
            return self._conn.execute(sql)
        if normalized.startswith("RELEASE SAVEPOINT "):
            return self._conn.execute(sql)
        if normalized.startswith("SET LOCAL "):
            self.ensure_tx()
            return self._conn.execute("SELECT 1")
        if not normalized.startswith("CREATE ") and not normalized.startswith("PRAGMA "):
            self.ensure_tx()
        try:
            if params is None:
                return self._conn.execute(sql)
            return self._conn.execute(sql, params)
        except sqlite3.Error:
            self.aborted = True
            raise

    def commit(self) -> None:
        if self.aborted:
            self.rollback()
            return
        if self.in_tx:
            self._conn.execute("COMMIT")
            self.in_tx = False
        self.commits += 1

    def rollback(self) -> None:
        if self.in_tx:
            self._conn.execute("ROLLBACK")
            self.in_tx = False
        self.aborted = False
        self.rollbacks += 1

    def query_all(self, sql: str, params: tuple[Any, ...] = ()) -> list[sqlite3.Row]:
        return self._conn.execute(sql, params).fetchall()

    def close(self) -> None:
        self._conn.close()


class DatabaseLibraryImportSavepointTests(unittest.TestCase):
    def setUp(self) -> None:
        self.mod = _load_script_module("prism_test_import_database_library", "import_database_library.py")
        self.mod._utc_now_iso = lambda: "2026-01-01T00:00:00+00:00"
        self.mod._sanitize_name = sanitize_name

    def _make_group(self, mpn: str, symbol_lib: Any, footprint: Any) -> Any:
        rep = self.mod.RepresentationPlan(
            label=f"BUF1 / {footprint.target_name}",
            symbol_library=symbol_lib,
            symbol_name="BUF1",
            footprint_asset=footprint,
            source_ipns=[f"IPN-{mpn}"],
            provenance=[{"table": "IC", "rowid": 1}],
            stable_order=("IC", 1, mpn.casefold()),
            is_default=True,
        )
        return self.mod.ComponentGroupPlan(
            key=("mpn", "acme", mpn.casefold()),
            identity_kind="mpn",
            identity_source="manufacturer_mpn",
            metadata={
                "name": f"IPN-{mpn}",
                "value": mpn,
                "mpn": mpn,
                "manufacturer": "Acme",
                "import_source_namespace": "cern:test",
                "extra_fields": {"Internal Part Number": f"IPN-{mpn}", "Tolerance": "1%"},
            },
            rows=[],
            representations=[rep],
        )

    def test_group_failure_after_insert_keeps_earlier_group_and_accurate_counts(self) -> None:
        conn = PostgresLikeSQLiteConnection()
        self.addCleanup(conn.close)
        conn._conn.executescript(
            """
            CREATE TABLE extra_fields (name TEXT PRIMARY KEY);
            CREATE TABLE components (id TEXT PRIMARY KEY, mpn TEXT NOT NULL, released INTEGER NOT NULL DEFAULT 0);
            CREATE TABLE revision_assets (revision_id TEXT NOT NULL, asset_id TEXT NOT NULL);
            CREATE TABLE representations (revision_id TEXT NOT NULL, label TEXT NOT NULL);
            """
        )

        class FakeWriter:
            def __init__(self) -> None:
                self._seq = 0

            def begin_batch(self, c: PostgresLikeSQLiteConnection) -> None:
                c.execute("SET LOCAL prism.catalog_migration = 'on'")

            def register_extra_fields(self, c: PostgresLikeSQLiteConnection, keys: set[str], *, actor: str) -> None:
                _ = actor
                for key in sorted(keys):
                    c.execute("INSERT OR IGNORE INTO extra_fields (name) VALUES (?)", (key,))

            def missing_custom_fields(self, c: PostgresLikeSQLiteConnection, metadata: dict[str, Any]) -> list[str]:
                _ = (c, metadata)
                return []

            def insert_component(self, c: PostgresLikeSQLiteConnection, metadata: dict[str, Any], **kwargs: Any) -> tuple[str, str]:
                _ = kwargs
                self._seq += 1
                comp_id = f"comp-{self._seq}"
                rev_id = f"rev-{self._seq}"
                c.execute("INSERT INTO components (id, mpn) VALUES (?, ?)", (comp_id, metadata["mpn"]))
                return comp_id, rev_id

            def link_asset(self, c: PostgresLikeSQLiteConnection, revision_id: str, asset: dict[str, Any], **kwargs: Any) -> None:
                _ = kwargs
                if revision_id == "rev-2" and asset["id"] == "fp-1":
                    # Trigger a real SQL constraint failure AFTER insert_component and first link_asset succeeded.
                    c.execute("INSERT INTO components (id, mpn) VALUES (?, ?)", ("comp-2", "DUPLICATE_PK"))
                c.execute(
                    "INSERT INTO revision_assets (revision_id, asset_id) VALUES (?, ?)",
                    (revision_id, asset["id"]),
                )

            def add_representation(self, c: PostgresLikeSQLiteConnection, revision_id: str, **kwargs: Any) -> None:
                c.execute(
                    "INSERT INTO representations (revision_id, label) VALUES (?, ?)",
                    (revision_id, kwargs["label"]),
                )

            def seal(self, c: PostgresLikeSQLiteConnection, **kwargs: Any) -> None:
                _ = (c, kwargs)

            def release_trusted(self, c: PostgresLikeSQLiteConnection, *, component_id: str, **kwargs: Any) -> None:
                _ = kwargs
                c.execute("UPDATE components SET released = 1 WHERE id = ?", (component_id,))

        symbol_lib = SimpleNamespace(target_library="Logic", path=Path("Logic.kicad_sym"))
        footprint = SimpleNamespace(target_library="Logic", target_name="SOT-23-5")
        groups = [
            self._make_group("PART-1", symbol_lib, footprint),
            self._make_group("PART-2", symbol_lib, footprint),
            self._make_group("PART-3", symbol_lib, footprint),
        ]
        stats = self.mod.ImportStats()
        writer = FakeWriter()
        writer.begin_batch(conn)

        self.mod._import_groups(
            groups,
            writer=writer,
            target_conn=conn,
            stats=stats,
            symbol_asset_cache={("Logic", "BUF1"): {"id": "sym-1", "asset_type": "symbol"}},
            footprint_asset_cache={("Logic", "SOT-23-5"): {"id": "fp-1", "asset_type": "footprint"}},
            release_imported=True,
            commit_batch=500,
        )

        rows = conn.query_all("SELECT id, mpn, released FROM components ORDER BY id")
        self.assertEqual([(r["mpn"], r["released"]) for r in rows], [("PART-1", 1), ("PART-3", 1)])
        extra_rows = [r["name"] for r in conn.query_all("SELECT name FROM extra_fields ORDER BY name")]
        self.assertEqual(extra_rows, ["Internal Part Number", "Tolerance"])
        link_rows = conn.query_all("SELECT revision_id, asset_id FROM revision_assets ORDER BY revision_id, asset_id")
        self.assertEqual(
            [(r["revision_id"], r["asset_id"]) for r in link_rows],
            [("rev-1", "fp-1"), ("rev-1", "sym-1"), ("rev-3", "fp-1"), ("rev-3", "sym-1")],
        )
        self.assertEqual(stats.components_created, 2)
        self.assertEqual(stats.components_released, 2)
        self.assertEqual(stats.symbol_links_created, 2)
        self.assertEqual(stats.footprint_links_created, 2)
        self.assertEqual(stats.skipped_rows, 1)
        self.assertEqual(len(stats.errors), 1)
        # Completeness check in main() must detect the missing group.
        self.assertNotEqual(stats.components_created + len(stats.skipped_missing_fields), len(groups))
        self.assertFalse(conn.aborted)
        self.assertEqual(conn.savepoints_rolled_back, 1)

    def test_release_trusted_value_error_keeps_draft_while_sql_error_rolls_back_group(self) -> None:
        conn = PostgresLikeSQLiteConnection()
        self.addCleanup(conn.close)
        conn._conn.executescript(
            """
            CREATE TABLE extra_fields (name TEXT PRIMARY KEY);
            CREATE TABLE components (id TEXT PRIMARY KEY, mpn TEXT NOT NULL, released INTEGER NOT NULL DEFAULT 0);
            CREATE TABLE revision_assets (revision_id TEXT NOT NULL, asset_id TEXT NOT NULL);
            CREATE TABLE representations (revision_id TEXT NOT NULL, label TEXT NOT NULL);
            """
        )

        class FakeWriter:
            def __init__(self) -> None:
                self._seq = 0

            def begin_batch(self, c: PostgresLikeSQLiteConnection) -> None:
                c.execute("SET LOCAL prism.catalog_migration = 'on'")

            def register_extra_fields(self, c: PostgresLikeSQLiteConnection, keys: set[str], *, actor: str) -> None:
                _ = actor
                for key in sorted(keys):
                    c.execute("INSERT OR IGNORE INTO extra_fields (name) VALUES (?)", (key,))

            def missing_custom_fields(self, c: PostgresLikeSQLiteConnection, metadata: dict[str, Any]) -> list[str]:
                _ = (c, metadata)
                return []

            def insert_component(self, c: PostgresLikeSQLiteConnection, metadata: dict[str, Any], **kwargs: Any) -> tuple[str, str]:
                _ = kwargs
                self._seq += 1
                comp_id = f"comp-{self._seq}"
                rev_id = f"rev-{self._seq}"
                c.execute("INSERT INTO components (id, mpn) VALUES (?, ?)", (comp_id, metadata["mpn"]))
                return comp_id, rev_id

            def link_asset(self, c: PostgresLikeSQLiteConnection, revision_id: str, asset: dict[str, Any], **kwargs: Any) -> None:
                _ = kwargs
                c.execute("INSERT INTO revision_assets (revision_id, asset_id) VALUES (?, ?)", (revision_id, asset["id"]))

            def add_representation(self, c: PostgresLikeSQLiteConnection, revision_id: str, **kwargs: Any) -> None:
                c.execute("INSERT INTO representations (revision_id, label) VALUES (?, ?)", (revision_id, kwargs["label"]))

            def seal(self, c: PostgresLikeSQLiteConnection, **kwargs: Any) -> None:
                _ = (c, kwargs)

            def release_trusted(self, c: PostgresLikeSQLiteConnection, *, component_id: str, **kwargs: Any) -> None:
                _ = kwargs
                if component_id == "comp-1":
                    raise ValueError("release gate refused: missing datasheet")
                if component_id == "comp-2":
                    c.execute("INSERT INTO components (id, mpn) VALUES (?, ?)", ("comp-1", "DUPLICATE_PK"))
                c.execute("UPDATE components SET released = 1 WHERE id = ?", (component_id,))

        symbol_lib = SimpleNamespace(target_library="Logic", path=Path("Logic.kicad_sym"))
        footprint = SimpleNamespace(target_library="Logic", target_name="SOT-23-5")
        groups = [
            self._make_group("PART-DRAFT", symbol_lib, footprint),
            self._make_group("PART-SQL-FAIL", symbol_lib, footprint),
            self._make_group("PART-RELEASED", symbol_lib, footprint),
        ]
        stats = self.mod.ImportStats()
        writer = FakeWriter()
        writer.begin_batch(conn)

        self.mod._import_groups(
            groups,
            writer=writer,
            target_conn=conn,
            stats=stats,
            symbol_asset_cache={("Logic", "BUF1"): {"id": "sym-1", "asset_type": "symbol"}},
            footprint_asset_cache={("Logic", "SOT-23-5"): {"id": "fp-1", "asset_type": "footprint"}},
            release_imported=True,
            commit_batch=500,
        )

        rows = conn.query_all("SELECT mpn, released FROM components ORDER BY id")
        self.assertEqual([(r["mpn"], r["released"]) for r in rows], [("PART-DRAFT", 0), ("PART-RELEASED", 1)])
        self.assertEqual(stats.components_created, 2)
        self.assertEqual(stats.components_released, 1)
        self.assertEqual(len(stats.release_refused), 1)
        self.assertIn("missing datasheet", stats.release_refused[0]["reason"])
        self.assertEqual(stats.skipped_rows, 1)
        self.assertEqual(len(stats.errors), 1)
        self.assertFalse(conn.aborted)


class FootprintLibraryImportSavepointTests(unittest.TestCase):
    def setUp(self) -> None:
        self.mod = _load_script_module("prism_test_import_footprint_library", "import_footprint_library.py")
        self.mod._utc_now_iso = lambda: "2026-01-01T00:00:00+00:00"
        self.mod._sanitize_name = sanitize_name

    def test_plan_failure_keeps_earlier_plan_and_does_not_poison_caches_or_counts(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            store_root = root / "store"
            src_root = root / "src"
            (src_root / "Lib.pretty").mkdir(parents=True)
            fp1 = src_root / "Lib.pretty" / "FP1.kicad_mod"
            fp2 = src_root / "Lib.pretty" / "FP2.kicad_mod"
            fp1.write_text(MINIMAL_FOOTPRINT, encoding="utf-8")
            fp2.write_text(MINIMAL_FOOTPRINT.replace("TEST_FP", "FP2"), encoding="utf-8")
            m1 = src_root / "M1.step"
            m2 = src_root / "M2.step"
            m1.write_bytes(b"ISO-10303-21;M1")
            m2.write_bytes(b"ISO-10303-21;M2")

            runtime = CatalogRuntime(store_root=store_root)
            service = SimpleNamespace(runtime=runtime, asset_files=CatalogAssetFiles)

            conn = PostgresLikeSQLiteConnection()
            self.addCleanup(conn.close)
            conn._conn.executescript(
                """
                PRAGMA foreign_keys = ON;
                CREATE TABLE assets (id TEXT PRIMARY KEY, asset_type TEXT NOT NULL, target_name TEXT NOT NULL);
                CREATE TABLE components (id TEXT PRIMARY KEY, mpn TEXT NOT NULL);
                CREATE TABLE revision_assets (
                    revision_id TEXT NOT NULL,
                    asset_id TEXT NOT NULL REFERENCES assets(id)
                );
                """
            )

            class FakeWriter:
                def __init__(self) -> None:
                    self._asset_seq = 0
                    self._comp_seq = 0

                def begin_batch(self, c: PostgresLikeSQLiteConnection) -> None:
                    c.execute("SET LOCAL prism.catalog_migration = 'on'")

                def identity_holder(self, c: PostgresLikeSQLiteConnection, metadata: dict[str, Any]) -> None:
                    _ = (c, metadata)
                    return None

                def missing_custom_fields(self, c: PostgresLikeSQLiteConnection, metadata: dict[str, Any]) -> list[str]:
                    _ = (c, metadata)
                    return []

                def register_asset(
                    self, c: PostgresLikeSQLiteConnection, *, asset_type: str, target_name: str, **kwargs: Any
                ) -> dict[str, Any]:
                    _ = kwargs
                    self._asset_seq += 1
                    asset_id = f"asset-{self._asset_seq}"
                    c.execute(
                        "INSERT INTO assets (id, asset_type, target_name) VALUES (?, ?, ?)",
                        (asset_id, asset_type, target_name),
                    )
                    return {"id": asset_id, "asset_type": asset_type}

                def insert_component(
                    self, c: PostgresLikeSQLiteConnection, metadata: dict[str, Any], **kwargs: Any
                ) -> tuple[str, str]:
                    _ = kwargs
                    self._comp_seq += 1
                    comp_id = f"comp-{self._comp_seq}"
                    rev_id = f"rev-{self._comp_seq}"
                    c.execute("INSERT INTO components (id, mpn) VALUES (?, ?)", (comp_id, metadata["mpn"]))
                    return comp_id, rev_id

                def link_asset(
                    self, c: PostgresLikeSQLiteConnection, revision_id: str, asset: dict[str, Any], **kwargs: Any
                ) -> None:
                    _ = kwargs
                    c.execute(
                        "INSERT INTO revision_assets (revision_id, asset_id) VALUES (?, ?)",
                        (revision_id, asset["id"]),
                    )

                def add_representation(
                    self, c: PostgresLikeSQLiteConnection, revision_id: str, **kwargs: Any
                ) -> None:
                    _ = kwargs
                    if revision_id == "rev-2":
                        # SQL error after register_asset + insert_component + link_asset succeeded for plan 2.
                        c.execute("INSERT INTO components (id, mpn) VALUES (?, ?)", ("comp-2", "FAIL"))

                def seal(self, c: PostgresLikeSQLiteConnection, **kwargs: Any) -> None:
                    _ = (c, kwargs)

            def make_plan(mpn: str, fp_path: Path, fp_name: str, model_path: Path) -> Any:
                return self.mod.FootprintPlan(
                    source_path=fp_path,
                    relative_path=f"Lib.pretty/{fp_path.name}",
                    target_library="Lib",
                    target_name=fp_name,
                    model_path=model_path,
                    model_reference=model_path.name,
                    metadata={
                        "name": mpn,
                        "value": mpn,
                        "description": f"Part {mpn}",
                        "datasheet_url": "https://example.com/ds.pdf",
                        "manufacturer": "Acme",
                        "mpn": mpn,
                        "category": "IC",
                        "package_name": "SOIC-8",
                        "extra_fields": {},
                    },
                )

            # Plan 3 shares FP2 + M2 with failing Plan 2 to verify rolled-back asset IDs are not cached.
            plans = [
                make_plan("PART-1", fp1, "FP1", m1),
                make_plan("PART-2", fp2, "FP2", m2),
                make_plan("PART-3", fp2, "FP2", m2),
            ]
            stats = self.mod.ImportStats()
            writer = FakeWriter()
            writer.begin_batch(conn)

            self.mod._import_plans(
                plans,
                service=service,
                writer=writer,
                conn=conn,
                stats=stats,
                runtime_store_root=None,
                overwrite_assets=True,
                generate_previews=False,
                release_imported=False,
                commit_batch=100,
            )

            comp_rows = [r["mpn"] for r in conn.query_all("SELECT mpn FROM components ORDER BY id")]
            self.assertEqual(comp_rows, ["PART-1", "PART-3"])
            asset_rows = conn.query_all("SELECT id, asset_type, target_name FROM assets ORDER BY id")
            self.assertEqual(
                [(r["asset_type"], r["target_name"]) for r in asset_rows],
                [("footprint", "FP1"), ("3dmodel", "M1"), ("footprint", "FP2"), ("3dmodel", "M2")],
            )
            self.assertEqual(stats.components_created, 2)
            self.assertEqual(stats.footprints_registered, 2)
            self.assertEqual(stats.models_registered, 2)
            self.assertEqual(stats.skipped_files, 1)
            self.assertEqual(len(stats.errors), 1)
            self.assertFalse(conn.aborted)
            self.assertEqual(conn.savepoints_rolled_back, 1)


class KicadLibraryAssetsSavepointTests(unittest.TestCase):
    def setUp(self) -> None:
        self.mod = _load_script_module("prism_test_import_kicad_library_assets", "import_kicad_library_assets.py")
        self.mod._discover_symbol_names_in_text = symbol_names
        self.mod._discover_footprint_name_in_text = lambda text: "TEST_FP"
        self.mod._sanitize_name = sanitize_name

    def test_the_component_csv_is_what_the_catalog_import_reads(self) -> None:
        stats = self.mod.ImportStats()
        row, footprint = self.mod._component_row_from_symbol(
            symbol_name="R", library="Prism_R", stats=stats,
            symbol_block='(symbol "R" (property "Value" "10k") (property "Footprint" "FP:R_0603"))',
        )
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / "parts.csv"
            self.mod._write_component_csv(out, [(row, footprint)], {"R_0603": (out, "FP", "R_0603")}, stats=stats)
            fields = [{"key": item.key, "label": item.label} for item in BUILTIN_METADATA_DESCRIPTORS]
            parsed = CatalogMetadataCsv.parse_preview(out.read_text(encoding="utf-8"), fields)
        self.assertEqual(parsed.proposed_fields, [])
        self.assertEqual(parsed.parsed_rows[0].assets, {"symbol": "Prism_R:R", "footprint": "FP:R_0603"})
        # Unknown identity stays blank, so the import asks for it instead of storing a placeholder.
        self.assertEqual((row.value, row.manufacturer, row.datasheet), ("10k", "", ""))
        self.assertEqual(stats.component_csv_blank_required, 4)

    def test_db_error_on_one_asset_recovers_savepoint_and_commits_other_assets(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            source_root = root / "src"
            (source_root / "symbols").mkdir(parents=True)
            sym_lib = """(kicad_symbol_lib (version 20231120) (generator "tests")
  (symbol "SYM_A" (in_bom yes) (on_board yes)
    (property "Reference" "U" (at 0 0 0) (effects (font (size 1.27 1.27))))
    (property "Value" "SYM_A" (at 0 0 0) (effects (font (size 1.27 1.27))))
  )
  (symbol "SYM_BAD_REG" (in_bom yes) (on_board yes)
    (property "Reference" "U" (at 0 0 0) (effects (font (size 1.27 1.27))))
    (property "Value" "SYM_BAD_REG" (at 0 0 0) (effects (font (size 1.27 1.27))))
  )
  (symbol "SYM_BAD_PREVIEW" (in_bom yes) (on_board yes)
    (property "Reference" "U" (at 0 0 0) (effects (font (size 1.27 1.27))))
    (property "Value" "SYM_BAD_PREVIEW" (at 0 0 0) (effects (font (size 1.27 1.27))))
  )
  (symbol "SYM_Z" (in_bom yes) (on_board yes)
    (property "Reference" "U" (at 0 0 0) (effects (font (size 1.27 1.27))))
    (property "Value" "SYM_Z" (at 0 0 0) (effects (font (size 1.27 1.27))))
  )
)
"""
            (source_root / "symbols" / "Logic.kicad_sym").write_text(sym_lib, encoding="utf-8")

            conn = PostgresLikeSQLiteConnection()
            self.addCleanup(conn.close)
            conn._conn.executescript(
                """
                CREATE TABLE assets (id TEXT PRIMARY KEY, target_name TEXT NOT NULL);
                CREATE TABLE previews (asset_id TEXT PRIMARY KEY);
                """
            )

            class FakeAssetRegistry:
                def register_asset(
                    self, runtime: Any, c: PostgresLikeSQLiteConnection, *, target_name: str, **kwargs: Any
                ) -> dict[str, Any]:
                    _ = (runtime, kwargs)
                    if target_name == "SYM_BAD_REG":
                        # Force a SQL error that puts the transaction in aborted state.
                        c.execute("INSERT INTO assets (id, target_name) VALUES (?, ?)", ("SYM_A", "DUPLICATE"))
                    c.execute("INSERT INTO assets (id, target_name) VALUES (?, ?)", (target_name, target_name))
                    return {"id": target_name, "target_name": target_name}

            class FakePreviews:
                def ensure_asset_previews(
                    self, c: PostgresLikeSQLiteConnection, runtime: Any, asset: dict[str, Any]
                ) -> list[dict[str, Any]]:
                    _ = runtime
                    if asset["target_name"] == "SYM_BAD_PREVIEW":
                        # Force a SQL error AFTER register_asset inserted its row.
                        c.execute("INSERT INTO assets (id, target_name) VALUES (?, ?)", ("SYM_A", "DUPLICATE"))
                    c.execute("INSERT INTO previews (asset_id) VALUES (?)", (asset["id"],))
                    return [{"id": f"prev-{asset['id']}", "status": "ready"}]

            runtime = CatalogRuntime(store_root=root / "store")
            service = SimpleNamespace(
                runtime=runtime,
                store_root=runtime.store_root,
                asset_files=CatalogAssetFiles,
                asset_registry=FakeAssetRegistry(),
                previews=FakePreviews(),
            )
            stats = self.mod.ImportStats()
            component_rows: list[Any] = []

            self.mod._import_symbols(
                source_root,
                service,
                conn,
                dry_run=False,
                overwrite=True,
                skip_upgrade=True,
                generate_previews=True,
                component_rows=component_rows,
                stats=stats,
                jobs=1,
            )
            self.assertFalse(conn.aborted)
            conn.commit()

            assets = [r["target_name"] for r in conn.query_all("SELECT target_name FROM assets ORDER BY target_name")]
            previews = [r["asset_id"] for r in conn.query_all("SELECT asset_id FROM previews ORDER BY asset_id")]
            self.assertEqual(assets, ["SYM_A", "SYM_Z"])
            self.assertEqual(previews, ["SYM_A", "SYM_Z"])
            self.assertEqual(stats.assets_indexed, 2)
            self.assertEqual(stats.previews_attempted, 2)
            self.assertEqual(stats.symbols_written, 2)
            self.assertEqual([row.symbol.partition(":")[2] for row, _ in component_rows], ["SYM_A", "SYM_Z"])
            self.assertEqual(len(stats.errors), 2)
            self.assertEqual(conn.savepoints_rolled_back, 2)


class DerivedSymbolCliImporterTests(unittest.TestCase):
    def setUp(self) -> None:
        self.db_mod = _load_script_module("prism_test_db_derived_symbols", "import_database_library.py")
        self.db_mod._sanitize_name = sanitize_name
        self.assets_mod = _load_script_module("prism_test_assets_derived_symbols", "import_kicad_library_assets.py")
        self.assets_mod._discover_symbol_names_in_text = symbol_names
        self.assets_mod._sanitize_name = sanitize_name

    def test_database_library_flattens_derived_symbol_and_handles_missing_parent(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            symbols_root = root / "SchLib"
            symbols_root.mkdir()
            (symbols_root / "Logic.kicad_sym").write_text(ORPHAN_DERIVED_SYMBOL_LIB, encoding="utf-8")

            runtime = CatalogRuntime(store_root=root / "store")
            service = SimpleNamespace(runtime=runtime, asset_files=CatalogAssetFiles)
            index = self.db_mod._build_symbol_index(service, symbols_root)
            library = index["Logic"]

            derived_payload = self.db_mod._symbol_payload_from_index(library, "BUF1X").decode("utf-8")
            self.assertNotIn("(extends", derived_payload)
            self.assertEqual(symbol_names(derived_payload), ["BUF1X"])
            self.assertIn('(symbol "BUF1X_1_1"', derived_payload)
            self.assertIn('(name "Y"', derived_payload)
            self.assertIn('"Value" "BUF1X"', derived_payload)

            plain_payload = self.db_mod._symbol_payload_from_index(library, "BUF1").decode("utf-8")
            self.assertIn('(symbol "BUF1_1_1"', plain_payload)
            self.assertNotIn("BUF1X", plain_payload)

            with self.assertRaisesRegex(ValueError, "extends a symbol that is not in Logic.kicad_sym"):
                self.db_mod._symbol_payload_from_index(library, "ORPHAN")

            # _register_planned_assets skips the orphan with an error while still registering valid symbols.
            conn = PostgresLikeSQLiteConnection()
            self.addCleanup(conn.close)
            conn._conn.execute("CREATE TABLE assets (id TEXT PRIMARY KEY, target_name TEXT NOT NULL)")

            class FakeWriter:
                def begin_batch(self, c: PostgresLikeSQLiteConnection) -> None:
                    c.execute("SET LOCAL prism.catalog_migration = 'on'")

                def register_asset(
                    self, c: PostgresLikeSQLiteConnection, *, target_name: str, **kwargs: Any
                ) -> dict[str, Any]:
                    _ = kwargs
                    c.execute("INSERT INTO assets (id, target_name) VALUES (?, ?)", (target_name, target_name))
                    return {"id": target_name, "asset_type": "symbol"}

            plans = [
                SimpleNamespace(symbol_library=library, symbol_name="BUF1X", footprint_asset=None),
                SimpleNamespace(symbol_library=library, symbol_name="ORPHAN", footprint_asset=None),
            ]
            stats = self.db_mod.ImportStats()
            symbol_cache: dict[tuple[str, str], dict[str, Any]] = {}
            writer = FakeWriter()
            writer.begin_batch(conn)

            self.db_mod._register_planned_assets(
                plans,
                service=service,
                writer=writer,
                target_conn=conn,
                stats=stats,
                overwrite_assets=True,
                generate_previews=False,
                runtime_store_root=None,
                symbol_payload_cache={},
                symbol_asset_cache=symbol_cache,
                footprint_asset_cache={},
                commit_batch=50,
            )

            self.assertIn(("Logic", "BUF1X"), symbol_cache)
            self.assertNotIn(("Logic", "ORPHAN"), symbol_cache)
            self.assertEqual(stats.symbol_assets_registered, 1)
            self.assertEqual(len(stats.errors), 1)
            self.assertIn("ORPHAN", stats.errors[0])

    def test_kicad_library_assets_flattens_derived_symbol_and_skips_missing_parent(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            source_root = root / "src"
            (source_root / "symbols").mkdir(parents=True)
            (source_root / "symbols" / "Logic.kicad_sym").write_text(ORPHAN_DERIVED_SYMBOL_LIB, encoding="utf-8")

            runtime = CatalogRuntime(store_root=root / "store")
            service = SimpleNamespace(
                runtime=runtime,
                store_root=runtime.store_root,
                asset_files=CatalogAssetFiles,
            )
            stats = self.assets_mod.ImportStats()
            component_rows: list[Any] = []

            self.assets_mod._import_symbols(
                source_root,
                service,
                None,
                dry_run=False,
                overwrite=True,
                skip_upgrade=True,
                generate_previews=False,
                component_rows=component_rows,
                stats=stats,
                jobs=1,
            )

            buf1x_path = runtime.store_root / "symbols" / "Logic" / "BUF1X.kicad_sym"
            orphan_path = runtime.store_root / "symbols" / "Logic" / "ORPHAN.kicad_sym"
            self.assertTrue(buf1x_path.is_file())
            self.assertFalse(orphan_path.exists())

            stored = buf1x_path.read_text(encoding="utf-8")
            self.assertNotIn("(extends", stored)
            self.assertEqual(symbol_names(stored), ["BUF1X"])
            self.assertIn('(symbol "BUF1X_1_1"', stored)
            self.assertIn('(name "Y"', stored)
            self.assertIn('"Value" "BUF1X"', stored)

            self.assertEqual(stats.symbols_written, 2)
            self.assertEqual(len(stats.errors), 1)
            self.assertIn("ORPHAN", stats.errors[0])
            # Flattened block also lets BUF1X inherit parent's Footprint property in CSV output.
            by_name = {row.symbol.partition(":")[2]: (row, fp_ref) for row, fp_ref in component_rows}
            self.assertEqual(set(by_name), {"BUF1", "BUF1X"})
            self.assertEqual(by_name["BUF1X"][1], "Logic:SOT-23-5")

    def test_flattening_does_not_reparse_symbol_file_and_handles_chains_and_cycles(self) -> None:
        chained_and_cyclic_lib = DERIVED_SYMBOL_LIB.replace(
            "\n)\n",
            """
  (symbol "BUF1XX" (extends "BUF1X")
    (property "Reference" "U" (at 0 5.08 0) (effects (font (size 1.27 1.27))))
    (property "Value" "BUF1XX" (at 0 -5.08 0) (effects (font (size 1.27 1.27))))
  )
  (symbol "CYCLE_A" (extends "CYCLE_B")
    (property "Reference" "U" (at 0 5.08 0) (effects (font (size 1.27 1.27))))
    (property "Value" "CYCLE_A" (at 0 -5.08 0) (effects (font (size 1.27 1.27))))
  )
  (symbol "CYCLE_B" (extends "CYCLE_A")
    (property "Reference" "U" (at 0 5.08 0) (effects (font (size 1.27 1.27))))
    (property "Value" "CYCLE_B" (at 0 -5.08 0) (effects (font (size 1.27 1.27))))
  )
)
""",
        )
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            symbols_root = root / "SchLib"
            symbols_root.mkdir()
            (symbols_root / "Logic.kicad_sym").write_text(chained_and_cyclic_lib, encoding="utf-8")

            runtime = CatalogRuntime(store_root=root / "store")
            service = SimpleNamespace(runtime=runtime, store_root=runtime.store_root, asset_files=CatalogAssetFiles)
            index = self.db_mod._build_symbol_index(service, symbols_root)
            library = index["Logic"]

            with patch.object(
                project_component_bundle_assets,
                "top_level_symbol_blocks",
                side_effect=AssertionError("top_level_symbol_blocks must not be re-invoked per derived symbol"),
            ):
                chained_payload = self.db_mod._symbol_payload_from_index(library, "BUF1XX").decode("utf-8")
                self.assertNotIn("(extends", chained_payload)
                self.assertEqual(symbol_names(chained_payload), ["BUF1XX"])
                self.assertIn('(symbol "BUF1XX_1_1"', chained_payload)
                self.assertIn('(name "Y"', chained_payload)
                self.assertIn('"Value" "BUF1XX"', chained_payload)
                self.assertIn('"Footprint" "Logic:SOT-23-5"', chained_payload)

                with self.assertRaises(ValueError):
                    self.db_mod._symbol_payload_from_index(library, "CYCLE_A")

            # Also verify import_kicad_library_assets does not reparse per derived symbol.
            assets_src = root / "assets_src"
            (assets_src / "symbols").mkdir(parents=True)
            (assets_src / "symbols" / "Logic.kicad_sym").write_text(chained_and_cyclic_lib, encoding="utf-8")
            assets_runtime = CatalogRuntime(store_root=root / "assets_store")
            assets_service = SimpleNamespace(
                runtime=assets_runtime,
                store_root=assets_runtime.store_root,
                asset_files=CatalogAssetFiles,
            )
            stats = self.assets_mod.ImportStats()
            rows: list[Any] = []
            with patch.object(
                project_component_bundle_assets,
                "top_level_symbol_blocks",
                side_effect=AssertionError("top_level_symbol_blocks must not be re-invoked per derived symbol"),
            ):
                self.assets_mod._import_symbols(
                    assets_src,
                    assets_service,
                    None,
                    dry_run=False,
                    overwrite=True,
                    skip_upgrade=True,
                    generate_previews=False,
                    component_rows=rows,
                    stats=stats,
                    jobs=1,
                )
            self.assertEqual(stats.symbols_written, 3)  # BUF1, BUF1X, BUF1XX
            self.assertEqual(len(stats.errors), 2)  # CYCLE_A and CYCLE_B
            stored_xx = (assets_runtime.store_root / "symbols" / "Logic" / "BUF1XX.kicad_sym").read_text(
                encoding="utf-8"
            )
            self.assertNotIn("(extends", stored_xx)
            self.assertIn('(symbol "BUF1XX_1_1"', stored_xx)
            self.assertIn('(name "Y"', stored_xx)

    def test_escaped_quotes_in_derived_symbol_names_rename_unit_subsymbols(self) -> None:
        escaped_lib = r"""(kicad_symbol_lib (version 20231120) (generator "tests")
  (symbol "Jack 1/4\" Stereo" (in_bom yes) (on_board yes)
    (property "Reference" "J" (at 0 5.08 0) (effects (font (size 1.27 1.27))))
    (property "Value" "Jack 1/4\" Stereo" (at 0 -5.08 0) (effects (font (size 1.27 1.27))))
    (symbol "Jack 1/4\" Stereo_0_1"
      (rectangle (start -2.54 2.54) (end 2.54 -2.54) (stroke (width 0.254) (type default)) (fill (type background)))
    )
    (symbol "Jack 1/4\" Stereo_1_1"
      (pin passive line (at -5.08 0 0) (length 2.54) (name "T" (effects (font (size 1.27 1.27)))) (number "1" (effects (font (size 1.27 1.27)))))
    )
  )
  (symbol "Jack 1/4\" Mono" (extends "Jack 1/4\" Stereo")
    (property "Reference" "J" (at 0 5.08 0) (effects (font (size 1.27 1.27))))
    (property "Value" "Jack 1/4\" Mono" (at 0 -5.08 0) (effects (font (size 1.27 1.27))))
  )
)
"""
        flattened = project_component_bundle_assets.flatten_symbol_definition(escaped_lib, 'Jack 1/4" Mono')
        assert flattened is not None
        self.assertNotIn("(extends", flattened)
        self.assertIn(r'(symbol "Jack 1/4\" Mono"', flattened)
        self.assertIn(r'(symbol "Jack 1/4\" Mono_0_1"', flattened)
        self.assertIn(r'(symbol "Jack 1/4\" Mono_1_1"', flattened)
        self.assertNotIn(r'Jack 1/4\" Stereo_0_1', flattened)
        self.assertNotIn(r'Jack 1/4\" Stereo_1_1', flattened)
        self.assertIn('(name "T"', flattened)


class BrokenSocketFatalCleanupTests(unittest.TestCase):
    """Verify _SavepointRecoveryError on a broken connection never commits and still emits JSON reports."""

    def _make_broken_connection_context(self) -> tuple[Any, dict[str, Any]]:
        state: dict[str, Any] = {
            "commits": 0,
            "rollbacks": 0,
            "exit_exc_types": [],
            "savepoint_prepare_flags": [],
        }

        class BrokenConn:
            def execute(self, sql: str, params: Any = None, *, prepare: bool | None = None) -> Any:
                _ = params
                upper = sql.strip().upper()
                if upper.startswith("SAVEPOINT"):
                    state["savepoint_prepare_flags"].append(prepare)
                    raise OSError("broken socket on SAVEPOINT")
                return SimpleNamespace(fetchall=lambda: [], fetchone=lambda: None)

            def commit(self) -> None:
                state["commits"] += 1

            def rollback(self) -> None:
                state["rollbacks"] += 1
                raise OSError("broken socket on rollback")

        class BrokenConnContext:
            def __enter__(self) -> BrokenConn:
                return BrokenConn()

            def __exit__(self, exc_type: Any, exc_val: Any, exc_tb: Any) -> bool:
                _ = (exc_val, exc_tb)
                state["exit_exc_types"].append(exc_type)
                if exc_type is None:
                    # Mirrors psycopg.Connection.__exit__: commits when exc_type is None!
                    state["commits"] += 1
                    return False
                raise OSError("broken socket on __exit__")

        return BrokenConnContext(), state

    def test_footprint_library_main_does_not_commit_and_writes_report_on_broken_socket(self) -> None:
        mod = _load_script_module("prism_test_fp_broken_main", "import_footprint_library.py")
        conn_ctx, state = self._make_broken_connection_context()
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            src = root / "lib"
            (src / "Footprints" / "Lib.pretty").mkdir(parents=True)
            (src / "Footprints" / "Lib.pretty" / "PART1_SOIC8.kicad_mod").write_text(
                MINIMAL_FOOTPRINT.replace(
                    '(property "Value" "TEST_FP"',
                    '(property "Value" "PART1") (property "Manufacturer" "Acme") (property "Description" "Test") (property "Datasheet" "https://example.com/ds.pdf") (property "Unused" "x"',
                ),
                encoding="utf-8",
            )
            report_path = root / "report.json"

            class FakeService:
                def __init__(self, store_root: Path | None = None, database_url: str | None = None) -> None:
                    _ = database_url
                    self.runtime = CatalogRuntime(store_root=store_root or root / "store")
                    self.store_root = self.runtime.store_root
                    self.asset_files = CatalogAssetFiles

                def initialize(self) -> None:
                    pass

                def connection(self) -> Any:
                    return conn_ctx

                def close(self) -> None:
                    pass

            class FakeWriter:
                def begin_batch(self, conn: Any) -> None:
                    _ = conn

            def fake_load_runtime() -> None:
                mod.ComponentCatalogService = FakeService
                mod.build_import_writer = lambda runtime: FakeWriter()
                mod._discover_footprint_name_in_text = lambda text: "PART1_SOIC8"
                mod._sanitize_name = sanitize_name
                mod._utc_now_iso = lambda: "2026-01-01T00:00:00+00:00"

            argv = [
                "import_footprint_library.py",
                str(src),
                "--models-dir",
                "",
                "--no-previews",
                "--store-root",
                str(root / "store"),
                "--report-json",
                str(report_path),
            ]
            with patch.object(mod, "_load_catalog_runtime", side_effect=fake_load_runtime), patch.object(
                sys, "argv", argv
            ):
                exit_code = mod.main()

            self.assertEqual(exit_code, 1)
            self.assertEqual(state["commits"], 0)
            self.assertEqual(state["exit_exc_types"], [mod._SavepointRecoveryError])
            self.assertEqual(state["savepoint_prepare_flags"], [False])
            self.assertTrue(report_path.is_file())
            report = json.loads(report_path.read_text(encoding="utf-8"))
            self.assertTrue(any("Failed to create savepoint" in err for err in report["errors"]))

    def test_database_library_main_does_not_commit_and_writes_report_on_broken_socket(self) -> None:
        mod = _load_script_module("prism_test_db_broken_main", "import_database_library.py")
        conn_ctx, state = self._make_broken_connection_context()
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            src = root / "cern"
            (src / "SchLib").mkdir(parents=True)
            (src / "PcbLib" / "Logic.pretty").mkdir(parents=True)
            (src / "SchLib" / "Logic.kicad_sym").write_text(DERIVED_SYMBOL_LIB, encoding="utf-8")
            (src / "PcbLib" / "Logic.pretty" / "TEST_FP.kicad_mod").write_text(MINIMAL_FOOTPRINT, encoding="utf-8")
            db_path = src / "CERN.sqlite"
            db = sqlite3.connect(db_path)
            db.execute(
                'CREATE TABLE IC ("Part Number" TEXT, "Manufacturer" TEXT, "Manufacturer Part Number" TEXT, "LibSymbol" TEXT, "LibFootprint" TEXT)'
            )
            db.execute(
                'INSERT INTO IC VALUES ("IPN-1", "Acme", "MPN-1", "Logic:BUF1", "Logic:TEST_FP")'
            )
            db.commit()
            db.close()
            report_path = root / "report.json"

            class FakeService:
                def __init__(self, store_root: Path | None = None, database_url: str | None = None) -> None:
                    _ = database_url
                    self.runtime = CatalogRuntime(store_root=store_root or root / "store")
                    self.store_root = self.runtime.store_root
                    self.asset_files = CatalogAssetFiles

                def initialize(self) -> None:
                    pass

                def connection(self) -> Any:
                    return conn_ctx

                def close(self) -> None:
                    pass

            class FakeWriter:
                def begin_batch(self, conn: Any) -> None:
                    _ = conn

            def fake_load_runtime() -> None:
                mod.ComponentCatalogService = FakeService
                mod.build_import_writer = lambda runtime: FakeWriter()
                mod._discover_footprint_name_in_text = lambda text: "TEST_FP"
                mod._sanitize_name = sanitize_name
                mod._utc_now_iso = lambda: "2026-01-01T00:00:00+00:00"

            argv = [
                "import_database_library.py",
                str(src),
                "--store-root",
                str(root / "store"),
                "--report-json",
                str(report_path),
            ]
            with patch.object(mod, "_load_catalog_runtime", side_effect=fake_load_runtime), patch.object(
                sys, "argv", argv
            ):
                exit_code = mod.main()

            self.assertEqual(exit_code, 1)
            self.assertEqual(state["commits"], 0)
            self.assertEqual(state["exit_exc_types"], [mod._SavepointRecoveryError])
            self.assertEqual(state["savepoint_prepare_flags"], [False])
            self.assertTrue(report_path.is_file())
            report = json.loads(report_path.read_text(encoding="utf-8"))
            self.assertTrue(any("Failed to create savepoint" in err for err in report["errors"]))

    def test_kicad_library_assets_main_does_not_commit_and_writes_report_on_broken_socket(self) -> None:
        mod = _load_script_module("prism_test_assets_broken_main", "import_kicad_library_assets.py")
        conn_ctx, state = self._make_broken_connection_context()
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            src = root / "src"
            (src / "symbols").mkdir(parents=True)
            (src / "symbols" / "Logic.kicad_sym").write_text(DERIVED_SYMBOL_LIB, encoding="utf-8")
            report_path = root / "report.json"

            class FakeService:
                def __init__(self, store_root: Path | None = None, database_url: str | None = None) -> None:
                    _ = database_url
                    self.runtime = CatalogRuntime(store_root=store_root or root / "store")
                    self.store_root = self.runtime.store_root
                    self.asset_files = CatalogAssetFiles

                def initialize(self) -> None:
                    pass

                def connection(self) -> Any:
                    return conn_ctx

                def close(self) -> None:
                    pass

            def fake_load_runtime(database_url: str = "") -> None:
                _ = database_url
                mod.ComponentCatalogService = FakeService
                mod._discover_symbol_names_in_text = symbol_names
                mod._discover_footprint_name_in_text = lambda text: "TEST_FP"
                mod._sanitize_name = sanitize_name

            argv = [
                "import_kicad_library_assets.py",
                str(src),
                "--skip-symbol-upgrade",
                "--no-previews",
                "--store-root",
                str(root / "store"),
                "--report-json",
                str(report_path),
            ]
            with patch.object(mod, "_load_catalog_runtime", side_effect=fake_load_runtime), patch.object(
                sys, "argv", argv
            ):
                exit_code = mod.main()

            self.assertEqual(exit_code, 1)
            self.assertEqual(state["commits"], 0)
            self.assertEqual(state["exit_exc_types"], [mod._SavepointRecoveryError])
            self.assertEqual(state["savepoint_prepare_flags"], [False])
            self.assertTrue(report_path.is_file())
            report = json.loads(report_path.read_text(encoding="utf-8"))
            self.assertTrue(any("Failed to create savepoint" in err for err in report["errors"]))

    def test_catalog_postgres_connection_forwards_prepare_false(self) -> None:
        calls: list[tuple[str, Any, dict[str, Any]]] = []

        class RawPsycopgConn:
            def execute(self, sql: str, params: Any = None, **kwargs: Any) -> str:
                calls.append((sql, params, kwargs))
                return "ok"

        wrapped = CatalogPostgresConnection(RawPsycopgConn())
        wrapped.execute("SAVEPOINT sp", prepare=False)
        self.assertEqual(calls, [("SAVEPOINT sp", None, {"prepare": False})])


if __name__ == "__main__":
    unittest.main()
