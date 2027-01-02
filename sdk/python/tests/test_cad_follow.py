"""Following every harness of a system in one design, against stand-ins for the design and for Prism."""

from __future__ import annotations

import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from prism import PrismError, cad_follow  # noqa: E402
from prism.cad_follow import Follower  # noqa: E402
from prism.solidcraft import SolidCraftError  # noqa: E402


class Design:
    """What the drawings share: each harness's shape, and a revision."""

    def __init__(self) -> None:
        self.now, self.shapes, self.reads, self.drawn, self.looks, self.stuck, self.in_use = 1, {}, [], [], 0, set(), False

    def revision(self, _document):
        return self.now

    def edit(self, harness, shape):
        self.now += 1
        self.shapes[harness] = shape


class Drawing:
    def __init__(self, cad, design, system, harness, *, cache):
        self.cad, self.harness = cad, harness

    def busy(self):
        return self.cad.in_use

    def look(self):
        self.cad.looks += 1
        return object()

    def read(self, look=None):
        self.cad.reads.append(self.harness)
        return {"routes": [], "sketch": self.cad.shapes.get(self.harness)}

    def adopt(self, _shape):
        pass

    def draw(self, view, layout, *, redraw, reshaped):
        if self.harness in self.cad.stuck:
            raise SolidCraftError("no room")
        self.cad.drawn.append((self.harness, redraw))
        bundles = next(h for h in view["harnesses"] if h["id"] == self.harness)["bundles"]
        if self.cad.shapes.get(self.harness) is None or redraw:
            self.cad.edit(self.harness, bundles)
            return ["drew B1"]
        return []

    def follow(self, view, layout, look=None):
        return []


class Prism:
    def __init__(self, *harnesses) -> None:
        self.harnesses = {h: {"id": h, "name": h.upper(), "ends": [], "bundles": ["b1"], "nodes": []} for h in harnesses}
        self.edit, self.puts, self.seen, self.linked, self.refuse, self.old, self.views = 1, [], [], set(), set(), False, 0

    def get_system_if_changed(self, _system, etag):
        return None if etag == f"e{self.edit}" else {"etag": f"e{self.edit}", "document": {"layout": {}}}

    def get_system_view(self, _system, harness=None):
        self.views += 1
        return {"harnesses": [dict(h) for h in self.harnesses.values() if harness in (None, h["id"])], "places": []}

    def put_harness_cad(self, _system, harness, body):
        if harness in self.refuse:
            raise PrismError(409, "cad_linked_elsewhere", "Another CAD design is linked to this harness")
        self.puts.append(harness)
        self.linked.add(harness)
        return {"bundles": [{"bundle": "b1", "state": "same"}], "shape": None}

    def put_cad_seen(self, _system, body):
        if self.old:
            raise PrismError(404, "not_found", "Not Found")
        self.seen.append(sorted(body["harnesses"]))
        return {"harnesses": [h for h in body["harnesses"] if h in self.linked]}


