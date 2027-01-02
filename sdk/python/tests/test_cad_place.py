"""Placing a system in SolidCraft, against a stand-in design kept in memory."""

from __future__ import annotations

import json
import math
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from prism.cad_place import NotYet, Placement, at_origin, axis_angle, pose_of, same, with_poses  # noqa: E402
from prism.solidcraft import SolidCraftError  # noqa: E402

STILL = [0.0, 0.0, 0.0, 1.0]


def columns(position, axis=(0, 0, 1), angle=0.0):
    x, y, z = axis
    c, s, t = math.cos(angle), math.sin(angle), 1 - math.cos(angle)
    return [[t*x*x + c, t*x*y + s*z, t*x*z - s*y, 0], [t*x*y - s*z, t*y*y + c, t*y*z + s*x, 0],
            [t*x*z + s*y, t*y*z - s*x, t*z*z + c, 0], [*position, 1]]


class Design:
    """The few commands placing uses."""

    def __init__(self) -> None:
        self.components = {0: {"name": "Design", "parent": None, "bodies": [], "tags": {}}}
        self.occurrences: dict = {}
        self.active, self.sketch, self.into, self.count, self.calls, self.refuse = True, None, 0, 0, [], None

    def designs(self):
        return [{"document_id": "d1", "name": "Stack", "active": self.active}]

    def inspect(self, document, *, sketches):
        return {"active_sketch": self.sketch}

    def add(self, name, bodies=(), parent=None):
        self.count += 2
        self.components[self.count] = {"name": name, "bodies": list(bodies), "tags": {}}
        self.occurrences[self.count + 1] = {"component": self.count, "parent": self.into if parent is None else parent, "at": columns([0, 0, 0])}
        return {"component": self.count, "occurrence": self.count + 1}

    def command(self, name, document, /, **p):
        self.calls.append(name)
        if name == self.refuse:
            raise SolidCraftError("no room")
        if name == "component.list":
            rows = [{"id": k, "component": o["component"], "parent": o["parent"], "transform": o["at"], "grounded": False,
                     "name": f"{self.components[o['component']]['name']}:{k}"} for k, o in self.occurrences.items()]
            return {"active": self.into, "components": [{"id": n, "name": c["name"], "bodies": c["bodies"], "children": [r for r in rows if r["parent"] == n],
                                    "occurrences": [r for r in rows if r["component"] == n]} for n, c in self.components.items()]}
        if name == "component.create":
            made = self.add(p["name"])
            self.into = made["component"]
            return made
        if name == "component.activate":
            self.into = p["component"]
        if name in ("file.insert_gerber", "file.insert_mesh", "file.insert_step"):
            return self.add(p.get("name", "Step"), ["b"])
        if name == "occurrence.move":
            to = p["to"]
            self.occurrences[p["occurrence"]]["at"] = columns(to["position"], to.get("axis", (0, 0, 1)), to.get("angle", 0.0))
        if name == "component.metadata.set":
            self.components[p["component"]]["tags"].update(p["properties"])
        if name == "component.metadata":
            return {"properties": dict(self.components[p["component"]]["tags"])}
        if name == "component.delete":
            self.components.pop(p["component"])
            for key in [k for k, o in self.occurrences.items() if p["component"] in (o["component"], o["parent"])]:
                del self.occurrences[key]
        if name == "file.export":
            Path(p["path"]).write_bytes(exported(p["bodies"]))
        if name == "occurrence.copy":
            self.count += 1
            self.occurrences[self.count] = {"component": p["component"], "parent": 0, "at": columns([0, 0, 0])}
            return {"component": p["component"], "occurrence": self.count}
        if name == "occurrence.delete":
            self.occurrences.pop(p["occurrence"], None)
        return {}


def exported(bodies, matrix=(1, 2, 3)):
    tree = {"scenes": [{"nodes": [0]}], "nodes": [{"children": [1], "rotation": [0, 0, 0, 1]}, {"matrix": list(matrix), "name": bodies[0]}]}
    text = json.dumps(tree).encode()
    text += b" " * (-len(text) % 4)
    return b"glTF" + (2).to_bytes(4, "little") + (20 + len(text)).to_bytes(4, "little") + len(text).to_bytes(4, "little") + b"JSON" + text


def item(path, x=0.0, *, rotation=STILL, asset="proj@c1", **more):
    return {"path": path, "parent": None, "name": path.upper(), "restricted": False, "asset": asset, "model": None,
            "translationMm": [x, 0.0, 0.0], "rotation": rotation, "boundsMm": {"minMm": [0, 0, -0.8], "maxMm": [9, 9, 0.8]}, **more}


