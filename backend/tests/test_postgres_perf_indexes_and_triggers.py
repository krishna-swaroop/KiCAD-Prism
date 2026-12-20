"""PostgreSQL performance indexes, partial queue indexes, and catalog projection triggers."""

from __future__ import annotations

import concurrent.futures
import sys
import tempfile
import unittest
from contextlib import contextmanager
from pathlib import Path
from typing import Any, Iterator

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.services.artifact_schema_migrations import ARTIFACT_LEDGER  # noqa: E402
from app.services.catalog.postgres_integrity import (  # noqa: E402
    POSTGRES_SEARCH_VERSION,
    ensure_postgres_search_indexes,
)
from app.services.catalog.postgres_projections import (  # noqa: E402
    POSTGRES_HEAD_PROJECTION_VERSION,
    POSTGRES_REMOTE_HEAD_PROJECTION_VERSION,
)
from app.services.catalog.postgres_runtime import (  # noqa: E402
    CatalogPostgresConnection,
    PostgresCatalogRuntime,
)
from app.services.catalog.postgres_schema import create_base_schema  # noqa: E402
from app.services.catalog.remote_heads import CatalogRemoteHeads  # noqa: E402
from app.services.catalog_schema_migrations import _perf_indexes as catalog_perf_indexes  # noqa: E402
from app.services.comments_schema_migrations import COMMENTS_LEDGER  # noqa: E402
from app.services.component_catalog_service_postgres import ComponentCatalogPostgresService  # noqa: E402
from app.services.supply.schema import frozen as supply_frozen  # noqa: E402
from app.services.trackers.inbox_store import InboxStore  # noqa: E402
from app.services.trackers.op_store import OpStore  # noqa: E402
from app.services.workspace_schema_migrations import WORKSPACE_LEDGER  # noqa: E402
from support.postgres import APPLICATION_URL, connect, scratch_schema, unique_name  # noqa: E402


def _schema_indexes(conn: Any, schema: str) -> dict[str, str]:
    rows = conn.execute(
        "SELECT indexname, indexdef FROM pg_indexes WHERE schemaname = %s",
        (schema,),
    ).fetchall()
    return {str(row["indexname"]): str(row["indexdef"]) for row in rows}


