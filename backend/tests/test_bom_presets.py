"""Organization BOM presets: the layout, its kicad-cli flags, the admin routes,
the Source stage list, and the snapshot a build carries."""

from __future__ import annotations

import sys
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.api import bom_presets_settings as api  # noqa: E402
from app.core.errors import Invalid  # noqa: E402
from app.core.security import AuthenticatedUser  # noqa: E402
from app.release_studio.config.digests import technical_config_digest  # noqa: E402
from app.release_studio.config.errors import ConfigSchemaError  # noqa: E402
from app.release_studio.documents.tables import bom_schedule_table  # noqa: E402
from app.release_studio.inputs import synthesize_configuration  # noqa: E402
from app.release_studio.source import apply_source_defaults, with_organization_presets  # noqa: E402
from app.release_studio.steps import _bom_extra_argv  # noqa: E402
from app.services import bom_presets  # noqa: E402
from app.services.workspace_schema_migrations import WORKSPACE_LEDGER  # noqa: E402
from support.postgres import requires_scratch_postgres, scratch_schema  # noqa: E402
from supply_api_helpers import request  # noqa: E402

ROOT = "/api/settings/bom-presets"

PIXXEL = {
    "name": "Pixxel BoM V1.0",
    "description": "Official release BoM format",
    "columns": [
        {"field": "ITEM_NUMBER", "label": "#"},
        {"field": "Reference", "label": "Reference Designators"},
        {"field": "${QUANTITY}", "label": "Qty"},
        {"field": "Value", "label": "Value"},
        {"field": "DNP", "label": "DNPs"},
        {"field": "Price (INR) source", "label": "Price (INR)"},
        {"field": "RQjC (C/W)", "label": "RQjC_bottom (C/W)"},
    ],
    "group_by": ["Value", "Footprint", "DNP", "Value"],
}


def user(role: str) -> AuthenticatedUser:
    return AuthenticatedUser(email=f"{role}@example.org", name=role, role=role)


class LayoutTests(unittest.TestCase):
    def test_generated_fields_are_written_one_way_and_duplicates_dropped(self) -> None:
        preset = bom_presets.validate(PIXXEL)
        self.assertEqual(preset.columns[0].field, "${ITEM_NUMBER}")
        self.assertEqual(preset.columns[2].field, "${QUANTITY}")
        self.assertEqual(preset.columns[4].field, "${DNP}")
        self.assertEqual(preset.group_by, ("Value", "Footprint", "${DNP}"))
        self.assertEqual(preset.sort_field, "Reference")

    def test_the_flags_carry_every_column_in_order(self) -> None:
        argv = bom_presets.cli_argv(bom_presets.definition(bom_presets.validate(PIXXEL)))
        self.assertEqual(
            argv,
            (
                "--fields",
                "${ITEM_NUMBER},Reference,${QUANTITY},Value,${DNP},Price (INR) source,RQjC (C/W)",
                "--labels",
                "#,Reference Designators,Qty,Value,DNPs,Price (INR),RQjC_bottom (C/W)",
                "--group-by",
                "Value,Footprint,${DNP}",
                "--sort-field",
                "Reference",
            ),
        )

    def test_filter_and_dnp_exclusion_become_flags(self) -> None:
        argv = bom_presets.cli_argv({**PIXXEL, "filter": "Value=TP", "exclude_dnp": True})
        self.assertIn("--exclude-dnp", argv)
        self.assertEqual(argv[argv.index("--filter") + 1], "Value=TP")
        # KiCad 10.0's --sort-asc crashes on any value; the default (ascending) is used.
        self.assertNotIn("--sort-asc", argv)

    def test_a_label_can_default_to_its_field(self) -> None:
        preset = bom_presets.validate({"name": "Plain", "columns": [{"field": "MPN"}]})
        self.assertEqual(preset.columns[0].label, "MPN")

    def test_invalid_layouts_are_refused(self) -> None:
        cases = {
            "no name": {**PIXXEL, "name": " "},
            "built-in name": {**PIXXEL, "name": "Grouped By Value"},
            "no columns": {**PIXXEL, "columns": []},
            "comma in a label": {**PIXXEL, "columns": [{"field": "Value", "label": "Value, nominal"}]},
            "comma in a field": {**PIXXEL, "columns": [{"field": "A,B", "label": "AB"}]},
            "duplicate label": {**PIXXEL, "columns": [{"field": "A", "label": "X"}, {"field": "B", "label": "x"}]},
            "not a boolean": {**PIXXEL, "exclude_dnp": "yes"},
            "too many columns": {**PIXXEL, "columns": [{"field": f"F{i}", "label": f"L{i}"} for i in range(61)]},
        }
        for case, raw in cases.items():
            with self.subTest(case=case), self.assertRaises(Invalid):
                bom_presets.validate(raw)


