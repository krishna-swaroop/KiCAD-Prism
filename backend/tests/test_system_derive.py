"""System Builder V4 derivation: B2B pin mapping, system nets, findings, exports, trace (P1-05).

The boards are the public mezzanine goldens (an ADM6 4x30 on the base, its
ADF6 partner on the top board's back), read through ``board_interface`` as a
view reads them. Their J1 carries no MPN in the fixture, so each test names one.
"""

from __future__ import annotations

import copy
import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core import errors  # noqa: E402
from app.services.design_bundle.errors import DesignDataPending  # noqa: E402
from app.systems import board_interface as bi, view as system_view  # noqa: E402

GOLDENS = Path(__file__).resolve().parents[2] / "native" / "parity" / "goldens"
COMMIT = "abcdef0"


def _golden(case: str, mpn: str | None) -> tuple[dict, dict]:
    folder = GOLDENS / case
    si = json.loads((folder / "system-interface.json").read_text())
    occ = json.loads((folder / "occurrences.json").read_text())
    for component in si["components"]:
        if component["reference"] == "J1":
            component["mpn"] = mpn
    return si, occ


BASE = _golden("sb-p2-mezz_base-F0", "ADM6-30")
TOP = _golden("sb-p2-mezz_top-F1", "ADF6-30")


def _datum(board: tuple[dict, dict]) -> dict:
    """The pin-field centre with the key towards A01, as a datasheet would give it for this footprint."""
    j1 = bi.compose(*board).component("J1")
    pads = [p.footprint_mm for p in j1.placement.pads if p.number]
    a01 = next(p.footprint_mm for p in j1.placement.pads if p.number == "A01")
    origin = [(max(x for x, _ in pads) + min(x for x, _ in pads)) / 2,
              (max(y for _, y in pads) + min(y for _, y in pads)) / 2, 0.0]
    return {"origin": origin, "normal": [0.0, 0.0, 1.0], "key": [1.0 if a01[0] > origin[0] else -1.0, 0.0, 0.0]}


def _part(cid: str, mpn: str, datum: dict | None) -> dict:
    return {"componentId": cid, "mpn": mpn, "name": mpn, "manufacturer": "Samtec", "category": "Connectors",
            "connector": True, "mount": "board", "datum": datum, "datumError": None}


def catalog(*, relation: str | None = "aligned", gap: float | None = 5.0, pin_map: dict | None = None,
            paired: bool = True, datums: bool = True, devices: dict | None = None) -> dict:
    pair = {"matedGapMm": gap, "matedGapTolMm": 0.1, "keyRelation": relation, "pinMap": pin_map}
    reverse = {**pair, "pinMap": None if pin_map is None else {b: a for a, b in pin_map.items()}}
    return {
        "parts": {"adm6-30": _part("m", "ADM6-30", _datum(BASE) if datums else None),
                  "adf6-30": _part("f", "ADF6-30", _datum(TOP) if datums else None),
                  "df40-80": _part("d", "DF40-80", None)},
        "devices": devices or {},
        "pairs": {"m|f": pair, "f|m": reverse} if paired else {},
    }


def board(occ_id: str, project: str) -> dict:
    return {"id": occ_id, "name": occ_id.upper(), "kind": "board", "source": {"projectId": project, "commit": COMMIT}}


def mate(cid: str = "m1", a: tuple = ("base", "J1"), b: tuple = ("top", "J1")) -> dict:
    return {"id": cid, "kind": "b2b", "a": {"occ": a[0], "conn": a[1]}, "b": {"occ": b[0], "conn": b[1]}}


def document(**parts) -> dict:
    doc = {"occurrences": [board("base", "base"), board("top", "top")], "connections": [mate()], "subports": [],
           "exports": [], "acceptedFindings": []}
    doc.update(parts)
    return doc


class Harness:
    def __init__(self, facts: dict, boards: dict | None = None, releases: dict | None = None) -> None:
        self.boards = {"base": BASE, "top": TOP, **(boards or {})}
        self.facts = facts
        self.asked: list = []
        self.service = system_view.ViewService(read_board=self.read_board, read_catalog=self.read_catalog,
                                               read_release=lambda s, n: (releases or {}).get((s, n)))

    def read_board(self, project: str, commit: str):
        value = self.boards[project]
        if isinstance(value, Exception):
            raise value
        return copy.deepcopy(value)

    def read_catalog(self, mpns, devices):
        self.asked.append((list(mpns), list(devices)))
        return self.facts

    def view(self, doc: dict) -> dict:
        return self.service.view({"id": "sys_1", "revision": 3, "etag": '"system:sys_1:3"', "document": doc})

    def trace(self, doc: dict, pin: str) -> dict:
        return self.service.trace({"id": "sys_1", "revision": 3, "etag": "e", "document": doc}, pin)


