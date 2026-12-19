"""Footprint geometry rules: limits, pitch, findings, and the KLC run status.

These tests run everywhere: the KiCad measurement is replaced by a fixed
probe output. ``test_catalog_footprint_geometry_kicad`` measures real
fixtures with ``pcbnew``.
"""

from __future__ import annotations

from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.config import settings  # noqa: E402
from app.services.catalog import footprint_geometry  # noqa: E402
from app.services.catalog.footprint_geometry import (  # noqa: E402
    RULE_CLEARANCE,
    RULE_GEOMETRY,
    RULE_OUTSIDE,
    RULE_PITCH_NAME,
    RULE_PITCH_UNIFORM,
    courtyard_limit,
    geometry_findings,
    pitch_rows,
    pitch_tag,
)
from app.services.catalog.klc_validation import CatalogKlcValidation  # noqa: E402


def _pad(number: str, x: float, y: float, sx: float = 0.6, sy: float = 1.5, **extra: object) -> dict[str, object]:
    return {
        "number": number,
        "type": "smd",
        "shape": "roundrect",
        "x": x,
        "y": y,
        "size_x": sx,
        "size_y": sy,
        "rotation": 0.0,
        "sides": ["front"],
        "courtyard_distance": 0.5,
        "inside": True,
        "measured": True,
        **extra,
    }


def _soic8() -> list[dict[str, object]]:
    bottom = [_pad(str(i + 1), -1.905 + 1.27 * i, 2.7) for i in range(4)]
    top = [_pad(str(8 - i), -1.905 + 1.27 * i, -2.7) for i in range(4)]
    return bottom + top


def _measurement(pads: list[dict[str, object]], **courtyard: object) -> dict[str, object]:
    return {
        "kicad_version": "10.0.4",
        "name": "SOIC-8_3.9x4.9mm_P1.27mm",
        "bounds": {"width": 5.0, "height": 6.0},
        "courtyard": {
            "front": "closed",
            "back": "missing",
            "body_measured": False,
            "body_distance": None,
            "body_inside": True,
            **courtyard,
        },
        "pads": pads,
    }


def _rules(findings: list[dict[str, object]]) -> list[tuple[object, object]]:
    return [(finding["severity"], finding["rule_code"]) for finding in findings]


class CourtyardLimitTests(unittest.TestCase):
    def test_klc_f5_3_classes(self) -> None:
        cases = [
            ("BGA-64_9.0x9.0mm_Layout10x10_P0.8mm", 9, 9, 1.0),
            ("ST_WLCSP-25_Die425", 2.5, 2.5, 1.0),
            ("PinHeader_2x05_P2.54mm_Vertical", 5, 13, 0.5),
            ("JST_PH_S2B-PH-K_1x02_P2.00mm_Horizontal", 6, 8, 0.5),
            ("Crystal_SMD_3225-4Pin_3.2x2.5mm", 3.2, 2.5, 0.5),
            ("CP_Elec_6.3x5.4", 6.6, 6.6, 0.5),
            ("R_0402_1005Metric", 1.4, 0.6, 0.15),
            ("R_0603_1608Metric", 1.6, 0.9, 0.25),
            ("SOIC-8_3.9x4.9mm_P1.27mm", 5, 6, 0.25),
            # F5.3 names no class for switches and buttons.
            ("SW_SPST_TL3342", 5, 5, 0.25),
        ]
        for name, width, height, expected in cases:
            with self.subTest(name=name):
                self.assertEqual(courtyard_limit(name, width, height).value, expected)

    def test_bga_wins_over_the_small_size(self) -> None:
        self.assertEqual(courtyard_limit("BGA-4_1.0x1.0mm", 1.0, 1.0).value, 1.0)