class BuildTests(unittest.TestCase):
    def test_a_snapshot_wins_over_the_preset_name(self) -> None:
        definition = bom_presets.definition(bom_presets.validate(PIXXEL))
        self.assertEqual(_bom_extra_argv("Pixxel BoM V1.0", definition), bom_presets.cli_argv(definition))
        self.assertEqual(_bom_extra_argv("Pixxel BoM V1.0"), ("--preset", "Pixxel BoM V1.0"))
        self.assertEqual(_bom_extra_argv("Current project settings"), ())

    def test_the_configuration_keeps_the_snapshot_and_its_digest_depends_on_it(self) -> None:
        definition = bom_presets.definition(bom_presets.validate(PIXXEL))
        common = {"board": "a.kicad_pcb", "schematic": "a.kicad_sch", "bom_preset": "Pixxel BoM V1.0"}
        config = synthesize_configuration(**common, bom_definition=definition)
        self.assertEqual(config["bom_definition"], definition)
        edited = {**definition, "group_by": ["Value"]}
        changed = synthesize_configuration(**common, bom_definition=edited)
        self.assertNotEqual(technical_config_digest(config), technical_config_digest(changed))
        self.assertNotIn("bom_definition", synthesize_configuration(**common))

    def test_a_broken_snapshot_is_a_configuration_error(self) -> None:
        with self.assertRaises(ConfigSchemaError):
            synthesize_configuration(
                board="a.kicad_pcb", schematic="a.kicad_sch", bom_definition={"name": "X", "columns": []}
            )


class DossierTableTests(unittest.TestCase):
    HEADERS = ["Ref Des", "Qty", "Description", "Mfr", "Mfr P/N", "Package", "Fitted", "Supplier", "Supplier P/N"]
    ROW = ["C1, C2", "2", "100nF 50V X7R", "Murata", "GRM155R71H104KE14D", "0402", "Yes", "Digikey", "490-1234-1-ND"]

    def test_a_preset_bom_keeps_its_columns_order_and_headers(self) -> None:
        table = bom_schedule_table(self.HEADERS, [self.ROW], as_exported=True)
        self.assertEqual(table.columns, tuple(self.HEADERS))
        self.assertEqual(table.rows, (tuple(self.ROW),))
        self.assertEqual(table.title, "BILL OF MATERIALS")

    def test_the_columns_share_the_schedule_width(self) -> None:
        fixed = bom_schedule_table(self.HEADERS, [self.ROW])
        table = bom_schedule_table(self.HEADERS, [self.ROW], as_exported=True)
        self.assertEqual(len(table.widths), len(self.HEADERS))
        self.assertAlmostEqual(sum(table.widths), sum(fixed.widths), places=0)
        self.assertGreater(table.widths[4], table.widths[1])

    def test_short_rows_and_blank_cells_print_a_dash(self) -> None:
        table = bom_schedule_table(["Ref", "Value", "MPN"], [["R1", ""]], as_exported=True)
        self.assertEqual(table.rows, (("R1", "—", "—"),))

    def test_without_a_preset_the_fixed_schedule_is_unchanged(self) -> None:
        table = bom_schedule_table(self.HEADERS, [self.ROW])
        self.assertEqual(table.columns[:2], ("Reference", "Qty"))
        self.assertEqual(len(table.columns), 8)