def codes(view: dict) -> list[str]:
    return sorted({f["code"] for f in view["findings"]})


class MappingTests(unittest.TestCase):
    def test_aligned_geometry_maps_every_pin_and_joins_the_nets(self) -> None:
        view = Harness(catalog()).view(document())
        connection = view["connections"][0]
        self.assertEqual((connection["status"], connection["basis"], len(connection["pins"])), ("mapped", "geometry", 120))
        self.assertTrue(all(r["a"]["number"] == r["b"]["number"] for r in connection["pins"]))
        self.assertEqual(view["findings"], [])
        self.assertEqual(len(view["nets"]), 60)
        self.assertEqual(view["nets"][0]["name"], "A_A01")
        self.assertEqual({n["occ"] for n in view["nets"][0]["nets"]}, {"base", "top"})
        self.assertEqual(connection["pair"]["keyRelation"], "aligned")

    def test_the_opposite_key_turns_the_mapping_and_the_names_disagree(self) -> None:
        view = Harness(catalog(relation="opposite")).view(document())
        connection = view["connections"][0]
        self.assertEqual(connection["status"], "mapped")
        self.assertEqual(connection["pins"][0]["a"]["number"], "A01")
        self.assertNotEqual(connection["pins"][0]["b"]["number"], "A01")
        self.assertEqual(codes(view), ["mate.net-name-differs"])
        self.assertIn("mate.net-name-differs:m1:A01", {f["key"] for f in view["findings"]})

    def test_either_leaves_the_order_open(self) -> None:
        view = Harness(catalog(relation="either")).view(document())
        self.assertEqual(view["connections"][0]["status"], "unmapped")
        self.assertEqual(codes(view), ["mate.unmapped-pins"])

    def test_a_pin_map_overrides_geometry(self) -> None:
        view = Harness(catalog(pin_map={"A01": "A02", "A02": "A01"})).view(document())
        connection = view["connections"][0]
        self.assertEqual((connection["status"], connection["basis"]), ("partial", "pin-map"))
        self.assertEqual([(r["a"]["number"], r["b"]["number"]) for r in connection["pins"]], [("A01", "A02"),
                                                                                              ("A02", "A01")])
        self.assertIn("mate.unmapped-pins", codes(view))

    def test_without_complete_pair_data_the_mate_stays_unmapped(self) -> None:
        for facts in (catalog(paired=False), catalog(gap=None), catalog(relation=None)):
            view = Harness(facts).view(document())
            self.assertEqual(view["connections"][0]["status"], "unmapped")
            self.assertEqual(codes(view), ["mate.pair-missing"])
            self.assertEqual(view["nets"], [])

    def test_a_part_without_a_datum_or_an_mpn_is_reported(self) -> None:
        view = Harness(catalog(datums=False)).view(document())
        self.assertEqual(view["connections"][0]["status"], "unmapped")
        self.assertEqual(codes(view), ["conn.datum-missing"])
        unknown = _golden("sb-p2-mezz_base-F0", "XYZ-1")
        j1 = next(c for c in unknown[0]["components"] if c["reference"] == "J1")
        next(s for s in unknown[1]["symbols"] if s["kiidPath"] == j1["portKey"])["properties"]["Prism.Connector"] = "yes"
        view = Harness(catalog(), boards={"base": unknown}).view(document())
        self.assertEqual(codes(view), ["conn.part-unresolved"])
        self.assertEqual(view["findings"][0]["key"], "conn.part-unresolved:base/J1")
        # Without the field or a catalog connector MPN, the fixture's J1 is not a connector at all.
        view = Harness(catalog(), boards={"base": _golden("sb-p2-mezz_base-F0", None)}).view(document())
        self.assertEqual(codes(view), ["mate.end-missing"])

    def test_a_right_angle_datum_needs_a_pin_map(self) -> None:
        facts = catalog()
        facts["parts"]["adm6-30"]["datum"] = {**facts["parts"]["adm6-30"]["datum"], "normal": [0.0, 1.0, 0.0]}
        self.assertEqual(codes(Harness(facts).view(document())), ["mate.unmapped-pins"])


