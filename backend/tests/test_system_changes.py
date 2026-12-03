"""System Builder V4 change review: candidates, the review and accept-change (P1-06)."""

from __future__ import annotations

import copy
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
sys.path.insert(0, str(Path(__file__).resolve().parent))

from app.systems import changes, document as doc_ops, view as system_view  # noqa: E402
from test_system_derive import BASE, COMMIT, TOP, catalog, document  # noqa: E402

TIP = "1234567890abcdef1234567890abcdef12345678"


def _top_with_j2() -> tuple[dict, dict]:
    """The top board with J2 filed as a catalog connector too."""
    si, occ = copy.deepcopy(TOP)
    next(c for c in si["components"] if c["reference"] == "J2")["mpn"] = "ADF6-30"
    return si, occ


def _tip_board() -> tuple[dict, dict]:
    """The top board at a later commit: J1's A01 is on another net and J2 is gone."""
    si, occ = _top_with_j2()
    j1 = next(c for c in si["components"] if c["reference"] == "J1")
    j1["pins"][0]["nets"] = ["/A_X01"]
    si["components"] = [c for c in si["components"] if c["reference"] != "J2"]
    return si, occ


BOARDS = {("base", COMMIT): BASE, ("base", TIP): BASE, ("top", COMMIT): _top_with_j2(), ("top", TIP): _tip_board()}


def service(facts: dict, *, tip: str | None = TIP, latest_release: int | None = None,
            releases: dict | None = None) -> system_view.ViewService:
    return system_view.ViewService(
        read_board=lambda project, commit: copy.deepcopy(BOARDS[(project, commit)]),
        read_catalog=lambda mpns, devices: facts,
        read_release=lambda system_id, number: (releases or {}).get(number),
        read_board_tip=lambda project_id: tip,
        read_latest_release=lambda system_id: latest_release,
    )


def system(doc: dict) -> dict:
    return {"id": "sys_1", "revision": 4, "etag": '"system:sys_1:4"', "document": doc}


def followed(doc: dict, occ_id: str = "top") -> dict:
    for occ in doc["occurrences"]:
        if occ["id"] == occ_id:
            occ["source"]["follow"] = True
    return doc


class CandidateTests(unittest.TestCase):
    def test_only_a_followed_board_offers_its_tip(self) -> None:
        self.assertEqual(changes.review(service(catalog()), system(document()))["changes"], [])
        view = service(catalog()).view(system(followed(document())))
        self.assertEqual([f["key"] for f in view["findings"]], [f"change.available:top:{TIP}"])
        self.assertEqual(next(o for o in view["occurrences"] if o["id"] == "top")["change"], {"commit": TIP})

    def test_a_tip_the_pin_already_names_is_no_change(self) -> None:
        self.assertEqual(changes.review(service(catalog(), tip=COMMIT + "99"), system(followed(document())))["changes"],
                         [])

    def test_a_device_offers_its_latest_released_revision(self) -> None:
        device = {"found": True, "componentId": "fpa", "isDevice": True, "errors": [], "latestReleased": "r2",
                  "interface": {"connectors": []}}
        doc = document(occurrences=[{"id": "fpa", "name": "FPA", "kind": "device",
                                     "source": {"componentId": "fpa", "revisionId": "r1"}}], connections=[])
        facts = catalog(devices={"fpa|r1": device, "fpa|r2": {**device}})
        (item,) = changes.review(service(facts), system(doc))["changes"]
        self.assertEqual((item["from"], item["to"], item["accept"]),
                         ({"revisionId": "r1"}, {"revisionId": "r2"}, {"op": "accept-change", "id": "fpa", "to": "r2"}))

    def test_a_package_offers_its_latest_release(self) -> None:
        doc = document(occurrences=[{"id": "pkg", "name": "PKG", "kind": "package",
                                     "source": {"systemId": "sys_in", "release": 1}}], connections=[])
        releases = {1: {"exports": []}, 3: {"exports": []}}
        (item,) = changes.review(service(catalog(), latest_release=3, releases=releases), system(doc))["changes"]
        self.assertEqual((item["to"], item["status"]), ({"release": 3}, "ready"))
        self.assertEqual(changes.review(service(catalog(), latest_release=1, releases=releases), system(doc))["changes"],
                         [])


