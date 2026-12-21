"""An organization's BOM format reaches every place a BOM is printed.

The preset used here has twenty columns: generated ones (item number, quantity, do-not-populate),
catalog fields, and a few whose field a symbol may spell another way. It is checked in Release
Studio's CSV and PDF, and in the compact BOM that ``get_bom`` and ``prism bom --compact`` print.
"""

from __future__ import annotations

import csv
import io
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi import FastAPI  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.api import project_bom as bom_api  # noqa: E402
from app.release_studio.documents import layout  # noqa: E402
from app.release_studio.documents.tables import bom_schedule_table  # noqa: E402
from app.release_studio.steps import run_step_catalogue  # noqa: E402
from app.services import bom_default_preset, bom_presets  # noqa: E402
from app.services.catalog.metadata_descriptors import BUILTIN_METADATA_DESCRIPTORS  # noqa: E402
from app.services.mcp import compact, registry  # noqa: E402
from app.services.mcp import tools as _tools  # noqa: E402,F401 - registers the tools
from app.services.mcp.compact_core import BOM_CATALOG_FIELDS  # noqa: E402
from support.mcp_budget_cases import COMMIT, PROJECT, golden_board  # noqa: E402
from support.mcp_text import parse, result_text  # noqa: E402
from tests.kicad_tool_fakes import FakeTool  # noqa: E402

FIXTURES = Path(__file__).resolve().parents[2] / "fixtures" / "release-studio"
KICAD_CLI = next(
    (path for path in ("/Applications/KiCad/KiCad.app/Contents/MacOS/kicad-cli", shutil.which("kicad-cli") or "") if path and Path(path).is_file()),
    "",
)

#: (field, label) of the preset, in order.
COLUMNS = [
    ("${ITEM_NUMBER}", "#"),
    ("Reference", "Reference Designators"),
    ("${QUANTITY}", "Qty"),
    ("Value", "Value"),
    ("${DNP}", "DNPs"),
    ("Footprint", "Footprint"),
    ("Description", "Description"),
    ("Datasheet", "Datasheet link"),
    ("Manufacturer", "MFR"),
    ("Manufacturer Part Number", "MPN"),
    ("Alt MPN", "Alt MPN"),
    ("Alt MFR", "Alt MFR"),
    ("Vendor", "Vendor"),
    ("Price (INR)", "Price (INR)"),
    ("Temp_min (C)", "Temp_min (C)"),
    ("Temp_max (C)", "Temp_max (C)"),
    ("RQjC (C/W)", "RQjC_bottom (C/W)"),
    ("RQjC_top (C/W)", "RQjC_top (C/W)"),
    ("Power Dissipation (W)", "Power Dissipation (W)"),
    ("Mass (mg)", "Mass (mg)"),
]
LABELS = [label for _field, label in COLUMNS]
THERMAL = {
    "name": "Thermal and sourcing",
    "columns": [{"field": field, "label": label} for field, label in COLUMNS],
    "group_by": ["Value", "Footprint", "DNP"],
}
SNAPSHOT = bom_presets.definition(bom_presets.validate(THERMAL))
PRESET = {"name": THERMAL["name"], "columns": THERMAL["columns"]}


def line(refs: list[str], **fields: str) -> dict:
    return {"key": refs[0], "quantity": len(refs), "references": refs, "fields": {"Value": "10k", "Footprint": "R_0603", **fields}}


def body(lines: list[dict], **extra: object) -> dict:
    return {"commit": COMMIT, "columns": ["Value", "Footprint"], "totalLines": len(lines), "lines": lines, **extra}


def shaped(structured: dict, **arguments: object) -> str:
    result = registry.present(registry.tool_named("get_bom"), {"project_id": "p", **arguments}, {"structuredContent": structured})
    return result_text(result)


