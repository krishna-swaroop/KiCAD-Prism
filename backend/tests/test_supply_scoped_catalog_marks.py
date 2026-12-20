"""A catalog write marks the project rollups it can change, not all of them (``supply.schema.scoped_marks``).

Each write path to ``components``, ``component_parts`` and ``inventory_levels`` is run against kept rollups of three projects, and the
test says which of them the write made stale. Runs on a full catalog database brought to head by the production ledgers.
"""

from __future__ import annotations

import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
sys.path.insert(0, str(Path(__file__).resolve().parent))

from app.services.catalog_schema_migrations import CATALOG_LEDGER, _supply_scoped_catalog_marks  # noqa: E402
from app.services.component_catalog_service_postgres import ComponentCatalogPostgresService  # noqa: E402
from app.services.supply import freshness, project_supply  # noqa: E402
from support.postgres import APPLICATION_URL, connect, unique_name  # noqa: E402

LATER = "2026-06-01T00:00:00Z"
ALL = {"proj_prism", "proj_number", "proj_part", "proj_other"}


@unittest.skipUnless(APPLICATION_URL, "PRISM_DATABASE_URL is required for PostgreSQL supply tests")
class ScopedCatalogMarkTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.db_name = unique_name("test_scoped_marks")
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

    def setUp(self) -> None:
        self.conn = connect("catalog", url=self.db_url)
        self.addCleanup(self.conn.close)
        c = self.conn
        for table in ("supply_dirty", "supply_project_rollups", "supply_bom_usage", "supply_bom_usage_projects", "inventory_levels", "component_parts"):
            c.execute(f"DELETE FROM {table}")
        c.execute("DELETE FROM supply_parts")
        c.execute("DELETE FROM supply_manufacturers")
        c.execute("INSERT INTO supply_manufacturers (id, name, name_key) VALUES ('m1', 'Maker', 'maker')")
        for part, mpn in (("pa", "ABC-100"), ("pb", "ABC-100-ALT"), ("pc", "ZZZ9"), ("pd", "QQQ7")):
            c.execute("INSERT INTO supply_parts (id, manufacturer_id, mpn, match_key) VALUES (%s, 'm1', %s, %s)", (part, mpn, mpn.replace("-", "")))
        # cmp_a is ABC-100 (main part pa); cmp_z is another component with stock, which no project's line names.
        # Components are never deleted (the catalog refuses it), so these two are made once and put back as they were.
        for component, mpn in (("cmp_a", "ABC-100"), ("cmp_z", "NOBOARD-1")):
            if c.execute("SELECT 1 FROM components WHERE id = %s", (component,)).fetchone():
                c.execute(
                    "UPDATE components SET normalized_part_number = %s, is_active = 1, current_revision_id = '', released_revision_id = '' WHERE id = %s",
                    (mpn, component),
                )
            else:
                self._component(component, mpn)
        c.execute("INSERT INTO component_parts (component_id, part_id, role, created_by) VALUES ('cmp_a', 'pa', 'main', 'seed')")
        c.execute("INSERT INTO inventory_levels (source, component_id, location_key, fetched_at, updated_at, quantity) VALUES ('csv', 'cmp_z', 'shelf', 'x', 'x', 5)")
        # proj_prism places cmp_a by Prism ID (a different number on its line); proj_number has the number only; proj_part has the
        # main part of cmp_a with no Prism ID and another number; proj_other has nothing in common with the written components.
        self._project("proj_prism", [("L1", "Other", "OTHER-1", "cmp_a")])
        self._project("proj_number", [("L1", "Maker", "abc 100", "")])
        self._project("proj_part", [("L1", "Maker", "ZZZ9", "")], parts=["pa"])
        self._project("proj_other", [("L1", "Maker", "QQQ7", "")], parts=["pd"])
        c.execute("DELETE FROM supply_dirty")
        c.commit()
        self._keep_all()
        self.assertEqual(self._stale(), set(), "freshly kept rollups are fresh")

    # -- fixtures --------------------------------------------------------------

    def _component(self, component_id: str, mpn: str) -> None:
        self.conn.execute(
            "INSERT INTO components (id, slug, identity_kind, normalized_manufacturer, normalized_part_number, is_active, current_revision_id, "
            "released_revision_id, created_at, updated_at) VALUES (%s, %s, 'mpn', 'maker', %s, 1, '', '', '2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z')",
            (component_id, component_id, mpn),
        )

    def _project(self, project_id: str, lines: list[tuple[str, str, str, str]], parts: list[str] | None = None) -> None:
        c = self.conn
        c.execute(
            "INSERT INTO supply_bom_usage_projects (project_id, project_name, revision_key, line_count, updated_at) VALUES (%s, %s, 'r', %s, now())",
            (project_id, project_id, len(lines)),
        )
        for key, maker, mpn, prism_id in lines:
            c.execute(
                "INSERT INTO supply_bom_usage (project_id, line_key, manufacturer, mpn, alias_key, match_key, quantity, prism_id) "
                "VALUES (%s, %s, %s, %s, %s, upper(regexp_replace(%s, '[ -]', '', 'g')), 1, %s)",
                (project_id, key, maker, mpn, maker.lower(), mpn, prism_id),
            )
        self.parts_of = getattr(self, "parts_of", {})
        self.parts_of[project_id] = parts or []

    def _keep_all(self) -> None:
        """Keep a rollup per project, worked out now, listing the parts its lines resolved to."""
        for project_id, parts in self.parts_of.items():
            seen, snap = freshness.seen(self.conn)
            self.conn.execute("DELETE FROM supply_project_rollups WHERE project_id = %s", (project_id,))
            self.conn.execute(
                "INSERT INTO supply_project_rollups (project_id, variant, data, part_ids, seen, snap, own) VALUES (%s, '', '{\"rollup\": null}', %s, %s, %s, 0)",
                (project_id, parts, seen, snap),
            )
            self.conn.commit()

    def _stale(self, *, direct: bool = False) -> set[str]:
        kinds = ("rollup",) if direct else None
        keys = "ARRAY[r.project_id]" if direct else "(ARRAY[r.project_id] || r.part_ids)"
        sql = freshness.stale_sql("rollup", keys, "r", include_wildcard=not direct, kinds=kinds)
        rows = self.conn.execute(f"SELECT r.project_id FROM supply_project_rollups r WHERE {sql}").fetchall()
        self.conn.rollback()
        return {row["project_id"] for row in rows}

    def _write(self, sql: str, params: tuple = ()) -> None:
        self.conn.execute(sql, params)
        self.conn.commit()

    def _marks(self) -> list[tuple[str, str]]:
        rows = self.conn.execute("SELECT kind, key FROM supply_dirty ORDER BY kind, key").fetchall()
        self.conn.rollback()
        return [(row["kind"], row["key"]) for row in rows]

    # -- components ------------------------------------------------------------

    def test_a_component_update_marks_the_projects_that_place_it_and_the_ones_with_its_number(self) -> None:
        self._write("UPDATE components SET current_revision_id = 'rev-2' WHERE id = 'cmp_a'")
        self.assertEqual(self._stale(), {"proj_prism", "proj_number", "proj_part"})
        self.assertNotIn(("rollup", "*"), self._marks())

    def test_a_component_update_that_changes_only_updated_at_marks_nothing(self) -> None:
        self._write("UPDATE components SET updated_at = %s WHERE id = 'cmp_a'", (LATER,))
        self.assertEqual(self._stale(), set())
        self.assertEqual(self._marks(), [])

    def test_a_retired_component_marks_the_projects_that_had_it(self) -> None:
        self._write("UPDATE components SET is_active = 0 WHERE id = 'cmp_a'")
        self.assertEqual(self._stale(), {"proj_prism", "proj_number", "proj_part"})

    def test_a_new_component_marks_the_projects_whose_lines_it_now_has_in_the_library(self) -> None:
        self._component(unique_name("cmp_n"), "qqq-7")
        self.conn.commit()
        self.assertEqual(self._stale(), {"proj_other"})

    def test_a_component_of_a_number_no_line_has_marks_no_rollup(self) -> None:
        self._write("UPDATE components SET current_revision_id = 'rev-9' WHERE id = 'cmp_z'")
        self.assertEqual(self._stale(), set())

    def test_changing_a_components_number_marks_the_projects_of_the_old_and_the_new_number(self) -> None:
        self._write("UPDATE components SET normalized_part_number = 'QQQ-7' WHERE id = 'cmp_a'")
        self.assertEqual(self._stale(), {"proj_prism", "proj_number", "proj_part", "proj_other"})

    # -- component_parts -------------------------------------------------------

    def test_a_new_alternate_marks_the_components_projects_and_the_projects_with_its_main_part(self) -> None:
        self._write("INSERT INTO component_parts (component_id, part_id, role, created_by) VALUES ('cmp_a', 'pb', 'alternate', 'seed')")
        # proj_part has the main part (pa) of cmp_a but not by Prism ID: the alternate widens what its line can be built with.
        self.assertEqual(self._stale(), {"proj_prism", "proj_number", "proj_part"} - {"proj_part"} | {"proj_part"})
        self.assertNotIn("proj_other", self._stale())

    def test_an_alternate_approval_marks_what_a_new_one_does(self) -> None:
        self._write("INSERT INTO component_parts (component_id, part_id, role, approval, created_by) VALUES ('cmp_a', 'pb', 'alternate', 'pending', 'seed')")
        self._keep_all()
        self._write("UPDATE component_parts SET approval = 'approved' WHERE component_id = 'cmp_a' AND part_id = 'pb'")
        self.assertEqual(self._stale(), {"proj_prism", "proj_number", "proj_part"})

    def test_who_decided_an_alternate_changes_no_rollup(self) -> None:
        self._write("INSERT INTO component_parts (component_id, part_id, role, approval, created_by) VALUES ('cmp_a', 'pb', 'alternate', 'pending', 'seed')")
        self._keep_all()
        self._write("UPDATE component_parts SET decided_by = 'qa', reviewed_against = 'pa' WHERE component_id = 'cmp_a' AND part_id = 'pb'")
        self.assertEqual(self._stale(), set())

    def test_removing_an_alternate_marks_the_projects_that_could_build_with_it(self) -> None:
        self._write("INSERT INTO component_parts (component_id, part_id, role, created_by) VALUES ('cmp_a', 'pb', 'alternate', 'seed')")
        self._keep_all()
        self._write("DELETE FROM component_parts WHERE component_id = 'cmp_a' AND part_id = 'pb'")
        self.assertEqual(self._stale(), {"proj_prism", "proj_number", "proj_part"})

    def test_an_alternate_of_a_component_no_project_uses_marks_nothing(self) -> None:
        self._write("INSERT INTO component_parts (component_id, part_id, role, created_by) VALUES ('cmp_z', 'pc', 'alternate', 'seed')")
        # pc is only a part some rollup could list; proj_part lists pa, not pc, and has no line naming cmp_z.
        self.assertEqual(self._stale(), set())

    def test_changing_the_part_of_a_component_part_row_marks_the_projects_of_the_old_and_the_new_part(self) -> None:
        self._write("UPDATE component_parts SET part_id = 'pd' WHERE component_id = 'cmp_a' AND part_id = 'pa'")
        # proj_part lists the old part (pa), proj_other the new one (pd); the first two place cmp_a itself.
        self.assertEqual(self._stale(), {"proj_prism", "proj_number", "proj_part", "proj_other"})

    def test_moving_a_component_part_row_to_another_component_marks_both_components_projects(self) -> None:
        self._write("INSERT INTO component_parts (component_id, part_id, role, created_by) VALUES ('cmp_z', 'pd', 'alternate', 'seed')")
        self._keep_all()
        self._write("UPDATE component_parts SET component_id = 'cmp_a' WHERE component_id = 'cmp_z' AND part_id = 'pd'")
        self.assertEqual(self._stale(), {"proj_prism", "proj_number", "proj_part", "proj_other"})

    def test_a_part_a_rollup_lists_that_gains_a_component_is_marked(self) -> None:
        self._write("INSERT INTO component_parts (component_id, part_id, role, created_by) VALUES ('cmp_z', 'pd', 'alternate', 'seed')")
        self.assertEqual(self._stale(), {"proj_other"})

    # -- inventory_levels ------------------------------------------------------

    def test_a_stock_row_for_a_component_marks_the_projects_that_place_it(self) -> None:
        self._write("INSERT INTO inventory_levels (source, component_id, location_key, fetched_at, updated_at, quantity) VALUES ('csv', 'cmp_a', 'shelf', 'x', 'x', 3)")
        self.assertEqual(self._stale(), {"proj_prism", "proj_number", "proj_part"})
        self.assertNotIn(("rollup", "*"), self._marks())

    def test_a_stock_change_marks_the_projects_that_use_the_component(self) -> None:
        self._write("INSERT INTO inventory_levels (source, component_id, location_key, fetched_at, updated_at, quantity) VALUES ('csv', 'cmp_a', 'shelf', 'x', 'x', 3)")
        self._keep_all()
        self._write("UPDATE inventory_levels SET quantity = 9 WHERE component_id = 'cmp_a'")
        self.assertEqual(self._stale(), {"proj_prism", "proj_number", "proj_part"})

    def test_a_stock_read_that_changes_only_when_it_was_fetched_marks_nothing(self) -> None:
        self._write("INSERT INTO inventory_levels (source, component_id, location_key, fetched_at, updated_at, quantity) VALUES ('csv', 'cmp_a', 'shelf', 'x', 'x', 3)")
        self._keep_all()
        self._write("UPDATE inventory_levels SET fetched_at = 'y', updated_at = 'y', fetch_status = 'stale' WHERE component_id = 'cmp_a'")
        self.assertEqual(self._stale(), set())

    def test_moving_a_stock_row_to_another_component_marks_the_projects_of_both(self) -> None:
        self._write("INSERT INTO component_parts (component_id, part_id, role, created_by) VALUES ('cmp_z', 'pd', 'alternate', 'seed')")
        self._keep_all()
        self._write("UPDATE inventory_levels SET component_id = 'cmp_a' WHERE component_id = 'cmp_z'")
        # The row now counts for cmp_a (its projects) and no longer for cmp_z (proj_other lists a part of cmp_z).
        self.assertEqual(self._stale(), {"proj_prism", "proj_number", "proj_part", "proj_other"})

    def test_stock_of_a_component_no_project_uses_marks_nothing(self) -> None:
        self._write("UPDATE inventory_levels SET quantity = 6 WHERE component_id = 'cmp_z'")
        self.assertEqual(self._stale(), set())

    def test_removing_stock_marks_the_projects_that_use_the_component(self) -> None:
        self._write("INSERT INTO inventory_levels (source, component_id, location_key, fetched_at, updated_at, quantity) VALUES ('csv', 'cmp_a', 'shelf', 'x', 'x', 3)")
        self._keep_all()
        self._write("DELETE FROM inventory_levels WHERE component_id = 'cmp_a'")
        self.assertEqual(self._stale(), {"proj_prism", "proj_number", "proj_part"})

    def test_the_first_stock_row_makes_every_rollup_stale_because_stores_become_connected(self) -> None:
        self._write("DELETE FROM inventory_levels")
        self._keep_all()
        self._write("INSERT INTO inventory_levels (source, component_id, location_key, fetched_at, updated_at, quantity) VALUES ('csv', 'cmp_z', 'shelf', 'x', 'x', 1)")
        self.assertEqual(self._stale(), ALL)

    def test_the_last_stock_row_going_makes_every_rollup_stale(self) -> None:
        self._write("DELETE FROM inventory_levels")
        self.assertEqual(self._stale(), ALL)

    def test_a_bulk_stock_write_marks_each_project_once(self) -> None:
        self._write(
            "INSERT INTO inventory_levels (source, component_id, location_key, fetched_at, updated_at, quantity) "
            "SELECT 'bulk', 'cmp_a', 'loc' || g, 'x', 'x', g FROM generate_series(1, 200) g"
        )
        marks = self._marks()
        self.assertEqual(len(marks), len(set(marks)))
        self.assertEqual(self._stale(), {"proj_prism", "proj_number", "proj_part"})

    # -- truncate, kinds, retention --------------------------------------------

    def test_truncating_a_catalog_table_makes_every_rollup_stale(self) -> None:
        self._write("TRUNCATE component_parts")
        self.assertEqual(self._stale(), ALL)

    def test_a_catalog_mark_does_not_stop_a_stale_rollup_being_served_while_it_is_worked_out_again(self) -> None:
        self._write("UPDATE components SET current_revision_id = 'rev-2' WHERE id = 'cmp_a'")
        entries = project_supply._kept_rollup_entries(self.conn, [("proj_prism", ""), ("proj_other", "")])
        self.assertFalse(entries[("proj_prism", "")]["fresh"])
        self.assertFalse(entries[("proj_prism", "")]["direct_stale"], "stale-while-revalidate still serves it")
        self.assertTrue(entries[("proj_other", "")]["fresh"])
        self.assertEqual(self._stale(direct=True), set())

    def test_a_rollup_mark_on_the_project_itself_is_still_a_direct_mark(self) -> None:
        freshness.mark(self.conn, "rollup", ["proj_other"])
        self.conn.commit()
        self.assertEqual(self._stale(direct=True), {"proj_other"})

    def test_marks_no_rollup_can_still_depend_on_are_trimmed(self) -> None:
        self._write("UPDATE components SET current_revision_id = 'rev-2' WHERE id = 'cmp_a'")
        self.assertGreater(len(self._marks()), 0)
        # A rollup worked out after the write has seen it: nothing depends on the marks any more.
        self._keep_all()
        # Another worker's open transaction can hold the kept rollups' snapshot (and the oldest-running mark) behind these marks:
        # place both past them, so the test does not depend on what else is running.
        self.conn.execute("UPDATE supply_project_rollups SET snap = 9223372036854775806")
        self.conn.commit()
        with mock.patch.object(freshness, "RUNNING_SQL", "9223372036854775807"):
            removed = freshness.trim(self.conn)
        self.conn.commit()
        self.assertGreater(removed, 0)
        self.assertEqual(self._marks(), [])

    def test_marks_a_kept_rollup_may_still_depend_on_are_kept_by_trim(self) -> None:
        self._write("UPDATE components SET current_revision_id = 'rev-2' WHERE id = 'cmp_a'")
        before = self._marks()
        with mock.patch.object(freshness, "RUNNING_SQL", "9223372036854775807"):
            freshness.trim(self.conn)
        self.conn.commit()
        self.assertEqual(self._marks(), before)

    # -- the ledger step -------------------------------------------------------

    def test_the_step_is_recorded_and_running_it_again_changes_nothing(self) -> None:
        names = {step.name for step in CATALOG_LEDGER.steps}
        self.assertIn("supply_scoped_catalog_marks", names)
        self.assertEqual(CATALOG_LEDGER.pending(self.conn), [])
        _supply_scoped_catalog_marks(self.conn)
        triggers = {
            row["tgname"] for row in self.conn.execute("SELECT tgname FROM pg_trigger WHERE tgname LIKE 'trg_supply_mark_catalog_%%'").fetchall()
        }
        self.assertEqual(len(triggers), 9)
        indexes = {row["indexname"] for row in self.conn.execute("SELECT indexname FROM pg_indexes WHERE schemaname = 'catalog'").fetchall()}
        self.assertTrue({"idx_supply_bom_usage_prism_id", "idx_components_compact_mpn"} <= indexes)
        self.conn.rollback()


if __name__ == "__main__":
    unittest.main()
