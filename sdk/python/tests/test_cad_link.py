"""Drawing a harness in SolidCraft, against a stand-in design kept in memory."""

from __future__ import annotations

import copy
import math
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from prism.cad_link import KEY, Drawing  # noqa: E402
from prism.solidcraft import SolidCraftError  # noqa: E402


class Design:
    """The few commands the drawing uses."""

    def __init__(self) -> None:
        self.notes: dict = {}
        self.wires: dict = {}
        self.parameters: dict = {}
        self.tubes: dict = {}
        self.bent: dict = {}
        self.sketch = self.editing = None
        self.active, self.refuse, self.count, self.calls = True, None, 0, []

    def designs(self):
        return [{"document_id": "d1", "name": "Sat", "active": self.active}]

    def inspect(self, document, *, sketches):
        drawn = [{"id": self.sketch, "name": "Main", "wires": copy.deepcopy(list(self.wires.values()))}] if self.sketch else []
        return {"metadata": copy.deepcopy(self.notes), "sketches": drawn if sketches else [], "active_sketch": self.editing}

    def routes(self, document, *, skip=None):
        return [] if skip else [{"name": "Main"}]

    def curve(self, document, sketch, wire):
        return {"from": wire["start"], "to": wire["end"], "lengthMm": math.dist(wire["start"], wire["end"])}

    def paths(self, document, sketch, folder):
        return self.bent

    def command(self, name, document, /, **p):
        self.calls.append(name)
        if name == self.refuse:
            raise SolidCraftError("no room")
        self.count += 1
        if name == "sketch.create3d":
            self.sketch = self.count
            return {"sketch": self.sketch}
        if name == "sketch.spline3d":
            curve = f"w{self.count}"
            self.wires[curve] = {"id": curve, "start": p["points"][0], "end": p["points"][-1]}
            return {"curves": [curve]}
        if name == "sketch.delete":
            for curve in p["entities"]:
                del self.wires[curve]
        if name == "document.metadata.set":
            self.notes[p["key"]] = copy.deepcopy(p["value"])
        if name == "parameters.add":
            self.parameters[p["name"]] = p["expression"]
        if name == "parameters.change":
            if "delete" in p:
                del self.parameters[p["delete"]]
            else:
                self.parameters[p["name"]] = p["expression"]
        if name == "solid.pipe":
            self.tubes[self.count] = p["name"]
            return {"feature": self.count}
        if name == "timeline.delete":
            del self.tubes[p["feature"]]
        return {}


def view(*bundles, name="Main"):
    points = sorted({p for b in bundles for p in b[1:3]})
    return {"harnesses": [{"id": "h1", "name": name, "ends": [{"id": p} for p in points], "nodes": [],
                           "bundles": [{"id": b[0], "a": b[1], "b": b[2], "diameterMm": b[3] if len(b) > 3 else None} for b in bundles]}]}


