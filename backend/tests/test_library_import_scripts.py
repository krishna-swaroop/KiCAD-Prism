"""Regression tests for CLI library import scripts: savepoints and derived symbols."""

from __future__ import annotations

import importlib.util
import sqlite3
import sys
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from typing import Any

from app.services.catalog.asset_files import CatalogAssetFiles
from app.services.catalog.normalization import sanitize_name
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
                csv_store_root=None,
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
            self.assertEqual([row.symbol_target_name for row, _ in component_rows], ["SYM_A", "SYM_Z"])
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
                csv_store_root=None,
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
            by_name = {row.symbol_target_name: (row, fp_ref) for row, fp_ref in component_rows}
            self.assertEqual(set(by_name), {"BUF1", "BUF1X"})
            self.assertEqual(by_name["BUF1X"][1], "Logic:SOT-23-5")


if __name__ == "__main__":
    unittest.main()
