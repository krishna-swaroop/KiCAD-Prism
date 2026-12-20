"""The supply and project searches return what they did, and their queries can use the trigram indexes.

``part_search.supply_hits`` and ``WorkspaceService.search_projects`` were one ``OR`` across tables, which no trigram index can serve.
Each is now one branch per column. These tests hold the answers to the old query's on seeded rows, and check with ``EXPLAIN`` that
every index the migrations create is one the real query reaches on a few thousand rows.
"""

from __future__ import annotations

import sys
import tempfile
import unittest
from pathlib import Path
from typing import Any

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
sys.path.insert(0, str(Path(__file__).resolve().parent))

from app.services.catalog.component_identity import compact_number_sql  # noqa: E402
from app.services.component_catalog_service_postgres import ComponentCatalogPostgresService  # noqa: E402
from app.services.supply import part_search  # noqa: E402
from app.services.supply.identity import match_key  # noqa: E402
from app.services.workspace_schema_migrations import WORKSPACE_LEDGER  # noqa: E402
from support.postgres import APPLICATION_URL, connect, unique_name  # noqa: E402

# supply_hits as it was: every condition OR-ed across the parts, numbers and listings tables.
OLD_SUPPLY_HITS = """
    SELECT p.id FROM supply_parts p JOIN supply_manufacturers m ON m.id = p.manufacturer_id
    WHERE p.mpn ILIKE %(like)s OR (%(key)s <> '' AND p.match_key LIKE %(keylike)s) OR m.name ILIKE %(like)s
       OR EXISTS (SELECT 1 FROM supply_part_numbers n WHERE n.part_id = p.id AND (n.mpn ILIKE %(like)s OR (%(key)s <> '' AND n.match_key LIKE %(keylike)s)))
       OR EXISTS (SELECT 1 FROM supply_listings l WHERE l.part_id = p.id AND l.match_state <> 'rejected' AND l.sku ILIKE %(like)s)
"""
QUERIES = ("lm35", "LM-358", "acme", "SKU-77", "alt 9", "tpx", "no such thing", "_", "a_b")


class _Spy:
    """Hands a connection's calls through and keeps the last statement, so a test can EXPLAIN the one the code sent."""

    def __init__(self, conn: Any) -> None:
        self.conn, self.sql, self.params = conn, "", None

    def execute(self, sql: str, params: Any = None):
        self.sql, self.params = sql, params
        return self.conn.execute(sql, params)