class SourceTests(unittest.TestCase):
    DISCOVERED = {
        "bom_presets": ["Current project settings", "Pixxel BoM V1.0", "Fab", "Grouped By Value"],
        "default_bom_preset": "Current project settings",
        "variants": ["default"],
    }

    def test_organization_presets_come_first_and_become_the_default(self) -> None:
        result = with_organization_presets(self.DISCOVERED, ["Pixxel BoM V1.0"])
        self.assertEqual(
            result["bom_presets"], ["Pixxel BoM V1.0", "Current project settings", "Fab", "Grouped By Value"]
        )
        self.assertEqual(result["organization_bom_presets"], ["Pixxel BoM V1.0"])
        self.assertEqual(result["default_bom_preset"], "Pixxel BoM V1.0")

    def test_a_saved_pick_still_beats_the_organization_default(self) -> None:
        result = apply_source_defaults(
            with_organization_presets(self.DISCOVERED, ["Pixxel BoM V1.0"]), {"bom_preset": "Fab"}
        )
        self.assertEqual(result["default_bom_preset"], "Fab")

    def test_no_organization_presets_changes_nothing_but_the_empty_list(self) -> None:
        result = with_organization_presets(self.DISCOVERED, [])
        self.assertEqual(result["bom_presets"], self.DISCOVERED["bom_presets"])
        self.assertEqual(result["default_bom_preset"], "Current project settings")


def _view(name: str = "Pixxel BoM V1.0") -> dict:
    preset = bom_presets.validate({**PIXXEL, "name": name})
    return {
        **bom_presets.definition(preset),
        "description": preset.description,
        "created_at": None,
        "updated_at": None,
        "updated_by": "admin@example.org",
        "etag": f'"bom-preset:{name}:1"',
    }


class RouteTests(unittest.TestCase):
    ROUTES = (("GET", ""), ("POST", ""), ("GET", "/Pixxel"), ("PUT", "/Pixxel"), ("DELETE", "/Pixxel"))

    def setUp(self) -> None:
        import app.main as main

        self.app = main.app
        self.store = self.enterContext(mock.patch.object(api, "store"))
        self.store.ETAG_KIND = "bom-preset"

    def call(self, method: str, path: str = "", *, role: str = "admin", body=None, etag: str | None = None):
        headers = {"If-Match": etag} if etag else None
        return request(self.app, method, ROOT + path, user=user(role), body=body, headers=headers)

    def test_only_an_administrator_may_use_them(self) -> None:
        for role in ("viewer", "designer"):
            for method, path in self.ROUTES:
                with self.subTest(role=role, route=f"{method} {path}"):
                    body = PIXXEL if method in ("POST", "PUT") else None
                    self.assertEqual(self.call(method, path, role=role, body=body).status, 403)
        self.store.list_all.assert_not_called()

    def test_every_route_of_the_router_is_one_of_those_tested(self) -> None:
        paths = {(next(iter(route.methods - {"HEAD"})), route.path.removeprefix(ROOT)) for route in api.router.routes}
        self.assertEqual(paths, {(method, path.replace("Pixxel", "{name}")) for method, path in self.ROUTES})

    def test_create_returns_the_etag(self) -> None:
        self.store.create.return_value = _view()
        response = self.call("POST", body=PIXXEL)
        self.assertEqual(response.status, 201)
        self.assertEqual(response.headers.get("etag"), '"bom-preset:Pixxel BoM V1.0:1"')
        self.assertEqual(self.store.create.call_args.kwargs["updated_by"], "admin@example.org")

    def test_writes_need_if_match_and_pass_its_version(self) -> None:
        self.assertEqual(self.call("PUT", "/Pixxel", body=PIXXEL).status, 428)
        self.assertEqual(self.call("DELETE", "/Pixxel").status, 428)
        self.store.update.return_value = _view("Pixxel")
        response = self.call("PUT", "/Pixxel", body=PIXXEL, etag='"bom-preset:Pixxel:4"')
        self.assertEqual(response.status, 200)
        self.assertEqual(self.store.update.call_args.kwargs["expected_version"], 4)