class PitchTests(unittest.TestCase):
    def test_pitch_tag(self) -> None:
        self.assertEqual(pitch_tag("SOIC-8_3.9x4.9mm_P1.27mm"), [1.27])
        self.assertEqual(pitch_tag("QFN-16-1EP_3x3mm_P0.5mm_EP1.7x1.7mm"), [0.5])
        self.assertEqual(pitch_tag("PinHeader_2x05_P2.54mm_Vertical"), [2.54])
        self.assertEqual(pitch_tag("Conn_P1.27x2.54mm"), [1.27, 2.54])
        self.assertEqual(pitch_tag("R_0402_1005Metric"), [])
        # An exposed-pad tag is not a pitch.
        self.assertEqual(pitch_tag("Package_EP1.7x1.7mm"), [])

    def test_soic8_has_two_rows_at_1_27(self) -> None:
        rows = pitch_rows(_soic8())
        along_x = [row for row in rows if row["axis"] == "x"]
        self.assertEqual(len(along_x), 2)
        self.assertTrue(all(row["pitch"] == 1.27 and row["uniform"] for row in along_x))
        self.assertEqual(rows[0]["pitch"], 1.27)

    def test_qfn16_exposed_pad_is_not_in_a_row(self) -> None:
        pads = []
        for i in range(4):
            offset = -0.75 + 0.5 * i
            pads.append(_pad(f"L{i}", -1.45, offset, sx=0.8, sy=0.25))
            pads.append(_pad(f"R{i}", 1.45, offset, sx=0.8, sy=0.25))
            pads.append(_pad(f"T{i}", offset, -1.45, sx=0.25, sy=0.8))
            pads.append(_pad(f"B{i}", offset, 1.45, sx=0.25, sy=0.8))
        pads.append(_pad("EP", 0.0, 0.0, sx=1.7, sy=1.7))
        rows = pitch_rows(pads)
        self.assertTrue(all("EP" not in row["pads"] for row in rows))
        sides = [row for row in rows if row["pitch"] == 0.5]
        self.assertEqual(len(sides), 4)
        self.assertTrue(all(row["uniform"] for row in sides))

    def test_bga_rows_and_columns(self) -> None:
        pads = [
            _pad(f"{'ABC'[row]}{col + 1}", col * 0.8, row * 0.8, sx=0.4, sy=0.4, shape="circle")
            for row in range(3)
            for col in range(3)
        ]
        rows = pitch_rows(pads)
        self.assertEqual({row["axis"] for row in rows}, {"x", "y"})
        self.assertEqual(len(rows), 6)
        self.assertTrue(all(row["pitch"] == 0.8 and row["uniform"] for row in rows))

    def test_connector_with_a_missing_pad_is_not_uniform(self) -> None:
        pads = [_pad(str(i + 1), 2.54 * i, 0.0, sx=1.7, sy=1.7) for i in (0, 1, 3, 4)]
        (row,) = pitch_rows(pads)
        self.assertEqual(row["pitch"], 2.54)
        self.assertFalse(row["uniform"])

    def test_pin_1_with_another_shape_is_in_the_row(self) -> None:
        # PinHeader_1x02_P2.54mm_Vertical: a rectangular pin 1, a round pin 2.
        pads = [
            _pad("1", 0.0, 0.0, sx=1.7, sy=1.7, shape="rect", sides=["front", "back"]),
            _pad("2", 0.0, 2.54, sx=1.7, sy=1.7, shape="circle", sides=["front", "back"]),
        ]
        (row,) = pitch_rows(pads)
        self.assertEqual((row["axis"], row["pitch"]), ("y", 2.54))

    def test_pads_on_opposite_sides_are_not_one_row(self) -> None:
        pads = [_pad(str(i), x, 0.0, sides=["front"]) for i, x in ((1, 0.0), (3, 2.0))]
        pads += [_pad(str(i), x, 0.0, sides=["back"]) for i, x in ((2, 1.0), (4, 3.0))]
        self.assertEqual(sorted(row["pitch"] for row in pitch_rows(pads)), [2.0, 2.0])

    def test_paste_apertures_are_not_in_a_row(self) -> None:
        pads = [_pad("", 0.4 * i, 0.0, sx=0.3, sy=0.3, sides=[]) for i in range(3)]
        self.assertEqual(pitch_rows(pads), [])

    def test_mechanical_holes_are_not_in_a_row(self) -> None:
        pads = [_pad("", 0.0, 0.0, type="np_thru_hole"), _pad("", 5.0, 0.0, type="np_thru_hole")]
        self.assertEqual(pitch_rows(pads), [])


