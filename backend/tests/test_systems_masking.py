"""What someone who cannot see a board reads of a system that places it, and what their edits store."""

from __future__ import annotations

import copy
import json
import unittest

from app.core import errors
from app.systems import masking


def stored() -> dict:
    return {
        "occurrences": [{"id": "a"}, {"id": "b"}],
        "connections": [
            {"id": "l1", "kind": "link", "a": {"occ": "b", "conn": "J1"}, "b": {"occ": "a", "conn": "J1"},
             "mapping": {"kind": "pin-map", "pinMap": {"41": "1", "A7": ["2", "3"]}}},
            {"id": "l2", "kind": "link", "a": {"occ": "a", "conn": "J2"}, "b": {"occ": "b", "conn": "J2"},
             "mapping": {"kind": "pin-map", "pinMap": {"5": "43"}}},
            {"id": "m1", "kind": "mate", "a": {"occ": "a", "conn": "J3"}, "b": {"occ": "b", "conn": "J3"}}],
        "subports": [{"id": "s1", "occ": "b", "conn": "J1", "name": "CAN", "pins": ["41", "A7"]},
                     {"id": "s2", "occ": "a", "conn": "J1", "name": "CAN", "pins": ["1", "2"]}],
        "patches": [{"id": "pc1", "pins": {"1": [{"link": "l1", "pin": "41"}], "2": [{"link": "l2", "pin": "5"}]}}],
        "harnesses": [{"id": "h1", "ends": [{"id": "c1", "occ": "b", "conn": "J1", "cavities": {"41": {"contact": "X"}}},
                                             {"id": "c2", "occ": "a", "conn": "J1", "cavities": {"1": {"contact": "X"}}},
                                             {"id": "c3", "patch": "pc1"}],
                       "wires": [{"id": "w1", "a": {"at": "c1", "cavity": "41"}, "b": {"at": "c2", "cavity": "1"}},
                                 {"id": "w2", "a": {"at": "c3", "cavity": "1"}, "b": {"at": "c1", "land": "shell"}}]}],
        "acceptedFindings": [{"key": "electrical.voltage:b/J1/41"}, {"key": "harness.gauge:h1/w1:41"}, {"key": "conn.part:a/J9"}],
        "dismissedSubportSuggestions": ["sps:b/j1/net-FIRE", "sps:a/j1/net-CAN"],
        "layout": {}}


def hidden(occ: str, conn: str) -> bool:
    return occ == "b"


def masked(document: dict) -> dict:
    return masking.mask(document, "sys_1", hidden, {"b"})


def kept(edited: dict, before: dict) -> dict:
    return masking.unmask(edited, before, "sys_1", hidden, {"b"})


class MaskingTests(unittest.TestCase):
    def test_no_pin_of_a_hidden_board_is_readable(self) -> None:
        before = stored()
        text = json.dumps(masked(before))
        self.assertEqual(before, stored())
        for secret in ("41", "A7", "43", "FIRE"):
            self.assertNotIn(f'"{secret}', text)
        self.assertNotIn("FIRE", text)

    def test_what_belongs_together_still_does_and_the_rest_is_as_it_was(self) -> None:
        shown = masked(stored())
        wire, end = shown["harnesses"][0]["wires"][0], shown["harnesses"][0]["ends"][0]
        token = wire["a"]["cavity"]
        self.assertEqual([token], list(end["cavities"]))
        self.assertEqual(token, shown["patches"][0]["pins"]["1"][0]["pin"])
        self.assertEqual(shown["connections"][0]["mapping"]["pinMap"][token], "1")
        self.assertEqual(shown["subports"][0]["pins"][0], token)
        self.assertEqual((wire["b"]["cavity"], shown["patches"][0]["pins"]["2"][0]["pin"]), ("1", "5"))
        self.assertEqual(shown["subports"][1], stored()["subports"][1])
        self.assertEqual([f["key"] for f in shown["acceptedFindings"]], ["conn.part:a/J9"])

    def test_tokens_do_not_tell_how_long_a_pin_is_or_match_another_system(self) -> None:
        self.assertEqual(len(masking._token("sys_1", "9")), len(masking._token("sys_1", "120")))
        self.assertNotEqual(masking._token("sys_1", "9"), masking._token("sys_2", "9"))

    def test_an_edit_keeps_every_hidden_pin(self) -> None:
        before = stored()
        self.assertEqual(kept(masked(before), before), before)
        edited = masked(before)
        taken, on = edited["connections"].pop(0), edited["patches"][0]["pins"].pop("1")
        edited["harnesses"][0]["wires"][0]["color"] = "red"
        edited["acceptedFindings"].append({"key": "conn.part:a/J8"})
        after = kept(edited, before)
        self.assertEqual(after["harnesses"][0]["wires"][0], {**before["harnesses"][0]["wires"][0], "color": "red"})
        self.assertEqual([f["key"] for f in after["acceptedFindings"]],
                         ["electrical.voltage:b/J1/41", "harness.gauge:h1/w1:41", "conn.part:a/J9", "conn.part:a/J8"])
        # Undoing the removal brings the mapping back whole.
        again = masked(after)
        again["connections"].insert(0, taken)
        again["patches"][0]["pins"]["1"] = on
        restored = kept(again, after)
        self.assertEqual((restored["connections"], restored["patches"]), (before["connections"], before["patches"]))

    def test_a_token_moved_where_it_would_be_read_is_refused(self) -> None:
        before = stored()
        token = masking._token("sys_1", "41")
        for place in (lambda d: d["harnesses"][0]["wires"][0]["b"].update(cavity=token),
                      lambda d: d["harnesses"][0]["wires"][0].update(label=f"to {token}"),
                      lambda d: d["connections"][0]["a"].update(occ="a")):
            edited = copy.deepcopy(masked(before))
            place(edited)
            with self.assertRaises(errors.Forbidden):
                kept(edited, before)

    def test_guessing_a_hidden_pin_to_compare_tokens_is_refused(self) -> None:
        edited = masked(stored())
        edited["harnesses"][0]["wires"].append({"id": "w3", "a": {"at": "c1", "cavity": "41"}, "b": {"at": "c2", "cavity": "9"}})
        with self.assertRaises(errors.Forbidden):
            kept(edited, stored())

    def test_a_token_that_cannot_be_read_is_never_stored(self) -> None:
        edited = masked(stored())
        edited["subports"][0]["pins"][0] = "?" + "a" * 15
        with self.assertRaises(errors.Conflict):
            kept(edited, stored())

    def test_text_that_only_looks_like_a_token_stops_no_edit(self) -> None:
        before = stored()
        before["harnesses"][0]["wires"][0]["note"] = "see https://wiki/view?attachmentidentifier=4"
        self.assertEqual(kept(masked(before), before), before)

    def test_what_was_accepted_on_a_hidden_boards_mate_or_sub_port_is_kept_apart(self) -> None:
        before = stored()
        before["acceptedFindings"] = [{"key": "mate.pin-type-conflict:m1:41"}, {"key": "subport.pin-missing:s1:43"}, {"key": "subport.pin-missing:s2:1"}]
        shown = masked(before)
        self.assertEqual([f["key"] for f in shown["acceptedFindings"]], ["subport.pin-missing:s2:1"])
        self.assertEqual(kept(shown, before), before)

    def test_print_says_hidden(self) -> None:
        self.assertEqual(masking.plain({"pins": [masking._token("sys_1", "41"), "7"]}), {"pins": ["hidden", "7"]})


if __name__ == "__main__":
    unittest.main()