def scene(*items):
    return {"items": list(items)}


class PlacementTests(unittest.TestCase):
    def setUp(self) -> None:
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.cad, self.uploads, self.read = Design(), [], []
        self.cache = Path(tmp.name)
        self.placement = self.link()

    def link(self, system="sys_1", **options) -> Placement:
        def download(kind, what, name):
            self.read.append((kind, what, name))
            return b"data"

        def upload(name, data):
            self.uploads.append(data)
            return f"key{len(self.uploads)}"

        return Placement(self.cad, self.cad.designs()[0], system, cache=self.cache, download=download, upload=upload, **options)

    def places(self, placement=None, shapes=True):
        return {p["id"]: p for p in (placement or self.placement).places(shapes=shapes)}

    def drag(self, item_id, x):
        there = self.placement._placed(self.placement._components())[item_id]
        self.cad.occurrences[there["occurrence"]]["at"] = columns([x, 0, 0])

    def test_a_large_system_is_downloaded_a_few_boards_ahead_and_each_file_once(self) -> None:
        in_place = []
        self.placement._insert = lambda item, *_, real=self.placement._insert: (in_place.append(len(self.read)), real(item, *_))[1]
        boards = [item(f"b{i}", i, asset=f"proj{i}@c1") for i in range(10)]
        # Room for five boards: those already in the design make way for the next ones.
        with patch("prism.cad_place.MAX_CACHE_BYTES", 10 * len(b"data")):
            self.assertEqual(len(self.placement.apply(scene(*boards))), 1)
        self.assertEqual(len(self.places()), 10)
        self.assertEqual(len(self.read), len(set(self.read)))
        self.assertEqual(in_place, [8, 8, 8, 8, 16, 16, 16, 16, 20, 20])

    def test_nothing_is_downloaded_for_what_needs_no_work(self) -> None:
        package = item("k", asset=None)
        inside = [item(f"k/b{i}", i, asset=f"proj{i}@c1", parent="k") for i in range(3)]
        self.placement.apply(scene(package, *inside, item("gone", 9, asset="other@c1")))
        there = self.placement._placed(self.placement._components())["gone"]
        self.cad.command("component.delete", "d1", component=there["component"])
        for file in [f for f in self.cache.rglob("*") if f.is_file()]:
            file.unlink()
        self.read.clear()
        self.placement.apply(scene(package, *inside, item("gone", 9, asset="other@c1")))
        self.assertEqual(self.read, [])

    def test_a_reader_sees_a_board_once_the_other_link_has_filled_it(self) -> None:
        reader = self.link(read_only=True)
        seen = []
        fill = self.placement._fill
        self.placement._fill = lambda *a: (seen.append(reader.poses()), fill(*a))[1]
        self.placement.apply(scene(item("a", 40)))
        self.assertEqual(seen, [{}])
        self.assertEqual(reader.poses()["a"]["translationMm"], [40, 0, 0])
        # Someone's own parts are not asked about at every look.
        self.cad.add("Bracket", ["b"])
        reader.poses()
        self.cad.calls.clear()
        reader.poses()
        self.assertEqual(self.cad.calls, ["component.list"])

    def test_a_board_goes_in_where_prism_has_it_and_only_once(self) -> None:
        turned = [0.0, 0.0, math.sqrt(0.5), math.sqrt(0.5)]
        self.assertEqual(self.placement.apply(scene(item("a", 40, rotation=turned), item("b", 5))), ["added A, B"])
        self.assertTrue(same(self.places()["a"], {"translationMm": [40, 0, 0], "rotation": turned}))
        self.assertEqual(self.placement.apply(scene(item("a", 40, rotation=turned), item("b", 5))), [])
        # The slab is seated halfway through the board, and both boards share one download.
        self.assertIn([0, 0, -0.8], [o["at"][3][:3] for o in self.cad.occurrences.values()])
        self.assertEqual(len(self.read), 2)

    def test_a_move_in_prism_moves_the_part(self) -> None:
        self.placement.apply(scene(item("a", 0)))
        self.assertEqual(self.placement.apply(scene(item("a", 70))), ["moved A"])
        self.assertEqual(self.places()["a"]["translationMm"], [70, 0, 0])

    def test_a_place_someone_set_moves_its_part_before_the_rest_is_worked_out(self) -> None:
        before = scene(item("a", 0), item("b", 5))
        self.placement.apply(before)
        moved = with_poses(before, {"a": {"translationMm": [70, 0, 0], "rotation": STILL, "measured": None}, "gone": {}})
        self.assertEqual(self.placement.apply(moved), ["moved A"])
        self.assertEqual(self.placement.apply(scene(item("a", 70), item("b", 75))), ["moved B"])

    def test_a_move_in_the_design_stays_until_prism_moves_it(self) -> None:
        self.placement.apply(scene(item("a", 0), item("b", 0)))
        self.drag("a", 33)
        self.assertEqual(self.placement.apply(scene(item("a", 0), item("b", 9))), ["moved B"])
        self.assertEqual(self.places()["a"]["translationMm"], [33, 0, 0])
        # Accepted in Prism while it was being dragged on: the newer place in the design stands.
        self.drag("a", 50)
        self.assertEqual(self.placement.apply(scene(item("a", 33), item("b", 9))), [])
        self.assertEqual(self.places()["a"]["translationMm"], [50, 0, 0])

    def test_opening_a_linked_design_again_moves_nothing(self) -> None:
        self.placement.apply(scene(item("a", 0)))
        self.drag("a", 12)
        again = self.link()
        self.assertEqual(again.apply(scene(item("a", 0))), [])
        self.assertEqual(self.places(again)["a"]["translationMm"], [12, 0, 0])

    def test_what_was_deleted_in_the_design_is_not_put_back(self) -> None:
        self.placement.apply(scene(item("a")))
        self.cad.command("component.delete", "d1", component=self.placement._placed(self.placement._components())["a"]["component"])
        self.assertEqual(self.placement.apply(scene(item("a"))), [])
        self.assertEqual(self.places(), {})

    def test_a_newer_board_replaces_what_prism_put_in_and_keeps_the_rest(self) -> None:
        self.placement.apply(scene(item("a", 8)))
        there = self.placement._placed(self.placement._components())["a"]
        mine = self.cad.add("Bracket", ["x"], parent=there["component"])
        self.assertEqual(self.placement.apply(scene(item("a", 8, asset="proj@c2"))), ["added A"])
        after = self.placement._placed(self.placement._components())["a"]
        self.assertEqual((after["component"], after["occurrence"]), (there["component"], there["occurrence"]))
        self.assertIn(mine["component"], self.cad.components)
        self.assertEqual(sum(c["name"] == "Board" for c in self.cad.components.values()), 1)

    def test_a_board_that_cannot_go_in_leaves_nothing_behind(self) -> None:
        self.cad.refuse = "file.insert_mesh"
        self.assertEqual(self.placement.apply(scene(item("a"))), ["A: no room"])
        self.assertEqual([c["name"] for c in self.cad.components.values() if c["name"] == "A"], [])
        self.cad.refuse = None
        self.assertEqual(self.placement.apply(scene(item("a"))), ["added A"])

    def test_a_part_of_the_design_is_offered_with_its_shape_once(self) -> None:
        fan = self.cad.add("Fan", ["body"])
        self.cad.occurrences[99] = {"component": fan["component"], "parent": 0, "at": columns([5, 0, 0])}
        first = self.places()
        self.assertEqual(len(first), 2)
        self.assertEqual({p["model"] for p in first.values()}, {"key1"})
        self.assertEqual(self.places().keys(), first.keys())
        self.assertEqual(len(self.uploads), 1)
        self.cad.components[fan["component"]]["bodies"] = ["other"]
        self.assertEqual({p["model"] for p in self.places().values()}, {"key2"})
        # Taken into the system, it is a part of the design still, and is not inserted a second time.
        taken = next(iter(first))
        body = item(taken, asset=None, model={"key": "key2", "kind": "glb", "up": "y", "name": "part.glb", "url": "/u"})
        self.assertEqual(self.placement.apply(scene(body)), [])

    def test_reading_only_changes_nothing_in_the_design(self) -> None:
        self.placement.apply(scene(item("a")))
        self.cad.add("Fan", ["body"])
        self.cad.calls.clear()
        self.assertEqual(set(self.places(self.link(read_only=True))), {"a"})
        self.assertLessEqual(set(self.cad.calls), {"component.list", "component.metadata", "file.export"})

    def test_packages_nest_and_hidden_boards_stay_out(self) -> None:
        package = item("p", 3, asset=None)
        inside, hidden = {**item("p/x", 4), "parent": "p"}, {**item("p/y", asset=None), "parent": "p", "restricted": True}
        self.placement.apply(scene(package, inside, hidden, item("h", restricted=True, asset=None)))
        self.assertEqual({c["name"] for c in self.cad.components.values()}, {"Design", "P", "P/X", "Board", "Parts"})
        self.assertEqual(set(self.places()), {"p"})

    def test_another_systems_boards_are_left_alone(self) -> None:
        self.placement.apply(scene(item("a")))
        self.assertEqual(self.places(self.link("sys_2")), {})

    def test_it_waits_for_a_sketch_and_for_the_front_tab(self) -> None:
        self.assertFalse(self.placement.busy())
        self.cad.sketch = 3
        self.assertTrue(self.placement.busy())
        self.cad.sketch, self.cad.active = None, False
        self.assertTrue(self.placement.busy())
        # What is brought in goes into the component someone has open.
        self.cad.active, self.cad.into = True, self.cad.add("Bracket")["component"]
        self.assertTrue(self.placement.busy())

    def test_identical_boards_instance_one_component_and_replace_splits_safely(self) -> None:
        self.assertEqual(self.placement.apply(scene(item("a", 0, asset="proj@c1"), item("b", 50, asset="proj@c1"))), ["added A, B"])
        placed = self.placement._placed(self.placement._components())
        self.assertEqual(placed["a"]["component"], placed["b"]["component"])
        self.assertNotEqual(placed["a"]["occurrence"], placed["b"]["occurrence"])
        # Updating only "b" must detach it instead of mutating "a"'s shared component.
        self.assertEqual(self.placement.apply(scene(item("a", 0, asset="proj@c1"), item("b", 50, asset="proj@c2"))), ["added B"])
        after = self.placement._placed(self.placement._components())
        self.assertNotEqual(after["a"]["component"], after["b"]["component"])
        self.assertEqual(after["a"]["source"], "board:proj@c1")
        self.assertEqual(after["b"]["source"], "board:proj@c2")

    def test_a_board_that_cannot_be_renewed_yet_stays_in(self) -> None:
        self.placement.apply(scene(item("a"), item("b", 50)))
        self.drag("b", 99)
        was, download = self.places(), self.placement._download

        def pending(*_what):
            raise NotYet("still being made")

        self.placement._download = pending
        # Only one of the two has a newer version, then both.
        for newer in (scene(item("a"), item("b", 50, asset="proj@c2")), scene(item("a", asset="proj@c2"), item("b", 50, asset="proj@c2"))):
            self.placement.apply(newer)
            self.assertEqual((self.places(), self.placement.waiting), (was, True))
        self.assertEqual(self.placement.apply(newer), [])
        self.placement._download = download
        there = {o["component"] for o in self.cad.occurrences.values() if o["parent"] == 0}
        self.assertEqual(self.placement.apply(newer), ["added A, B"])
        # Both go to it where they are, so whatever is joined to them stays.
        self.assertEqual((self.places(), self.placement.waiting), (was, False))
        self.assertEqual({o["component"] for o in self.cad.occurrences.values() if o["parent"] == 0}, there)

    def test_a_board_that_leaves_its_twin_goes_where_the_design_has_it(self) -> None:
        self.placement.apply(scene(item("a"), item("b", 50)))
        self.drag("b", 99)
        newer = scene(item("a"), item("b", 50, asset="proj@c2"))
        self.cad.refuse = "file.insert_gerber"
        self.assertEqual(self.placement.apply(newer), ["B: no room"])
        self.assertEqual(self.places()["b"]["translationMm"], [99, 0, 0])
        self.cad.refuse = None
        self.assertEqual(self.placement.apply(newer), ["added B"])
        self.assertEqual({k: p["translationMm"][0] for k, p in self.places().items()}, {"a": 0, "b": 99})
        self.assertEqual(sum(o["parent"] == 0 for o in self.cad.occurrences.values()), 2)

    def test_twins_in_components_of_their_own_are_both_renewed(self) -> None:
        self.cad.refuse = "occurrence.copy"
        self.placement.apply(scene(item("a"), item("b", 50)))
        self.assertEqual(self.placement.apply(scene(item("a", asset="proj@c2"), item("b", 50, asset="proj@c2"))), ["added A, B"])
        self.assertEqual({t["source"] for t in self.placement._placed(self.placement._components()).values()}, {"board:proj@c2"})

    def test_a_board_waits_for_its_parts(self) -> None:
        def pending(kind, what, name):
            if name == "parts.glb":
                raise NotYet("still being made")
            return b"data"

        download, self.placement._download = self.placement._download, pending
        self.assertEqual(self.placement.apply(scene(item("a"))), ["A: still being made"])
        self.assertEqual((self.placement.apply(scene(item("a"))), self.placement.waiting), ([], True))
        self.assertEqual(list(self.cad.components), [0])
        self.placement._download = download
        self.assertEqual((self.placement.apply(scene(item("a"))), self.placement.waiting), (["added A"], False))
        self.assertIn("Parts", {c["name"] for c in self.cad.components.values()})

    def test_a_newer_board_goes_to_its_new_place(self) -> None:
        self.placement.apply(scene(item("a", 0)))
        self.assertEqual(self.placement.apply(scene(item("a", 30, asset="proj@c2"))), ["added A", "moved A"])
        self.assertEqual(self.places()["a"]["translationMm"], [30, 0, 0])

    def test_a_small_turn_counts(self) -> None:
        self.placement.apply(scene(item("a")))
        half = math.radians(0.1) / 2
        self.assertEqual(self.placement.apply(scene(item("a", rotation=[0, 0, math.sin(half), math.cos(half)]))), ["moved A"])

    def stopped(self, act, *, answers):
        """Stop the link while parts go in, with SolidCraft still there or not."""
        command = self.cad.command

        def stop(name, document, /, **params):
            if self.cad.command is not stop or name != "file.insert_mesh":
                return command(name, document, **params)
            command(name, document, **params)
            self.cad.command = command if answers else gone
            raise KeyboardInterrupt

        def gone(*_args, **_params):
            raise SolidCraftError("closed")

        self.cad.command = stop
        with self.assertRaises(KeyboardInterrupt):
            act()
        self.cad.command = command

    def test_stopping_the_link_takes_back_what_is_half_in(self) -> None:
        self.stopped(lambda: self.placement.apply(scene(item("a"))), answers=True)
        self.assertEqual((self.cad.occurrences, self.cad.into), ({}, 0))
        self.placement.apply(scene(item("a")))
        before = set(self.cad.occurrences)
        self.stopped(lambda: self.placement.apply(scene(item("a", asset="proj@c2"))), answers=True)
        self.assertEqual(set(self.cad.occurrences), before)

    def test_what_a_cut_off_link_left_half_in_is_not_someones_part(self) -> None:
        self.stopped(lambda: self.placement.apply(scene(item("a"))), answers=False)
        self.assertTrue(self.cad.into)
        again = self.link()
        self.assertEqual((again.busy(), self.cad.into), (False, 0))
        # Someone who opens it later is left in it.
        self.cad.into = max(self.cad.components)
        self.assertTrue(again.busy())
        self.cad.into = 0
        self.assertEqual(again.apply(scene(item("a"))), ["A was left half done; delete it in SolidCraft", "added A"])
        self.assertEqual(again.apply(scene(item("a"))), [])
        self.assertEqual((set(self.places(again)), self.uploads), ({"a"}, []))