class ExportTests(unittest.TestCase):
    """Release Studio's CSV, as ``kicad-cli`` writes it and as the build leaves it."""

    def raw_csv(self, rows: list[dict[str, str]]) -> str:
        """What ``kicad-cli`` writes for the preset's flags: its columns, then the alias columns."""

        preset = bom_presets.validate(THERMAL)
        header = [*LABELS, *(f"alias {name}" for name in bom_presets.alias_columns(preset))]
        out = io.StringIO()
        writer = csv.writer(out, quoting=csv.QUOTE_ALL, lineterminator="\n")
        writer.writerow(header)
        for row in rows:
            writer.writerow([row.get(name, "") for name in header])
        return out.getvalue()

    def filled(self, rows: list[dict[str, str]]) -> list[dict[str, str]]:
        return list(csv.DictReader(io.StringIO(bom_presets.fill_aliases(self.raw_csv(rows), SNAPSHOT))))

    def test_the_flags_name_every_column_then_the_other_spellings(self) -> None:
        argv = bom_presets.cli_argv(SNAPSHOT, aliases=True)
        fields = argv[argv.index("--fields") + 1].split(",")
        labels = argv[argv.index("--labels") + 1].split(",")
        self.assertEqual(fields[:20], [field for field, _label in COLUMNS[:2]] + ["${QUANTITY}"] + [f for f, _ in COLUMNS[3:]])
        self.assertEqual(fields[0], "${ITEM_NUMBER}")
        self.assertEqual(labels[:20], LABELS)
        self.assertEqual(len(fields), len(labels))
        for spelling in ("MFR", "MPN", "RQjC_bottom (C/W)", "Datasheet link", "Mass (g)", "Alternate MPN"):
            self.assertIn(spelling, fields[20:])
        self.assertEqual(len(set(fields)), len(fields))
        self.assertEqual(bom_presets.cli_argv(SNAPSHOT), bom_presets.cli_argv(SNAPSHOT, aliases=False))
        self.assertEqual(len(bom_presets.cli_argv(SNAPSHOT)[1].split(",")), 20)

    def test_a_field_a_symbol_spells_another_way_fills_the_column(self) -> None:
        [row] = self.filled(
            [
                {
                    "#": "1",
                    "Reference Designators": "Q1",
                    "alias MFR": "Infineon",
                    "alias MPN": "IRF9358",
                    "alias RQjC_bottom (C/W)": "62",
                    "alias Datasheet link": "https://example.org/d.pdf",
                    "alias Alternate MPN": "IRF9359",
                    "alias Supplier": "Reseller",
                }
            ]
        )
        self.assertEqual(
            (row["MFR"], row["MPN"], row["RQjC_bottom (C/W)"], row["Datasheet link"], row["Alt MPN"], row["Vendor"]),
            ("Infineon", "IRF9358", "62", "https://example.org/d.pdf", "IRF9359", "Reseller"),
        )

    def test_the_result_is_the_presets_columns_order_and_labels_and_nothing_else(self) -> None:
        text = bom_presets.fill_aliases(self.raw_csv([{"#": "1", "alias MFR": "x"}]), SNAPSHOT)
        self.assertEqual(next(csv.reader(io.StringIO(text))), LABELS)
        self.assertEqual(len(list(csv.reader(io.StringIO(text)))[1]), 20)

    def test_a_value_the_symbol_has_under_the_columns_own_field_is_kept(self) -> None:
        [row] = self.filled([{"Manufacturer": "Kept", "MFR": "Kept", "alias MFR": "Other", "Vendor": "Digikey", "alias Supplier": "Other"}])
        self.assertEqual((row["MFR"], row["Vendor"]), ("Kept", "Digikey"))

    def test_mass_is_converted_between_grams_and_milligrams(self) -> None:
        [row] = self.filled([{"alias Mass (g)": "0.0125"}])
        self.assertEqual(row["Mass (mg)"], "12.5")
        grams = bom_presets.definition(bom_presets.validate({"name": "Grams", "columns": [{"field": "Mass (g)", "label": "Mass"}]}))
        raw = '"Mass","alias Mass (mg)"\n"","250"\n'
        self.assertEqual(list(csv.reader(io.StringIO(bom_presets.fill_aliases(raw, grams))))[1], ["0.25"])

    def test_a_preset_with_nothing_to_alias_is_exported_as_it_is(self) -> None:
        plain = bom_presets.definition(bom_presets.validate({"name": "Plain", "columns": [{"field": "Reference"}, {"field": "Value"}]}))
        self.assertEqual(bom_presets.cli_argv(plain, aliases=True), bom_presets.cli_argv(plain))
        self.assertEqual(bom_presets.fill_aliases('"Reference","Value"\n"R1","1k"\n', plain), '"Reference","Value"\n"R1","1k"\n')

    def test_a_build_leaves_the_filled_file_and_records_the_flags(self) -> None:
        preset = bom_presets.validate(THERMAL)
        extra = bom_presets.alias_columns(preset)
        calls: list[list[str]] = []

        def run(argv, **_kwargs):
            calls.append([str(part) for part in argv])
            out = Path(argv[argv.index("--output") + 1])
            out.parent.mkdir(parents=True, exist_ok=True)
            header = [*LABELS, *(f"alias {name}" for name in extra)]
            row = ["" for _ in header]
            row[header.index("alias MFR")] = "Infineon"
            buffer = io.StringIO()
            csv.writer(buffer, quoting=csv.QUOTE_ALL, lineterminator="\n").writerows([header, row])
            out.write_text(buffer.getvalue(), encoding="utf-8")
            return type("R", (), {"returncode": 0, "stdout": "", "stderr": ""})()

        with tempfile.TemporaryDirectory() as raw:
            root = Path(raw)
            (root / "board.kicad_sch").write_text("(kicad_sch)\n")
            [output] = run_step_catalogue(
                closure_root=root,
                board_rel="",
                schematic_rel="board.kicad_sch",
                output_root=root / "out",
                tool=FakeTool(run),
                bom_preset=THERMAL["name"],
                bom_definition=SNAPSHOT,
                only=("bom",),
            )
            [file] = output.files
            rows = list(csv.reader(io.StringIO(file.read_text(encoding="utf-8"))))
        self.assertEqual(rows[0], LABELS)
        self.assertEqual(rows[1][LABELS.index("MFR")], "Infineon")
        self.assertIn("--fields", calls[0])
        self.assertIn("--fields", output.normalized_argv)

    @unittest.skipUnless(KICAD_CLI, "kicad-cli is not installed")
    def test_kicad_cli_on_a_board_gives_the_preset_its_columns_and_fills_the_aliases(self) -> None:
        # A symbol that has ``Manufacturer`` but not ``MFR``: the column's field is the other spelling.
        columns = [{"field": "MFR", "label": "MFR"} if field == "Manufacturer" else {"field": field, "label": label} for field, label in COLUMNS]
        snapshot = bom_presets.definition(bom_presets.validate({**THERMAL, "columns": columns}))
        with tempfile.TemporaryDirectory() as raw:
            target = Path(raw) / "bom.csv"
            process = subprocess.run(
                [KICAD_CLI, "sch", "export", "bom", "--output", str(target), *bom_presets.cli_argv(snapshot, aliases=True), str(FIXTURES / "usb-pd" / "USB-PD-Trigger-Board.kicad_sch")],
                capture_output=True, text=True, check=False,
            )
            self.assertEqual(process.returncode, 0, process.stderr[-400:])
            rows = list(csv.DictReader(io.StringIO(bom_presets.fill_aliases(target.read_text(encoding="utf-8"), snapshot))))
        self.assertEqual(list(rows[0]), LABELS)
        self.assertEqual([row["#"] for row in rows[:3]], ["1", "2", "3"])
        self.assertTrue(all(row["MFR"] for row in rows if row["Reference Designators"] not in {"J2", "TP1"}))
        self.assertTrue(any(row["Datasheet link"].startswith("http") for row in rows))


