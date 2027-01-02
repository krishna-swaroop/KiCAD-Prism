"""Drawing a harness in SolidCraft, against a stand-in design kept in memory."""

from __future__ import annotations

import copy
import json
import math
import re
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
        self.pipes: dict = {}
        self.bent: dict | None = None
        self.sketch = self.editing = None
        self.refused = 0
        self.points: dict = {}
        self.parts: dict = {}
        self.active, self.refuse, self.count, self.calls, self.inside = True, None, 0, [], 0

    def designs(self):
        return [{"document_id": "d1", "name": "Sat", "active": self.active}]

    def inspect(self, document, *, sketches):
        drawn = [{"id": self.sketch, "name": "Main", "wires": copy.deepcopy(list(self.wires.values()))}] if self.sketch else []
        return {"metadata": copy.deepcopy(self.notes), "sketches": drawn if sketches else [], "active_sketch": self.editing}

    def routes(self, document, *, skip=None, state=None):
        return [] if skip else [{"name": "Main"}]

    def curves(self, document, sketch, wires):
        return {w["id"]: {"from": w["start"], "to": w["end"], "lengthMm": math.dist(w["start"], w["end"])} for w in wires}

    def all_curves(self, document, sketches):
        return {sketch: self.curves(document, sketch, wires) for sketch, wires in sketches.items()}

    def batch(self, commands, document=None, *, coalesce_parameters=False):
        """All or nothing, as SolidCraft's is."""
        before = copy.deepcopy(self.parameters)
        try:
            return [self.command(c["id"], document, **c["params"]) for c in commands]
        except SolidCraftError:
            self.parameters = before
            raise

    def paths(self, document, sketch, folder, *, wires=None):
        return copy.deepcopy(self.points) if self.bent is None else self.bent

    def _ends(self, curve):
        self.wires[curve] = {"id": curve, "start": self.points[curve][0], "end": self.points[curve][-1],
                             "points": 24 * (len(self.points[curve]) - 1) + 1}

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
            self.points[curve] = [[*q] for q in p["points"]]
            self._ends(curve)
            return {"curves": [curve]}
        if name == "sketch.move3d":
            points = self.points[p["wire"]]
            if p["index"] >= len(points):
                self.refused += 1
                raise SolidCraftError("no drawn point")
            was = points[p["index"]]
            now = [*p["to"]] if "to" in p else [a + b for a, b in zip(was, p["by"])]
            # Points joined to it move too.
            for curve, others in self.points.items():
                self.points[curve] = [[*now] if q == was else q for q in others]
                if curve in self.wires:
                    self._ends(curve)
        if name == "component.list":
            return {"active": self.inside, "components": [{"id": 0, "name": "Sat", "bodies": [], "occurrences": []}, *(
                {"id": n, "name": item, "bodies": [], "occurrences": [{"id": n, "parent": 0, "name": item, "transform": [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [*at, 1]]}]}
                for n, (item, at) in enumerate(self.parts.items(), 1))]}
        if name == "component.metadata":
            item = [*self.parts][p["component"] - 1]
            return {"properties": {"prism.system": "sys_1", "prism.source": "x", "prism.items": f'{{"{p["component"]}": "{item}"}}'}}
        if name == "sketch.delete":
            for curve in p["entities"]:
                del self.wires[curve]
        if name == "document.metadata.set":
            if not re.fullmatch(r"[a-z]+(\.[A-Za-z0-9_-]+)+", p["key"]):
                raise SolidCraftError("not a design property")
            self.notes[p["key"]] = copy.deepcopy(p["value"])
        if name == "document.metadata.remove":
            self.notes.pop(p["key"], None)
        if name == "parameters.add":
            self.parameters[p["name"]] = p["expression"]
        if name == "parameters.change":
            if "delete" in p:
                del self.parameters[p["delete"]]
            else:
                self.parameters[p["name"]] = p["expression"]
        if name == "solid.pipe":
            self.tubes[self.count] = p["name"]
            self.pipes[self.count] = {"diameter": p["diameter"], "path": list(p["path"])}
            return {"feature": self.count}
        if name == "document.inspect":
            return {"params": [{"name": n} for n in self.parameters], "timeline": [{"id": n, "type": "PipeFeature"} for n in self.tubes]}
        if name == "timeline.inspect":
            return {"definition": self.pipes[p["feature"]]}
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

    def test_a_tube_whose_note_was_undone_is_taken_up_again(self) -> None:
        drawn = view(("b1", "c1", "c2", 6.0))
        self.drawing.draw(drawn, {})
        note = self.cad.notes["io.prism.link.sys_1.h1"]["bundles"]["b1"]
        tube = note.pop("tube")
        del note["mm"]
        self.assertEqual((self.drawing.draw(drawn, {}), list(self.cad.tubes)), (["sized B1"], [tube]))
        # One made along other curves, or a size without its tube, is made anew.
        for spoil in (lambda: self.cad.pipes[tube].update(path=["old"]), self.cad.tubes.clear):
            note = self.cad.notes["io.prism.link.sys_1.h1"]["bundles"]["b1"]
            del note["tube"], note["mm"]
            spoil()
            self.assertEqual((self.drawing.draw(drawn, {}), list(self.cad.tubes.values()), self.cad.parameters), (["sized B1"], ["B1"], {"h1_b1_od": "6.0 mm"}))

    def test_a_tube_deleted_by_hand_does_not_stop_a_shape_being_taken(self) -> None:
        self.drawing.draw(view(("b1", "c1", "c2", 6.0)), {})
        command = self.cad.command

        def refuse(name, document, /, **p):
            if name == "timeline.delete":
                raise SolidCraftError(f"timeline.delete: invalid parameters for `timeline.delete`: no feature `{p['feature']}`")
            return command(name, document, **p)

        self.cad.command = refuse
        self.assertTrue(self.drawing.adopt({"state": "same", "bundles": [], "points": {}}))
        self.assertEqual(self.cad.parameters, {})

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
        self.assertEqual((self.cad.calls[-2], self.cad.notes), ("sketch.cancel", {}))

    def test_it_waits_while_someone_is_drawing_or_elsewhere(self) -> None:
        self.assertFalse(self.drawing.busy())
        self.cad.editing = 4
        self.assertTrue(self.drawing.busy())
        self.cad.editing, self.cad.active = None, False
        self.assertTrue(self.drawing.busy())
        self.cad.active, self.cad.editing, self.cad.inside = True, None, 7
        self.assertTrue(self.drawing.busy())

    def test_two_harnesses_share_a_design(self) -> None:
        self.cad.notes[KEY] = {"sys_1/h2": {"sketch": 99, "name": "Other", "bundles": {}}}
        self.drawing.draw(view(("b1", "c1", "c2")), {})
        self.assertEqual(sorted(self.cad.notes), [KEY, f"{KEY}.sys_1.h1"])
        # Its note leaves the one all harnesses shared; the other's stays.
        self.cad.notes = {KEY: {"sys_1/h2": {"sketch": 99}, "sys_1/h1": self.cad.notes[f"{KEY}.sys_1.h1"]}}
        self.assertEqual(self.drawing.draw(view(("b1", "c1", "c2", 3.0)), {}), ["sized B1"])
        self.assertEqual((list(self.cad.notes[KEY]), len(self.cad.wires)), (["sys_1/h2"], 1))
        self.assertEqual(self.cad.notes[f"{KEY}.sys_1.h1"]["bundles"]["b1"]["mm"], 3.0)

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

    def test_a_shaped_curve_is_told_point_by_point_and_read_once(self) -> None:
        self.drawing.draw(view(("b1", "c1", "n1"), ("b2", "n1", "c2")), {})
        self.assertNotIn("points", self.drawing.sketch()["pieces"][0])
        curve = next(iter(self.cad.wires.values()))
        start, curve["end"] = curve["start"], [90, 0, 0]
        self.cad.bent = {curve["id"]: [start, [30, 20, 0], [60, 20, 0], [90, 0, 0]]}
        reads, paths = [], self.cad.paths
        self.cad.paths = lambda *a, **_: reads.append(1) or paths(*a)
        first = self.drawing.sketch()["pieces"]
        self.assertEqual(first[0]["points"], [start, [30, 20, 0], [60, 20, 0], [90, 0, 0]])
        self.assertEqual((self.drawing.sketch()["pieces"], len(reads)), (first, 1))
        curve["end"] = [95, 0, 0]
        self.drawing.sketch()
        self.assertEqual(len(reads), 2)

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


