"""System Builder V4 document ops: ids, ends, refusals, all-or-nothing batches (P1-04)."""

from __future__ import annotations

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.systems import document as doc  # noqa: E402

COMMIT = "0123abcd"


def board(occ_id: str, name: str = "Board") -> dict:
    return {"op": "add-occurrence", "id": occ_id, "name": name, "kind": "board",
            "source": {"projectId": f"p-{occ_id}", "commit": COMMIT}}


def b2b(conn_id: str, a: tuple[str, str], b: tuple[str, str]) -> dict:
    return {"op": "connect", "id": conn_id, "kind": "b2b", "a": {"occ": a[0], "conn": a[1]},
            "b": {"occ": b[0], "conn": b[1]}}


def apply(ops: list, document: dict | None = None) -> dict:
    return doc.apply_ops(document or doc.empty(), ops, actor="ana", now="2026-12-03T00:00:00Z")


def refusal(ops: list, document: dict | None = None) -> dict:
    try:
        apply(ops, document)
    except doc.OpRefused as refused:
        return refused.as_dict()
    raise AssertionError("the batch was applied")


TWO_BOARDS = [board("obc"), board("eps")]


class OccurrenceTests(unittest.TestCase):
    def test_sources_are_pinned_per_kind(self) -> None:
        result = apply([
            board("obc"),
            {"op": "add-occurrence", "id": "imu", "name": "IMU", "kind": "device",
             "source": {"componentId": "c1", "revisionId": "r1"}},
            {"op": "add-occurrence", "id": "bus", "name": "Bus", "kind": "package",
             "source": {"systemId": "sys_a", "release": 2}},
        ])
        self.assertEqual(result["occurrences"][0]["source"], {"projectId": "p-obc", "commit": COMMIT, "follow": False})
        self.assertEqual([o["kind"] for o in result["occurrences"]], ["board", "device", "package"])

    def test_a_board_needs_a_commit_and_a_package_a_release(self) -> None:
        self.assertEqual(refusal([{**board("obc"), "source": {"projectId": "p", "commit": "main"}}])["reason"],
                         "invalid")
        self.assertEqual(refusal([{"op": "add-occurrence", "id": "bus", "name": "Bus", "kind": "package",
                                   "source": {"systemId": "s", "release": True}}])["reason"], "invalid")

    def test_set_follow_is_for_boards(self) -> None:
        result = apply([board("obc"), {"op": "set-follow", "id": "obc", "follow": True}])
        self.assertTrue(result["occurrences"][0]["source"]["follow"])
        device = {"op": "add-occurrence", "id": "imu", "name": "IMU", "kind": "device",
                  "source": {"componentId": "c", "revisionId": "r"}}
        self.assertEqual(refusal([device, {"op": "set-follow", "id": "imu", "follow": True}])["reason"],
                         "not-a-board")

    def test_removing_drops_its_subports_and_layout_and_retires_the_ids(self) -> None:
        result = apply([board("obc"),
                        {"op": "add-subport", "id": "can", "occ": "obc", "conn": "J1", "name": "CAN",
                         "pins": ["1", "2"]},
                        {"op": "set-layout", "items": {"obc": {"x": 1}, "can": {"x": 2}}},
                        {"op": "remove-occurrence", "id": "obc"}])
        self.assertEqual((result["occurrences"], result["subports"], result["layout"]), ([], [], {}))
        self.assertEqual(sorted(result["retiredIds"]), ["can", "obc"])

    def test_an_occurrence_in_use_is_not_removed(self) -> None:
        refused = refusal([*TWO_BOARDS, b2b("c1", ("obc", "J1"), ("eps", "J2")),
                           {"op": "remove-occurrence", "id": "obc"}])
        self.assertEqual((refused["index"], refused["reason"]), (3, "in-use"))
        self.assertIn("c1", refused["detail"])


class IdTests(unittest.TestCase):
    def test_ids_are_lowercase_and_unique(self) -> None:
        self.assertEqual(refusal([board("OBC")])["reason"], "invalid-id")
        self.assertEqual(refusal([board("obc"), {**b2b("obc", ("obc", "J1"), ("obc", "J2"))}])["reason"], "id-taken")

    def test_a_removed_id_is_never_reused(self) -> None:
        stored = apply([board("obc"), {"op": "remove-occurrence", "id": "obc"}])
        refused = refusal([board("obc")], stored)
        self.assertEqual((refused["index"], refused["reason"]), (0, "id-retired"))


class ConnectionTests(unittest.TestCase):
    def test_b2b_joins_two_whole_connectors_once(self) -> None:
        result = apply([*TWO_BOARDS, b2b("c1", ("obc", "J1"), ("eps", "J2"))])
        self.assertEqual(result["connections"][0]["a"], {"occ": "obc", "conn": "J1"})
        self.assertEqual(refusal([*TWO_BOARDS, b2b("c1", ("obc", "J1"), ("obc", "J1"))])["reason"], "same-connector")
        self.assertEqual(refusal([*TWO_BOARDS, b2b("c1", ("obc", "J1"), ("eps", "J2")),
                                  b2b("c2", ("eps", "J2"), ("obc", "J1"))])["reason"], "duplicate")

    def test_b2b_refuses_a_subport_end(self) -> None:
        subport = {"op": "add-subport", "id": "can", "occ": "obc", "conn": "J1", "name": "CAN", "pins": ["1"]}
        op = b2b("c1", ("obc", "J1"), ("eps", "J2"))
        op["a"]["subport"] = "can"
        self.assertEqual(refusal([*TWO_BOARDS, subport, op])["reason"], "subport-not-allowed")

    def test_harness_waits_for_phase_2_and_ends_must_exist(self) -> None:
        self.assertEqual(refusal([*TWO_BOARDS, {**b2b("h1", ("obc", "J1"), ("eps", "J2")), "kind": "harness"}])["reason"],
                         "kind-not-available")
        self.assertEqual(refusal([board("obc"), b2b("c1", ("obc", "J1"), ("ghost", "J2"))])["reason"], "not-found")

    def test_disconnect_retires_the_connection(self) -> None:
        result = apply([*TWO_BOARDS, b2b("c1", ("obc", "J1"), ("eps", "J2")), {"op": "disconnect", "id": "c1"}])
        self.assertEqual((result["connections"], result["retiredIds"]), ([], ["c1"]))