class StructureFindingTests(unittest.TestCase):
    def test_a_connector_in_two_mates_and_a_missing_end(self) -> None:
        doc = document(occurrences=[board("base", "base"), board("top", "top"), board("top2", "top")],
                       connections=[mate(), mate("m2", b=("top2", "J1")), mate("m3", a=("base", "J99"))])
        view = Harness(catalog()).view(doc)
        self.assertIn("mate.conn-reused", codes(view))
        self.assertIn("mate.end-missing", codes(view))
        reused = next(f for f in view["findings"] if f["code"] == "mate.conn-reused")
        self.assertEqual(reused["items"], ["base", "m1", "m2"])

    def test_a_pending_board_makes_the_view_pending(self) -> None:
        view = Harness(catalog(), boards={"top": DesignDataPending(["x"])}).view(document())
        self.assertEqual((view["status"], view["retryAfterSeconds"]), ("pending", 3))
        self.assertEqual(view["connections"][0]["status"], "unknown")
        self.assertEqual(codes(view), ["source.pending"])

    def test_an_accepted_finding_is_kept_and_marked(self) -> None:
        accepted = [{"key": "mate.pair-missing:m1", "note": "pair data coming", "by": "ana", "at": "t"}]
        view = Harness(catalog(paired=False)).view(document(acceptedFindings=accepted))
        self.assertEqual(view["findings"][0]["accepted"], {"note": "pair data coming", "by": "ana", "at": "t"})
        self.assertEqual((view["counts"]["warning"], view["counts"]["accepted"]), (0, 1))

    def test_the_catalog_is_asked_once_with_every_board_mpn(self) -> None:
        harness = Harness(catalog())
        harness.view(document())
        (mpns, devices), = harness.asked
        self.assertIn("ADM6-30", mpns)
        self.assertIn("ADF6-30", mpns)
        self.assertEqual(devices, [])


class DeviceTests(unittest.TestCase):
    DEVICE = {"found": True, "componentId": "fpa", "isDevice": True, "errors": [], "interface": {"connectors": [{
        "name": "P1", "part": "DF40-80", "datum": None,
        "pins": [{"number": "P1-1", "pin": "1", "name": "TX", "type": "output"},
                 {"number": "P1-2", "pin": "2", "name": "RX", "type": "input"}],
        "pads": [{"number": "P1-1", "pin": "1", "x": 0, "y": 0}, {"number": "P1-2", "pin": "2", "x": 1, "y": 0}],
    }]}}

    def doc(self) -> dict:
        return document(occurrences=[board("base", "base"), {"id": "fpa", "name": "FPA", "kind": "device",
                                                             "source": {"componentId": "fpa", "revisionId": "r1"}}],
                        connections=[])

    def test_a_device_reads_its_stored_interface(self) -> None:
        view = Harness(catalog(devices={"fpa|r1": self.DEVICE})).view(self.doc())
        fpa = next(o for o in view["occurrences"] if o["id"] == "fpa")
        self.assertEqual(fpa["status"], "ready")
        self.assertEqual(fpa["connectors"][0]["part"]["mpn"], "DF40-80")
        self.assertEqual([p["number"] for p in fpa["connectors"][0]["pins"]], ["1", "2"])

    def test_device_errors_and_a_wrong_revision_are_findings(self) -> None:
        broken = {**self.DEVICE, "errors": [{"code": "device.model-missing", "message": "no 3D model is attached"}]}
        self.assertEqual(codes(Harness(catalog(devices={"fpa|r1": broken})).view(self.doc())), ["device.not-ready"])
        view = Harness(catalog(devices={"fpa|r1": {"found": False}})).view(self.doc())
        self.assertEqual(codes(view), ["source.failed"])

    def test_a_device_pin_map_mate_joins_a_board_net_and_flags_two_drivers(self) -> None:
        device = copy.deepcopy(self.DEVICE)
        device["interface"]["connectors"][0]["pins"][1]["type"] = "output"
        facts = catalog(devices={"fpa|r1": device})
        pair = {"matedGapMm": 1.0, "matedGapTolMm": None, "keyRelation": "aligned", "pinMap": {"A01": "1", "A02": "2"}}
        facts["pairs"].update({"m|d": pair, "d|m": {**pair, "pinMap": {"1": "A01", "2": "A02"}}})
        base = _golden("sb-p2-mezz_base-F0", "ADM6-30")
        for pin in next(c for c in base[0]["components"] if c["reference"] == "J1")["pins"]:
            if pin["pad"] == "A02":
                pin["pinTypes"] = ["output"]
        doc = self.doc()
        doc["connections"] = [mate("m1", b=("fpa", "P1"))]
        view = Harness(facts, boards={"base": base}).view(doc)
        self.assertEqual(view["connections"][0]["basis"], "pin-map")
        self.assertEqual(codes(view), ["mate.pin-count", "mate.pin-type-conflict", "mate.unmapped-pins"])
        net = next(n for n in view["nets"] if n["name"] == "A_A01")
        self.assertEqual(net["pins"], ["fpa/P1/1"])


