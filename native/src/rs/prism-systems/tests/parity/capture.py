"""Capture the Python System Builder engine's answers as the Rust engine's parity record (P1-17).

Ran once against the backend at f8e90f985, before the Python engine was removed:

    cd backend && <backend test env> python ../native/src/rs/prism-systems/tests/parity/capture.py

It writes ``python-engine.json.zz`` (zlib-compressed JSON) beside itself: board
projections keyed by content hash, and cases, each with the request the Rust
engine gets and what Python answered. ``tests/parity.rs`` replays them.
"""

from __future__ import annotations

import copy
import hashlib
import json
import sys
import unittest
import zlib
from pathlib import Path

HERE = Path(__file__).resolve().parent
BACKEND = HERE.parents[5] / "backend"
sys.path.insert(0, str(BACKEND))
sys.path.insert(0, str(BACKEND / "tests"))

from app.core import errors  # noqa: E402
from app.services.design_bundle.errors import DesignDataPending  # noqa: E402
from app.systems import changes, derive, document as doc_ops, view as system_view  # noqa: E402
import test_system_changes as tc  # noqa: E402
import test_system_derive as td  # noqa: E402

BOARDS: dict[str, list] = {}
CASES: list[dict] = []


def board_ref(value) -> dict:
    if isinstance(value, DesignDataPending):
        return {"status": "pending"}
    if isinstance(value, Exception):
        return {"status": "failed", "detail": str(value)}
    blob = json.dumps(value, sort_keys=True, separators=(",", ":"))
    digest = hashlib.sha256(blob.encode()).hexdigest()[:16]
    BOARDS.setdefault(digest, copy.deepcopy(list(value)))
    return {"status": "ready", "board": digest}


def pool(document, read_board, facts, releases=None, tip=None, latest=None) -> dict:
    boards = {}
    for occ in document.get("occurrences") or []:
        if occ["kind"] == "board":
            source = occ["source"]
            try:
                value = read_board(source["projectId"], source["commit"])
            except Exception as failure:  # noqa: BLE001
                value = failure
            boards[f"{source['projectId']}@{source['commit']}"] = board_ref(value)
            if tip:
                try:
                    boards[f"{source['projectId']}@{tip}"] = board_ref(read_board(source["projectId"], tip))
                except KeyError:
                    pass
    packages = {}
    for occ in document.get("occurrences") or []:
        if occ["kind"] == "package":
            sid = occ["source"]["systemId"]
            for number in {int(occ["source"]["release"]), int(latest or 0)}:
                found = (releases or {}).get((sid, number))
                if found is not None:
                    packages[f"{sid}@{number}"] = found
    return {"boards": boards, "releases": packages, "catalog": facts,
            "tips": {o["source"]["projectId"]: tip for o in document.get("occurrences") or [] if tip and o["kind"] == "board"},
            "latestReleases": {o["source"]["systemId"]: latest for o in document.get("occurrences") or []
                               if latest and o["kind"] == "package"}}


def strip(view: dict) -> dict:
    return {k: v for k, v in view.items() if k not in ("systemId", "revision", "etag", "retryAfterSeconds")}


def derive_harness(name, doc, facts, boards=None, releases=None, **request):
    harness = td.Harness(facts, boards=boards, releases=releases)
    view = harness.view(copy.deepcopy(doc))
    filters = request.pop("filter", None)
    expected = strip(system_view.filtered(view, **filters) if filters else view)
    CASES.append({"name": name, "kind": "view", "document": doc,
                  "sources": pool(doc, harness.read_board, facts,
                                  releases={k: v for k, v in (releases or {}).items()}),
                  "filter": filters, "expected": expected})
    return harness, view