class FollowerTests(unittest.TestCase):
    def setUp(self) -> None:
        self.cad, self.prism, self.said, self.clock = Design(), Prism("h1", "h2", "h3"), [], 100.0
        for what, by in ((patch.object(cad_follow, "Drawing", Drawing), None), (patch.object(cad_follow.time, "monotonic", lambda: self.clock), None)):
            what.start()
            self.addCleanup(what.stop)
        self.follower = self.follow()

    def follow(self, harness=None, *, read_only=False, redraw=()):
        return Follower(self.prism, self.cad, {"document_id": "d1", "name": "Sat"}, "sys_1", harness, cache=Path(tempfile.gettempdir()),
                        read_only=read_only, redraw=None if redraw is None else set(redraw), say=self.said.append)

    def run_for(self, seconds, follower=None):
        end = self.clock + seconds
        while self.clock < end:
            (follower or self.follower).step()
            self.clock += 0.03

    def test_all_are_drawn_and_then_only_heard_of_together(self) -> None:
        self.run_for(1)
        self.assertEqual(self.cad.drawn, [("h1", False), ("h2", False), ("h3", False)])
        self.assertIn("Sat: 3 harnesses; 3 agree, 0 differ, 0 not routed", self.said)
        self.prism.puts.clear()
        self.cad.reads.clear()
        self.run_for(9)
        self.assertEqual((self.prism.puts, self.cad.reads, self.prism.views), ([], [], 1))
        self.assertEqual(self.prism.seen, [["h1", "h2", "h3"]] * 3)

    def test_an_edit_is_told_of_its_own_harness_and_read_in_one_look(self) -> None:
        self.run_for(1)
        self.prism.puts.clear()
        looks = self.cad.looks
        self.cad.edit("h2", "bent")
        self.run_for(1)
        self.assertEqual((self.prism.puts, self.cad.looks - looks), (["h2"], 1))

    def test_an_edit_in_prism_draws_only_what_it_touched(self) -> None:
        self.run_for(1)
        self.cad.drawn.clear()
        self.prism.harnesses["h3"]["bundles"] = ["b1", "b2"]
        self.prism.harnesses["h4"] = {"id": "h4", "name": "H4", "ends": [], "bundles": ["b1"], "nodes": []}
        del self.prism.harnesses["h1"]
        self.prism.edit = 2
        self.run_for(1)
        self.assertEqual(self.cad.drawn, [("h3", False), ("h4", False)])
        self.assertIn("Sat: H1 is no longer in Prism; its drawing stays", self.said)
        self.run_for(4)
        self.assertEqual(self.prism.seen[-1], ["h2", "h3", "h4"])

    def test_one_that_cannot_be_followed_does_not_stop_the_others(self) -> None:
        self.prism.refuse, self.cad.stuck = {"h1"}, {"h2"}
        self.run_for(10)
        self.assertEqual(self.cad.drawn, [("h3", False)])
        self.assertEqual(self.said.count("Sat: H1 is not followed: Another CAD design is linked to this harness"), 1)
        self.assertIn("H2: not drawn: no room", self.said)
        # Once the other design is closed it is taken up.
        self.prism.refuse = set()
        self.run_for(30)
        self.assertIn(("h1", False), self.cad.drawn)

    def test_prism_that_forgot_or_is_older_is_told_again(self) -> None:
        self.run_for(1)
        self.prism.puts.clear()
        self.prism.linked.discard("h2")
        self.run_for(3.1)
        self.assertEqual(self.prism.puts, ["h2"])
        self.prism.old = True
        self.run_for(3.1)
        self.assertEqual(self.prism.puts, ["h2", "h1", "h2", "h3"])

    def test_drawing_waits_for_the_person_and_goes_on_after_prism_was_away(self) -> None:
        self.cad.in_use = True
        self.run_for(1)
        self.assertEqual(self.cad.drawn, [])
        self.assertIn("Waiting to draw: finish the sketch or component, or bring Sat to the front", self.said)
        self.cad.in_use = False
        with patch.object(self.prism, "put_harness_cad", side_effect=OSError("away")), self.assertRaises(OSError):
            self.run_for(1)
        self.run_for(1)
        self.assertEqual([h for h, _ in self.cad.drawn], ["h1", "h2", "h3"])

    def test_once_read_only_and_redraw(self) -> None:
        reader = self.follow(read_only=True)
        reader.step(once=True)
        self.assertEqual((sorted(self.prism.puts), self.cad.drawn), (["h1", "h2", "h3"], []))
        again = self.follow(redraw=None)
        again.step(once=True)
        self.assertEqual(self.cad.drawn, [("h1", True), ("h2", True), ("h3", True)])
        self.assertEqual(again.to_redraw, set())
        self.cad.drawn.clear()
        self.follow("h2").step(once=True)
        self.assertEqual(self.cad.drawn, [("h2", False)])


if __name__ == "__main__":
    unittest.main()
