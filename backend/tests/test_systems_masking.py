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

    def test_dismissed_mate_suggestions_of_hidden_board_are_kept_apart(self) -> None:
        before = stored()
        before["dismissedSuggestions"] = ["sug:b/J1~a/J1", "sug:a/J1~a/J2", "sug:a/J3~b/J3"]
        shown = masked(before)
        self.assertEqual(shown["dismissedSuggestions"], ["sug:a/J1~a/J2"])
        self.assertNotIn("sug:b/J1~a/J1", json.dumps(shown))
        # A reader removing or adding visible dismissals cannot drop the hidden ones.
        edited = copy.deepcopy(shown)
        edited["dismissedSuggestions"] = ["sug:a/J4~a/J5"]
        after = kept(edited, before)
        self.assertEqual(after["dismissedSuggestions"], ["sug:b/J1~a/J1", "sug:a/J3~b/J3", "sug:a/J4~a/J5"])

    def test_package_visible_export_suggestion_is_not_masked_and_can_be_dismissed_and_restored(self) -> None:
        # Package p1 holds both a hidden board (port PWR) and an open board (port DATA).
        doc = {
            "occurrences": [{"id": "p1"}, {"id": "u1"}],
            "connections": [], "subports": [], "patches": [], "harnesses": [],
            "acceptedFindings": [], "dismissedSubportSuggestions": [],
            "dismissedSuggestions": ["sug:p1/DATA~u1/J1", "sug:p1/PWR~u1/J1"],
            "layout": {},
        }
        pkg_hidden = lambda occ, conn: occ == "p1" and conn == "PWR"  # noqa: E731
        shown = masking.mask(doc, "sys_1", pkg_hidden, {"p1"})
        # Only the hidden port's suggestion is masked; the visible port's dismissal remains readable.
        self.assertEqual(shown["dismissedSuggestions"], ["sug:p1/DATA~u1/J1"])
        # The reader can restore (remove) the visible port's dismissal without losing the hidden port's.
        edited = copy.deepcopy(shown)
        edited["dismissedSuggestions"] = []
        after = masking.unmask(edited, doc, "sys_1", pkg_hidden, {"p1"})
        self.assertEqual(after["dismissedSuggestions"], ["sug:p1/PWR~u1/J1"])
        # And the reader can dismiss the visible port's suggestion again and keep seeing it.
        re_dismissed = copy.deepcopy(masking.mask(after, "sys_1", pkg_hidden, {"p1"}))
        re_dismissed["dismissedSuggestions"].append("sug:p1/DATA~u1/J1")
        stored_again = masking.unmask(re_dismissed, after, "sys_1", pkg_hidden, {"p1"})
        self.assertEqual(stored_again["dismissedSuggestions"], ["sug:p1/PWR~u1/J1", "sug:p1/DATA~u1/J1"])
        self.assertEqual(masking.mask(stored_again, "sys_1", pkg_hidden, {"p1"})["dismissedSuggestions"],
                         ["sug:p1/DATA~u1/J1"])

    def test_optimized_mask_and_unmask_are_byte_identical_to_reference_algorithm(self) -> None:
        import base64
        import hashlib
        import hmac
        import re
        from app.core.config import settings

        def ref_digest(system_id: str, use: bytes, value: bytes) -> bytes:
            key = hashlib.sha256(b"system-pins\0" + settings.SESSION_SECRET.encode() + b"\0" + system_id.encode()).digest()
            return hmac.new(key, use + value, hashlib.sha256).digest()

        def ref_cover(system_id: str, tag: bytes, value: bytes) -> bytes:
            stream = b"".join(ref_digest(system_id, b"cover" + bytes([n]), tag) for n in range(len(value) // 32 + 1))
            return bytes(a ^ b for a, b in zip(value, stream))

        def ref_token(system_id: str, pin: str) -> str:
            raw = pin.encode()
            raw += b"\0" * (-len(raw) % masking._BLOCK)
            tag = ref_digest(system_id, b"tag", raw)[:masking._TAG]
            return "?" + base64.b32encode(tag + ref_cover(system_id, tag, raw)).decode().rstrip("=").lower()

        def ref_pin(system_id: str, token: str) -> str | None:
            text = token[1:].upper()
            try:
                whole = base64.b32decode(text + "=" * (-len(text) % 8))
            except ValueError:
                whole = b""
            raw = ref_cover(system_id, whole[:masking._TAG], whole[masking._TAG:])
            if not raw or not hmac.compare_digest(ref_digest(system_id, b"tag", raw)[:masking._TAG], whole[:masking._TAG]):
                return None
            return raw.rstrip(b"\0").decode()

        def ref_each(value, change):
            if isinstance(value, list):
                return [ref_each(item, change) for item in value]
            return change(value) if isinstance(value, str) else value

        def ref_pins_of_hidden(doc, hid, change):
            made = copy.deepcopy(dict(doc))
            shut = lambda end: hid(str(end.get("occ")), str(end.get("conn")))  # noqa: E731
            links_from: set[str] = set()
            for conn in made.get("connections") or []:
                a, b = shut(conn["a"]), shut(conn["b"])
                if a:
                    links_from.add(conn["id"])
                pins = (conn.get("mapping") or {}).get("pinMap")
                if pins and (a or b):
                    conn["mapping"]["pinMap"] = {change(k) if a else k: ref_each(v, change) if b else v for k, v in pins.items()}
            for subport in made.get("subports") or []:
                if shut(subport):
                    subport["pins"] = ref_each(subport["pins"], change)
            for patch in made.get("patches") or []:
                for held in (patch.get("pins") or {}).values():
                    for on in held:
                        if on["link"] in links_from:
                            on["pin"] = change(on["pin"])
            for harness in made.get("harnesses") or []:
                ends = {end["id"] for end in harness.get("ends") or [] if end.get("occ") is not None and shut(end)}
                for end in harness.get("ends") or []:
                    if end["id"] in ends and end.get("cavities"):
                        end["cavities"] = {change(k): v for k, v in end["cavities"].items()}
                for wire in harness.get("wires") or []:
                    for side in ("a", "b"):
                        if wire[side].get("at") in ends and wire[side].get("cavity") is not None:
                            wire[side]["cavity"] = change(wire[side]["cavity"])
            return made

        def ref_about(key: str, ids: set[str]) -> bool:
            return any(re.search(rf"(?<![\w-]){re.escape(name)}(?![\w-])", key) for name in ids)

        def ref_set_apart(doc, occs: set[str]):
            reaches = lambda *ends: any(end.get("occ") in occs for end in ends)  # noqa: E731
            about = {*occs,
                     *(h["id"] for h in doc.get("harnesses") or [] if reaches(*(h.get("ends") or []))),
                     *(c["id"] for c in doc.get("connections") or [] if reaches(c["a"], c["b"])),
                     *(s["id"] for s in doc.get("subports") or [] if reaches(s))}
            return {
                "acceptedFindings": [f for f in doc.get("acceptedFindings") or [] if ref_about(f["key"], about)],
                "dismissedSubportSuggestions": [k for k in doc.get("dismissedSubportSuggestions") or [] if ref_about(k, about)],
            }

        def ref_mask(doc, sid, hid, occs):
            made = ref_pins_of_hidden(doc, hid, lambda pin: ref_token(sid, pin))
            for group, apart in ref_set_apart(doc, occs).items():
                if apart:
                    made[group] = [item for item in made[group] if item not in apart]
            return made

        def ref_unmask(masked_doc, before_doc, sid, hid, occs):
            made = ref_pins_of_hidden(masked_doc, hid, lambda text: ref_pin(sid, text) or "")
            left = {o["id"] for o in made.get("occurrences") or []}
            for group, apart in ref_set_apart(before_doc, occs & left).items():
                if apart:
                    edited = made.get(group) or []
                    kept_items = [item for item in before_doc[group] if item in edited or item in apart]
                    made[group] = [*kept_items, *[item for item in edited if item not in kept_items]]
            return made

        # Large made-up system: 40 boards (20 hidden), 120 connections, 40 subports, 40 harnesses, 400 findings.
        occs = [{"id": f"u{i}", "name": f"Board{i}", "kind": "board"} for i in range(40)]
        hidden_ids = {f"u{i}" for i in range(0, 40, 2)}
        conns = [
            {
                "id": f"l{i}", "kind": "link",
                "a": {"occ": f"u{i % 40}", "conn": f"J{i % 4 + 1}"},
                "b": {"occ": f"u{(i + 1) % 40}", "conn": f"J{(i + 2) % 4 + 1}"},
                "mapping": {"kind": "pin-map", "pinMap": {str(p): str(p) if p % 3 else [str(p), f"A{p}"] for p in range(1, 21)}},
            }
            for i in range(120)
        ]
        subports = [
            {"id": f"s{i}", "occ": f"u{i}", "conn": "J1", "name": f"BUS{i}", "pins": [str(p) for p in range(1, 9)]}
            for i in range(40)
        ]
        patches = [
            {"id": f"pc{i}", "pins": {"1": [{"link": f"l{i}", "pin": "1"}], "2": [{"link": f"l{i + 1}", "pin": "2"}]}}
            for i in range(20)
        ]
        harnesses = [
            {
                "id": f"h{i}",
                "ends": [
                    {"id": "c1", "occ": f"u{i}", "conn": "J1", "cavities": {str(p): {"contact": "C"} for p in range(1, 11)}},
                    {"id": "c2", "occ": f"u{(i + 1) % 40}", "conn": "J2", "cavities": {str(p): {"contact": "C"} for p in range(1, 11)}},
                ],
                "wires": [
                    {"id": f"w{p}", "a": {"at": "c1", "cavity": str(p)}, "b": {"at": "c2", "cavity": str(p)}}
                    for p in range(1, 11)
                ],
            }
            for i in range(40)
        ]
        findings = [{"key": f"harness.gauge:h{i % 40}/w{i % 10 + 1}:u{i % 40}"} for i in range(400)]
        subport_sugs = [f"sps:u{i % 40}/j1/net-SIG{i}" for i in range(200)]
        doc = {
            "occurrences": occs, "connections": conns, "subports": subports, "patches": patches,
            "harnesses": harnesses, "acceptedFindings": findings, "dismissedSubportSuggestions": subport_sugs,
            "layout": {f"u{i}": {"x": i * 10, "y": i * 5} for i in range(40)},
        }
        hid = lambda occ, conn: occ in hidden_ids  # noqa: E731
        old_masked = ref_mask(doc, "sys_cmp", hid, hidden_ids)
        new_masked = masking.mask(doc, "sys_cmp", hid, hidden_ids)
        self.assertEqual(json.dumps(new_masked, sort_keys=True), json.dumps(old_masked, sort_keys=True))
        # Also verify unmask after editing visible findings and wires is byte-identical.
        edited = copy.deepcopy(new_masked)
        edited["acceptedFindings"].append({"key": "conn.part:u1/J9"})
        edited["harnesses"][1]["wires"][0]["color"] = "blue"
        old_unmasked = ref_unmask(edited, doc, "sys_cmp", hid, hidden_ids)
        new_unmasked = masking.unmask(edited, doc, "sys_cmp", hid, hidden_ids)
        self.assertEqual(json.dumps(new_unmasked, sort_keys=True), json.dumps(old_unmasked, sort_keys=True))


if __name__ == "__main__":
    unittest.main()
