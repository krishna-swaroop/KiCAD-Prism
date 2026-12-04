"""A stand-in for ``prism-kicad system`` in the backend's wiring tests.

The engine's behaviour is tested in Rust (``native/src/rs/prism-systems``,
whose parity record holds the Python engine's answers); backend CI has no
real binary. These tests check what the backend sends and how it maps the
answer, so the fake answers just enough: it applies the few ops the tests
use, and its view raises ``source.pending``/``source.failed`` from the
sources it is given.

Set ``PRISM_TEST_REAL_SYSTEM_ENGINE=1`` (with ``PRISM_DESIGN_BUNDLE_CLI_PATH``
naming a built ``prism-kicad``) to run the same tests against the real engine.
"""

from __future__ import annotations

import json
import os
from typing import Any

from app.systems.engine import run_cli

REAL = os.environ.get("PRISM_TEST_REAL_SYSTEM_ENGINE") == "1"
_SEVERITIES = ("error", "warning", "info")


class FakeEngine:
    """Records every request; answers ``apply``, ``view``, ``trace``, ``changes`` and ``release``."""

    def __init__(self) -> None:
        self.requests: list[dict[str, Any]] = []

    def __call__(self, request: dict[str, Any]) -> dict[str, Any]:
        self.requests.append(request)
        if REAL:
            return run_cli(request)
        operation = request["operation"]
        return getattr(self, f"_{operation['kind']}")(operation)

    def operations(self, kind: str) -> list[dict[str, Any]]:
        return [r["operation"] for r in self.requests if r["operation"]["kind"] == kind]

    # -- apply

    @staticmethod
    def _apply(operation: dict[str, Any]) -> dict[str, Any]:
        document = json.loads(operation["document"])
        nesting = operation.get("nesting") or {}
        cycle = {nesting.get("system"), *(nesting.get("containing") or [])}
        for index, op in enumerate(json.loads(operation["ops"])):
            name = op.get("op")
            ids = {o["id"] for o in document["occurrences"]}
            source = op.get("source") or {}
            if nesting and op.get("kind") == "package" and \
                    cycle & {source.get("systemId"), f"{source.get('systemId')}@{source.get('release')}"}:
                return {"kind": "refused", "refusal": {"index": index, "op": name, "reason": "cycle",
                                                       "detail": "refused by the fake engine"}}
            if name == "add-occurrence" and op["id"] not in ids:
                document["occurrences"].append({k: op[k] for k in ("id", "name", "kind", "source")})
            elif name == "rename-occurrence" and op["id"] in ids:
                next(o for o in document["occurrences"] if o["id"] == op["id"])["name"] = op["name"]
            elif name != "restore-suggestion":
                reason = "not-found" if name == "rename-occurrence" else "unknown-id"
                return {"kind": "refused", "refusal": {"index": index, "op": name, "reason": reason,
                                                       "detail": "refused by the fake engine"}}
        return {"kind": "applied", "document": json.dumps(document)}

    # -- view

    @staticmethod
    def _derive(document: dict[str, Any], sources: dict[str, Any]) -> dict[str, Any]:
        findings = []
        pending = False
        for occ in document["occurrences"]:
            source = occ["source"]
            if occ["kind"] == "board":
                status = sources["boards"].get(f"{source['projectId']}@{source['commit']}", {}).get("status")
                pending = pending or status == "pending"
            elif occ["kind"] == "package":
                status = "ready" if f"{source['systemId']}@{source['release']}" in sources["releases"] else "failed"
            else:
                status = "ready"
            if status in ("pending", "failed"):
                findings.append({"key": f"source.{status}:{occ['id']}", "code": f"source.{status}",
                                 "severity": "info" if status == "pending" else "error",
                                 "message": occ["name"], "items": [occ["id"]], "accepted": None})
        counts = {s: sum(f["severity"] == s for f in findings) for s in _SEVERITIES}
        return {"status": "pending" if pending else "ready", "occurrences": [], "connections": [], "nets": [],
                "exports": [], "subportSuggestions": [], "suggestions": [], "findings": findings, "counts": {**counts, "accepted": 0}}

    def _view(self, operation: dict[str, Any]) -> dict[str, Any]:
        after = self._derive(json.loads(operation["document"]), operation["sources"])
        result: dict[str, Any] = {"kind": "view", "view": after}
        if "baseline" in operation:
            before = self._derive(json.loads(operation["baseline"]), operation["sources"])
            old = {f["key"] for f in before["findings"]}
            result["delta"] = {
                "findings": {"raised": [f for f in after["findings"] if f["key"] not in old],
                             "cleared": sorted(old - {f["key"] for f in after["findings"]})},
                "connections": [], "nets": {"before": 0, "after": 0},
                "counts": {"before": before["counts"], "after": after["counts"]}, "status": after["status"]}
        severity = (operation.get("filter") or {}).get("severity")
        if severity:
            allowed = _SEVERITIES[: _SEVERITIES.index(severity) + 1]
            after["findings"] = [f for f in after["findings"] if f["severity"] in allowed]
        return result

    @staticmethod
    def _trace(operation: dict[str, Any]) -> dict[str, Any]:
        return {"kind": "trace", "trace": None}

    @staticmethod
    def _changes(operation: dict[str, Any]) -> dict[str, Any]:
        return {"kind": "changes", "changes": []}

    def _release(self, operation: dict[str, Any]) -> dict[str, Any]:
        document, sources = json.loads(operation["document"]), operation["sources"]
        view = self._derive(document, sources)
        contains: set[str] = set()
        for occ in (o for o in document["occurrences"] if o["kind"] == "package"):
            source = occ["source"]
            contains.add(source["systemId"])
            contains.update(sources["releases"].get(f"{source['systemId']}@{source['release']}", {}).get("contains", []))
        blockers = []
        if view["status"] == "pending":
            blockers.append({"reason": "pending", "detail": "a source is still being prepared"})
        if view["counts"]["error"]:
            blockers.append({"reason": "errors", "detail": f"{view['counts']['error']} unaccepted error(s)"})
        if operation["systemId"] in contains:
            blockers.append({"reason": "cycle", "detail": "a package contains this system"})
        return {"kind": "release", "view": view, "contains": sorted(contains), "scene": self._scene(document),
                "blockers": blockers}

    @staticmethod
    def _scene(document: dict[str, Any]) -> dict[str, Any] | None:
        """The engine's frozen scene in shape: the first occurrence is the root, the rest unplaced."""
        occurrences = document["occurrences"]
        if not occurrences:
            return None
        identity = {"x": 0.0, "y": 0.0, "z": 0.0, "rx": 0.0, "ry": 0.0, "rz": 0.0,
                    "matrix": [1.0, 0, 0, 0, 0, 1.0, 0, 0, 0, 0, 1.0, 0, 0, 0, 0, 1.0]}
        return {"root": occurrences[0]["id"], "occurrences": [
            {"occ": occ["id"], "kind": occ["kind"],
             "source": {k: v for k, v in occ["source"].items() if k != "follow"},
             "placedBy": "root" if i == 0 else "unplaced", "pose": identity}
            for i, occ in enumerate(occurrences)]}
