"""What a harness prints: rows that match the engine's view, and a drawing that never hides an unknown."""

from __future__ import annotations

import csv
import io
import json
import unittest
from dataclasses import replace
from unittest.mock import patch

from app.core import errors
from app.release_studio.documents.layout import Image, Text
from app.systems import harness_drawing as drawing, harness_files as files, harness_outputs as outputs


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
        "id": "h1", "name": "Main", "links": [{"link": "l1"}], "defaults": {"endAllowanceMm": 10.0}, "proposed": [],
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

    def test_a_cut_that_lacks_a_length_is_marked_and_names_the_part(self) -> None:
        h = harness()
        known = {"strip": {"mm": 4.0, "basis": "part", "from": "PIN-22"}, "extra": {"mm": 10.0, "basis": "harness"}}
        h["wires"][1]["lengths"] = {"bundlesMm": 150.5, "a": {**known, "insertion": {"mm": None, "basis": "part", "from": "PIN-22", "missing": "PIN-22"}}, "b": known}
        row = outputs.wire_rows(h)[1]
        self.assertEqual((row["from_strip_mm"], row["to_strip_mm"], row["not_in_catalog"]), (4.0, 4.0, ["C1-1 insertion depth of PIN-22"]))
        self.assertEqual([r["strip_mm"] for r in outputs.connector_rows(h) if r.get("wire") == "W2"], [4.0])
        words = [w for sheet in printed(h) for w in sheet]
        self.assertIn("170.5*", words)
        h["wires"][1]["lengthBasis"] = "typed"
        self.assertEqual(outputs.wire_rows(h)[1]["not_in_catalog"], [])

    def test_a_size_in_mm2_has_its_own_column(self) -> None:
        h = harness()
        h["wires"][0] |= {"gauge": None, "sizeMm2": 0.5}
        self.assertEqual([(r["awg"], r.get("mm2")) for r in outputs.wire_rows(h)], [(None, 0.5), (24, None), (None, None)])
        h["wires"][0]["sizeMm2"] = 0.35
        self.assertIn(",0.35,white,", outputs.csv_text(outputs.WIRE_COLUMNS, outputs.wire_rows(h)))
        words = [w for sheet in printed(h) for w in sheet]
        self.assertIn("MM²", words)
        self.assertIn("0.35", words)
        self.assertNotIn("MM²", [w for sheet in printed(harness()) for w in sheet])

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

    def test_connectors_are_listed_as_they_are_looked_up(self) -> None:
        ends = [{"designator": name} for name in ("C10", "C2", "BP1", "C1")]
        self.assertEqual([e["designator"] for e in outputs.in_order(ends)], ["BP1", "C1", "C2", "C10"])

    def test_wires_cut_alike_are_one_cut_and_a_cable_is_cut_whole(self) -> None:
        ends = {"a": {"at": "c1", "cavity": "1"}, "b": {"at": "c2", "cavity": "7"}}
        strip = {"a": {"strip": {"mm": 4.0}}, "b": {"strip": {"mm": 5.0}}}
        loose = [_wire(f"w{n}", **ends, color=color, cutMm=100.0, lengthBasis="typed", lengths=strip) for n, color in ((4, "red"), (5, "red"), (6, "blue"))]
        h = harness()
        h["wires"] += [*loose, _wire("w7", **ends, comesWith="c2", cutMm=300.0, lengthBasis="bought")]
        h["bundles"][0]["estimated"] = True
        found = [tuple(r.get(k) for k in ("wires", "quantity", "kind", "color", "cut_length_mm", "length_source", "strip_a_mm", "strip_b_mm")) for r in outputs.cut_rows(h)]
        self.assertEqual(found, [(["W1"], 1, "Wire", "white", None, "Unknown", None, None), (["W4", "W5"], 2, "Wire", "red", 100.0, "Typed", 4.0, 5.0),
                                 (["W6"], 1, "Wire", "blue", 100.0, "Typed", 4.0, 5.0), (["CB1"], 1, "Cable", None, 170.5, "Estimated", None, None)])
        # An end that is stripped nobody knows how far is not one without a strip.
        h["wires"][3]["lengths"] = {"a": {"strip": {"mm": None, "missing": "PIN-22"}}, "b": {"strip": {"mm": None}}}
        self.assertEqual(outputs.cut_rows(h)[1]["unknown"], ["C1-1 strip length of PIN-22", "C2-7 strip length"])
        h["cables"][0]["bought"] = True
        self.assertNotIn("Cable", [r["kind"] for r in outputs.cut_rows(h)])

    def test_a_cable_has_the_strip_lengths_its_cores_share(self) -> None:
        def cut(*lengths: tuple[float | None, float | None]) -> dict:
            h = harness()
            # The second core runs the other way.
            at = [{"at": "c1", "cavity": "1"}, {"at": "c2", "cavity": "1"}]
            h["wires"] = [_wire(f"w{n}", *(at if n == 1 else at[::-1]), cable="cb1", core=str(n), cutMm=100.0, lengthBasis="typed",
                                lengths={"a": {"strip": {"mm": a}}, "b": {"strip": {"mm": b}}}) for n, (a, b) in enumerate(lengths, 1)]
            h["cables"] = [{**h["cables"][0], "wires": ["w1", "w2"]}]
            return outputs.cut_rows(h)[0]

        same = cut((4.0, 5.0), (5.0, 4.0))
        self.assertEqual((same["strip_a_mm"], same["strip_b_mm"], same["unknown"]), (4.0, 5.0, []))
        mixed = cut((4.0, 5.0), (6.0, 4.0))
        self.assertEqual((mixed["strip_a_mm"], mixed.get("strip_b_mm"), mixed["unknown"]), (4.0, None, ["One strip length for all cores"]))
        self.assertEqual(cut((4.0, None), (None, 4.0))["unknown"], ["C2-1 strip length"])

    def test_files_are_named_by_the_part_number_once_there_is_one(self) -> None:
        source = files.Source("sys_1", "Sat / 1", harness(), {}, 3, "2026-12-24", "r3")
        self.assertEqual(files.file_name(source, "wires.csv"), "Sat-1_Main_r3_wires.csv")
        numbered = replace(source, harness={**harness(), "partNumber": "CBL 100/2", "partRevision": "B"})
        self.assertEqual([files.file_name(numbered, name) for name in ("drawing.pdf", "all.zip")], ["CBL-100-2_revB_r3_drawing.pdf", "CBL-100-2_revB_r3.zip"])
        self.assertEqual(files.file_name(numbered, "drawing.pdf", True), "CBL-100-2_revB_r3_drawing-to-scale.pdf")
        long = replace(source, system="S" * 120, harness=harness(name="H" * 120))
        self.assertLess(len(files.file_name(long, "drawing.pdf", True)), 255)
        unnamed = replace(source, harness=harness(name="主"))
        self.assertEqual(files.file_name(unnamed, "bom.csv"), "Sat-1_H1_r3_bom.csv")

    def test_an_unknown_length_is_never_a_zero(self) -> None:
        wire, cable = self.read("bom.csv")
        self.assertEqual((wire["total_length_mm"], wire["unknown_lengths"]), ("170.5", "1"))
        self.assertEqual((cable["total_length_mm"], cable["unknown_lengths"]), ("", "1"))
        board, *tables = printed(harness())
        self.assertIn("B1  120.5 mm", board)
        self.assertIn("B2  Length unknown", board)
        self.assertTrue(any(v.startswith("Some lengths are unknown") for v in board))
        words = [v for t in tables for v in t]
        self.assertIn("170.5 + 1", " ".join(words))
        self.assertIn("Unknown", words)

    def test_a_wire_to_its_own_connectors_backshell_names_the_other_end(self) -> None:
        h = harness(wires=[_wire("w1", {"at": "c1", "cavity": "1"}, {"at": "c1", "land": "backshell"})])
        h["ends"][0]["pins"][0]["wires"] = ["w1"]
        h["ends"][1]["pins"][0]["wires"] = []
        found = {r["pin"]: (r["to"], r["to_pin"]) for r in outputs.connector_rows(h) if r.get("wire")}
        self.assertEqual(found, {"1": ("C1", "Backshell"), "Backshell": ("C1", "1")})

    def test_a_guess_never_prints_as_a_length_someone_gave(self) -> None:
        h = harness()
        h["bundles"][0]["estimated"] = True
        h["ends"][0]["pins"][0]["unchecked"] = ["contact"]
        self.assertEqual([r["length_source"] for r in outputs.wire_rows(h)], ["Unknown", "Estimated", "Typed"])
        words = [w for sheet in printed(h) for w in sheet]
        self.assertIn("Estimated", " ".join(words))
        self.assertTrue(any("~120.5 mm" in w for w in words))
        self.assertTrue(any("PIN-22*" in w for w in words))

    def test_a_shared_housing_is_listed_with_the_harness_that_brings_it(self) -> None:
        h = harness()
        h["ends"][0]["housingIn"] = "h2"
        view = {"harnesses": [h, {**harness(), "id": "h2", "name": "Deck"}]}
        line = outputs.bom_rows(outputs.harness(view, "h1"))[-1]
        self.assertEqual((line["mpn"], line["quantity"], line["description"], line["used_on"]), ("HSG-3", 0, "Shared, comes with Deck", ["C1"]))

    def test_every_row_says_which_version_it_is_of(self) -> None:
        about = {"system": "Sat", "harness": "Main", "part_number": "CBL-100", "part_revision": "B", "revision": "Draft", "date": "2026-12-24 09:12 UTC", "hidden_boards": ""}
        rows = list(csv.DictReader(io.StringIO(outputs.csv_text(("wire", "markers"), [{"wire": "W1", "markers": ["A 1", "B"]}, {"wire": "W2"}], about))))
        self.assertEqual({tuple(r[k] for k in outputs.ABOUT_COLUMNS) for r in rows}, {tuple(about.values())})
        self.assertEqual(rows[0]["markers"], "A 1 / B")

    def test_its_own_number_is_printed_and_a_labelled_connector_keeps_what_it_mates(self) -> None:
        h = {**harness(), "partNumber": "CBL-100", "partRevision": "B"}
        self.assertIn("Harness: H1, CBL-100 rev B", [w for sheet in printed(h) for w in sheet])
        self.assertEqual(outputs.part_name({**h, "partRevision": None}), "CBL-100")
        self.assertEqual(outputs.part_name({"partRevision": "B"}), "")
        self.assertEqual([outputs.place_name(p) for p in ({"name": "OBC J4", "label": "Main"}, {"label": "Main"}, {"name": "OBC J4"}, {})],
                         ["OBC J4 (Main)", "Main", "OBC J4", ""])

    def test_a_fuse_and_other_parts_are_on_the_drawing(self) -> None:
        h = harness()
        h["nodes"].append({"id": "f1", "designator": "F1", "kind": "fuse", "assembly": 1, "part": "HOLDER", "fuse": "FUSE", "value": "3 A"})
        h["bundles"][1]["parts"] = [{"part": "CLIP", "quantity": 3}, {"part": "FERRITE"}, {}]
        h["ends"][1]["parts"] = [{"part": "TIE"}]
        words = " | ".join(w for sheet in printed(h, {"h1/f1": {"lx": 40, "ly": 40}}) for w in sheet)
        for said in ("HOLDER FUSE", "3 × CLIP, FERRITE", "TIE"):
            self.assertIn(said, words)

    def test_the_systems_bom_says_which_harness_takes_what(self) -> None:
        def use(of: str | None, *names: str) -> dict:
            return {"harness": of, "quantity": len(names), "lengthMm": None, "unknownLengths": 0, "items": [{"id": n.lower(), "name": n} for n in names]}
        wire = {"kind": "wire", "mpn": "M22759", "quantity": 3, "lengthMm": 0.0, "unknownLengths": 3, "uses": [use("h1", "W1", "W2"), use("h2", "W1")]}
        feed = {"kind": "feed-through", "mpn": None, "quantity": 1, "lengthMm": None, "unknownLengths": 0, "uses": [use(None, "PC1")]}
        first, second = outputs.system_bom_rows({"harnesses": [harness(), harness(id="h2", name="Deck")], "bom": [wire, feed]})
        self.assertEqual((first["used_on"], first["total_length_mm"], first["unknown_lengths"]), ("Main: W1 W2; Deck: W1", None, 3))
        self.assertEqual((second["used_on"], second["mpn"]), ("PC1", None))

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

    def test_notes_and_pictures_have_a_sheet_and_their_numbers_are_on_the_layout(self) -> None:
        from PIL import Image as Opened

        def read(name: str) -> bytes:
            if name == "gone.png":
                raise errors.NotFound()
            out = io.BytesIO()
            Opened.new("RGB", (30, 20), "red").save(out, format="JPEG")
            return out.getvalue()

        h = harness(notes=[{"text": "Tie every 50 mm.", "at": ["c1", "b1"]}, {"text": "Bake it.\nLet it cool. " + "word " * 900}],
                    pictures=[{"file": "a.jpg", "caption": "Latch side up", "at": ["c2"]}, {"file": "gone.png"}])
        title = drawing.Title(system="Sat", revision=3, date="2026-12-22", file="x.pdf")
        with (patch("app.release_studio.documents.worksheet._drawing_sheet_elements", _elements),
              patch("app.release_studio.documents.worksheet.prism_kicad_generator_digest", lambda: "")):
            board, *sheets = drawing.sheets(h, {}, title, picture=read)
        words = [[e.value for e in s.elements if isinstance(e, Text)] for s in (board, *sheets)]
        self.assertEqual((words[0].count("1"), words[0].count("2")), (2, 0))
        self.assertIn("ABOUT THIS DRAWING", words[0])
        said = [w for sheet in words[1:] for w in sheet]
        for wanted in ("BUILD NOTES", "Tie every 50 mm.", "C1, B1", "Let it cool.", "Latch side up", "C2", "This picture is missing from storage"):
            self.assertTrue(any(w.startswith(wanted) for w in said), wanted)
        self.assertEqual(" ".join(said).count("word"), 900)
        placed = [e for s in sheets for e in s.elements if isinstance(e, Image)]
        self.assertEqual([(e.width_px, round(e.rect.width / e.rect.height, 2)) for e in placed], [(30, 1.5)])
        self.assertNotIn("BUILD NOTES", [w for sheet in printed(harness()) for w in sheet])

    def test_notes_stay_on_their_sheets_however_long(self) -> None:
        notes = [{"text": "https://example.com/" + "x" * 400, "at": ["c1"] * 1 + [f"w{i}" for i in range(1, 90)]}, *[{"text": "Short", "at": ["c1", "b1"]}] * 40]
        wires = [_wire(f"w{i}", {"at": "c1", "cavity": "1"}, {"at": "c2", "cavity": "1"}) for i in range(1, 90)]
        h = harness(notes=notes, pictures=[{"file": "bad.png", "caption": "C", "at": [f"w{i}" for i in range(1, 90)]}], wires=wires)
        title = drawing.Title(system="Sat", revision=3, date="2026-12-22", file="x.pdf")
        with (patch("app.release_studio.documents.worksheet._drawing_sheet_elements", _elements),
              patch("app.release_studio.documents.worksheet.prism_kicad_generator_digest", lambda: "")):
            board, *sheets = drawing.sheets(h, {}, title, picture=lambda name: b"")
        for sheet in (board, sheets[0]):
            for e in sheet.elements:
                if isinstance(e, Text) and e.value not in ("x",):
                    wide = drawing.text_width(e.value, e.size)
                    left = e.x - (wide / 2 if e.anchor == "middle" else wide if e.anchor == "end" else 0)
                    self.assertTrue(-1 <= left and left + wide <= sheet.width + 1, (e.value[:40], left, wide))
        self.assertTrue(any(isinstance(e, Text) and e.value.startswith("This picture is missing") for s in sheets for e in s.elements))

    def patched(self) -> dict:
        """H1 from C1 to PC1, whose other half is on H2."""
        first = {**harness()["ends"][0], "pins": [_pin("1", "+3V3", wires=["w1"])], "saver": {"part": "SAVE-1"}}
        end = _end("c3", "PC1", [_pin("1", "+3V3", wires=["w1"])], kind="patch", patch="pc1", half="a", part="PATCH-P")
        near = harness(ends=[first, end], nodes=[], cables=[], bundles=[],
                       wires=[_wire("w1", {"at": "c1", "cavity": "1"}, {"at": "c3", "cavity": "1"})])
        far = harness(id="h2", name="Deck", ends=[{**end, "half": "b"}])
        patch_ = {"id": "pc1", "name": "PC1", "part": "FEED", "harnesses": [["h1"], ["h2"]]}
        return {"harnesses": [near, far], "patches": [patch_]}

    def test_the_mating_list_names_the_far_harness_and_the_savers(self) -> None:
        found = outputs.harness(self.patched(), "h1")
        rows = [(r["connector"], r["mates"], r["mates_part"], r["mates_harnesses"], r["saver"]) for r in outputs.mating_rows(found)]
        self.assertEqual(rows, [("C1", "RADIO J4", None, [], "SAVE-1"), ("C3", "PC1", "FEED", ["Deck"], None)])
        words = [v for s in printed(found) for v in s]
        self.assertIn("MATING LIST", words)
        self.assertIn("Deck", words)
        self.assertNotIn("MATING LIST", [v for s in printed(harness()) for v in s])
        with self.assertRaises(outputs.HarnessNotFound):
            outputs.harness(self.patched(), "h9")

    def test_csv_guards_formula_leads_and_keeps_numbers_numeric(self) -> None:
        from app.services.catalog.metadata_csv import CSV_SPREADSHEET_TEXT_GUARD

        about = {"system": "=SYS", "harness": "+H1", "part_number": "-PN", "part_revision": "@R1", "revision": 3, "date": "2026-12-24", "hidden_boards": ""}
        rows = [
            {"wire": "W1", "signal": "+3V3", "awg": -1, "mm2": 0.35, "cut_length_mm": -12.5, "note": '=HYPERLINK("http://x","click")',
             "markers": ["-2+3", "OK"], "label": "\t=1+1", "from": "C1", "to": "C2"},
            {"wire": "W2", "signal": "GND", "awg": 24, "mm2": None, "cut_length_mm": 100.0, "note": "\r@SUM(1,2)", "markers": [], "label": "normal",
             "from": "C1", "to": "C2"},
        ]
        parsed = list(csv.DictReader(io.StringIO(outputs.csv_text(outputs.WIRE_COLUMNS, rows, about))))
        g = CSV_SPREADSHEET_TEXT_GUARD
        self.assertEqual(parsed[0]["signal"], f"{g}+3V3")
        self.assertEqual(parsed[0]["note"], f'{g}=HYPERLINK("http://x","click")')
        self.assertEqual(parsed[0]["markers"], f"{g}-2+3 / OK")
        self.assertEqual(parsed[0]["label"], f"{g}\t=1+1")
        self.assertEqual(parsed[1]["note"], f"{g}\r@SUM(1,2)")
        # About columns with formula leads are guarded too; numeric revision stays numeric.
        self.assertEqual((parsed[0]["system"], parsed[0]["harness"], parsed[0]["part_number"], parsed[0]["part_revision"], parsed[0]["revision"]),
                         (f"{g}=SYS", f"{g}+H1", f"{g}-PN", f"{g}@R1", "3"))
        # Numeric cells (including negative numbers) stay unguarded numeric text.
        self.assertEqual((parsed[0]["awg"], parsed[0]["mm2"], parsed[0]["cut_length_mm"]), ("-1", "0.35", "-12.5"))
        self.assertEqual((parsed[1]["signal"], parsed[1]["awg"], parsed[1]["cut_length_mm"], parsed[1]["label"]), ("GND", "24", "100", "normal"))

    def test_machine_csvs_keep_exact_names_while_spreadsheet_csvs_are_guarded(self) -> None:
        from app.services.catalog.metadata_csv import CSV_SPREADSHEET_TEXT_GUARD

        h = harness(
            continuity={"nets": [{"points": [{"at": "c1", "cavity": "+"}, {"at": "c2", "cavity": "-"}], "wires": ["w1"]}], "parts": []},
        )
        h["ends"][0]["pins"][0] = _pin("+", "+3V3", wires=["w1"])
        h["ends"][1]["pins"][0] = _pin("-", "+3V3", wires=["w1"])
        h["wires"][0] |= {"a": {"at": "c1", "cavity": "+"}, "b": {"at": "c2", "cavity": "-"}, "signal": "+3V3", "markers": ["-W1", "=A1-W2"], "label": "+12V"}
        h["bom"][0]["mpn"] = "=PART-1"
        h["ends"][0]["label"] = "+PLUG"
        source = files.Source("sys_1", "Sat", h, {}, 1, "2026-12-24", "r1", base_url="https://prism.example")
        options = files.Options(label=("connectors", "bundles", "wires"))

        def read_csv(name: str) -> list[dict[str, str]]:
            return list(csv.DictReader(io.StringIO(files.make(source, name, options).decode("utf-8-sig"))))

        g = CSV_SPREADSHEET_TEXT_GUARD
        # Spreadsheet CSVs guard formula-leading text cells.
        self.assertEqual(read_csv("wires.csv")[0]["signal"], f"{g}+3V3")
        self.assertEqual(read_csv("connectors.csv")[0]["pin"], f"{g}+")
        self.assertEqual(read_csv("bom.csv")[0]["mpn"], f"{g}=PART-1")
        self.assertEqual(read_csv("matings.csv")[0]["label"], f"{g}+PLUG")
        self.assertEqual(read_csv("continuity.csv")[0]["from_pin"], f"{g}+")
        # Machine and label-printer CSVs keep exact raw names without the invisible guard.
        tester_row = read_csv("tester.csv")[0]
        self.assertEqual((tester_row["from_pin"], tester_row["to_pin"], tester_row["signal"]), ("+", "-", "+3V3"))
        cut_row = read_csv("cut-list.csv")[0]
        self.assertEqual(cut_row["markers"], "-W1 / =A1-W2")
        label_rows = read_csv("labels.csv")
        wire_label = next(r for r in label_rows if r["kind"] == "Wire")
        self.assertEqual(wire_label["name"], "+3V3 +12V")
        for machine_csv in ("tester.csv", "cut-list.csv", "labels.csv"):
            self.assertNotIn(g, files.make(source, machine_csv, options).decode("utf-8-sig"), machine_csv)

    def test_dense_400_pin_housing_merges_pin_strips_instead_of_400_polygons(self) -> None:
        from app.release_studio.documents.layout import Polyline

        pins = [_pin(str(n), wires=[f"w{n}"] if n <= 20 else []) for n in range(1, 401)]
        h = harness(ends=[_end("c1", "BIG J1", pins)], nodes=[], bundles=[], wires=[], cables=[], bom=[])
        sheet = drawing._formboard(h, {}, False).build()
        polys = [e for e in sheet.elements if isinstance(e, Polyline)]
        # 3 housing strokes + <= 8 merged column strips (far fewer than 400 polygons).
        self.assertLess(len(polys), 20)

    def test_make_all_reuses_derived_rows_labels_and_continuity(self) -> None:
        from app.systems import harness_continuity, harness_labels

        h = harness(continuity={"nets": [{"points": [{"at": "c1", "cavity": "1"}, {"at": "c2", "cavity": "7"}], "wires": ["w1"]}], "parts": []})
        h["bundles"][1]["lengthMm"] = 50.0
        source = files.Source("sys_1", "Sat", h, {}, 1, "2026-12-24", "r1", base_url="https://prism.example")
        options = files.Options(label=("connectors", "bundles", "wires"))
        with (patch("app.release_studio.documents.worksheet._drawing_sheet_elements", _elements),
              patch("app.release_studio.documents.worksheet.prism_kicad_generator_digest", lambda: ""),
              patch.object(outputs, "wire_rows", wraps=outputs.wire_rows) as wire_spy,
              patch.object(harness_labels, "labels", wraps=harness_labels.labels) as label_spy,
              patch.object(harness_continuity, "rows", wraps=harness_continuity.rows) as cont_spy):
            archive, left_out = files.make_all(source, options)
        self.assertEqual(left_out, [])
        self.assertTrue(archive)
        self.assertEqual(wire_spy.call_count, 1)
        self.assertEqual(label_spy.call_count, 1)
        self.assertEqual(cont_spy.call_count, 1)


