"""The continuity checklist: every reading a tester makes, and what it should be."""

from __future__ import annotations

import unittest
from unittest.mock import patch

from app.release_studio.documents.layout import Text
from app.systems import harness_continuity as continuity, harness_drawing as drawing
from tests.test_systems_harness_outputs import _elements, _end, _pin, _wire, harness


def point(at: str, cavity: str | None = None, **rest) -> dict:
    return {"at": at, "cavity": cavity, "land": None, "wire": None, **rest}


def checked(**changes) -> dict:
    """``harness()``: pin 1 of C1, pin 7 of C2 and C1's shell are one net through the splice."""
    nets = [{"points": [point("c1", "1"), point("c1", land="backshell"), point("c2", "7")], "wires": ["w1", "w2", "w3"]}]
    return {**harness(), "continuity": {"nets": nets, "parts": []}, **changes}


def parted(*parts: tuple[str, str, str | None]) -> dict:
    """A 9-pin connector with a net on pins 1 and 2 at each end, and ``parts`` between the two."""
    pins = [_pin(str(n), wires=[f"w{n}"] if n < 3 else []) for n in range(1, 10)]
    return checked(ends=[_end("c1", "A J1", pins)], bundles=[], cables=[], bom=[],
                  nodes=[{"id": i, "designator": i.upper(), "kind": kind, "value": value, "assembly": 1} for i, kind, value in parts],
                  wires=[_wire("w1", {"at": "c1", "cavity": "1"}, {"at": "r1", "cavity": "1"}, signal="CAN_P"),
                         _wire("w2", {"at": "c1", "cavity": "2"}, {"at": "r1", "cavity": "2"}, signal="CAN_N")],
                  continuity={"nets": [{"points": [point("c1", "1")], "wires": ["w1"]}, {"points": [point("c1", "2")], "wires": ["w2"]}],
                              "parts": [{"id": i, "nets": [0, 1]} for i, *_ in parts]})