@unittest.skipUnless(APPLICATION_URL, "PRISM_DATABASE_URL is required for PostgreSQL index tests")
class PostgresPerfIndexesTests(unittest.TestCase):
    def setUp(self) -> None:
        self.admin = connect(url=APPLICATION_URL, autocommit=True)
        self.addCleanup(self.admin.close)

    @contextmanager
    def _connect_schema(self, schema: str) -> Iterator[Any]:
        with connect(schema, url=APPLICATION_URL) as conn:
            yield conn

    def test_supply_frozen_schema_unchanged(self) -> None:
        scratch = scratch_schema(self, "supply_frozen_check", url=APPLICATION_URL)
        with scratch.connect() as conn:
            self.assertEqual(supply_frozen.build(conn), supply_frozen.frozen())
            conn.rollback()

    def test_workspace_m148_creates_partial_and_lookup_indexes(self) -> None:
        scratch = scratch_schema(self, "ws_m148", create=False, url=APPLICATION_URL)
        ledger = WORKSPACE_LEDGER
        # Run all workspace steps inside the disposable scratch schema.
        from app.services.schema_ledger import Ledger

        scoped = Ledger(
            name=ledger.name,
            schema=scratch.name,
            table=ledger.table,
            steps=ledger.steps,
            lock=f"test-{scratch.name}",
            renumbered=ledger.renumbered,
        )
        applied = scoped.migrate(lambda: connect(url=APPLICATION_URL))
        self.assertIn(148, applied)
        # Idempotent re-run applies nothing.
        self.assertEqual(scoped.migrate(lambda: connect(url=APPLICATION_URL)), [])

        indexes = _schema_indexes(self.admin, scratch.name)
        expected = {
            "idx_ws_jobs_active_claim",
            "idx_ws_jobs_completed_at",
            "idx_ws_jobs_updated_at",
            "idx_ws_job_locks_job_id",
            "idx_ws_job_resource_slots_job_id",
            "idx_ws_events_created_at",
            "idx_ws_webhook_deliveries_at",
            "idx_ws_sim_runs_job_id",
            "idx_ws_sim_runs_active_status",
            "idx_ws_release_builds_dossier_artifact",
            "idx_ws_release_builds_evidence_artifact",
            "idx_ws_release_records_attestation_artifact",
            "idx_ws_projects_name_trgm",
            "idx_ws_projects_description_trgm",
        }
        self.assertTrue(expected.issubset(indexes.keys()), expected - indexes.keys())
        self.assertIn("WHERE", indexes["idx_ws_jobs_active_claim"])
        self.assertIn("WHERE", indexes["idx_ws_sim_runs_active_status"])

    def test_comments_m102_and_tracker_partial_indexes(self) -> None:
        scratch = scratch_schema(self, "com_m102", create=False, url=APPLICATION_URL)
        from app.services.schema_ledger import Ledger

        scoped = Ledger(
            name=COMMENTS_LEDGER.name,
            schema=scratch.name,
            table=COMMENTS_LEDGER.table,
            steps=COMMENTS_LEDGER.steps,
            lock=f"test-{scratch.name}",
        )
        applied = scoped.migrate(lambda: connect(url=APPLICATION_URL))
        self.assertIn(102, applied)
        self.assertEqual(scoped.migrate(lambda: connect(url=APPLICATION_URL)), [])

        indexes = _schema_indexes(self.admin, scratch.name)
        expected = {
            "idx_comment_revisions_edits",
            "idx_comment_replies_comment_id",
            "idx_comment_attachments_comment_id",
            "idx_comment_attachments_reply_id",
            "idx_comment_anchor_bindings_comment_id",
            "sync_ops_claim_active",
            "sync_ops_thread_state",
            "remote_hints_pending_active",
        }
        self.assertTrue(expected.issubset(indexes.keys()), expected - indexes.keys())
        self.assertIn("WHERE", indexes["idx_comment_revisions_edits"])
        self.assertIn("WHERE", indexes["sync_ops_claim_active"])
        self.assertIn("WHERE", indexes["remote_hints_pending_active"])

        # Smoke-test OpStore.claim() and InboxStore.claim_hint() with the new indexes.
        with scratch.connect() as conn:
            conn.execute(
                """
                INSERT INTO comments (id, project_id, author, timestamp, status, context, location_x, location_y, content)
                VALUES ('c1', 'p1', 'alice', NOW(), 'open', 'schematic', 0, 0, 'hello')
                """
            )
            conn.execute(
                """
                INSERT INTO tracked_threads (
                    id, comment_id, project_tracker_id, destination_generation,
                    connector_id, remote_container_id, external_id, link_state
                ) VALUES ('t1', 'c1', 'pt1', 1, 'con1', 'repo1', 'ext-1', 'pending')
                """
            )
            op_store = OpStore(conn)
            op_store.insert(op_id="op1", tracked_thread_id="t1", op="create_issue", destination_generation=1)
            claimed_op = op_store.claim("worker-1")
            self.assertIsNotNone(claimed_op)
            assert claimed_op is not None
            self.assertEqual(claimed_op["id"], "op1")

            inbox = InboxStore(conn)
            inbox.enqueue(
                connector_id="con1",
                delivery_id="del-1",
                hints=[{"id": "hint-1", "remoteContainerId": "repo1", "event": "updated"}],
            )
            claimed_hint = inbox.claim_hint("worker-1")
            self.assertIsNotNone(claimed_hint)
            assert claimed_hint is not None
            self.assertEqual(claimed_hint["id"], "hint-1")
            conn.rollback()

    def test_artifacts_step2_perf_indexes(self) -> None:
        scratch = scratch_schema(self, "art_m2", create=False, url=APPLICATION_URL)
        from app.services.schema_ledger import Ledger

        scoped = Ledger(
            name=ARTIFACT_LEDGER.name,
            schema=scratch.name,
            table=ARTIFACT_LEDGER.table,
            steps=ARTIFACT_LEDGER.steps,
            lock=f"test-{scratch.name}",
        )
        applied = scoped.migrate(lambda: connect(url=APPLICATION_URL))
        self.assertIn(2, applied)
        indexes = _schema_indexes(self.admin, scratch.name)
        self.assertIn("idx_catalog_artifacts_state_created", indexes)
        self.assertIn("idx_catalog_artifact_refs_owner", indexes)

    def test_catalog_step24_tolerates_missing_supply_tables_and_drops_search_btrees(self) -> None:
        scratch = scratch_schema(self, "cat_no_supply", url=APPLICATION_URL)
        with scratch.connect() as conn:
            wrapped = CatalogPostgresConnection(conn)
            create_base_schema(wrapped)
            # Base schema creates idx_revisions_search; step 24 must drop it
            # and skip supply_* indexes cleanly when supply tables are absent.
            before_indexes = _schema_indexes(conn, scratch.name)
            self.assertIn("idx_revisions_search", before_indexes)
            catalog_perf_indexes(wrapped)
            conn.commit()

        after_indexes = _schema_indexes(self.admin, scratch.name)
        self.assertNotIn("idx_revisions_search", after_indexes)
        for name in (
            "idx_asset_validation_runs_rev_asset",
            "idx_components_current_rev",
            "idx_components_released_rev",
            "idx_oauth_revoked_tokens_exp",
            "idx_agent_tokens_expires",
        ):
            self.assertIn(name, after_indexes)
        self.assertNotIn("idx_supply_offers_fetched_at", after_indexes)