class FindingTests(unittest.TestCase):
    def test_a_good_footprint_gets_only_the_evidence_record(self) -> None:
        findings = geometry_findings(_measurement(_soic8()), object_name="SOIC")
        self.assertEqual(_rules(findings), [("info", RULE_GEOMETRY)])
        (evidence,) = findings[0]["details"]
        self.assertEqual(
            evidence["limit"],
            {"value": 0.25, "class": "default", "recommended": 0.25, "recommended_class": "default"},
        )
        self.assertEqual(evidence["clearance"], {"minimum": 0.5, "source": "pad", "pad": "1"})
        self.assertEqual(evidence["pitch"]["minimum"], 1.27)
        self.assertEqual(evidence["pitch"]["tag"], [1.27])

    def test_clearance_less_than_the_limit_is_an_error(self) -> None:
        pads = _soic8()
        pads[2]["courtyard_distance"] = 0.2
        findings = geometry_findings(_measurement(pads), object_name="SOIC")
        self.assertIn(("error", RULE_CLEARANCE), _rules(findings))
        message = next(f["message"] for f in findings if f["rule_code"] == RULE_CLEARANCE)
        self.assertIn("0.200 mm at pad 3", message)
        self.assertIn("0.25 mm (default)", message)

    def test_one_courtyard_grid_step_is_tolerated(self) -> None:
        # The KiCad library draws courtyards on the 0.01 mm grid: 0.245 mm is
        # 0.25 mm rounded to the grid; 0.235 mm is not.
        for distance, expected in ((0.245, []), (0.24, []), (0.235, [("error", RULE_CLEARANCE)])):
            with self.subTest(distance=distance):
                pads = _soic8()
                pads[0]["courtyard_distance"] = distance
                findings = geometry_findings(_measurement(pads), object_name="SOIC")
                self.assertEqual(_rules(findings)[1:], expected)

    def test_a_recommended_class_clearance_is_a_warning(self) -> None:
        pads = [_pad("1", -1.0, 0.0, courtyard_distance=0.3), _pad("2", 1.0, 0.0, courtyard_distance=0.3)]
        measurement = {**_measurement(pads), "name": "Crystal_SMD_3225-4Pin_3.2x2.5mm"}
        findings = geometry_findings(measurement, object_name="Crystal")
        self.assertEqual(_rules(findings)[1:], [("warning", RULE_CLEARANCE)])
        self.assertIn("0.50 mm that KLC F5.3 recommends for a crystal", findings[1]["message"])
        (evidence,) = findings[0]["details"]
        self.assertEqual(
            evidence["limit"],
            {"value": 0.25, "class": "default", "recommended": 0.5, "recommended_class": "crystal"},
        )

    def test_the_body_size_selects_the_small_part_clearance(self) -> None:
        # R_0402: the pads span 1.6 mm, the body is 1.0 x 0.5 mm.
        pads = [_pad("1", -0.5, 0.0, courtyard_distance=0.15), _pad("2", 0.5, 0.0, courtyard_distance=0.15)]
        measurement = {
            **_measurement(pads),
            "name": "R_0402_1005Metric",
            "bounds": {"width": 1.6, "height": 0.6},
            "body_bounds": {"width": 1.0, "height": 0.5},
        }
        findings = geometry_findings(measurement, object_name="R")
        self.assertEqual(_rules(findings), [("info", RULE_GEOMETRY)])
        self.assertEqual(findings[0]["details"][0]["limit"]["value"], 0.15)

    def test_clearance_equal_to_the_limit_passes(self) -> None:
        pads = _soic8()
        pads[0]["courtyard_distance"] = 0.2495
        findings = geometry_findings(_measurement(pads), object_name="SOIC")
        self.assertNotIn(("error", RULE_CLEARANCE), _rules(findings))

    def test_the_body_can_be_the_nearest_item(self) -> None:
        measurement = _measurement(_soic8(), body_measured=True, body_distance=0.1)
        findings = geometry_findings(measurement, object_name="SOIC")
        message = next(f["message"] for f in findings if f["rule_code"] == RULE_CLEARANCE)
        self.assertIn("at the body", message)

    def test_pads_or_body_outside_the_courtyard(self) -> None:
        pads = _soic8()
        pads[0]["inside"] = False
        measurement = _measurement(pads, body_measured=True, body_inside=False, body_distance=0.4)
        findings = geometry_findings(measurement, object_name="SOIC")
        outside = next(f for f in findings if f["rule_code"] == RULE_OUTSIDE)
        self.assertEqual(outside["severity"], "error")
        self.assertEqual(outside["details"], [{"pads": ["1"], "body": True}])
        # The outside finding replaces the clearance comparison.
        self.assertNotIn(("error", RULE_CLEARANCE), _rules(findings))

    def test_a_missing_or_open_courtyard_is_left_to_klc(self) -> None:
        for state in ("missing", "open"):
            with self.subTest(state=state):
                pads = [{**pad, "courtyard_distance": None, "inside": False} for pad in _soic8()]
                findings = geometry_findings(_measurement(pads, front=state), object_name="SOIC")
                self.assertEqual(_rules(findings), [("info", RULE_GEOMETRY)])

    def test_a_name_pitch_that_no_row_has_is_a_warning(self) -> None:
        measurement = {**_measurement(_soic8()), "name": "SOIC-8_3.9x4.9mm_P0.65mm"}
        findings = geometry_findings(measurement, object_name="SOIC")
        self.assertIn(("warning", RULE_PITCH_NAME), _rules(findings))
        message = next(f["message"] for f in findings if f["rule_code"] == RULE_PITCH_NAME)
        self.assertIn("pitch 0.65 mm", message)
        # Each pitch once: the SOIC has two rows at 1.27 and four columns at 5.4.
        self.assertTrue(message.endswith("but the pad rows have 1.270, 5.400 mm"), message)

    def test_a_name_pitch_without_any_row_is_inconclusive(self) -> None:
        measurement = {**_measurement([_pad("1", 0.0, 0.0)]), "name": "TestPoint_P2.54mm"}
        findings = geometry_findings(measurement, object_name="TP")
        self.assertEqual(
            _rules(findings), [("info", RULE_GEOMETRY), ("info", footprint_geometry.RULE_PITCH_UNKNOWN)]
        )

    def test_an_uneven_row_is_information_only(self) -> None:
        pads = [_pad(str(i + 1), 2.54 * i, 0.0, sx=1.7, sy=1.7) for i in (0, 1, 3, 4)]
        measurement = {**_measurement(pads), "name": "Conn_01x05_P2.54mm"}
        findings = geometry_findings(measurement, object_name="Conn")
        self.assertEqual(_rules(findings), [("info", RULE_GEOMETRY), ("info", RULE_PITCH_UNIFORM)])