class ExportTests(unittest.TestCase):
    def test_exports_carry_their_pins_and_report_broken_ends(self) -> None:
        doc = document(
            subports=[{"id": "can", "occ": "base", "conn": "J1", "name": "CAN", "pins": ["A01", "A02", "Z9"]}],
            exports=[{"id": "x1", "name": "CAN", "end": {"occ": "base", "conn": "J1", "subport": "can"}},
                     {"id": "x2", "name": "can", "end": {"occ": "top", "conn": "J1"}},
                     {"id": "x3", "name": "GONE", "end": {"occ": "top", "conn": "J77"}}],
        )
        view = Harness(catalog()).view(doc)
        x1 = next(e for e in view["exports"] if e["id"] == "x1")
        self.assertEqual([p["number"] for p in x1["pins"]], ["A01", "A02"])
        self.assertEqual(x1["connector"]["mpn"], "ADM6-30")
        self.assertEqual(len(x1["connector"]["pads"]), 2)
        self.assertEqual(codes(view), ["export.end-missing", "export.name-duplicate", "subport.pin-missing"])

    def test_a_package_ports_are_its_release_exports(self) -> None:
        inner = Harness(catalog()).view(document(exports=[{"id": "x1", "name": "MEZZ", "end": {"occ": "top",
                                                                                                "conn": "J1"}}]))
        release = {"exports": inner["exports"]}
        doc = document(occurrences=[board("base", "base"), {"id": "pkg", "name": "PKG", "kind": "package",
                                                            "source": {"systemId": "sys_in", "release": 1}}],
                       connections=[mate(b=("pkg", "MEZZ"))])
        view = Harness(catalog(), releases={("sys_in", 1): release}).view(doc)
        self.assertEqual((view["connections"][0]["status"], view["connections"][0]["basis"]), ("mapped", "geometry"))
        missing = Harness(catalog()).view(doc)
        self.assertIn("source.failed", codes(missing))


class TraceAndFilterTests(unittest.TestCase):
    def test_trace_follows_a_pin_across_the_mate(self) -> None:
        trace = Harness(catalog()).trace(document(), "base/J1/A01")
        self.assertEqual(trace["net"]["name"], "A_A01")
        self.assertEqual({(m["occ"], m["number"]) for m in trace["members"]} >= {("base", "A01"), ("top", "A01")}, True)
        unmated = Harness(catalog(paired=False)).trace(document(), "base/J1/A01")
        self.assertIsNone(unmated["net"])
        self.assertEqual({m["occ"] for m in unmated["members"]}, {"base"})
        with self.assertRaises(errors.NotFound):
            Harness(catalog()).trace(document(), "base/J1/ZZ")

    def test_filters_narrow_the_view(self) -> None:
        view = Harness(catalog(relation="opposite")).view(document())
        narrowed = system_view.filtered(view, connection="m1", severity="error")
        self.assertEqual(narrowed["findings"], [])
        self.assertEqual(len(narrowed["nets"]), len(view["nets"]))
        self.assertEqual(len(system_view.filtered(view, net="nope")["nets"]), 0)
        self.assertEqual(system_view.filtered(view, occurrence="base")["occurrences"][0]["id"], "base")

    def test_delta_lists_raised_and_cleared_findings(self) -> None:
        harness = Harness(catalog(paired=False))
        before = harness.view(document(connections=[]))
        after = harness.view(document())
        delta = system_view.delta(before, after)
        self.assertEqual([f["key"] for f in delta["findings"]["raised"]], ["mate.pair-missing:m1"])
        self.assertEqual(delta["connections"], [{"id": "m1", "before": None, "after": "unmapped"}])
        self.assertEqual(system_view.delta(after, before)["findings"]["cleared"], ["mate.pair-missing:m1"])


if __name__ == "__main__":
    unittest.main()