class CandidateSnapshotTests(unittest.TestCase):
    def _enqueue(self, bom_preset: str, snapshot):
        from app.api import release_studio
        from app.services import bom_preset_store

        with (
            mock.patch.object(release_studio, "authorized_project", return_value={"id": "prj"}),
            mock.patch.object(release_studio, "PUBLISHER"),
            mock.patch.object(release_studio, "RELEASE_BUILD") as build,
            mock.patch.object(release_studio, "_remember_source_defaults"),
            mock.patch.object(bom_preset_store, "snapshot", return_value=snapshot) as lookup,
        ):
            build.enqueue.return_value = {"id": "job"}
            body = release_studio.CandidateRequest(commit_sha="a" * 40, bom_preset=bom_preset)
            release_studio._create_candidate("prj", body, user("designer"))
        return build.enqueue.call_args.args[0], lookup

    def test_an_organization_preset_travels_with_the_job(self) -> None:
        definition = bom_presets.definition(bom_presets.validate(PIXXEL))
        payload, lookup = self._enqueue("Pixxel BoM V1.0", definition)
        lookup.assert_called_once_with("Pixxel BoM V1.0")
        self.assertEqual(payload["bom_definition"], definition)
        self.assertEqual(payload["bom_preset"], "Pixxel BoM V1.0")

    def test_a_project_preset_carries_no_snapshot(self) -> None:
        payload, _ = self._enqueue("Fab", None)
        self.assertNotIn("bom_definition", payload)

    def test_no_preset_reads_nothing(self) -> None:
        payload, lookup = self._enqueue("", None)
        lookup.assert_not_called()
        self.assertNotIn("bom_definition", payload)


@requires_scratch_postgres("the BOM preset store")
class StoreTests(unittest.TestCase):
    def setUp(self) -> None:
        from app.services import bom_preset_store

        scratch = scratch_schema(self, "bom_presets", ledgers=(WORKSPACE_LEDGER,))
        self.store = bom_preset_store
        self.enterContext(mock.patch.object(bom_preset_store, "connect", scratch.connection))

    def test_create_read_update_delete(self) -> None:
        from app.core.errors import Conflict, NotFound, StaleVersion

        created = self.store.create(PIXXEL, updated_by="admin@example.org")
        self.assertEqual(created["etag"], '"bom-preset:Pixxel BoM V1.0:1"')
        self.assertEqual(self.store.names(), ["Pixxel BoM V1.0"])
        with self.assertRaises(Conflict):
            self.store.create({**PIXXEL, "name": "pixxel bom v1.0"}, updated_by="admin@example.org")
        self.assertEqual(self.store.snapshot("Pixxel BoM V1.0"), bom_presets.definition(bom_presets.validate(PIXXEL)))
        self.assertIsNone(self.store.snapshot("Fab"))
        with self.assertRaises(StaleVersion):
            self.store.update("Pixxel BoM V1.0", PIXXEL, expected_version=7, updated_by="a")
        updated = self.store.update(
            "Pixxel BoM V1.0", {**PIXXEL, "name": "Pixxel BoM V1.1"}, expected_version=1, updated_by="b"
        )
        self.assertEqual(updated["etag"], '"bom-preset:Pixxel BoM V1.1:2"')
        self.store.delete("Pixxel BoM V1.1", expected_version=2)
        with self.assertRaises(NotFound):
            self.store.get("Pixxel BoM V1.1")


if __name__ == "__main__":
    unittest.main()
