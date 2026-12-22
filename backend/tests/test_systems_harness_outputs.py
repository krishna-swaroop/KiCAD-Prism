"""What a harness prints: rows that match the engine's view, and a drawing that never hides an unknown."""

from __future__ import annotations

import csv
import io
import json
import unittest
from unittest.mock import patch

from app.release_studio.documents.layout import Text
from app.systems import harness_drawing as drawing, harness_outputs as outputs


def _pin(number: str, net: str | None = None, **rest) -> dict:
    return {"number": number, "name": f"P{number}", "net": net, "reserved": False, "wires": [], "contact": None, "seal": None,
            "plug": None, **rest}


def _end(item: str, name: str, pins: list[dict], **rest) -> dict:
    return {"id": item, "designator": item.upper(), "kind": "connector", "name": name, "assembly": 1, "pins": pins, **rest}


def _wire(item: str, a: dict, b: dict, **rest) -> dict:
    return {"id": item, "designator": item.upper(), "a": a, "b": b, "signal": None, "gauge": 24, "cutFrom": None, "cutMm": None,
            "lengthBasis": None, "route": [], "assembly": 1, **rest}


def harness(**changes) -> dict:
    """Two wires and a shield from C1: one to C2 past a branch, one to a splice. B2 has no length."""
    return {
        "id": "h1", "name": "Main", "links": ["l1"], "defaults": {"endAllowanceMm": 10.0}, "assemblies": [{"number": 1, "name": "Piece 1", "ends": ["c1", "c2"], "bom": []}], "proposed": [],
        "ends": [
            _end("c1", "RADIO J4", [_pin("1", "+3V3", wires=["w1", "w2"], contact="PIN-22"), _pin("2", "~{RST}", reserved=True), _pin("3", plug="PLUG-1")],
                 part="HSG-3", accessories=[{"kind": k} for k in ("backshell", "boot", "strain relief", "label")]),
            _end("c2", "OBC J1", [_pin("7", "+3V3", wires=["w1"])]),
        ],
        "nodes": [{"id": "bp1", "designator": "BP1", "kind": "branch", "assembly": 1, "coverings": [{"kind": "boot"}]},
                  {"id": "s1", "designator": "S1", "kind": "splice", "assembly": 1}],
        "bundles": [
            {"id": "b1", "designator": "B1", "a": "c1", "b": "bp1", "wires": ["w1", "w2"], "lengthMm": 120.5, "diameterMm": 4.25,
             "minBendMm": None, "coverings": [{"kind": k} for k in ("braid", "tape", "sleeve", "heat-shrink")]},
            {"id": "b2", "designator": "B2", "a": "bp1", "b": "c2", "wires": ["w1"], "diameterMm": None, "minBendMm": None},
            {"id": "b3", "designator": "B3", "a": "bp1", "b": "s1", "wires": ["w2"], "lengthMm": 30.0, "diameterMm": None, "minBendMm": None}],
        "wires": [
            _wire("w1", {"at": "c1", "cavity": "1"}, {"at": "c2", "cavity": "7"}, signal="+3V3", color="white", stripe="red", route=["b1", "b2"], markers=["J4-1"]),
            _wire("w2", {"at": "c1", "cavity": "1"}, {"at": "s1"}, signal="+3V3", route=["b1", "b3"], cutMm=170.5, lengthBasis="bundles", cable="cb1", core="1"),
            _wire("w3", {"at": "c1", "land": "backshell"}, {"at": "s1"}, cable="cb1", core="S", gauge=None, cutMm=170.5, lengthBasis="typed")],
        "cables": [{"id": "cb1", "designator": "CB1", "kind": "cable", "wires": ["w2", "w3"], "cutMm": 170.5, "shielded": True}],
        "bom": [{"kind": "wire", "mpn": "M22759", "manufacturer": None, "description": "24 AWG", "quantity": 2, "lengthMm": 170.5, "unknownLengths": 1, "items": ["W1", "W2"]},
                {"kind": "cable", "mpn": None, "manufacturer": None, "description": None, "quantity": 1, "lengthMm": 0.0, "unknownLengths": 1, "items": ["CB1"]}],
        **changes}


def _elements(op: str, generator: str) -> tuple:
    """The title block's own words, without the binary that lays it out."""
    block = json.loads(op)
    return tuple(Text(0, 0, str(v)) for v in (*block["title_block"]["comments"].values(), block["title_block"]["rev"], block["sheet_count"]))


