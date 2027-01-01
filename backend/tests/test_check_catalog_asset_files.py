"""``scripts/check_catalog_asset_files.py`` on a library whose files take longer to read than PostgreSQL lets a transaction idle.

Needs ``PRISM_DATABASE_URL``; reads no table.
"""

from __future__ import annotations

import hashlib
import importlib.util
import os
import sys
import tempfile
import time
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

POSTGRES_URL = os.environ.get("PRISM_DATABASE_URL", "").strip()
SCRIPT = Path(__file__).resolve().parents[2] / "scripts" / "check_catalog_asset_files.py"


@unittest.skipUnless(POSTGRES_URL, "PRISM_DATABASE_URL is required for catalog database tests")
class SlowFilesTests(unittest.TestCase):
    def setUp(self) -> None:
        import psycopg
        from psycopg.rows import dict_row

        spec = importlib.util.spec_from_file_location("check_catalog_asset_files", SCRIPT)
        self.script = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(self.script)
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.store = Path(folder.name)
        self.conn = psycopg.connect(POSTGRES_URL, row_factory=dict_row, options="-c idle_in_transaction_session_timeout=100")
        self.addCleanup(self.conn.close)

    def slowly(self, real):
        def read(*args):
            time.sleep(0.25)
            return real(*args)
        return read

    def test_every_file_is_checked(self) -> None:
        good = hashlib.sha256(b"good").hexdigest()
        for name, content in (("good", b"good"), ("changed", b"other")):
            (self.store / name).write_bytes(content)
        rows = " UNION ALL ".join(
            f"SELECT '{name}' AS id, 'symbol' AS asset_type, '{name}' AS canonical_path, '{good}' AS sha256, 4 AS size_bytes, "
            f"true AS placement, false AS history, ARRAY['c'] AS component_ids" for name in ("gone1", "good", "gone2", "changed")
        )
        self.conn.execute("SET search_path TO catalog, public")  # as the catalog's connections do, without a commit
        ledger = lambda conn, _asset: conn.execute("SHOW search_path").fetchone()["search_path"]  # noqa: E731
        with mock.patch.object(self.script, "LINKED_ASSETS_SQL", rows), \
                mock.patch.object(self.script, "file_sha256", self.slowly(self.script.file_sha256)), \
                mock.patch("app.services.catalog.step_quarantine.excusing_event", ledger):
            report = self.script.check_assets(self.conn, self.store)
        self.assertEqual(
            [(item["asset_id"], item["problem"], item["ledger"]) for item in report["placement_broken"]],
            [("gone1", "missing", "catalog, public"), ("gone2", "missing", "catalog, public"), ("changed", "sha256_mismatch", "")],
        )


if __name__ == "__main__":
    unittest.main()