class DrawingTests(unittest.TestCase):
    def setUp(self) -> None:
        self.cad = Design()
        self.drawing = Drawing(self.cad, {"document_id": "d1", "name": "Sat"}, "sys_1", "h1", cache=Path("."))

    def test_bundles_meet_at_one_point_and_are_drawn_once(self) -> None:
        layout = {"h1/c1": {"lx": 0, "ly": 0}, "h1/n1": {"lx": 80, "ly": 20}}
        harness = view(("b1", "c1", "n1"), ("b2", "n1", "c2"))
        self.assertEqual(self.drawing.draw(harness, layout), ["drew B1, B2"])
        first, second = self.cad.wires.values()
        self.assertEqual((first["start"], first["end"]), ([0, 0, 0], [80, -20, 0]))
        self.assertEqual(second["start"], first["end"])
        self.cad.calls.clear()
        self.assertEqual(self.drawing.draw(harness, layout), [])
        self.assertEqual(self.cad.calls, [])

    def test_a_new_bundle_starts_where_its_neighbour_was_dragged_to(self) -> None:
        self.drawing.draw(view(("b1", "c1", "n1")), {})
        next(iter(self.cad.wires.values()))["end"] = [5, 6, 7]
        self.drawing.draw(view(("b1", "c1", "n1"), ("b2", "n1", "c2")), {})
        self.assertEqual(list(self.cad.wires.values())[1]["start"], [5, 6, 7])

    def test_a_bundle_counts_once_someone_has_moved_it(self) -> None:
        self.drawing.draw(view(("b1", "c1", "n1"), ("b2", "n1", "c2")), {})
        self.assertEqual(self.drawing.routes(), [])
        list(self.cad.wires.values())[1]["end"] = [5, 6, 7]
        self.assertEqual([r["name"] for r in self.drawing.routes()], ["h1/b2"])

    def test_a_tube_follows_the_diameter(self) -> None:
        self.assertEqual(self.drawing.draw(view(("b1", "c1", "c2", 6.0)), {}), ["drew B1", "sized B1"])
        self.drawing.draw(view(("b1", "c1", "c2", 7.5)), {})
        self.assertEqual((self.cad.parameters, list(self.cad.tubes.values())), ({"h1_b1_od": "7.5 mm"}, ["B1"]))

    def test_a_tube_that_does_not_fit_leaves_nothing_behind_and_is_tried_again(self) -> None:
        self.cad.refuse = "solid.pipe"
        said = self.drawing.draw(view(("b1", "c1", "c2", 60.0)), {})
        self.assertEqual((said[-1], self.cad.parameters), ("B1 has no tube: no room", {}))
        self.cad.refuse = None
        self.assertEqual(self.drawing.draw(view(("b1", "c1", "c2", 60.0)), {}), ["sized B1"])

    def test_a_drawn_shape_is_replaced_only_when_asked(self) -> None:
        self.drawing.draw(view(("b1", "c1", "c2", 6.0)), {})
        before = dict(self.cad.wires)
        split = view(("b1", "c1", "n1", 6.0), ("b2", "n1", "c2", 6.0))
        self.assertIn("B1 changed shape in Prism", self.drawing.draw(split, {})[0])
        self.assertEqual(self.cad.wires, before)
        self.drawing.draw(split, {}, redraw=True)
        self.assertEqual((len(self.cad.wires), sorted(self.cad.tubes.values())), (2, ["B1", "B2"]))

    def test_a_refused_drawing_is_taken_back(self) -> None:
        self.cad.refuse = "sketch.spline3d"
        with self.assertRaises(SolidCraftError):
            self.drawing.draw(view(("b1", "c1", "c2")), {})
        self.assertEqual((self.cad.calls[-1], self.cad.notes), ("sketch.cancel", {}))

    def test_it_waits_while_someone_is_drawing_or_elsewhere(self) -> None:
        self.assertFalse(self.drawing.busy())
        self.cad.editing = 4
        self.assertTrue(self.drawing.busy())
        self.cad.editing, self.cad.active = None, False
        self.assertTrue(self.drawing.busy())

    def test_two_harnesses_share_a_design(self) -> None:
        self.cad.notes[KEY] = {"sys_1/h2": {"sketch": 99, "name": "Other", "bundles": {}}}
        self.drawing.draw(view(("b1", "c1", "c2")), {})
        self.assertEqual(sorted(self.cad.notes[KEY]), ["sys_1/h1", "sys_1/h2"])

    def test_a_leg_that_ends_partway_along_a_bundle_cuts_it(self) -> None:
        layout = {"h1/c1": {"lx": 0, "ly": 0}, "h1/c2": {"lx": 200, "ly": 0}, "h1/c3": {"lx": 100, "ly": -80}, "h1/n1": {"lx": 100, "ly": 0}}
        self.drawing.draw(view(("b1", "c1", "n1"), ("b2", "n1", "c2"), ("b3", "n1", "c3", 5.0)), layout)
        trunk, _, leg = self.cad.wires.values()
        self.assertEqual({p["asDrawn"] for p in self.drawing.sketch()["pieces"]}, {True})
        leg["start"], trunk["end"] = [40, 0, 0], [100, 0, 0]
        self.cad.bent = {trunk["id"]: [[0, 0, 0], [50, 0, 0], [100, 0, 0]]}
        drawn = self.drawing.sketch()
        self.assertEqual([(p["curve"], p["from"], p["to"], p["lengthMm"]) for p in drawn["pieces"][:2]],
                         [(trunk["id"], [0, 0, 0], [40, 0, 0], 40), (trunk["id"], [40, 0, 0], [100, 0, 0], 60)])
        self.assertEqual((drawn["places"]["n1"], drawn["places"]["c3"]), ([100, 0, 0], [100, 80, 0]))

    def test_taking_the_shape_keeps_the_curves_that_are_there(self) -> None:
        layout = {"h1/c1": {"lx": 0, "ly": 0}, "h1/c2": {"lx": 200, "ly": 0}, "h1/c3": {"lx": 100, "ly": -80}, "h1/n1": {"lx": 100, "ly": 0}}
        self.drawing.draw(view(("b1", "c1", "n1", 6.0), ("b2", "n1", "c2"), ("b3", "n1", "c3", 5.0)), layout)
        w1, w2, w3 = self.cad.wires
        self.cad.wires[w3]["start"] = [40, 0, 0]
        before = copy.deepcopy(self.cad.wires)
        self.assertIn("drawn another way", self.drawing.draw(view(("b1", "c1", "n1")), layout, reshaped=True)[0])
        shape = {"state": "same", "points": {"c1": [0, 0, 0], "n2": [40, 0, 0], "c3": [100, 80, 0], "n1": [100, 0, 0], "c2": [200, 0, 0]}, "bundles": [
            {"id": "b1", "a": "c1", "b": "n2", "curves": [w1]}, {"id": "b4", "a": "n2", "b": "n1", "curves": [w1]},
            {"id": "b2", "a": "n1", "b": "c2", "curves": [w2]}, {"id": "b3", "a": "n2", "b": "c3", "curves": [w3]}]}
        self.assertTrue(self.drawing.adopt(shape))
        self.assertFalse(self.drawing.adopt(shape))
        now = view(("b1", "c1", "n2", 6.0), ("b4", "n2", "n1", 8.0), ("b2", "n1", "c2"), ("b3", "n2", "c3", 5.0))
        self.assertEqual(self.drawing.draw(now, layout), ["sized B1"])
        self.assertEqual((self.cad.wires, self.cad.parameters["h1_b1_od"], sorted(self.cad.tubes.values())), (before, "8.0 mm", ["B1", "B3"]))

    def test_a_design_noted_by_an_older_link_is_still_known(self) -> None:
        self.drawing.draw(view(("b1", "c1", "c2")), {})
        curve = next(iter(self.cad.wires))
        self.cad.notes[KEY]["sys_1/h1"] = {"sketch": self.cad.sketch, "name": "Main", "bundles": {"b1": {"curve": curve, "a": "c1", "b": "c2", "mm": 6.0}}}
        self.assertEqual(self.drawing.draw(view(("b1", "c1", "c2", 6.0)), {}), [])
        self.assertEqual(self.drawing.sketch()["drawn"], [{"bundle": "b1", "a": "c1", "b": "c2", "curves": [curve]}])


if __name__ == "__main__":
    unittest.main()