def printed(h: dict, layout: dict | None = None, **title) -> list[list[str]]:
    given = {"system": "Sat", "revision": 3, "date": "2026-12-22", "file": "x.pdf", **title}
    with (patch("app.release_studio.documents.worksheet._drawing_sheet_elements", _elements),
          patch("app.release_studio.documents.worksheet.prism_kicad_generator_digest", lambda: "")):
        return [[e.value for e in s.elements if isinstance(e, Text)] for s in drawing.sheets(h, layout or {}, drawing.Title(**given))]


class HarnessOutputTests(unittest.TestCase):
    def read(self, name: str) -> list[dict]:
        columns, rows = outputs.TABLES[name]
        return list(csv.DictReader(io.StringIO(outputs.csv_text(columns, rows(harness())))))

    def test_the_wire_list_names_both_ends_and_where_each_length_is_from(self) -> None:
        first, second, shield = self.read("wires.csv")
        self.assertEqual([first[k] for k in ("wire", "from", "from_connector", "from_pin", "to_connector", "to_pin", "to_pin_name", "bundles")],
                         ["W1", "C1", "RADIO J4", "1", "OBC J1", "7", "P7", "B1 B2"])
        self.assertEqual((first["cut_length_mm"], first["length_source"]), ("", "Unknown"))
        self.assertEqual((second["cut_length_mm"], second["length_source"], second["cable"]), ("170.5", "Bundles", "CB1"))
        self.assertEqual((shield["from_pin"], shield["to"], shield["length_source"]), ("Backshell", "S1", "Typed"))

    def test_a_connector_table_has_every_cavity_and_every_wire_on_it(self) -> None:
        rows = [(r["connector"], r["pin"], r["status"], r["wire"], r["to"], r["to_pin"]) for r in self.read("connectors.csv")]
        self.assertEqual(rows, [("C1", "1", "Wired", "W1", "C2", "7"), ("C1", "1", "Wired", "W2", "S1", ""), ("C1", "2", "Reserved", "", "", ""),
                                ("C1", "3", "Plugged", "", "", ""), ("C1", "Backshell", "Wired", "W3", "S1", ""), ("C2", "7", "Wired", "W1", "C1", "1")])

    def test_an_unknown_length_is_never_a_zero(self) -> None:
        wire, cable = self.read("bom.csv")
        self.assertEqual((wire["length_mm"], wire["unknown_lengths"]), ("170.5", "1"))
        self.assertEqual((cable["length_mm"], cable["unknown_lengths"]), ("", "1"))
        board, *tables = printed(harness())
        self.assertIn("B1  120.5 mm", board)
        self.assertIn("B2  Length unknown", board)
        self.assertTrue(any(v.startswith("Some lengths are unknown") for v in board))
        words = [v for t in tables for v in t]
        self.assertIn("170.5 + 1", " ".join(words))
        self.assertIn("Unknown", words)

    def test_the_drawing_says_which_version_it_is(self) -> None:
        self.assertIn("Status: Exported, CDR", printed(harness(), label="CDR")[0])
        sheets = printed(harness(), revision=None, partial=True)
        for words in sheets:
            self.assertIn("Status: Draft, not an exported revision", words)
            self.assertIn("Draft", words)
            self.assertIn("Some boards are hidden from whoever made this copy", words)
            self.assertIn(str(len(sheets)), words)

    def test_the_drawing_follows_the_layout_and_takes_any_harness(self) -> None:
        laid = {"h1/c1": {"lx": 0, "ly": 0}, "h1/c2": {"lx": 0, "ly": 900}, "h1/bp1": {"lx": 0, "ly": 400}}
        self.assertEqual(drawing._places(laid, harness())["c2"].at, (0.0, 900.0))
        self.assertEqual(drawing._places(laid, harness())["c1"].way, (0.0, 1.0))
        printed(harness(), laid)
        bare = [{**w, "route": []} for w in harness()["wires"]]
        self.assertIn("1 not routed", printed(harness(bundles=[], wires=bare), {})[0])
        printed(harness(bundles=[], wires=bare), {f"h1/{k}": {"lx": 5, "ly": 5} for k in ("c1", "c2", "bp1", "s1")})
        self.assertEqual(len(printed(harness(ends=[], nodes=[], bundles=[], wires=[], cables=[], bom=[]))), 1)

    def test_a_long_harness_prints_every_row(self) -> None:
        pins = [_pin(str(n), "NET_Ω_\u200b" + "LONG" * 20, wires=[f"w{n}"]) for n in range(1, 401)]
        wires = [_wire(f"w{n}", {"at": "c1", "cavity": str(n)}, {"at": "c2", "cavity": str(n)}, signal=f"SIG{n}") for n in range(1, 401)]
        sheets = printed(harness(ends=[_end("c1", "A J1", pins), _end("c2", "B J1", pins)], nodes=[], bundles=[], wires=wires, cables=[], bom=[]))
        self.assertIn("400 not routed", sheets[0])
        words = [v for s in sheets[1:] for v in s]
        for n in (1, 200, 400):
            self.assertEqual(words.count(f"W{n}"), 3)

    def patched(self) -> dict:
        """C1 to C2 past a patch pair, C4 and C5."""
        pair = [_end("c4", None, [_pin("1", "+3V3", wires=["w1"])], kind="inline", mate="c5", part="PATCH-P", label="PNL-1"),  # type: ignore[arg-type]
                _end("c5", None, [_pin("1", "+3V3", wires=["w4"])], kind="inline", mate="c4", part="PATCH-S", assembly=2)]  # type: ignore[arg-type]
        first, second = harness()["ends"]
        run = {"wires": ["w1"], "lengthMm": 80.0, "diameterMm": None, "minBendMm": None}
        return harness(
            ends=[{**first, "pins": [_pin("1", "+3V3", wires=["w1"])]}, {**second, "assembly": 2, "pins": [_pin("7", "+3V3", wires=["w4"])]}, *pair], nodes=[], cables=[],
            bundles=[{"id": "b1", "designator": "B1", "a": "c1", "b": "c4", **run}, {"id": "b2", "designator": "B2", "a": "c5", "b": "c2", **run, "wires": ["w4"]}],
            wires=[_wire("w1", {"at": "c1", "cavity": "1"}, {"at": "c4", "cavity": "1"}, route=["b1"]),
                   _wire("w4", {"at": "c5", "cavity": "1"}, {"at": "c2", "cavity": "7"}, route=["b2"], assembly=2)],
            assemblies=[{"number": 1, "name": "Radio side", "ends": ["c1", "c4"], "bom": harness()["bom"][:1]}, {"number": 2, "name": "OBC side", "ends": ["c2", "c5"], "bom": []}])

    def test_a_piece_is_only_what_is_built_with_the_end_asked_for(self) -> None:
        whole = self.patched()
        part = outputs.piece(whole, "c2")
        self.assertEqual((part["name"], [e["id"] for e in part["ends"]], part["bom"]), ("Main OBC side", ["c2", "c5"], []))
        self.assertEqual([[i["id"] for i in part[k]] for k in ("wires", "bundles", "cables")], [["w4"], ["b2"], []])
        self.assertEqual(len(outputs.piece(whole, "c4")["bom"]), 1)
        with self.assertRaises(outputs.PieceNotFound):
            outputs.piece(whole, "c9")
        words = [v for s in printed(part) for v in s]
        self.assertTrue(any(v.startswith("One of 2 pieces of Main") for v in words))
        self.assertNotIn("W1", words)

    def test_the_mating_list_has_each_board_connector_and_each_pair_once(self) -> None:
        whole = self.patched()

        def rows(h: dict) -> list[tuple]:
            return [(r["connector"], r["piece"], r["mates"], r["mates_part"], r["mates_piece"]) for r in outputs.mating_rows(h)]

        self.assertEqual(rows(whole), [("C1", "Radio side", "RADIO J4", None, None), ("C2", "OBC side", "OBC J1", None, None),
                                       ("C4", "Radio side", "C5", "PATCH-S", "OBC side")])
        self.assertEqual(rows(outputs.piece(whole, "c2")), [("C2", "OBC side", "OBC J1", None, None), ("C5", "OBC side", "C4", "PATCH-P", "Radio side")])
        self.assertIn("MATING LIST", [v for s in printed(whole) for v in s])
        self.assertNotIn("MATING LIST", [v for s in printed(harness()) for v in s])


if __name__ == "__main__":
    unittest.main()