class ProbeFailureTests(unittest.TestCase):
    def setUp(self) -> None:
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.path = Path(temporary.name) / "Part.kicad_mod"
        self.path.write_text('(footprint "Part_P1.27mm")\n', encoding="utf-8")

    def _check_with(self, code: str) -> list[dict[str, object]]:
        command = [sys.executable, "-c", code]
        with patch.object(footprint_geometry, "_probe_command", lambda library, name: command):
            return footprint_geometry.check_footprint(self.path, object_name="Part")

    def test_a_crashed_probe_is_one_error_finding(self) -> None:
        findings = self._check_with("import os; os.abort()")
        self.assertEqual(_rules(findings), [("error", RULE_GEOMETRY)])
        self.assertIn("did not complete", findings[0]["message"])

    def test_a_probe_error_message_is_kept(self) -> None:
        findings = self._check_with("import sys; print('could not load footprint', file=sys.stderr); sys.exit(3)")
        self.assertIn("could not load footprint", findings[0]["message"])

    def test_unreadable_output_is_an_error(self) -> None:
        findings = self._check_with("print('not json')")
        self.assertEqual(_rules(findings), [("error", RULE_GEOMETRY)])

    def test_a_payload_without_the_fields_is_an_error(self) -> None:
        courtyard = '"courtyard": {"front": "closed", "back": "missing", "body_measured": false, "body_distance": null, "body_inside": true}'
        pad = '{"number": "1", "type": "smd", "shape": "rect", "x": 0, "y": 0, "size_x": 1, "size_y": 1, "rotation": 0, "sides": ["front"], "inside": true, "measured": true, "courtyard_distance": %s}'
        payloads = (
            "{}",
            "[]",
            '{"courtyard": {"front": "closed", "back": "missing"}, "bounds": {}, "pads": [{}]}',
            # Empty bounds and no pads: nothing that a rule could compare.
            '{%s, "bounds": {}, "pads": []}' % courtyard,
            # A measured pad with a non-finite or no clearance.
            '{%s, "bounds": {"width": 1, "height": 1}, "pads": [%s]}' % (courtyard, pad % "NaN"),
            '{%s, "bounds": {"width": 1, "height": 1}, "pads": [%s]}' % (courtyard, pad % "null"),
        )
        for payload in payloads:
            with self.subTest(payload=payload):
                findings = self._check_with(f"print({payload!r})")
                self.assertEqual(_rules(findings), [("error", RULE_GEOMETRY)])

    def test_no_kicad_python_is_an_error(self) -> None:
        with patch.object(footprint_geometry, "_python_executable", lambda: None):
            findings = footprint_geometry.check_footprint(self.path, object_name="Part")
        self.assertEqual(_rules(findings), [("error", RULE_GEOMETRY)])
        self.assertIn("PRISM_KICAD_PYTHON", findings[0]["message"])

    def test_a_timeout_is_an_error(self) -> None:
        with patch.object(footprint_geometry, "GEOMETRY_TIMEOUT_SECONDS", 0.5):
            findings = self._check_with("import time; time.sleep(5)")
        self.assertIn("timed out", findings[0]["message"])

    def test_the_declared_name_selects_the_limit(self) -> None:
        output = _measurement(_soic8())
        output.pop("name")
        import json

        findings = self._check_with(f"print({json.dumps(json.dumps(output))})")
        (evidence,) = findings[0]["details"]
        self.assertEqual(evidence["name"], "Part_P1.27mm")