class BoughtPartTests(unittest.TestCase):
    """A pre-wired C2, and C1 on the ready-made CB1."""

    def setUp(self) -> None:
        base = harness()
        first, second = base["ends"]
        cable = {"id": "cb1", "designator": "CB1", "kind": "cable", "part": "CABLE", "bought": True, "wires": ["w1"], "cutMm": 300.0}
        self.h = {**base, "cables": [cable], "ends": [{**first, "comesWith": "cb1"}, {**second, "finish": "prewired", "part": "PIGTAIL"}],
                  "wires": [{**base["wires"][0], "cable": "cb1", "core": "1", "comesWith": "cb1", "lengthBasis": "bought", "cutMm": 300.0}, *base["wires"][1:]]}

    def test_the_lists_say_what_each_wire_comes_with(self) -> None:
        wire = outputs.wire_rows(self.h)[0]
        self.assertEqual((wire["comes_with"], wire["length_source"], wire["part"]), ("CB1", "Bought", None))
        rows = {r["connector"]: r for r in outputs.mating_rows(self.h)}
        self.assertEqual([(rows[c]["part"], rows[c]["finish"]) for c in ("C1", "C2")], [(None, "Comes with CB1"), ("PIGTAIL", "Pre-wired")])

    def test_a_label_names_no_housing_that_is_not_bought(self) -> None:
        from app.systems import harness_labels

        details = [found.detail for found in harness_labels.labels(self.h, "sys_1", "http://prism", ["connectors"])]
        self.assertEqual(details, ["", "PIGTAIL"])

    def test_the_drawing_names_them(self) -> None:
        titles = [t.title for t in drawing._connector_tables(self.h)]
        self.assertIn("Comes with CB1", titles[0])
        self.assertIn("PIGTAIL", titles[1])
        self.assertIn("Ready-made cable", drawing._cable_table(self.h)[0].rows[0][1])


if __name__ == "__main__":
    unittest.main()