class SubportAndExportTests(unittest.TestCase):
    def test_subport_pins_are_distinct_and_a_used_subport_stays(self) -> None:
        add = {"op": "add-subport", "id": "can", "occ": "obc", "conn": "J1", "name": "CAN", "pins": ["1", "2"]}
        self.assertEqual(refusal([board("obc"), {**add, "pins": ["1", "1"]}])["reason"], "invalid")
        export = {"op": "export", "id": "x-can", "name": "CAN", "end": {"occ": "obc", "conn": "J1", "subport": "can"}}
        result = apply([board("obc"), add, export, {"op": "set-subport-pins", "id": "can", "pins": ["3"]}])
        self.assertEqual(result["subports"][0]["pins"], ["3"])
        self.assertEqual(result["exports"][0]["end"]["subport"], "can")
        self.assertEqual(refusal([board("obc"), add, export, {"op": "delete-subport", "id": "can"}])["reason"],
                         "in-use")

    def test_an_export_subport_must_sit_on_its_connector(self) -> None:
        add = {"op": "add-subport", "id": "can", "occ": "obc", "conn": "J1", "name": "CAN", "pins": ["1"]}
        export = {"op": "export", "id": "x", "name": "CAN", "end": {"occ": "obc", "conn": "J9", "subport": "can"}}
        self.assertEqual(refusal([board("obc"), add, export])["reason"], "subport-mismatch")

    def test_rename_and_unexport(self) -> None:
        export = {"op": "export", "id": "x", "name": "PWR", "end": {"occ": "obc", "conn": "J1"}}
        result = apply([board("obc"), export, {"op": "rename-export", "id": "x", "name": "PWR_IN"}])
        self.assertEqual(result["exports"][0]["name"], "PWR_IN")
        self.assertEqual(apply([{"op": "unexport", "id": "x"}], result)["exports"], [])


class DecisionTests(unittest.TestCase):
    KEY = "sug:obc/J1~eps/J2"

    def test_dismiss_is_idempotent_and_restore_undoes_it(self) -> None:
        dismissed = apply([{"op": "dismiss-suggestion", "key": self.KEY}] * 2)
        self.assertEqual(dismissed["dismissedSuggestions"], [self.KEY])
        self.assertEqual(apply([{"op": "restore-suggestion", "key": self.KEY}], dismissed)["dismissedSuggestions"], [])

    def test_accepting_a_finding_needs_a_note_and_records_who(self) -> None:
        key = "conn.pin-mismatch:c1"
        self.assertEqual(refusal([{"op": "accept-finding", "key": key}])["reason"], "invalid")
        accepted = apply([{"op": "accept-finding", "key": key, "note": "NC pins"}])
        self.assertEqual(accepted["acceptedFindings"],
                         [{"key": key, "note": "NC pins", "by": "ana", "at": "2026-12-03T00:00:00Z"}])
        self.assertEqual(apply([{"op": "unaccept-finding", "key": key}], accepted)["acceptedFindings"], [])

    def test_layout_names_live_items(self) -> None:
        self.assertEqual(refusal([{"op": "set-layout", "items": {"ghost": {"x": 0}}}])["reason"], "not-found")
        placed = apply([board("obc"), {"op": "set-layout", "items": {"obc": {"x": 4}}}])
        self.assertEqual(placed["layout"], {"obc": {"x": 4}})
        self.assertEqual(apply([{"op": "set-layout", "items": {"obc": None}}], placed)["layout"], {})


class BatchTests(unittest.TestCase):
    def test_a_refused_op_applies_nothing_and_leaves_the_input_alone(self) -> None:
        stored = apply([board("obc")])
        before = repr(stored)
        refused = refusal([{"op": "rename-occurrence", "id": "obc", "name": "New"}, {"op": "nope"}], stored)
        self.assertEqual(refused, {"index": 1, "op": "nope", "reason": "unknown-op", "detail": "unknown op nope"})
        self.assertEqual(repr(stored), before)

    def test_later_ops_name_their_work_package(self) -> None:
        for name, package in doc.LATER_OPS.items():
            refused = refusal([{"op": name}])
            self.assertEqual(refused["reason"], "op-not-available")
            self.assertIn(package, refused["detail"])

    def test_an_op_without_a_name_is_invalid(self) -> None:
        self.assertEqual(refusal(["rename"])["reason"], "invalid")

    def test_a_document_over_the_cap_is_refused(self) -> None:
        names = [{"op": "rename-occurrence", "id": "obc", "name": "x"}]
        big = apply([board("obc")])
        big["layout"]["obc"] = {"pad": "x" * doc.MAX_DOCUMENT_BYTES}
        self.assertEqual(refusal(names, big)["reason"], "too-large")


if __name__ == "__main__":
    unittest.main()