class DocumentTests(unittest.TestCase):
    """The BOM sheet of the release documents."""

    ROWS = [
        [str(index), "C1,C8,C9,C10", "4", "10uF_50V_1210", "", "Capacitor_SMD:C_1210_3225Metric_Pad1.33x2.70mm_HandSolder",
         "Unpolarized capacitor, small symbol", "https://example.org/datasheets/CL32B106KBJNNNE_Spec.pdf", "Samsung", "CL32B106KBJNNNE",
         "", "", "Digikey", "12.5", "-55", "125", "", "", "0.25", "12"]
        for index in range(1, 6)
    ]

    def test_the_sheet_prints_the_presets_columns_order_and_labels(self) -> None:
        table = bom_schedule_table(LABELS, self.ROWS, as_exported=True, width=269.0)
        self.assertEqual(table.columns, tuple(LABELS))
        self.assertEqual(table.rows[0][1], "C1,C8,C9,C10")
        self.assertEqual(table.rows[0][10], "—")

    def test_every_header_is_whole_and_the_table_spans_the_sheet(self) -> None:
        table = bom_schedule_table(LABELS, self.ROWS, as_exported=True, width=269.0)
        self.assertAlmostEqual(table.width(), 269.0, delta=0.5)
        reserved = 2 * layout._cell_gutter(table.font_size)
        for name, width in zip(table.columns, table.widths):
            self.assertLessEqual(layout.text_width(name, table.font_size, bold=True), width - reserved + 0.01, name)

    def test_a_narrow_sheet_steps_the_type_down_before_it_cuts_a_header(self) -> None:
        wide = bom_schedule_table(LABELS, self.ROWS, as_exported=True, width=400.0)
        narrow = bom_schedule_table(LABELS, self.ROWS, as_exported=True, width=250.0)
        self.assertEqual(wide.font_size, 2.2)
        self.assertLess(narrow.font_size, wide.font_size)
        self.assertAlmostEqual(narrow.width(), 250.0, delta=0.5)

    def test_a_short_value_is_not_broken_mid_word_while_there_is_room(self) -> None:
        table = bom_schedule_table(LABELS, self.ROWS, as_exported=True, width=400.0)
        index = LABELS.index("MPN")
        self.assertGreater(table.widths[index], layout.text_width("CL32B106KBJNNNE", table.font_size) + 2)

    def test_without_a_preset_the_sheet_is_the_fixed_schedule(self) -> None:
        table = bom_schedule_table(LABELS, self.ROWS)
        self.assertEqual(table.columns[:2], ("Reference", "Qty"))