@unittest.skipUnless(APPLICATION_URL, "PRISM_DATABASE_URL is required for catalog projection tests")
class CatalogProjectionTriggerTests(unittest.TestCase):
    """Run full catalog migrations, search indexes, and concurrent trigger writes in an isolated DB."""

    def setUp(self) -> None:
        self.db_name = unique_name("test_cat_proj")
        base_url = APPLICATION_URL.rsplit("/", 1)[0]
        self.db_url = f"{base_url}/{self.db_name}"
        self.admin = connect(url=APPLICATION_URL, autocommit=True)
        self.admin.execute(f'CREATE DATABASE "{self.db_name}"')
        self.addCleanup(self._drop_db)
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.service = ComponentCatalogPostgresService(
            store_root=Path(self.tmp.name),
            database_url=self.db_url,
        )
        self.service.initialize()

    def _drop_db(self) -> None:
        try:
            self.service.close()
        finally:
            self.admin.execute(f'DROP DATABASE IF EXISTS "{self.db_name}" WITH (FORCE)')
            self.admin.close()

    def test_catalog_indexes_search_trgm_and_large_search_document(self) -> None:
        with connect("catalog", url=self.db_url) as conn:
            indexes = _schema_indexes(conn, "catalog")
            # Hazardous B-trees on unbounded search_document are gone.
            self.assertNotIn("idx_revisions_search", indexes)
            self.assertNotIn("idx_revisions_search_lower", indexes)
            self.assertNotIn("idx_component_heads_search_lower", indexes)
            self.assertNotIn("idx_remote_component_heads_search_lower", indexes)

            # Catalog + supply + trigram indexes exist.
            expected = {
                "idx_asset_validation_runs_rev_asset",
                "idx_components_current_rev",
                "idx_components_released_rev",
                "idx_oauth_revoked_tokens_exp",
                "idx_agent_tokens_expires",
                "idx_supply_offers_fetched_at",
                "idx_supply_dirty_kind_xid",
                "idx_supply_project_rollups_part_ids",
                "idx_supply_part_tiers_reasons",
                "idx_supply_part_insights_outlook_band",
                "idx_supply_samples_daily_day",
                "idx_supply_call_counts_day",
                "idx_revisions_created_by_trgm",
                "idx_remote_heads_name_trgm",
                "idx_supply_parts_mpn_trgm",
                "idx_supply_parts_match_key_trgm",
                "idx_supply_manufacturers_name_trgm",
                "idx_supply_part_numbers_mpn_trgm",
                "idx_supply_listings_sku_trgm",
                "idx_inventory_unmatched_mpn_trgm",
            }
            self.assertTrue(expected.issubset(indexes.keys()), expected - indexes.keys())

            # Version markers bumped.
            markers = {
                row["key"]: row["value"]
                for row in conn.execute("SELECT key, value FROM catalog_meta").fetchall()
            }
            self.assertEqual(markers["postgres_search_version"], POSTGRES_SEARCH_VERSION)
            self.assertEqual(markers["postgres_head_projection_version"], POSTGRES_HEAD_PROJECTION_VERSION)
            self.assertEqual(
                markers["postgres_remote_head_projection_version"],
                POSTGRES_REMOTE_HEAD_PROJECTION_VERSION,
            )

            # A >10KB search_document must insert cleanly without B-tree row-size failure.
            large_doc = "resistor " * 1500
            conn.execute(
                """
                INSERT INTO components (
                    id, slug, identity_kind, normalized_manufacturer, normalized_part_number,
                    is_active, current_revision_id, released_revision_id, created_at, updated_at
                ) VALUES ('cmp-big', 'cmp-big', 'mpn', 'acme', 'BIG-1', 1, '', '', '2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z')
                """
            )
            conn.execute(
                """
                INSERT INTO component_revisions (
                    id, component_id, version, release_status, name, value, description,
                    datasheet_url, manufacturer, mpn, category, search_document, created_at, updated_at
                ) VALUES ('rev-big', 'cmp-big', 1, 'open', 'Big Part', '10k', 'desc', '', 'Acme', 'BIG-1',
                          'Resistors', %s, '2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z')
                """,
                (large_doc,),
            )
            conn.execute("UPDATE components SET current_revision_id = 'rev-big' WHERE id = 'cmp-big'")
            head = conn.execute("SELECT component_id FROM component_heads WHERE component_id = 'cmp-big'").fetchone()
            self.assertIsNotNone(head)
            conn.rollback()

    def test_projection_upsert_delete_and_lock_free_sequence_version(self) -> None:
        # Empty catalog starts at version "0".
        self.assertEqual(self.service.remote_projection_version(), "0")

        with connect("catalog", url=self.db_url) as conn:
            # Draft component inserts component_heads but does NOT bump remote version sequence or touch catalog_meta.
            conn.execute(
                """
                INSERT INTO components (
                    id, slug, identity_kind, normalized_manufacturer, normalized_part_number,
                    is_active, current_revision_id, released_revision_id, created_at, updated_at
                ) VALUES ('cmp-1', 'cmp-1', 'mpn', 'acme', 'MPN-1', 1, '', '', '2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z')
                """
            )
            conn.execute(
                """
                INSERT INTO component_revisions (
                    id, component_id, version, release_status, name, value, description,
                    datasheet_url, manufacturer, mpn, category, search_document, created_at, updated_at
                ) VALUES ('rev-1', 'cmp-1', 1, 'open', 'Part 1', '10k', 'desc', '', 'Acme', 'MPN-1',
                          'Resistors', 'Part 1 MPN-1', '2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z')
                """
            )
            conn.execute("UPDATE components SET current_revision_id = 'rev-1' WHERE id = 'cmp-1'")
            self.assertIsNotNone(
                conn.execute("SELECT 1 FROM component_heads WHERE component_id = 'cmp-1'").fetchone()
            )
            self.assertIsNone(
                conn.execute("SELECT 1 FROM remote_component_heads WHERE component_id = 'cmp-1'").fetchone()
            )
            self.assertEqual(CatalogRemoteHeads.projection_version(conn), "0")

            # Attach symbol+footprint + default rep so release trigger allows release_status='released'.
            conn.execute(
                """
                INSERT INTO assets (id, asset_type, name, canonical_path, target_library, target_name, sha256, size_bytes, content_type, created_at, updated_at)
                VALUES
                    ('sym-1', 'symbol', 'R', '/sym/R', 'Device', 'R', 'aaa', 10, 'text/plain', '2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z'),
                    ('fp-1', 'footprint', 'R_0603', '/fp/R_0603', 'Resistor_SMD', 'R_0603', 'bbb', 10, 'text/plain', '2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z')
                """
            )
            conn.execute(
                """
                INSERT INTO revision_assets (revision_id, asset_type, asset_id, required, created_at, updated_at)
                VALUES
                    ('rev-1', 'symbol', 'sym-1', 1, '2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z'),
                    ('rev-1', 'footprint', 'fp-1', 1, '2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z')
                """
            )
            conn.execute(
                """
                INSERT INTO revision_representations (id, revision_id, label, symbol_asset_id, footprint_asset_id, is_default, created_at, updated_at)
                VALUES ('rep-1', 'rev-1', 'Default', 'sym-1', 'fp-1', 1, '2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z')
                """
            )
            conn.execute("UPDATE component_revisions SET release_status = 'released' WHERE id = 'rev-1'")
            conn.execute("UPDATE components SET released_revision_id = 'rev-1' WHERE id = 'cmp-1'")

            v1 = CatalogRemoteHeads.projection_version(conn)
            self.assertEqual(v1, "1")
            # No row written to catalog_meta for remote_component_heads_version.
            meta_row = conn.execute(
                "SELECT value FROM catalog_meta WHERE key = 'remote_component_heads_version'"
            ).fetchone()
            self.assertIsNone(meta_row)

            # No-op refresh does not bump sequence version.
            conn.execute("SELECT catalog.prism_refresh_remote_component_head('cmp-1')")
            self.assertEqual(CatalogRemoteHeads.projection_version(conn), v1)

            # Updating a projected column updates in place and advances the sequence.
            conn.execute("UPDATE component_revisions SET description = 'updated desc' WHERE id = 'rev-1'")
            v2 = CatalogRemoteHeads.projection_version(conn)
            self.assertGreater(int(v2), int(v1))
            remote_row = conn.execute(
                "SELECT description FROM remote_component_heads WHERE component_id = 'cmp-1'"
            ).fetchone()
            self.assertEqual(remote_row["description"], "updated desc")

            # Deactivating removes from remote_component_heads and advances sequence.
            conn.execute("UPDATE components SET is_active = 0 WHERE id = 'cmp-1'")
            self.assertIsNone(
                conn.execute("SELECT 1 FROM remote_component_heads WHERE component_id = 'cmp-1'").fetchone()
            )
            v3 = CatalogRemoteHeads.projection_version(conn)
            self.assertGreater(int(v3), int(v2))
            conn.commit()

    def test_concurrent_catalog_writes_do_not_block_on_catalog_meta(self) -> None:
        # Hold a share/update lock on catalog_meta? Better: run 8 parallel writers
        # inserting & releasing components simultaneously and confirm all commit
        # cleanly with consistent projections and monotonically bumped sequence.
        with connect("catalog", url=self.db_url) as setup_conn:
            setup_conn.execute(
                """
                INSERT INTO assets (id, asset_type, name, canonical_path, target_library, target_name, sha256, size_bytes, content_type, created_at, updated_at)
                VALUES
                    ('sym-shared', 'symbol', 'R', '/sym/R', 'Device', 'R', 'aaa', 10, 'text/plain', '2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z'),
                    ('fp-shared', 'footprint', 'R_0603', '/fp/R_0603', 'Resistor_SMD', 'R_0603', 'bbb', 10, 'text/plain', '2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z')
                """
            )
            setup_conn.commit()

        def write_batch(worker_id: int) -> int:
            with connect("catalog", url=self.db_url) as conn:
                for i in range(10):
                    cid = f"cmp-c{worker_id}-{i}"
                    rid = f"rev-c{worker_id}-{i}"
                    conn.execute(
                        """
                        INSERT INTO components (
                            id, slug, identity_kind, normalized_manufacturer, normalized_part_number,
                            is_active, current_revision_id, released_revision_id, created_at, updated_at
                        ) VALUES (%s, %s, 'mpn', 'acme', %s, 1, '', '', '2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z')
                        """,
                        (cid, cid, f"MPN-{worker_id}-{i}"),
                    )
                    conn.execute(
                        """
                        INSERT INTO component_revisions (
                            id, component_id, version, release_status, name, value, description,
                            datasheet_url, manufacturer, mpn, category, search_document, created_at, updated_at
                        ) VALUES (%s, %s, 1, 'open', %s, '10k', 'desc', '', 'Acme', %s, 'Resistors', %s,
                                  '2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z')
                        """,
                        (rid, cid, f"Part {cid}", f"MPN-{worker_id}-{i}", f"Part {cid}"),
                    )
                    conn.execute(
                        """
                        INSERT INTO revision_assets (revision_id, asset_type, asset_id, required, created_at, updated_at)
                        VALUES
                            (%s, 'symbol', 'sym-shared', 1, '2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z'),
                            (%s, 'footprint', 'fp-shared', 1, '2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z')
                        """,
                        (rid, rid),
                    )
                    conn.execute(
                        """
                        INSERT INTO revision_representations (id, revision_id, label, symbol_asset_id, footprint_asset_id, is_default, created_at, updated_at)
                        VALUES (%s, %s, 'Default', 'sym-shared', 'fp-shared', 1, '2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z')
                        """,
                        (f"rep-{cid}", rid),
                    )
                    conn.execute("UPDATE component_revisions SET release_status = 'released' WHERE id = %s", (rid,))
                    conn.execute(
                        "UPDATE components SET current_revision_id = %s, released_revision_id = %s WHERE id = %s",
                        (rid, rid, cid),
                    )
                    conn.commit()
            return 10

        with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
            counts = list(pool.map(write_batch, range(8)))
        self.assertEqual(sum(counts), 80)

        with connect("catalog", url=self.db_url) as conn:
            self.assertEqual(conn.execute("SELECT COUNT(*) AS n FROM component_heads").fetchone()["n"], 80)
            self.assertEqual(conn.execute("SELECT COUNT(*) AS n FROM remote_component_heads").fetchone()["n"], 80)
            self.assertGreaterEqual(int(CatalogRemoteHeads.projection_version(conn)), 80)

    def test_search_indexes_graceful_fallback_without_pg_trgm(self) -> None:
        # Simulate an environment where CREATE EXTENSION pg_trgm raises an error;
        # ensure_postgres_search_indexes must fall back cleanly without creating
        # an unbounded B-tree on lower(search_document).
        with connect("catalog", url=self.db_url) as conn:
            conn.execute("DELETE FROM catalog_meta WHERE key = 'postgres_search_version'")
            conn.commit()

        real_runtime = PostgresCatalogRuntime(database_url=self.db_url)

        class _FailingTrgmConn:
            def __init__(self, inner: CatalogPostgresConnection) -> None:
                self._inner = inner

            def execute(self, sql: str, params: Any = None) -> Any:
                if "CREATE EXTENSION" in sql and "pg_trgm" in sql:
                    raise RuntimeError("permission denied to create extension pg_trgm")
                return self._inner.execute(sql, params)

            def commit(self) -> None:
                self._inner.commit()

            def rollback(self) -> None:
                self._inner.rollback()

        class _FailingTrgmRuntime:
            @contextmanager
            def connect(self) -> Iterator[Any]:
                with real_runtime.connect() as inner:
                    yield _FailingTrgmConn(inner)

        ensure_postgres_search_indexes(_FailingTrgmRuntime())  # type: ignore[arg-type]

        with connect("catalog", url=self.db_url) as conn:
            indexes = _schema_indexes(conn, "catalog")
            self.assertNotIn("idx_revisions_search_lower", indexes)
            self.assertIn("idx_revisions_mpn_lower", indexes)
            self.assertIn("idx_revisions_created_by_lower", indexes)
            self.assertIn("idx_remote_heads_name_lower", indexes)


if __name__ == "__main__":
    unittest.main()