class FrameTests(unittest.TestCase):
    def test_a_devices_shape_comes_from_the_catalog(self) -> None:
        from unittest.mock import Mock

        from prism.cli_systems import _model_file

        client = Mock()
        self.assertIs(_model_file(client, "/api/catalog/models/abc.glb", "step"), client.model_step.return_value)
        client.model_step.assert_called_once_with("abc")
        _model_file(client, "/api/systems/sys_1/models/def.glb", "step")
        client.get_system_model.assert_called_once_with("sys_1", "def.step")

    def test_a_placement_survives_the_round_trip(self) -> None:
        for axis, angle in (((0, 0, 1), 0.0), ((1, 0, 0), math.pi), ((0, 1, 0), math.pi), ((0, 0, 1), math.pi), ((0.6, 0, 0.8), 2.5), ((0, 0.6, -0.8), 3.1)):
            pose = pose_of(columns([1, 2, 3], axis, angle))
            back, turn = axis_angle(pose["rotation"])
            self.assertTrue(same(pose, pose_of(columns([1, 2, 3], back, turn))), (axis, angle))
            half = math.sin(angle / 2)
            self.assertTrue(same(pose, {"translationMm": [1, 2, 3], "rotation": [*(v * half for v in axis), math.cos(angle / 2)]}), (axis, angle))

    def test_an_exported_part_forgets_where_it_was(self) -> None:
        here, there = (at_origin(exported(["b"], m)) for m in ((1, 2), (3, 4, 5, 6)))
        self.assertEqual(here, there)
        self.assertEqual(int.from_bytes(here[8:12], "little"), len(here))


if __name__ == "__main__":
    unittest.main()