class ReviewTests(unittest.TestCase):
    def test_the_review_lists_interface_changes_and_what_they_touch(self) -> None:
        doc = followed(document(exports=[{"id": "x1", "name": "B", "end": {"occ": "top", "conn": "J2"}}]))
        review = changes.review(service(catalog()), system(doc))
        self.assertEqual((review["systemId"], review["revision"]), ("sys_1", 4))
        (item,) = review["changes"]
        diff = item["interface"]
        self.assertEqual((diff["connectorsAdded"], diff["connectorsRemoved"]), ([], ["J2"]))
        (j1,) = diff["connectorsChanged"]
        self.assertEqual(j1["netsChanged"], [{"pin": "A01", "from": "/A_A01", "to": "/A_X01"}])
        self.assertFalse(j1["datumMoved"])
        self.assertEqual((item["connections"], item["exports"]), (["m1"], ["x1"]))
        raised = {f["key"] for f in item["delta"]["findings"]["raised"]}
        self.assertEqual(raised, {"mate.net-name-differs:m1:A01", "export.end-missing:x1"})
        self.assertEqual(item["delta"]["findings"]["cleared"], [f"change.available:top:{TIP}"])

    def test_accepting_moves_the_pin_and_the_change_is_gone(self) -> None:
        doc = followed(document())
        (item,) = changes.review(service(catalog()), system(doc))["changes"]
        moved = doc_ops.apply_ops(doc, [item["accept"]], actor="ana", now="t")
        self.assertEqual(next(o for o in moved["occurrences"] if o["id"] == "top")["source"]["commit"], TIP)
        self.assertEqual(changes.review(service(catalog()), system(moved))["changes"], [])

    def test_one_occurrence_can_be_asked_for(self) -> None:
        doc = followed(followed(document()), "base")
        self.assertEqual(len(changes.review(service(catalog()), system(doc))["changes"]), 2)
        only = changes.review(service(catalog()), system(doc), occurrence="base")["changes"]
        self.assertEqual([c["occurrence"] for c in only], ["base"])


class BoardTipTests(unittest.TestCase):
    def test_the_tip_is_the_imported_branch_and_an_unreadable_one_is_none(self) -> None:
        from unittest.mock import patch

        from app.services import project_revision
        from app.services.workspace_service import workspace

        row = {"id": "p1", "path": "/repo/board", "import_branch": "main"}
        with patch.object(workspace, "get_project_by_id", return_value=row), \
                patch.object(project_revision, "locate", return_value="loc"), \
                patch.object(project_revision, "resolve_commit", return_value=TIP) as resolve:
            self.assertEqual(system_view.board_tip("p1"), TIP)
        resolve.assert_called_once_with("loc", "refs/remotes/origin/main")
        with patch.object(workspace, "get_project_by_id", return_value=row), \
                patch.object(project_revision, "locate", side_effect=project_revision.ProjectNotInRepository("x")):
            self.assertIsNone(system_view.board_tip("p1"))
        with patch.object(workspace, "get_project_by_id", return_value=None):
            self.assertIsNone(system_view.board_tip("p1"))


class AcceptChangeOpTests(unittest.TestCase):
    def apply(self, kind_doc: dict, op: dict) -> dict:
        return doc_ops.apply_ops(kind_doc, [op], actor="ana", now="t")

    def test_each_kind_takes_its_own_reference(self) -> None:
        base = doc_ops.apply_ops(doc_ops.empty(), [
            {"op": "add-occurrence", "id": "b", "name": "B", "kind": "board", "source": {"projectId": "p", "commit": COMMIT}},
            {"op": "add-occurrence", "id": "d", "name": "D", "kind": "device",
             "source": {"componentId": "c", "revisionId": "r1"}},
            {"op": "add-occurrence", "id": "k", "name": "K", "kind": "package", "source": {"systemId": "s", "release": 1}},
        ], actor="ana", now="t")
        result = doc_ops.apply_ops(base, [{"op": "accept-change", "id": "b", "to": TIP},
                                          {"op": "accept-change", "id": "d", "to": "r2"},
                                          {"op": "accept-change", "id": "k", "to": 2}], actor="ana", now="t")
        self.assertEqual([o["source"] for o in result["occurrences"]],
                         [{"projectId": "p", "commit": TIP, "follow": False},
                          {"componentId": "c", "revisionId": "r2"}, {"systemId": "s", "release": 2}])
        for op in ({"op": "accept-change", "id": "b", "to": "main"}, {"op": "accept-change", "id": "k", "to": "2"},
                   {"op": "accept-change", "id": "d", "to": ""}, {"op": "accept-change", "id": "z", "to": "r"}):
            with self.subTest(op=op), self.assertRaises(doc_ops.OpRefused):
                self.apply(base, op)


if __name__ == "__main__":
    unittest.main()