class KlcRunStatusTests(unittest.TestCase):
    """The geometry findings join the footprint's KLC run and drive its status."""

    def setUp(self) -> None:
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name)
        self.path = self.root / "Part.kicad_mod"
        self.path.write_text('(footprint "Part")\n', encoding="utf-8")

    def _install_checker(self, exit_code: int) -> Path:
        utils = self.root / "kicad-library-utils"
        (utils / "klc-check").mkdir(parents=True)
        body = (
            "import sys\n"
            "junit = sys.argv[sys.argv.index('--junit') + 1]\n"
            "open(junit, 'w').write('<testsuites/>')\n"
            f"sys.exit({exit_code})\n"
        )
        for name in ("check_symbol.py", "check_footprint.py"):
            (utils / "klc-check" / name).write_text(body, encoding="utf-8")
        return utils

    def _run(self, asset_type: str, geometry: list[dict[str, object]], utils: Path) -> tuple[str, list[str]]:
        calls: list[Path] = []

        def fake_check(path: Path, *, object_name: str) -> list[dict[str, object]]:
            calls.append(path)
            return geometry

        with (
            patch.object(settings, "CATALOG_KLC_UTILS_PATH", str(utils)),
            patch.object(settings, "CATALOG_KLC_FOOTPRINT_RULES", ""),
            patch.object(settings, "CATALOG_KLC_FOOTPRINT_EXCLUDE_RULES", ""),
            patch.object(footprint_geometry, "check_footprint", fake_check),
        ):
            status, _code, findings, _out, _err = CatalogKlcValidation.run_checker(
                asset_type, self.path, self.root / "report.junit.xml", object_name="Part"
            )
        self.calls = calls
        return status, [str(finding["rule_code"]) for finding in findings]

    def test_a_geometry_error_fails_a_passing_klc_run(self) -> None:
        error = footprint_geometry.failure_finding("crashed", "Part")
        status, rules = self._run("footprint", [error], self._install_checker(0))
        self.assertEqual(status, "failed")
        self.assertEqual(rules, [RULE_GEOMETRY])
        self.assertEqual(self.calls, [self.path])

    def test_a_geometry_warning_makes_a_passing_run_a_warning(self) -> None:
        pads = [_pad("1", -1.0, 0.0, courtyard_distance=0.3), _pad("2", 1.0, 0.0, courtyard_distance=0.3)]
        warning = geometry_findings({**_measurement(pads), "name": "Crystal_SMD_3225"}, object_name="Part")
        status, _rules_ = self._run("footprint", warning, self._install_checker(0))
        self.assertEqual(status, "warning")

    def test_information_keeps_the_klc_status(self) -> None:
        info = geometry_findings(_measurement(_soic8()), object_name="Part")
        status, rules = self._run("footprint", info, self._install_checker(2))
        self.assertEqual(status, "warning")
        self.assertEqual(rules, [RULE_GEOMETRY])

    def test_a_geometry_error_fails_a_skipped_klc_run(self) -> None:
        error = footprint_geometry.failure_finding("crashed", "Part")
        status, rules = self._run("footprint", [error], self.root / "absent")
        self.assertEqual(status, "failed")
        self.assertEqual(rules, [RULE_GEOMETRY])

    def test_a_skipped_klc_run_with_only_evidence_stays_skipped(self) -> None:
        info = geometry_findings(_measurement(_soic8()), object_name="Part")
        status, _rules = self._run("footprint", info, self.root / "absent")
        self.assertEqual(status, "skipped")

    def test_symbols_are_not_measured(self) -> None:
        status, rules = self._run("symbol", [footprint_geometry.failure_finding("x", "Part")], self._install_checker(0))
        self.assertEqual((status, rules), ("passed", []))
        self.assertEqual(self.calls, [])