def placed(harness, at):
    """The view with parts ``at`` places, each end 10 mm above its part and facing up."""
    for end in harness["harnesses"][0]["ends"]:
        if end["id"] in at:
            x, y, z = at[end["id"]]
            end.update(name=f"{end['id']} J1", occ=f"o-{end['id']}", at={"pointMm": [x, y, z + 10], "normal": [0, 0, 1]})
        else:
            end.setdefault("name", None)
    nodes = [e for e in harness["harnesses"][0]["ends"] if e["id"].startswith("n")]
    harness["harnesses"][0].update(ends=[e for e in harness["harnesses"][0]["ends"] if e not in nodes], nodes=nodes)
    return {**harness, "places": [{"id": f"o-{e}", "translationMm": [*p], "rotation": [0, 0, 0, 1]} for e, p in at.items()]}


class SeatTests(unittest.TestCase):
    AT = {"c1": [0, 0, 0], "c2": [300, 0, 0], "c3": [0, 300, 0]}

    def setUp(self) -> None:
        self.cad = Design()
        self.drawing = Drawing(self.cad, {"document_id": "d1", "name": "Sat"}, "sys_1", "h1", cache=Path("."))

    def see(self, at=None):
        return placed(view(("b1", "c1", "n1"), ("b2", "n1", "c2"), ("b3", "n1", "c3", 5.0)), at or self.AT)

    def test_bundles_leave_their_connectors_straight_and_meet_between_them(self) -> None:
        self.drawing.draw(self.see(), {})
        first, second, _ = self.cad.points.values()
        self.assertEqual((first[0], first[1], first[-1]), ([0, 0, 10], [0, 0, 30], [100, 100, 10]))
        self.assertEqual((second[0], second[3], second[4]), (first[-1], [300, 0, 30], [300, 0, 10]))
        self.assertEqual(self.drawing.routes(), [])

    def test_an_untouched_drawing_goes_with_its_parts(self) -> None:
        self.drawing.draw(self.see(), {})
        said = self.drawing.draw(self.see({**self.AT, "c1": [30, 0, 60]}), {})
        self.assertEqual(said, ["moved the ends of Main at c1 J1"])
        first, second, _ = self.cad.points.values()
        self.assertEqual((first[0], first[1], first[-1], second[0]), ([30, 0, 70], [30, 0, 90], [110, 100, 30], [110, 100, 30]))
        self.assertEqual(self.drawing.routes(), [])
        self.assertEqual(self.drawing.draw(self.see({**self.AT, "c1": [30, 0, 60]}), {}), [])

    def test_a_shaped_bundle_keeps_its_shape_but_for_the_end(self) -> None:
        self.drawing.draw(self.see(), {})
        w1, _, w3 = self.cad.wires
        self.cad.command("sketch.move3d", "d1", wire=w1, index=2, to=[7, 8, 9])
        self.cad.command("sketch.move3d", "d1", wire=w1, index=4, to=[90, 90, 90])
        self.drawing.draw(self.see({**self.AT, "c1": [0, 0, 5], "c3": [0, 400, 0]}), {})
        self.assertEqual(self.cad.points[w1], [[0, 0, 15], [0, 0, 35], [7, 8, 9], self.cad.points[w1][3], [90, 90, 90]])
        self.assertEqual((self.cad.points[w3][0], self.cad.points[w3][4]), ([90, 90, 90], [0, 400, 10]))
        self.assertEqual([r["name"] for r in self.drawing.routes()], ["h1/b1", "h1/b2", "h1/b3"])
        # A refusal shows as an error in SolidCraft's window.
        self.assertEqual(self.cad.refused, 0)

    def test_a_part_moved_in_the_design_takes_its_end_along(self) -> None:
        self.drawing.draw(self.see(), {})
        self.cad.parts = {"o-c2": [300, 50, 0]}
        self.assertEqual(self.drawing.follow(self.see(), {}), ["moved the ends of Main at c2 J1"])
        self.assertEqual(list(self.cad.points.values())[1][-1], [300, 50, 10])
        # Prism takes the move: nothing is left to do.
        self.assertEqual(self.drawing.draw(self.see({**self.AT, "c2": [300, 50, 0]}), {}), [])

    def test_an_end_taken_off_its_connector_stays_where_it_was_put(self) -> None:
        self.drawing.draw(self.see(), {})
        w2 = [*self.cad.wires][1]
        self.cad.command("sketch.move3d", "d1", wire=w2, index=4, to=[250, 0, 0])
        self.drawing.draw(self.see({**self.AT, "c2": [300, 50, 0]}), {})
        self.assertEqual(self.cad.points[w2][4], [250, 0, 0])

    def test_a_drawing_from_the_flat_layout_goes_to_its_connectors_until_someone_shapes_it(self) -> None:
        self.drawing.draw(placed(view(("b1", "c1", "c2")), {}), {})
        self.drawing.draw(placed(view(("b1", "c1", "c2")), self.AT), {})
        points, = self.cad.points.values()
        self.assertEqual((points[0], points[1], points[4]), ([0, 0, 10], [0, 0, 30], [300, 0, 10]))

    def test_a_move_that_is_refused_is_taken_back(self) -> None:
        self.drawing.draw(self.see(), {})
        noted = copy.deepcopy(self.cad.notes)
        self.cad.refuse = "sketch.move3d"
        with self.assertRaises(SolidCraftError):
            self.drawing.follow(self.see({**self.AT, "c1": [0, 0, 5]}), {})
        self.assertEqual((self.cad.calls[-2], self.cad.notes), ("sketch.cancel", noted))

    def shaped(self, points=None, at=None, parts=None, cad=(), on=None):
        """The harness with points given to its bundles and a place to its branch in Prism. ``cad`` have their path from here, by its
        id where it matters; ``on`` which of those the points were given."""
        seen = self.see(parts)
        harness = seen["harnesses"][0]
        for bundle in harness["bundles"]:
            if bundle["id"] in (points or {}):
                bundle["points"] = points[bundle["id"]]
            if bundle["id"] in cad:
                path = cad[bundle["id"]] if isinstance(cad, dict) else "a7"
                bundle["run"] = {"source": "cad", "pathId": path}
            if bundle["id"] in (on or {}):
                bundle["replaces"] = on[bundle["id"]]
        if at:
            harness["nodes"][0]["at"] = at
        return seen

    def of(self, bundle):
        """The points the bundle's curve goes through."""
        return self.cad.points[self.drawing._drawn()[1]["bundles"][bundle]["curves"][0]]

    def test_a_bundle_shaped_in_prism_is_drawn_through_its_points(self) -> None:
        self.drawing.draw(self.shaped({"b1": [[20, 20, 80], [60, 80, 80]]}, at=[90, 90, 50]), {})
        drawn = self.of("b1")
        self.assertEqual((drawn[0], drawn[2:]), ([0, 0, 10], [[20, 20, 80], [60, 80, 80], [90, 90, 50]]))
        self.assertEqual((self.of("b2")[0], self.of("b3")[0]), ([90, 90, 50], [90, 90, 50]))
        self.assertEqual(self.drawing.draw(self.shaped({"b1": [[20, 20, 80], [60, 80, 80]]}, at=[90, 90, 50]), {}), [])
        # It is as Prism has it, so there is no length to take from here.
        self.assertEqual(self.drawing.routes(), [])

    def test_points_that_move_keep_the_curve_and_its_tube(self) -> None:
        self.drawing.draw(self.shaped({"b3": [[20, 20, 80], [60, 180, 80]]}), {})
        curves, tubes = list(self.cad.wires), dict(self.cad.tubes)
        self.assertEqual(self.drawing.draw(self.shaped({"b3": [[20, 20, 90], [60, 180, 80]]}), {}), ["shaped B3 as in Prism"])
        self.assertEqual((self.of("b3")[1:3], list(self.cad.wires), self.cad.tubes), ([[20, 20, 90], [60, 180, 80]], curves, tubes))

    def test_another_number_of_points_draws_the_curve_and_its_tube_anew(self) -> None:
        self.drawing.draw(self.see(), {})
        plain, others = self.of("b3"), [self.of("b1"), self.of("b2")]
        points = [[90, 150, 60], [60, 200, 80], [20, 260, 60]]
        self.assertEqual(self.drawing.draw(self.shaped({"b3": points}), {}), ["shaped B3 as in Prism", "sized B3"])
        self.assertEqual((self.of("b3")[1:4], len(self.cad.wires), list(self.cad.tubes.values())), (points, 3, ["B3"]))
        self.assertEqual([self.of("b1"), self.of("b2")], others)
        # Reset in Prism: back to how Prism would draw it.
        self.assertEqual(self.drawing.draw(self.see(), {}), ["shaped B3 as in Prism", "sized B3"])
        self.assertEqual(self.of("b3"), plain)
        self.assertEqual(self.drawing.draw(self.see(), {}), [])

    def test_a_branch_moved_in_prism_takes_its_bundles_along(self) -> None:
        self.drawing.draw(self.see(), {})
        was, curves = self.of("b1")[-1], list(self.cad.wires)
        self.assertEqual(self.drawing.draw(self.shaped(at=[50, 60, 70]), {}), ["shaped B1, B2, B3 as in Prism"])
        self.assertEqual((self.of("b1")[-1], self.of("b2")[0], self.of("b3")[0], list(self.cad.wires)), ([50, 60, 70],) * 3 + (curves,))
        self.drawing.draw(self.see(), {})
        self.assertEqual(self.of("b1")[-1], was)

    def test_a_bundle_shaped_on_both_sides_waits_for_a_choice(self) -> None:
        self.drawing.draw(self.see(), {})
        w3 = [*self.cad.wires][2]
        self.cad.command("sketch.move3d", "d1", wire=w3, index=4, to=[0, 280, 10])
        mine = self.shaped({"b3": [[60, 180, 80]]})
        for _ in range(2):
            self.assertEqual(self.drawing.draw(mine, {}), ["B3 changed here and in Prism; choose which to keep there"])
        self.assertEqual((self.cad.points[w3][4], self.drawing.redrawn), ([0, 280, 10], set()))
        self.assertEqual(self.drawing.draw(mine, {}, keep={"b3"}), ["shaped B3 as in Prism", "sized B3"])
        self.assertEqual((self.of("b3")[1], self.of("b3")[-1], self.drawing.redrawn), ([60, 180, 80], [0, 300, 10], {"b3"}))
        self.assertEqual(self.drawing.draw(mine, {}), [])

    def test_a_path_prism_took_from_here_can_then_be_shaped_there(self) -> None:
        self.drawing.draw(self.see(), {})
        w3 = [*self.cad.wires][2]
        self.cad.command("sketch.move3d", "d1", wire=w3, index=4, to=[0, 280, 10])
        taken = self.shaped(cad={"b3"})
        self.assertEqual(self.drawing.read()["agreed"], {})
        self.assertEqual(self.drawing.draw(taken, {}, same=["b3"]), [])
        self.assertEqual((self.drawing.read()["agreed"], self.cad.points[w3][4]), ({"b3": "a7"}, [0, 280, 10]))
        # Points that do not say they were given this path may be any, such as what an undo brings back.
        for on in (None, {"b3": "a8"}):
            self.assertEqual(self.drawing.draw(self.shaped({"b3": [[60, 180, 80]]}, on=on), {}), ["B3 changed here and in Prism; choose which to keep there"])
        self.assertEqual(self.drawing.draw(self.shaped({"b3": [[60, 180, 80]]}, on={"b3": "a7"}), {}), ["shaped B3 as in Prism", "sized B3"])
        self.assertEqual((self.of("b3")[1], self.drawing.read()["agreed"]), ([60, 180, 80], {}))

    def test_taking_a_path_from_here_leaves_its_neighbours_alone(self) -> None:
        placed_branch = [90, 90, 50]
        self.drawing.draw(self.shaped(at=placed_branch), {})
        self.assertEqual(self.drawing.draw(self.shaped(at=placed_branch, cad={"b3"}), {}, same=["b3"]), [])
        self.assertEqual(self.drawing.draw(self.shaped({"b3": [[60, 180, 80]]}, at=placed_branch, on={"b3": "a7"}), {}), ["shaped B3 as in Prism", "sized B3"])

    def test_a_shaped_bundle_goes_with_its_connector_and_keeps_its_points(self) -> None:
        points = {"b1": [[20, 20, 80], [60, 80, 80]]}
        self.drawing.draw(self.shaped(points, at=[90, 90, 50]), {})
        moved = {**self.AT, "c1": [0, 0, 5]}
        self.assertEqual(self.drawing.draw(self.shaped(points, at=[90, 90, 50], parts=moved), {}), ["moved the ends of Main at c1 J1"])
        self.assertEqual((self.of("b1")[0], self.of("b1")[2:]), ([0, 0, 15], [*points["b1"], [90, 90, 50]]))

    def hand(self, bundle, index, to):
        """Someone moves one of the curve's points in the design."""
        curve = self.drawing._drawn()[1]["bundles"][bundle]["curves"][0]
        self.cad.command("sketch.move3d", "d1", wire=curve, index=index, to=to)

    def test_a_path_prism_has_from_here_is_never_drawn_over(self) -> None:
        self.drawing.draw(self.see(), {})
        self.hand("b3", 2, [33, 180, 70])
        self.hand("b3", 4, [0, 280, 10])
        mine = self.of("b3")
        self.assertEqual(self.drawing.draw(self.shaped(cad={"b3"}), {}, same=["b3"], keep={"b3"}), [])
        self.assertEqual((self.of("b3"), self.drawing.redrawn), (mine, set()))

    def test_undoing_a_path_taken_from_here_leaves_it_here_to_take_again(self) -> None:
        points = {"b3": [[20, 20, 80], [60, 180, 80]]}
        plain, shaped, placed_ = self.see(), self.shaped(points), self.shaped(points, at=[50, 60, 70])
        for drawn, before in ((shaped, shaped), (placed_, placed_), (plain, plain), (plain, shaped), (plain, placed_), (shaped, self.shaped({"b3": [[1, 2, 90]]}))):
            with self.subTest(drawn=drawn["harnesses"][0], before=before["harnesses"][0]):
                self.setUp()
                self.drawing.draw(drawn, {})
                self.hand("b3", 2, [33, 180, 300])
                self.hand("b3", 4, [0, 280, 10])
                self.drawing.draw(before, {})
                mine, taken = self.of("b3"), copy.deepcopy(before)
                taken["harnesses"][0]["bundles"][2].pop("points", None)
                taken["harnesses"][0]["bundles"][2]["run"] = {"source": "cad", "pathId": "a7"}
                # Typing a length takes the path away too, and gives no other shape.
                typed = copy.deepcopy(taken)
                del typed["harnesses"][0]["bundles"][2]["run"]
                for now in (before, taken, typed, taken, before):
                    self.drawing.draw(now, {}, same=["b3"])
                    self.assertEqual(self.of("b3"), mine)
                self.assertIn("h1/b3", [r["name"] for r in self.drawing.routes()])

    def test_a_branch_taken_elsewhere_here_asks_for_a_choice_on_all_it_holds(self) -> None:
        at = [50, 60, 70]
        self.drawing.draw(self.shaped(at=at), {})
        self.hand("b3", 0, [80, 80, 80])
        self.assertEqual(self.drawing.draw(self.shaped(at=at, cad={"b3"}), {}, same=["b3"]), [])
        shaped = self.shaped({"b3": [[10, 200, 50]]}, at=at, on={"b3": "a7"})
        self.assertEqual(self.drawing.draw(shaped, {}), ["B1, B2 changed here and in Prism; choose which to keep there"])
        self.assertEqual(self.drawing.read()["shapes"], {})
        self.assertIn("shaped B1, B2, B3 as in Prism", self.drawing.draw(shaped, {}, keep={"b1", "b2"}))
        self.assertEqual((self.of("b1")[-1], self.of("b3")[0], self.of("b3")[1]), (at, at, [10, 200, 50]))

    def test_a_path_is_noted_only_with_the_curve_it_is_of(self) -> None:
        self.drawing.draw(self.see(), {})
        self.hand("b3", 4, [0, 280, 10])
        mine = self.of("b3")
        self.drawing.draw(self.shaped(cad={"b3": "a1"}), {}, same=["b3"])
        # Prism took another that is gone again before the link came to it: what was shaped on that one was not shaped on this.
        self.assertEqual(self.drawing.draw(self.shaped(cad={"b3": "a2"}), {}), [])
        self.assertEqual(self.drawing.read()["agreed"], {"b3": "a1"})
        self.assertEqual(self.drawing.draw(self.shaped({"b3": [[60, 180, 80]]}, on={"b3": "a2"}), {}), ["B3 changed here and in Prism; choose which to keep there"])
        self.assertEqual(self.of("b3"), mine)

    def test_a_curve_moved_since_prism_was_told_of_it_is_not_what_it_took(self) -> None:
        self.drawing.draw(self.see(), {})
        self.hand("b3", 4, [0, 280, 10])
        self.drawing.read()
        self.hand("b3", 4, [0, 250, 10])
        self.drawing.draw(self.shaped(cad={"b3": "a1"}), {}, same=["b3"])
        self.assertEqual(self.drawing.read()["agreed"], {})

    def test_a_bundle_drawn_in_two_pieces_is_taken_whole_or_not_at_all(self) -> None:
        self.drawing.draw(self.see(), {})
        note, = self.cad.notes.values()
        note["bundles"]["b3"]["curves"] += note["bundles"]["b1"]["curves"]
        self.hand("b3", 4, [0, 280, 10])
        self.drawing.draw(self.shaped(cad={"b3": "a1"}), {}, same=["b3"])
        self.hand("b3", 4, [0, 250, 10])
        self.hand("b1", 0, [0, 5, 10])
        self.drawing.read()
        # One piece is put back after Prism was told of both.
        self.hand("b1", 0, [0, 0, 10])
        self.drawing.draw(self.shaped(cad={"b3": "a2"}), {}, same=["b3"])
        self.assertEqual(self.drawing.read()["agreed"], {})

    def test_the_same_length_by_chance_is_no_agreement(self) -> None:
        self.drawing.draw(self.see(), {})
        self.hand("b3", 4, [0, 280, 10])
        mine = self.of("b3")
        self.assertEqual(self.drawing.draw(self.shaped({"b3": [[60, 180, 80]]}), {}, same=["b3"]), ["B3 changed here and in Prism; choose which to keep there"])
        self.assertEqual(self.of("b3"), mine)

    def test_curves_of_unknown_making_in_an_older_design_are_someones_own(self) -> None:
        self.drawing.draw(self.see(), {})
        note, = self.cad.notes.values()
        note["kept"] = note["bundles"]["b3"]["curves"]
        self.assertEqual(self.drawing.draw(self.shaped({"b3": [[60, 180, 80]]}), {}), ["B3 changed here and in Prism; choose which to keep there"])
        self.assertEqual([r["name"] for r in self.drawing.routes()], ["h1/b3"])

    def test_a_note_never_holds_more_than_solidcraft_takes(self) -> None:
        names = [f"c{n}" for n in range(220)]
        at = {c: [1000.123 * math.cos(n), 1000.123 * math.sin(n), n * 1.01] for n, c in enumerate(names)}
        sizes, command = [], self.cad.command

        def sized(name, document, /, **p):
            if name == "document.metadata.set":
                sizes.append(len(json.dumps(p["value"], separators=(",", ":"))))
            return command(name, document, **p)

        self.cad.command = sized
        for shift in (0, 5):
            self.drawing.draw(placed(view(*((f"b{n}", c, "n1") for n, c in enumerate(names))), {c: [x + shift, y, z] for c, (x, y, z) in at.items()}), {})
        self.assertLess(max(sizes), 65536)

    def test_a_branch_waits_for_every_bundle_on_it(self) -> None:
        self.drawing.draw(self.see(), {})
        was = self.of("b1")[-1]
        self.hand("b3", 4, [0, 280, 10])
        moved = self.shaped(at=[50, 60, 70])
        for _ in range(2):
            self.assertEqual(self.drawing.draw(moved, {}), ["B3 changed here and in Prism; choose which to keep there"])
        self.assertEqual((self.of("b1")[-1], self.drawing.read()["shapes"]), (was, {}))
        self.assertEqual(self.drawing.draw(moved, {}, keep={"b3"}), ["shaped B1, B2, B3 as in Prism"])
        self.assertEqual((self.of("b1")[-1], self.of("b2")[0], self.of("b3")[0], self.of("b3")[-1]), ([50, 60, 70],) * 3 + ([0, 300, 10],))
        self.assertEqual((self.drawing.redrawn, self.drawing.draw(moved, {})), ({"b3"}, []))

    def test_what_is_not_about_the_branch_goes_ahead_of_it(self) -> None:
        self.drawing.draw(self.see(), {})
        self.hand("b3", 4, [0, 280, 10])
        self.assertEqual(self.drawing.draw(self.shaped({"b1": [[20, 20, 80]]}), {}), ["shaped B1 as in Prism"])

    def test_a_shape_given_here_while_the_link_was_cut_off_is_not_drawn_over(self) -> None:
        mine = self.shaped({"b3": [[20, 20, 80], [60, 180, 80]]})
        for index, to in ((1, [1, 2, 200]), (None, None)):
            with self.subTest(index=index):
                self.setUp()
                self.drawing.draw(self.see(), {})
                self.cut_off("sketch.finish", lambda: self.drawing.draw(mine, {}))
                if index is None:
                    # As Prism drew it: done, and no one's own.
                    self.assertEqual((self.drawing.draw(mine, {}), self.drawing.routes()), ([] if self.cad.tubes else ["sized B3"], []))
                    continue
                self.hand("b3", index, to)
                self.hand("b3", len(self.of("b3")) - 1, [0, 250, 10])
                by_hand = self.of("b3")
                again = self.shaped({"b3": [[20, 20, 80], [60, 180, 90]]})
                self.assertIn("B3 changed here and in Prism; choose which to keep there", self.drawing.draw(again, {}))
                self.assertEqual((self.of("b3"), [route["name"] for route in self.drawing.routes()]), (by_hand, ["h1/b3"]))

    def test_a_path_prism_took_goes_with_its_connector_and_is_still_agreed(self) -> None:
        self.drawing.draw(self.see(), {})
        self.hand("b3", 2, [33, 180, 70])
        self.hand("b3", 0, [90, 90, 10])
        taken = {"cad": {"b1", "b2", "b3"}}
        self.drawing.draw(self.shaped(**taken), {}, same=["b3"])
        moved = {**self.AT, "c3": [0, 350, 0]}
        self.assertEqual(self.drawing.draw(self.shaped(**taken, parts=moved), {}), ["moved the ends of Main at c3 J1"])
        self.assertIn("b3", self.drawing.read()["agreed"])

    def test_a_shaping_that_is_refused_is_taken_back(self) -> None:
        self.drawing.draw(self.see(), {})
        noted = copy.deepcopy(self.cad.notes)
        self.cad.refuse = "sketch.move3d"
        with self.assertRaises(SolidCraftError):
            self.drawing.draw(self.shaped(at=[50, 60, 70]), {})
        self.assertEqual((self.cad.calls[-2], self.cad.notes), ("sketch.cancel", noted))

    def cut_off(self, name, act, failure=SolidCraftError):
        """Do something whose connection is lost once SolidCraft has done ``name``, and link again."""
        command = self.cad.command

        def lost(called, document, /, **params):
            answer = command(called, document, **params)
            if called == name:
                self.cad.command = gone
                raise failure("lost")
            return answer

        def gone(*_args, **_params):
            raise SolidCraftError("closed")

        self.cad.command = lost
        with self.assertRaises(failure):
            act()
        self.cad.command = command
        self.drawing = Drawing(self.cad, {"document_id": "d1", "name": "Sat"}, "sys_1", "h1", cache=Path("."))

    def test_a_move_that_was_never_noted_is_not_taken_for_a_length(self) -> None:
        self.drawing.draw(self.see(), {})
        moved = self.see({**self.AT, "c1": [30, 0, 60]})
        self.cut_off("sketch.finish", lambda: self.drawing.follow(moved, {}))
        self.assertEqual(self.drawing.routes(), [])
        self.assertEqual(self.drawing.draw(moved, {}), [])
        self.assertNotIn("doing", self.cad.notes[f"{KEY}.sys_1.h1"])
        # It follows its connector still, and someone's own change to it counts.
        self.assertEqual(self.drawing.draw(self.see({**self.AT, "c1": [90, 0, 60]}), {}), ["moved the ends of Main at c1 J1"])
        w1, w2, _ = self.cad.wires
        self.assertEqual((self.cad.points[w1][0], self.drawing.routes()), ([90, 0, 70], []))
        self.cad.command("sketch.move3d", "d1", wire=w2, index=2, to=[7, 8, 9])
        self.cad.wires[w2]["end"] = [250, 0, 0]
        self.assertEqual([r["name"] for r in self.drawing.routes()], ["h1/b2"])

    def test_a_shape_given_after_the_link_was_cut_off_is_never_drawn_over(self) -> None:
        self.drawing.draw(self.see(), {})
        moved = self.see({**self.AT, "c1": [30, 0, 60]})
        self.cut_off("sketch.finish", lambda: self.drawing.follow(moved, {}))
        w1 = next(iter(self.cad.wires))
        self.cad.command("sketch.move3d", "d1", wire=w1, index=2, to=[7, 8, 9])
        self.drawing.draw(moved, {})
        self.drawing.draw(self.see({**self.AT, "c1": [90, 0, 60]}), {})
        self.assertEqual((self.cad.points[w1][0], self.cad.points[w1][2]), ([90, 0, 70], [7, 8, 9]))

    def test_a_drawing_that_was_never_noted_is_found_again(self) -> None:
        self.cut_off("sketch.finish", lambda: self.drawing.draw(self.see(), {}))
        self.assertEqual(self.drawing.draw(self.see(), {}), ["sized B3"])
        self.assertEqual((self.cad.calls.count("sketch.create3d"), len(self.cad.wires), self.drawing.routes()), (1, 3, []))

    def test_stopping_the_link_while_it_draws_stops_it(self) -> None:
        self.cut_off("sketch.spline3d", lambda: self.drawing.draw(self.see(), {}), KeyboardInterrupt)

    def test_someones_open_sketch_is_not_cancelled(self) -> None:
        self.cad.refuse = "sketch.create3d"
        with self.assertRaises(SolidCraftError):
            self.drawing.draw(self.see(), {})
        self.assertNotIn("sketch.cancel", self.cad.calls)


if __name__ == "__main__":
    unittest.main()