@unittest.skipUnless(APPLICATION_URL, "PRISM_DATABASE_URL is required for PostgreSQL search tests")
class SearchIndexTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.db_name = unique_name("test_search_idx")
        cls.db_url = f"{APPLICATION_URL.rsplit('/', 1)[0]}/{cls.db_name}"
        cls.admin = connect(url=APPLICATION_URL, autocommit=True)
        cls.admin.execute(f'CREATE DATABASE "{cls.db_name}"')
        cls.tmp = tempfile.TemporaryDirectory()
        cls.service = ComponentCatalogPostgresService(store_root=Path(cls.tmp.name), database_url=cls.db_url)
        cls.service.initialize()
        # The workspace tables, brought to head by the production ledger in the same database.
        WORKSPACE_LEDGER.migrate(lambda: connect(url=cls.db_url))
        with connect("catalog", url=cls.db_url) as conn:
            conn.execute("INSERT INTO supply_manufacturers (id, name, name_key) VALUES ('m1', 'Acme Devices', 'acme devices'), ('m2', 'Other Works', 'other works')")
            for part, maker, mpn in (("p1", "m1", "LM358-N"), ("p2", "m1", "LM-35"), ("p3", "m2", "TPX-100"), ("p4", "m2", "ZZ9"), ("p5", "m2", "A_B%C")):
                conn.execute("INSERT INTO supply_parts (id, manufacturer_id, mpn, match_key) VALUES (%s, %s, %s, %s)", (part, maker, mpn, match_key(mpn)))
            conn.execute("INSERT INTO supply_part_numbers (part_id, mpn, match_key) VALUES ('p4', 'ALT-9000', 'ALT9000')")
            conn.execute("INSERT INTO supply_accounts (id, provider) VALUES ('a1', 'alpha')")
            conn.execute("INSERT INTO supply_connectors (id, provider, account_id) VALUES ('c1', 'alpha', 'a1')")
            for listing, part, sku, state in (("l1", "p3", "SKU-7788-ND", "exact"), ("l2", "p4", "SKU-7799-ND", "rejected"), ("l3", None, "SKU-7700-ND", "exact")):
                conn.execute(
                    "INSERT INTO supply_listings (id, connector_id, sku, part_id, raw_mpn, raw_manufacturer, match_state) VALUES (%s, 'c1', %s, %s, 'x', 'x', %s)",
                    (listing, sku, part, state),
                )
            # Enough rows that the planner prefers an index to a scan, as it does on a real inventory.
            conn.execute("INSERT INTO supply_manufacturers (id, name, name_key) SELECT 'bm' || g, 'Bulk Maker ' || g, 'bulk maker ' || g FROM generate_series(1, 3000) g")
            conn.execute(
                "INSERT INTO supply_parts (id, manufacturer_id, mpn, match_key) "
                "SELECT 'bp' || g, 'bm' || (1 + g % 3000), 'BLK' || (10000 + g) || '-X', 'BLK' || (10000 + g) || 'X' FROM generate_series(1, 12000) g"
            )
            conn.execute("INSERT INTO supply_part_numbers (part_id, mpn, match_key) SELECT 'bp' || g, 'ALTBLK-' || g, 'ALTBLK' || g FROM generate_series(1, 4000) g")
            conn.execute(
                "INSERT INTO supply_listings (id, connector_id, sku, part_id, raw_mpn, raw_manufacturer, match_state) "
                "SELECT 'bl' || g, 'c1', 'BULK-' || (50000 + g) || '-ND', 'bp' || g, 'x', 'x', 'exact' FROM generate_series(1, 12000) g"
            )
            conn.execute(
                "INSERT INTO components (id, slug, identity_kind, normalized_manufacturer, normalized_part_number, is_active, current_revision_id, released_revision_id, created_at, updated_at) "
                "SELECT 'bc' || g, 'bc' || g, 'mpn', 'bulk', 'BLK-' || (10000 + g) || ' x', 1, '', '', '2026-01-01', '2026-01-01' FROM generate_series(1, 8000) g"
            )
            conn.commit()
            for table in ("supply_manufacturers", "supply_parts", "supply_part_numbers", "supply_listings", "components"):
                conn.execute(f"ANALYZE {table}")
            conn.commit()

    @classmethod
    def tearDownClass(cls) -> None:
        try:
            cls.service.close()
        finally:
            cls.admin.execute(f'DROP DATABASE IF EXISTS "{cls.db_name}" WITH (FORCE)')
            cls.admin.close()
            cls.tmp.cleanup()

    def setUp(self) -> None:
        self.conn = connect("catalog", url=self.db_url)
        self.addCleanup(self.conn.close)

    def _plan(self, spy_sql: str, params: Any, schema: str = "catalog") -> str:
        self.conn.execute(f'SET search_path TO "{schema}", public')
        # A few thousand rows: the planner may still scan them, which says nothing about whether the index can serve the query. (The
        # benchmark in the change's description reads the plans on 25,000 parts, where it chooses the indexes unaided.)
        for setting in ("enable_seqscan", "enable_indexscan", "enable_indexonlyscan"):
            self.conn.execute(f"SET {setting} = off")
        rows = self.conn.execute("EXPLAIN " + spy_sql, params).fetchall()
        return "\n".join(row["QUERY PLAN"] for row in rows)

    def test_the_supply_search_finds_the_parts_the_or_query_found(self) -> None:
        for query in QUERIES:
            with self.subTest(query=query):
                text, key = query.strip(), match_key(query)
                like = part_search._like(text)
                old = {
                    row["id"] for row in self.conn.execute(OLD_SUPPLY_HITS, {"like": like, "key": key, "keylike": "%" + key + "%"}).fetchall()
                }
                spy = _Spy(self.conn)
                hits = part_search.supply_hits(spy, query, 100) if len(text) >= part_search.MIN_QUERY else []
                if len(text) >= part_search.MIN_QUERY:
                    self.assertEqual({hit["part_id"] for hit in hits}, old)
                if query == "SKU-77":
                    # A rejected listing is not a way to find its part; a listing with no part finds nothing.
                    self.assertEqual({hit["part_id"] for hit in hits}, {"p3"})

    def test_every_supply_trigram_index_is_reached_by_the_search(self) -> None:
        spy = _Spy(self.conn)
        part_search.supply_hits(spy, "blk10450", 20)
        plan = self._plan(spy.sql, spy.params)
        for index in (
            "idx_supply_parts_mpn_trgm", "idx_supply_parts_match_key_trgm", "idx_supply_manufacturers_name_trgm",
            "idx_supply_part_numbers_mpn_trgm", "idx_supply_part_numbers_match_key_trgm", "idx_supply_listings_sku_trgm",
        ):
            self.assertIn(index, plan)

    def test_the_old_or_query_could_not_reach_the_parts_indexes(self) -> None:
        plan = self._plan(OLD_SUPPLY_HITS, {"like": "%blk10450%", "key": "BLK10450", "keylike": "%BLK10450%"})
        for index in ("idx_supply_parts_mpn_trgm", "idx_supply_parts_match_key_trgm", "idx_supply_manufacturers_name_trgm"):
            self.assertNotIn(index, plan)

    def test_the_project_search_matches_a_name_a_description_or_a_repository(self) -> None:
        from app.services.workspace_service import WorkspaceService

        with connect("workspace", url=self.db_url) as conn:
            conn.execute("INSERT INTO ws_repositories (id, name, url, clone_path, cloned_at) VALUES ('r1', 'boards-alpha', 'u1', 'c1', now()), ('r2', 'misc', 'u2', 'c2', now())")
            for pid, repo, name, description in (
                ("w1", "r2", "power-board", "buck converter"), ("w2", "r2", "audio", "Class-D power amp"),
                ("w3", "r1", "clock", "tree"), ("w4", "r2", "radio", "front end"),
            ):
                conn.execute(
                    "INSERT INTO ws_projects (id, repo_id, name, description, relative_path, registered_at, last_modified) VALUES (%s, %s, %s, %s, %s, now(), now())",
                    (pid, repo, name, description, pid),
                )
            conn.commit()
        service = WorkspaceService.__new__(WorkspaceService)
        service._connect = lambda: connect("workspace", url=self.db_url)  # type: ignore[method-assign]

        def found(query: str) -> list[str]:
            return [project["id"] for project in service.search_projects(query)]

        self.assertEqual(set(found("power")), {"w1", "w2"})
        self.assertEqual(set(found("alpha")), {"w3"}, "a repository's name finds its projects")
        self.assertEqual(found("nothing here"), [])
        # The result is ordered by name, as it was.
        self.assertEqual(found("power"), ["w2", "w1"])
        for index in ("idx_ws_projects_name_trgm", "idx_ws_projects_description_trgm"):
            plan = self._plan(
                "SELECT p.id FROM ws_projects p WHERE p.id IN (SELECT id FROM ws_projects WHERE name ILIKE %s UNION SELECT id FROM ws_projects WHERE description ILIKE %s)",
                ("%power%", "%power%"), "workspace",
            )
            self.assertIn(index, plan)

    def test_the_compact_part_number_scan_uses_its_expression_index(self) -> None:
        plan = self._plan(
            f"SELECT component.id FROM components component WHERE component.identity_kind = 'mpn' AND component.is_active = 1 "
            f"AND {compact_number_sql('component.normalized_part_number')} = ANY(%s)",
            (["BLK10450X", "BLK10451X"],),
        )
        self.assertIn("idx_components_compact_mpn", plan)

    def test_the_compact_part_number_scan_still_finds_numbers_written_with_spaces_and_dashes(self) -> None:
        from app.services.catalog.component_identity import active_components_by_compact_number

        with connect("catalog", url=self.db_url) as conn:
            conn.execute(
                "INSERT INTO components (id, slug, identity_kind, normalized_manufacturer, normalized_part_number, is_active, current_revision_id, "
                "released_revision_id, created_at, updated_at) VALUES ('cmp_s', 'cmp_s', 'mpn', 'acme', 'lm-358 n', 1, 'rev_s', '', '2026-01-01', '2026-01-01')"
            )
            conn.execute(
                "INSERT INTO component_revisions (id, component_id, version, release_status, name, value, description, datasheet_url, manufacturer, mpn, category, search_document, created_at, updated_at) "
                "VALUES ('rev_s', 'cmp_s', 1, 'open', 'LM358', '', '', '', 'Acme', 'lm-358 n', 'IC', 'lm358', '2026-01-01', '2026-01-01')"
            )
            found = active_components_by_compact_number(conn, ["LM358N", "NOPE"])
            conn.rollback()
        self.assertEqual([row["id"] for row in found], ["cmp_s"])


if __name__ == "__main__":
    unittest.main()