class CompactTests(unittest.TestCase):
    """The compact BOM: ``get_bom`` and ``prism bom --compact``."""

    def lines(self, count: int = 30, **late: dict) -> list[dict]:
        rows = [
            line([f"R{index}"], Description=f"Resistor {index}", Manufacturer="Yageo", **{"Manufacturer Part Number": f"RC{index}"})
            for index in range(count)
        ]
        for position, fields in late.items():
            rows[int(position.lstrip("p"))]["fields"].update(fields)
        return rows

    def test_the_table_is_the_presets_columns_order_and_labels(self) -> None:
        rows = self.lines(3)
        rows[1]["fields"]["DNP"] = "Yes"
        parsed = parse(shaped(body(rows, preset=PRESET)))
        table = parsed.tables["bom"]
        self.assertEqual(table.header, ["#", "Reference Designators", "Qty", "Value", "DNPs", "Footprint", "Description", "MFR", "MPN"])
        self.assertEqual(table.dicts()[1], {"#": "2", "Reference Designators": "R1", "Qty": "1", "Value": "10k", "DNPs": "1", "Footprint": "R_0603", "Description": "Resistor 1", "MFR": "Yageo", "MPN": "RC1"})
        self.assertEqual(table.dicts()[0]["DNPs"], "")

    def test_a_column_with_a_value_on_any_line_is_printed_however_sparse(self) -> None:
        rows = self.lines(30, p29={"Temp_min (C)": "-40", "Mass (g)": "0.002"})
        table = parse(shaped(body(rows, preset=PRESET))).tables["bom"]
        self.assertIn("Temp_min (C)", table.header)
        self.assertLess(table.header.index("MPN"), table.header.index("Temp_min (C)"))
        self.assertEqual(table.dicts()[29]["Temp_min (C)"], "-40")
        self.assertEqual(table.dicts()[29]["Mass (mg)"], "2")  # the symbol says grams, the preset milligrams
        self.assertNotIn("Alt MPN", table.header)  # empty on every line

    def test_a_sparse_column_survives_a_cut_that_falls_before_its_rows(self) -> None:
        rows = self.lines(60, p59={"Temp_min (C)": "-40"})
        parts = compact.bom_parts(body(rows, preset=PRESET))
        text = compact.Output().table("bom", parts.header, parts.rows, keep=parts.keep).render(budget=900)
        table = parse(text).tables["bom"]
        self.assertLess(table.shown, 60)
        self.assertIn("Temp_min (C)", table.header)

    def test_a_column_populated_on_another_page_keeps_its_place(self) -> None:
        rows = self.lines(3)
        page = {**PRESET, "populated": ["Temp_min (C)", "MFR"], "firstItem": 26}
        table = parse(shaped(body(rows, preset=page))).tables["bom"]
        self.assertIn("Temp_min (C)", table.header)
        self.assertEqual(table.column("#"), ["26", "27", "28"])

    def test_a_field_the_symbol_spells_another_way_fills_its_column(self) -> None:
        rows = [line(["Q1"], MFR="Infineon", **{"Mfr Part Number": "IRF9358", "RQjC_bottom (C/W)": "62"})]
        [row] = parse(shaped(body(rows, preset=PRESET))).tables["bom"].dicts()
        self.assertEqual((row["MFR"], row["MPN"], row["RQjC_bottom (C/W)"]), ("Infineon", "IRF9358", "62"))

    def test_a_preset_without_references_still_names_each_line(self) -> None:
        preset = {"name": "Sourcing", "columns": [{"field": "Manufacturer", "label": "MFR"}, {"field": "${QUANTITY}", "label": "Qty"}]}
        table = parse(shaped(body(self.lines(2), preset=preset))).tables["bom"]
        self.assertEqual(table.header, ["refs", "MFR", "Qty"])

    def test_without_a_preset_a_catalog_field_is_never_moved_for_being_sparse(self) -> None:
        rows = self.lines(30, p29={"Temp_min (C)": "-40", "Height": "1.75"})
        parsed = parse(shaped(body(rows, columns=["Value", "Footprint", "Description", "Temp_min (C)", "Height"])))
        self.assertIn("Temp_min (C)", parsed.tables["bom"].header)
        self.assertNotIn("Height", parsed.tables["bom"].header)

    def test_bookkeeping_fields_are_dropped_and_sparse_ones_print_one_line_per_part(self) -> None:
        rows = self.lines(30, p3={"Height": "1.75", "Sim.Pins": "1=1"}, p5={"Height": "1.1", "Sim.Device": "R"})
        for row in rows:
            row["fields"]["Mouser Price/Stock"] = "https://example.org/offer"
        rows[7]["fields"]["Plating"] = "Au"
        parsed = parse(shaped(body(rows, columns=["Value", "Footprint", "Description", "Mouser Price/Stock", "Height", "Sim.Pins", "Plating"])))
        header = parsed.tables["bom"].header
        for name in ("Height", "Plating", "Sim.Pins", "Mouser Price/Stock"):
            self.assertNotIn(name, header)
        self.assertEqual(
            [entry for entry in parsed.lines if entry.startswith("R")],
            ["R3: Height=1.75", "R5: Height=1.1", "R7: Plating=Au"],
        )

    def test_a_field_on_three_lines_is_a_column(self) -> None:
        rows = self.lines(30, p1={"Height": "1"}, p2={"Height": "1"}, p3={"Height": "1"})
        parsed = parse(shaped(body(rows, columns=["Value", "Height"])))
        self.assertIn("Height", parsed.tables["bom"].header)

    def test_a_bom_of_two_lines_keeps_its_columns(self) -> None:
        rows = self.lines(2, p0={"Height": "1"}, p1={"Height": "2"})
        parsed = parse(shaped(body(rows, columns=["Value", "Height"])))
        self.assertIn("Height", parsed.tables["bom"].header)

    def test_the_catalog_fields_the_renderer_protects_are_the_catalog_descriptors(self) -> None:
        wanted = {descriptor.symbol_label for descriptor in BUILTIN_METADATA_DESCRIPTORS if descriptor.symbol_label}
        self.assertLessEqual(wanted, set(BOM_CATALOG_FIELDS))
        self.assertIn("Mass (mg)", BOM_CATALOG_FIELDS)