def capture_views() -> None:
    cat, doc, mate, board = td.catalog, td.document, td.mate, td.board
    derive_harness("aligned", doc(), cat())
    derive_harness("opposite", doc(), cat(relation="opposite"))
    derive_harness("either", doc(), cat(relation="either"))
    derive_harness("pin-map", doc(), cat(pin_map={"A01": "A02", "A02": "A01"}))
    derive_harness("unpaired", doc(), cat(paired=False))
    derive_harness("no-gap", doc(), cat(gap=None))
    derive_harness("no-relation", doc(), cat(relation=None))
    derive_harness("no-datums", doc(), cat(datums=False))
    unknown = td._golden("sb-p2-mezz_base-F0", "XYZ-1")
    j1 = next(c for c in unknown[0]["components"] if c["reference"] == "J1")
    next(s for s in unknown[1]["symbols"] if s["kiidPath"] == j1["portKey"])["properties"]["Prism.Connector"] = "yes"
    derive_harness("unknown-mpn", doc(), cat(), boards={"base": unknown})
    derive_harness("not-a-connector", doc(), cat(), boards={"base": td._golden("sb-p2-mezz_base-F0", None)})
    facts = cat()
    facts["parts"]["adm6-30"]["datum"] = {**facts["parts"]["adm6-30"]["datum"], "normal": [0.0, 1.0, 0.0]}
    derive_harness("right-angle", doc(), facts)
    reused = doc(occurrences=[board("base", "base"), board("top", "top"), board("top2", "top")],
                 connections=[mate(), mate("m2", b=("top2", "J1")), mate("m3", a=("base", "J99"))])
    derive_harness("reused-and-missing", reused, cat())
    derive_harness("pending", doc(), cat(), boards={"top": DesignDataPending(["x"])})
    accepted = [{"key": "mate.pair-missing:m1", "note": "pair data coming", "by": "ana", "at": "t"}]
    derive_harness("accepted", doc(acceptedFindings=accepted), cat(paired=False))
    device_doc = td.DeviceTests().doc()
    derive_harness("device", device_doc, cat(devices={"fpa|r1": td.DeviceTests.DEVICE}))
    broken = {**td.DeviceTests.DEVICE, "errors": [{"code": "device.model-missing", "message": "no 3D model is attached"}]}
    derive_harness("device-errors", device_doc, cat(devices={"fpa|r1": broken}))
    derive_harness("device-missing", device_doc, cat(devices={"fpa|r1": {"found": False}}))
    device = copy.deepcopy(td.DeviceTests.DEVICE)
    device["interface"]["connectors"][0]["pins"][1]["type"] = "output"
    facts = cat(devices={"fpa|r1": device})
    pair = {"matedGapMm": 1.0, "matedGapTolMm": None, "keyRelation": "aligned", "pinMap": {"A01": "1", "A02": "2"}}
    facts["pairs"].update({"m|d": pair, "d|m": {**pair, "pinMap": {"1": "A01", "2": "A02"}}})
    base = td._golden("sb-p2-mezz_base-F0", "ADM6-30")
    for pin in next(c for c in base[0]["components"] if c["reference"] == "J1")["pins"]:
        if pin["pad"] == "A02":
            pin["pinTypes"] = ["output"]
    pinned = td.DeviceTests().doc()
    pinned["connections"] = [mate("m1", b=("fpa", "P1"))]
    derive_harness("device-pin-map", pinned, facts, boards={"base": base})
    exports = doc(
        subports=[{"id": "can", "occ": "base", "conn": "J1", "name": "CAN", "pins": ["A01", "A02", "Z9"]}],
        exports=[{"id": "x1", "name": "CAN", "end": {"occ": "base", "conn": "J1", "subport": "can"}},
                 {"id": "x2", "name": "can", "end": {"occ": "top", "conn": "J1"}},
                 {"id": "x3", "name": "GONE", "end": {"occ": "top", "conn": "J77"}}])
    derive_harness("exports", exports, cat())
    _, inner = derive_harness("inner", doc(exports=[{"id": "x1", "name": "MEZZ", "end": {"occ": "top", "conn": "J1"}}]),
                              cat())
    package = doc(occurrences=[board("base", "base"), {"id": "pkg", "name": "PKG", "kind": "package",
                                                       "source": {"systemId": "sys_in", "release": 1}}],
                  connections=[mate(b=("pkg", "MEZZ"))])
    derive_harness("package", package, cat(), releases={("sys_in", 1): {"exports": inner["exports"]}})
    derive_harness("package-missing", package, cat())
    derive_harness("filter-connection", doc(), cat(relation="opposite"),
                   filter={"connection": "m1", "severity": "error"})
    derive_harness("filter-net-none", doc(), cat(relation="opposite"), filter={"net": "nope"})
    derive_harness("filter-net-name", doc(), cat(), filter={"net": "a_a01"})
    derive_harness("filter-occurrence", doc(), cat(relation="opposite"), filter={"occurrence": "base"})
    derive_harness("filter-warning", exports, cat(), filter={"severity": "warning"})


def capture_deltas() -> None:
    harness = td.Harness(td.catalog(paired=False))
    for name, (a, b) in {"delta-raised": (td.document(connections=[]), td.document()),
                         "delta-cleared": (td.document(), td.document(connections=[]))}.items():
        before, after = harness.view(copy.deepcopy(a)), harness.view(copy.deepcopy(b))
        CASES.append({"name": name, "kind": "view", "document": b, "baseline": a,
                      "sources": pool(b, harness.read_board, td.catalog(paired=False)),
                      "expected": strip(after), "expectedDelta": system_view.delta(before, after)})