class _ReadKernel:
    pass


def _run_row(asset_id: str, asset_type: str, status: str, tool_version: str) -> dict[str, object]:
    return {
        "id": f"run-{asset_id}",
        "component_id": "c1",
        "revision_id": "r1",
        "asset_id": asset_id,
        "asset_type": asset_type,
        "checker_type": f"klc_{asset_type}",
        "status": status,
        "error_count": 1 if status == "failed" else 0,
        "warning_count": 1 if status == "warning" else 0,
        "exit_code": 0,
        "tool_version": tool_version,
        "created_at": "",
        "finished_at": "",
    }


class _RecordingConnection:
    """Records the SQL of one KLC run; answers the run read-back with its id."""

    def __init__(self) -> None:
        self.calls: list[tuple[str, tuple[object, ...] | None]] = []

    def execute(self, sql: str, params: tuple[object, ...] | None = None) -> object:
        self.calls.append((sql, params))
        row = {"id": params[0] if params else ""} if sql.strip().startswith("SELECT * FROM asset_validation_runs") else None
        return type("Rows", (), {"fetchone": lambda _self: row})()


class _ReadModels:
    def validation_run_payload(self, row, *, include_findings=False, conn=None):
        return {"id": str(row["id"])}


class KlcRunRulesVersionTests(unittest.TestCase):
    """The summary treats a footprint run without the rules version as not run."""

    def test_a_footprint_run_records_the_geometry_rules(self) -> None:
        from app.services.catalog.runtime import CatalogRuntime

        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            runtime = CatalogRuntime(store_root=root / "store", database_path=root / "unused.db")
            klc = CatalogKlcValidation(revision_kernel=None, read_models=_ReadModels())  # type: ignore[arg-type]
            conn = _RecordingConnection()
            with (
                patch.object(settings, "CATALOG_KLC_UTILS_PATH", str(root / "absent")),
                patch.object(footprint_geometry, "check_footprint", return_value=[]),
            ):
                klc.run_klc_for_asset(
                    conn,
                    runtime,
                    component_id="c1",
                    revision_id="r1",
                    asset={
                        "id": "asset-1",
                        "asset_type": "footprint",
                        "name": "F",
                        "target_library": "L",
                        "target_name": "F",
                        "canonical_path": str(root / "F.kicad_mod"),
                    },
                )
        insert = next(params for sql, params in conn.calls if "INSERT INTO asset_validation_runs" in sql)
        self.assertIn(footprint_geometry.GEOMETRY_RULES, str(insert[10]).split())