class RouteTests(unittest.TestCase):
    """The BOM route tells its readers which preset the project's BOM follows."""

    def get(self, preset: dict | None, query: str = "") -> tuple[dict, str]:
        with golden_board("rs-usb-pd", preset=preset):
            app = FastAPI()
            app.include_router(bom_api.router, prefix="/api/projects")
            response = TestClient(app).get(f"/api/projects/{PROJECT}/bom?commit={COMMIT}{query}")
        return response.json(), response.headers["etag"]

    def test_a_project_with_no_organization_preset_has_none(self) -> None:
        payload, _etag = self.get(None)
        self.assertIsNone(payload["preset"])

    def test_the_preset_names_its_columns_and_the_ones_with_values(self) -> None:
        payload, plain = self.get(PRESET)
        self.assertEqual(payload["preset"]["name"], "Thermal and sourcing")
        self.assertEqual([column["label"] for column in payload["preset"]["columns"]], LABELS)
        populated = payload["preset"]["populated"]
        self.assertEqual(populated[:3], ["#", "Reference Designators", "Qty"])
        self.assertIn("MPN", populated)
        self.assertNotIn("Temp_min (C)", populated)
        self.assertEqual(payload["preset"]["firstItem"], 1)
        self.assertNotEqual(plain, self.get(None)[1])

    def test_a_page_says_which_item_it_starts_at(self) -> None:
        first, _ = self.get(PRESET, "&limit=5")
        second, _ = self.get(PRESET, f"&limit=5&cursor={first['nextCursor']}")
        self.assertEqual((first["preset"]["firstItem"], second["preset"]["firstItem"]), (1, 6))
        text = shaped({**second, "link": "x"}, revision=COMMIT)
        self.assertEqual(parse(text).tables["bom"].column("#")[0], "6")

    def test_the_golden_board_prints_the_organization_format(self) -> None:
        payload, _ = self.get(PRESET)
        table = parse(shaped({**payload, "link": "x"}, revision=COMMIT)).tables["bom"]
        self.assertEqual(table.header[:4], ["#", "Reference Designators", "Qty", "Value"])
        self.assertLess(table.header.index("MFR"), table.header.index("MPN"))
        self.assertEqual(table.shown, 19)