class ContinuityTests(unittest.TestCase):
    def test_a_net_is_read_from_one_point_to_each_other(self) -> None:
        found = [r for r in continuity.rows(checked()) if r["check"] == "Continuity"]
        self.assertEqual([(r["from"], r["from_pin"], r["to"], r["to_pin"], r["signal"]) for r in found],
                         [("C1", "1", "C1", "Backshell", "+3V3"), ("C1", "1", "C2", "7", "+3V3")])
        self.assertEqual(found[0]["wires"], ["W1", "W2", "W3"])

    def test_a_part_says_what_it_reads_and_where_its_nets_are_not_open(self) -> None:
        found = continuity.rows(parted(("r1", "resistor", "120R")))
        self.assertEqual([(r["number"], r["check"], r["expect"]) for r in found],
                         [(1, "Part", "R1: 120R"), (2, "Isolation", "Open, but for R1 120R"), (3, "Isolation", "Open, but for R1 120R"),
                          (4, "Empty pins", "Open")])
        self.assertEqual(found[-1]["from_pin"], "3–9")

    def test_a_tester_is_told_what_joins_from_pin_to_pin(self) -> None:
        found = [tuple(r.get(k) for k in continuity.TESTER_COLUMNS) for r in continuity.tester_rows(checked())]
        self.assertEqual(found, [("C1", "1", "C1", "Backshell", "Wire", "Joined", "+3V3"), ("C1", "1", "C2", "7", "Wire", "Joined", "+3V3")])
        through = [(r["type"], r["from_pin"], r["to_pin"], r["expect"]) for r in continuity.tester_rows(parted(("r1", "resistor", "120R")))]
        self.assertEqual(through, [("Resistor", "1", "2", "R1: 120R")])

    def test_a_tester_is_not_taught_what_stays_open_or_cannot_be_told_apart(self) -> None:
        facing = parted(("d1", "diode", None), ("d2", "diode", None))
        facing["continuity"]["nets"].append({"points": [], "wires": []})
        facing["continuity"]["parts"] = [{"id": "d1", "nets": [0, 2]}, {"id": "d2", "nets": [1, 2]}]
        self.assertEqual([r["check"] for r in continuity.rows(facing)][0], "Part")
        self.assertEqual(continuity.tester_rows(facing), [])
        hidden = checked()
        hidden["continuity"]["nets"][0]["points"][2]["cavity"] = "hidden"
        with self.assertRaises(continuity.PinsHidden):
            continuity.tester_rows(hidden)

    def test_a_fuse_reads_closed(self) -> None:
        reads = [continuity.rows(parted(("r1", "fuse", value)))[0]["expect"] for value in ("3 A", None)]
        self.assertEqual(reads, ["R1: closed, 3 A", "R1: closed"])

    def test_parts_in_series_are_read_from_end_to_end(self) -> None:
        h = parted(("r1", "fuse", "3 A"), ("f2", "fuse", None))
        h["wires"].append(_wire("w3", {"at": "r1", "cavity": "2"}, {"at": "f2", "cavity": "1"}))
        nets = [*h["continuity"]["nets"], {"points": [], "wires": ["w3"]}]
        h["continuity"] = {"nets": nets, "parts": [{"id": "r1", "nets": [0, 2]}, {"id": "f2", "nets": [1, 2]}]}
        first, *opens, _ = continuity.rows(h)
        self.assertEqual((first["from_pin"], first["to_pin"], first["expect"], first["wires"]),
                         ("1", "2", "R1: closed, 3 A, F2: closed, in series", ["W1", "W3", "W2"]))
        self.assertEqual([r["expect"] for r in opens], ["Open, but for R1 3 A and F2"] * 2)
        # A diode in the chain is read the way it conducts.
        h["nodes"][1]["kind"] = "diode"
        h["continuity"]["parts"][1]["nets"] = [1, 2]
        self.assertEqual((continuity.rows(h)[0]["from_pin"], continuity.rows(h)[0]["expect"]), ("2", "F2: conducts this way only, R1: closed, 3 A, in series"))

    def test_parts_that_branch_or_block_are_all_named(self) -> None:
        def reads(*parts: tuple[str, str, str | None, int, int]) -> list[str]:
            """Nets 0 and 1 have a probe, 2 and 3 none."""
            h = parted(*(p[:3] for p in parts))
            nets = [*h["continuity"]["nets"], *({"points": [], "wires": []} for _ in range(2))]
            return [r["expect"] for r in continuity.rows({**h, "continuity": {"nets": nets, "parts": [{"id": p[0], "nets": list(p[3:])} for p in parts]}})]

        fuses = reads(("f1", "fuse", None, 0, 2), ("f2", "fuse", None, 0, 2), ("f3", "fuse", None, 2, 1))
        self.assertEqual(fuses[:2], ["F1, F2, F3: closed", "Open, but for F1 and F2 and F3"])
        ladder = reads(("r1", "resistor", "1k", 0, 2), ("r2", "resistor", "1k", 2, 1), ("r3", "resistor", "1k", 0, 3), ("r4", "resistor", "1k", 3, 1))
        self.assertEqual(ladder[0], "R1: 1k, R2: 1k, R3: 1k, R4: 1k, combined")
        mixed = reads(("f1", "fuse", None, 0, 2), ("f2", "fuse", None, 0, 2), ("d1", "diode", None, 2, 1))
        self.assertEqual(mixed[0], "F1: closed, F2: closed, D1: diode, combined, conducts this way only")
        both = reads(("d1", "diode", None, 0, 2), ("d2", "diode", None, 2, 0), ("f1", "fuse", None, 2, 1))
        self.assertEqual(both[0], "D1: diode, D2: diode, F1: closed, combined")
        with patch.object(continuity, "_STEPS", 0):
            unread = reads(("f1", "fuse", None, 0, 2), ("d1", "diode", None, 2, 1))
        self.assertEqual(unread[0], "Joined by F1, D1: not worked out")
        self.assertEqual(reads(("d1", "diode", None, 0, 2), ("d2", "diode", None, 1, 2))[0], "D1, D2, in series: open both ways")

    def test_branched_parts_are_read_the_way_they_conduct(self) -> None:
        def run(*parts: tuple[str, int, int]) -> continuity.Run:
            """Nets 0 and 1 have a probe, 2 has none."""
            return continuity._between([{"points": [1]}, {"points": [1]}, {"points": []}], [{"id": p, "nets": [a, b]} for p, a, b in parts],
                                       {p: a for p, a, _ in parts if p.startswith("d")})[0]

        fuses = (("f1", 0, 2), ("f2", 0, 2))
        self.assertEqual(run(*fuses, ("d1", 1, 2)).way, (1, 0))
        self.assertEqual(run(*fuses, ("d1", 2, 1)).way, (0, 1))
        self.assertTrue(run(("d1", 0, 2), ("d2", 0, 2), ("d3", 1, 2)).blocked)

    def test_more_ways_than_can_be_followed_still_name_every_part_and_net(self) -> None:
        stages = 40
        nets = [{"points": [1]}, {"points": [1]}, {"points": [1]}, *({"points": []} for _ in range(stages - 1))]
        line = [0, *range(3, 3 + stages - 1), 1]
        parts = [{"id": f"f{2 * n + side}", "nets": [line[n], line[n + 1]]} for n in range(stages) for side in (1, 2)]
        parts += [{"id": "r1", "nets": [3, 4]}, {"id": "r2", "nets": [4, 2]}]
        runs = continuity._between(nets, parts, {})
        self.assertEqual([r.way for r in runs], [(0, 1), (0, 2), (1, 2)])
        self.assertEqual({len(r.parts) for r in runs}, {len(parts)})

    def test_parts_side_by_side_name_each_other(self) -> None:
        first, second, *_ = continuity.rows(parted(("r1", "resistor", None), ("d1", "diode", None)))
        self.assertEqual(first["expect"], "R1: value not set, with D1 across it")
        self.assertEqual(second["expect"], "D1: conducts this way only, with R1 across it")

    def test_pins_are_run_together_only_when_they_count_up(self) -> None:
        self.assertEqual(continuity._runs(["1", "2", "4", "5", "6", "A", "B", "9"]), "1, 2, 4–6, A, B, 9")
        self.assertEqual(continuity._runs(["A08", "A09", "A10", "B11", "B12", "B13", "B2"]), "A08–A10, B11–B13, B2")

    def test_the_checklist_has_every_check_and_room_to_write(self) -> None:
        with (patch("app.release_studio.documents.worksheet._drawing_sheet_elements", _elements),
              patch("app.release_studio.documents.worksheet.prism_kicad_generator_digest", lambda: "")):
            title = drawing.Title(system="Sat", revision=3, date="2026-12-23", file="x.pdf")
            words = [e.value for s in continuity.sheets(parted(("r1", "resistor", "120R")), title) for e in s.elements if isinstance(e, Text)]
        for word in ("SERIAL NUMBER", "READING", "OK", "3–9"):
            self.assertIn(word, words)

    def test_an_older_revision_says_to_export_again(self) -> None:
        with self.assertRaises(continuity.NoChecks):
            continuity.rows(harness())
        with self.assertRaises(continuity.NothingToCheck):
            continuity.rows(checked(wires=[]))


if __name__ == "__main__":
    unittest.main()