class ValidationSummaryTests(unittest.TestCase):
    """The component status that the release gate reads."""

    ASSETS = [
        {"id": "sym", "asset_type": "symbol", "name": "S", "target_library": "L", "target_name": "S"},
        {"id": "fp", "asset_type": "footprint", "name": "F", "target_library": "L", "target_name": "F"},
    ]
    CURRENT = f"abc1234 {footprint_geometry.GEOMETRY_RULES}"

    def _summary(self, runs: dict[str, dict[str, object]]) -> dict[str, object]:
        from app.services.catalog.component_read_models import CatalogComponentReadModels

        models = CatalogComponentReadModels(_ReadKernel())  # type: ignore[arg-type]
        return models.component_validation_summary(None, "r1", self.ASSETS, preloaded_runs=runs)

    def test_a_symbol_warning_does_not_hide_a_skipped_footprint(self) -> None:
        summary = self._summary(
            {"sym": _run_row("sym", "symbol", "warning", "abc1234"), "fp": _run_row("fp", "footprint", "skipped", self.CURRENT)}
        )
        self.assertEqual(summary["status"], "skipped")

    def test_a_symbol_warning_does_not_hide_an_unchecked_footprint(self) -> None:
        summary = self._summary({"sym": _run_row("sym", "symbol", "warning", "abc1234")})
        self.assertEqual(summary["status"], "not_run")

    def test_a_footprint_run_before_the_geometry_rules_is_not_current(self) -> None:
        summary = self._summary(
            {"sym": _run_row("sym", "symbol", "passed", "abc1234"), "fp": _run_row("fp", "footprint", "passed", "abc1234")}
        )
        self.assertEqual(summary["status"], "not_run")
        footprint = next(asset for asset in summary["assets"] if asset["asset_type"] == "footprint")
        self.assertEqual(footprint["status"], "not_run")
        self.assertEqual(footprint["latest_run"]["status"], "passed")

    def test_current_runs_pass(self) -> None:
        summary = self._summary(
            {"sym": _run_row("sym", "symbol", "passed", "abc1234"), "fp": _run_row("fp", "footprint", "passed", self.CURRENT)}
        )
        self.assertEqual(summary["status"], "passed")


if __name__ == "__main__":
    unittest.main()