def capture_traces() -> None:
    for name, facts, pin in (("trace", td.catalog(), "base/J1/A01"), ("trace-unmated", td.catalog(paired=False), "base/J1/A01"),
                             ("trace-missing", td.catalog(), "base/J1/ZZ"), ("trace-bad", td.catalog(), "nope"),
                             ("trace-opposite", td.catalog(relation="opposite"), "top/J1/B07")):
        harness = td.Harness(facts)
        try:
            found = harness.trace(td.document(), pin)
            expected = {"net": found["net"], "members": found["members"]}
        except errors.NotFound:
            expected = None
        CASES.append({"name": name, "kind": "trace", "document": td.document(), "pin": pin,
                      "sources": pool(td.document(), harness.read_board, facts), "expected": expected})


def capture_changes() -> None:
    def case(name, doc, facts, *, tip=tc.TIP, latest=None, releases=None, occurrence=None):
        svc = tc.service(facts, tip=tip, latest_release=latest, releases=releases)
        review = changes.review(svc, tc.system(copy.deepcopy(doc)), occurrence=occurrence)
        view = svc.view(tc.system(copy.deepcopy(doc)))
        read = lambda project, commit: copy.deepcopy(tc.BOARDS[(project, commit)])  # noqa: E731
        rel = {("sys_in", n): v for n, v in (releases or {}).items()}
        CASES.append({"name": name, "kind": "changes", "document": doc, "occurrence": occurrence,
                      "sources": pool(doc, read, facts, releases=rel, tip=tip, latest=latest),
                      "expected": review["changes"], "expectedView": strip(view)})

    case("changes-none", tc.document(), tc.catalog())
    case("changes-tip", tc.followed(tc.document()), tc.catalog())
    case("changes-same-tip", tc.followed(tc.document()), tc.catalog(), tip=tc.COMMIT + "99")
    device = {"found": True, "componentId": "fpa", "isDevice": True, "errors": [], "latestReleased": "r2",
              "interface": {"connectors": []}}
    ddoc = tc.document(occurrences=[{"id": "fpa", "name": "FPA", "kind": "device",
                                     "source": {"componentId": "fpa", "revisionId": "r1"}}], connections=[])
    case("changes-device", ddoc, tc.catalog(devices={"fpa|r1": device, "fpa|r2": {**device}}))
    pdoc = tc.document(occurrences=[{"id": "pkg", "name": "PKG", "kind": "package",
                                     "source": {"systemId": "sys_in", "release": 1}}], connections=[])
    case("changes-package", pdoc, tc.catalog(), latest=3, releases={1: {"exports": []}, 3: {"exports": []}})
    case("changes-package-same", pdoc, tc.catalog(), latest=1, releases={1: {"exports": []}, 3: {"exports": []}})
    case("changes-review", tc.followed(tc.document(exports=[{"id": "x1", "name": "B", "end": {"occ": "top", "conn": "J2"}}])),
         tc.catalog())
    both = tc.followed(tc.followed(tc.document()), "base")
    case("changes-both", both, tc.catalog())
    case("changes-one", both, tc.catalog(), occurrence="base")


def capture_ops() -> None:
    original = doc_ops.apply_ops

    def recording(document, ops, *, actor, now):
        if len(json.dumps(document)) > 100_000:
            return original(document, ops, actor=actor, now=now)
        entry = {"name": f"ops-{len(CASES)}", "kind": "apply", "document": copy.deepcopy(document),
                 "ops": copy.deepcopy(ops), "actor": actor, "now": now}
        try:
            result = original(document, ops, actor=actor, now=now)
            entry["expected"] = {"document": copy.deepcopy(result)}
        except doc_ops.OpRefused as refused:
            entry["expected"] = {"refusal": refused.as_dict()}
            CASES.append(entry)
            raise
        CASES.append(entry)
        return result

    doc_ops.apply_ops = recording
    import test_system_document as tdoc  # noqa: E402

    suite = unittest.TestSuite()
    loader = unittest.TestLoader()
    suite.addTests(loader.loadTestsFromModule(tdoc))
    suite.addTests(loader.loadTestsFromTestCase(tc.AcceptChangeOpTests))
    result = unittest.TextTestRunner(stream=open("/dev/null", "w")).run(suite)  # noqa: SIM115
    doc_ops.apply_ops = original
    assert result.wasSuccessful(), result.failures + result.errors


def main() -> None:
    capture_views()
    capture_deltas()
    capture_traces()
    capture_changes()
    capture_ops()
    record = {"capturedFrom": "backend/app/systems at f8e90f985", "boards": BOARDS, "cases": CASES}
    data = json.dumps(record, sort_keys=True, separators=(",", ":")).encode()
    (HERE / "python-engine.json.zz").write_bytes(zlib.compress(data, 9))
    print(f"{len(CASES)} cases, {len(BOARDS)} boards, {len(data)} bytes, {len(zlib.compress(data, 9))} compressed")


if __name__ == "__main__":
    main()