class DefaultPresetTests(unittest.TestCase):
    """The preset is the one Release Studio would default to."""

    def setUp(self) -> None:
        bom_default_preset.clear_cache()
        self.addCleanup(bom_default_preset.clear_cache)

    def project(self) -> mock.Mock:
        return mock.Mock(id="p1", path="/nowhere", sub_path="")

    def default(self, organization: list[str], saved: str, discovered: dict | None = None) -> str:
        found = discovered if discovered is not None else {"bom_presets": ["Current project settings", "Grouped By Value"], "default_bom_preset": "Current project settings"}
        with (
            mock.patch.object(bom_default_preset.release_source, "discover_source", return_value=found),
            mock.patch("app.services.release_studio_service.get_source_defaults", return_value={"bom_preset": saved}),
        ):
            return bom_default_preset.default_name(self.project(), COMMIT, organization)

    def test_organization_presets_come_first(self) -> None:
        self.assertEqual(self.default(["Thermal and sourcing", "Other"], ""), "Thermal and sourcing")

    def test_a_saved_pick_among_the_organizations_presets_wins(self) -> None:
        self.assertEqual(self.default(["Thermal and sourcing", "Other"], "Other"), "Other")

    def test_a_saved_kicad_preset_is_not_an_organization_preset(self) -> None:
        self.assertEqual(self.default(["Thermal and sourcing"], "Grouped By Value"), "")

    def test_a_saved_pick_the_commit_no_longer_has_falls_back_to_the_organization(self) -> None:
        self.assertEqual(self.default(["Thermal and sourcing"], "Gone"), "Thermal and sourcing")

    def test_a_commit_git_cannot_read_still_has_the_organization_presets(self) -> None:
        with (
            mock.patch.object(bom_default_preset.release_source, "discover_source", side_effect=RuntimeError("no git")),
            mock.patch("app.services.release_studio_service.get_source_defaults", return_value={}),
        ):
            self.assertEqual(bom_default_preset.default_name(self.project(), COMMIT, ["Thermal and sourcing"]), "Thermal and sourcing")

    def test_source_discovery_runs_once_per_commit(self) -> None:
        found = {"bom_presets": ["Current project settings"], "default_bom_preset": "Current project settings"}
        with (
            mock.patch.object(bom_default_preset.release_source, "discover_source", return_value=found) as discover,
            mock.patch("app.services.release_studio_service.get_source_defaults", return_value={}),
        ):
            for _ in range(3):
                self.assertEqual(bom_default_preset.default_name(self.project(), COMMIT, ["Thermal and sourcing"]), "Thermal and sourcing")
        self.assertEqual(discover.call_count, 1)

    def test_no_organization_preset_means_the_plain_bom(self) -> None:
        with mock.patch.object(bom_default_preset.bom_preset_store, "names", return_value=[]):
            self.assertIsNone(bom_default_preset.for_project(self.project(), COMMIT))

    def test_the_preset_is_its_name_and_columns(self) -> None:
        stored = {"name": "Thermal and sourcing", "columns": THERMAL["columns"], "group_by": []}
        with (
            mock.patch.object(bom_default_preset.bom_preset_store, "names", return_value=["Thermal and sourcing"]),
            mock.patch.object(bom_default_preset, "default_name", return_value="Thermal and sourcing"),
            mock.patch.object(bom_default_preset.bom_preset_store, "get", return_value=stored),
        ):
            self.assertEqual(bom_default_preset.for_project(self.project(), COMMIT), PRESET)

    def test_a_store_that_cannot_be_read_leaves_the_plain_bom(self) -> None:
        with mock.patch.object(bom_default_preset.bom_preset_store, "names", side_effect=RuntimeError("down")):
            self.assertIsNone(bom_default_preset.for_project(self.project(), COMMIT))


if __name__ == "__main__":
    unittest.main()
