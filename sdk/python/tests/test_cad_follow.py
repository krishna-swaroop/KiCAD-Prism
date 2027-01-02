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
        self.unreadable, self.gone, self.kept, self.held = set(), False, [], set()

    def revision(self, _document):
        if self.gone:
            raise SolidCraftError("SolidCraft closed the connection")
        return self.now

    def edit(self, harness, shape):
        self.now += 1
        self.shapes[harness] = shape


class Drawing:
    def __init__(self, cad, design, system, harness, *, cache):
        self.cad, self.harness, self.redrawn = cad, harness, set()

    def busy(self):
        return self.cad.in_use

    def look(self):
        self.cad.looks += 1
        return object()

    def read(self, look=None):
        self.cad.reads.append(self.harness)
        if self.harness in self.cad.unreadable:
            raise SolidCraftError("no length")
        return {"routes": [], "sketch": self.cad.shapes.get(self.harness), "agreed": {}}

    def adopt(self, _shape):
        pass

    def draw(self, view, layout, *, redraw, reshaped, same, keep):
        if self.harness in self.cad.stuck or self.cad.gone:
            raise SolidCraftError("no room")
        self.cad.drawn.append((self.harness, redraw))
        bundles = next(h for h in view["harnesses"] if h["id"] == self.harness)["bundles"]
        if self.cad.shapes.get(self.harness) is None or redraw:
            self.cad.edit(self.harness, bundles)
            return ["drew B1"]
        if keep and self.harness in self.cad.held:
            self.cad.drawn.append((self.harness, "held"))
        elif keep:
            self.cad.kept.append((self.harness, sorted(keep), list(same)))
            self.redrawn |= keep
        return []

    def follow(self, view, layout, look=None):
        return []


class Prism:
    def __init__(self, *harnesses) -> None:
        self.harnesses = {h: {"id": h, "name": h.upper(), "ends": [], "bundles": ["b1"], "nodes": []} for h in harnesses}
        self.on_put = lambda _harness: None
        #: The bundles to keep as they are in Prism, by harness, until the design says they are drawn.
        self.keep: dict = {}
        self.redrawn: list = []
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
        self.on_put(harness)
        self.linked.add(harness)
        if drawn := body.get("redrawn"):
            self.redrawn.append((harness, drawn))
            self.keep.pop(harness, None)
        return {"bundles": [{"bundle": "b1", "state": "same"}], "shape": None, "keep": self.keep.get(harness, [])}

    def put_cad_seen(self, _system, body):
        if self.old:
            raise PrismError(404, "not_found", "Not Found")
        self.seen.append(sorted(body["harnesses"]))
        return {"harnesses": [h for h in body["harnesses"] if h in self.linked], "keep": {h: b for h, b in self.keep.items() if h in self.linked}}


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

    def test_a_path_kept_in_prism_is_drawn_once_and_told_of(self) -> None:
        self.run_for(1)
        self.prism.puts.clear()
        self.prism.keep = {"h2": ["b1"]}
        self.run_for(10)
        # The design may come out as it was, and Prism still hears that it is drawn.
        self.assertEqual((self.cad.kept, self.prism.redrawn, self.prism.keep), ([("h2", ["b1"], ["b1"])], [("h2", ["b1"])], {}))
        self.assertEqual(set(self.prism.puts), {"h2"})

    def test_a_path_that_cannot_be_drawn_yet_is_tried_again_once_something_changes(self) -> None:
        self.run_for(1)
        self.cad.held, self.prism.keep = {"h2"}, {"h2": ["b1"]}
        self.run_for(15)
        self.assertEqual(self.cad.drawn.count(("h2", "held")), 1)
        self.cad.held = set()
        self.cad.edit("h2", "other")
        self.run_for(5)
        self.assertEqual((self.prism.redrawn, self.prism.keep), ([("h2", ["b1"])], {}))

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

    def test_once_sends_everything_however_long_it_takes(self) -> None:
        def slow(_harness):
            self.clock += 2

        self.prism.on_put = slow
        self.follow(read_only=True).step(once=True)
        self.assertEqual(sorted(self.prism.puts), ["h1", "h2", "h3"])

    def test_edits_are_told_while_drawing_waits_for_the_person(self) -> None:
        self.run_for(1)
        self.prism.puts.clear()
        self.cad.in_use = True
        self.prism.harnesses["h2"]["bundles"] = ["b1", "b2"]
        self.prism.edit = 2
        self.cad.edit("h2", "bent")
        self.run_for(1)
        self.assertEqual(self.prism.puts, ["h2"])
        self.cad.in_use = False
        once = self.follow("h3")
        self.cad.in_use = True
        once.step(once=True)
        self.assertEqual(self.prism.puts, ["h2", "h3"])

    def test_a_shape_accepted_meanwhile_is_what_is_drawn(self) -> None:
        def accept(_harness):
            if self.prism.edit == 1:
                self.prism.edit = 2
                self.prism.harnesses["h1"]["bundles"] = ["b7"]

        self.prism.on_put = accept
        self.follow("h1").step(once=True)
        self.assertEqual(self.cad.shapes["h1"], ["b7"])

    def test_what_fails_in_the_design_is_tried_again_and_stops_no_other(self) -> None:
        self.cad.stuck, self.cad.unreadable = {"h1"}, {"h2"}
        self.run_for(20)
        self.assertEqual([h for h, _ in self.cad.drawn], ["h3"])
        self.assertEqual([self.said.count(s) for s in ("H1: not drawn: no room", "H2: cannot be read: no length")], [1, 1])
        self.cad.stuck, self.cad.unreadable = set(), set()
        self.run_for(40)
        self.assertEqual([h for h, _ in self.cad.drawn], ["h3", "h1", "h2"])

    def test_a_read_that_failed_once_is_made_up_for(self) -> None:
        self.run_for(1)
        self.prism.puts.clear()
        self.cad.unreadable = {"h2"}
        self.cad.edit("h2", "bent")
        self.run_for(1)
        self.assertEqual(self.prism.puts, [])
        self.cad.unreadable = set()
        self.run_for(4)
        self.assertEqual(self.prism.puts, ["h2"])
        # Nor is it drawn from what it was before.
        self.cad.drawn.clear()
        self.cad.unreadable = {"h2"}
        self.cad.edit("h2", "bent again")
        self.prism.harnesses["h2"]["bundles"] = ["b9"]
        self.prism.edit = 2
        self.run_for(5)
        self.assertEqual((self.cad.drawn, self.prism.puts), ([], ["h2"]))

    def test_waiting_to_draw_is_said_once(self) -> None:
        self.run_for(1)
        self.cad.in_use = True
        self.prism.harnesses["h1"]["bundles"] = ["b1", "b2"]
        self.prism.edit = 2
        for n in range(5):
            self.cad.edit("h1", n)
            self.run_for(1)
        self.assertEqual(sum(s.startswith("Waiting to draw") for s in self.said), 1)

    def test_a_lost_connection_is_not_taken_for_a_drawing(self) -> None:
        follower = self.follow(redraw=["h1", "h2"])
        self.prism.on_put = lambda _harness: setattr(self.cad, "gone", True)
        with self.assertRaises(SolidCraftError):
            follower.step()
        self.assertEqual(follower.to_redraw, {"h1", "h2"})

    def test_a_harness_prism_does_not_have(self) -> None:
        with self.assertRaises(PrismError) as refused:
            self.follow("h99").step(once=True)
        self.assertEqual(refused.exception.status, 404)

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
