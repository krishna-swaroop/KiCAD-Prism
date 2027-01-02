"""A stand-in for the ``prism-kicad system --serve`` worker.

The engine's behaviour is tested in Rust (``native/src/rs/prism-systems``), and
backend CI has no binary. These tests check what the backend sends and what it
does with the answer, so the fake answers just enough: it applies the ops the
tests use, and its view shows each connector's pins only from a ready source.

``PRISM_TEST_REAL_SYSTEM_ENGINE=1`` (with ``PRISM_DESIGN_BUNDLE_CLI_PATH`` naming
a built ``prism-kicad``) runs the same tests against the real engine.
"""

from __future__ import annotations

import json
import os
from pathlib import Path
from typing import Any, Callable

from app.systems.worker import SystemWorker

REAL = os.environ.get("PRISM_TEST_REAL_SYSTEM_ENGINE") == "1"


class FakeWorker:
    """Records every request; answers ``apply``, ``view``, ``changes``, ``trace``, ``nets`` and ``revision``."""

    def __init__(self) -> None:
        self.requests: list[dict[str, Any]] = []
        self._boards: dict[str, dict[str, Any]] = {}
        self._real = SystemWorker() if REAL else None

    def shutdown(self) -> None:
        if self._real is not None:
            self._real.shutdown()

    def operations(self, kind: str) -> list[dict[str, Any]]:
        return [r["operation"] for r in self.requests if r["operation"]["kind"] == kind]

    def ensure_boards(self, boards: dict[str, tuple[Path, Path]]) -> dict[str, list[str]]:
        if self._real is not None:
            return self._real.ensure_boards(boards)
        return {key: self.ensure_board_paths(key, *paths) for key, paths in boards.items()}

    def ensure_board_paths(self, key: str, si_path: Path, occ_path: Path) -> list[str]:
        if self._real is not None:
            return self._real.ensure_board_paths(key, si_path, occ_path)
        self._boards[key] = json.loads(si_path.read_text())
        return sorted({c["mpn"] for c in self._boards[key]["components"] if c.get("mpn")})

    def tall_parts_many(self, models: dict[str, Path]) -> dict[str, list[dict[str, Any]]]:
        return {key: self.tall_parts(path) for key, path in models.items()}

    def tall_parts(self, model: Path) -> list[dict[str, Any]]:
        return json.loads(model.read_text())

    def run(self, request: dict[str, Any], *, reload_missing: Callable[[list[str]], None] | None = None) -> dict[str, Any]:
        self.requests.append(request)
        if self._real is not None:
            return self._real.run(request, reload_missing=reload_missing)
        operation = request["operation"]
        return getattr(self, f"_{operation['kind']}")(operation)

    def run_raw_view(self, request: dict[str, Any], *, reload_missing: Callable[[list[str]], None] | None = None) -> Any:
        self.requests.append(request)
        if self._real is not None:
            return self._real.run_raw_view(request, reload_missing=reload_missing)
        operation = request["operation"]
        return getattr(self, f"_{operation['kind']}")(operation)

    @staticmethod
    def _refused(index: int, op: dict[str, Any], reason: str) -> dict[str, Any]:
        return {"kind": "refused", "refusal": {"index": index, "op": op.get("op"), "reason": reason, "detail": "refused"}}

    def _apply(self, operation: dict[str, Any]) -> dict[str, Any]:
        document = json.loads(operation["document"])
        nesting = operation["nesting"]
        cycle = {nesting["system"], *nesting["containing"]}
        for index, op in enumerate(json.loads(operation["ops"])):
            source = op.get("source") or {}
            found = next((o for o in document["occurrences"] if o["id"] == op.get("id")), None)
            if op["op"] == "add-occurrence" and found is None:
                if cycle & {source.get("systemId"), f"{source.get('systemId')}@{source.get('revision')}"}:
                    return self._refused(index, op, "cycle")
                document["occurrences"].append({k: op[k] for k in ("id", "name", "kind", "source")})
            elif op["op"] == "rename-occurrence" and found is not None:
                found["name"] = op["name"]
            elif op["op"] == "add-body":
                document.setdefault("bodies", []).append({k: op[k] for k in ("id", "name", "model")})
            elif op["op"] == "set-poses":
                document.setdefault("poses", {}).update(op["items"])
            elif op["op"] == "set-layout":
                document["layout"].update(op["items"])
            elif op["op"] == "export":
                document["exports"].append({k: op[k] for k in ("id", "name", "end")})
            elif op["op"] == "add-harness":
                document["harnesses"].append({**op.get("content", {}), **{k: op[k] for k in ("id", "name", "links")}})
            else:
                return self._refused(index, op, "not-found" if found is None else "unknown-op")
        return {"kind": "applied", "document": json.dumps(document)}

    def _derive(self, document: dict[str, Any], sources: dict[str, Any]) -> dict[str, Any]:
        occurrences, findings, statuses = [], [], []
        for occ in document["occurrences"]:
            source, connectors = occ["source"], []
            if occ["kind"] == "board":
                key = f"{source['projectId']}@{source['commit']}"
                status = sources["boards"][key]["status"]
                if status == "ready":
                    connectors = [{"name": c["reference"], "pins": [
                        {"number": p["number"], "name": None, "type": None, "net": p["net"]} for p in c["pins"]]}
                        for c in self._boards[key]["components"]]
            elif occ["kind"] == "device":
                status = "ready"
            else:
                revision = sources["revisions"].get(f"{source['systemId']}@{source['revision']}")
                status = "failed" if revision is None else "restricted" if revision.get("restricted") else "ready"
                connectors = [{"name": e["name"], "pins": e["pins"]} for e in (revision or {"exports": []})["exports"]]
            statuses.append(status)
            occurrences.append({**occ, "status": status, "change": None, "connectors": connectors})
            if status in ("failed", "restricted"):
                findings.append({"key": f"source.{status}:{occ['id']}", "code": f"source.{status}", "severity": "error",
                                 "message": status, "items": [occ["id"]], "action": None, "accepted": None})
        pins = {(o["id"], c["name"]): c["pins"] for o in occurrences for c in o["connectors"]}
        exports = [{**e, "pins": pins.get((e["end"]["occ"], e["end"]["conn"]), []), "connector": None, "path": []}
                   for e in document["exports"]]
        nets = [{"id": f"net:{n}", "name": n} for n in sorted({p["net"] for group in pins.values() for p in group if p["net"]})]
        poses, still = document.get("poses") or {}, {"translationMm": [0, 0, 0], "rotation": [0, 0, 0, 1]}
        places = [{"id": o["id"], **still, **poses.get(o["id"], {}), "source": "set" if o["id"] in poses else "unplaced",
                   "boundsMm": {"minMm": [0, 0, 0], "maxMm": [50, 50, 1.6]}}
                  for o in [*document["occurrences"], *(document.get("bodies") or [])]]
        return {"status": "pending" if "pending" in statuses else "ready", "occurrences": occurrences, "connections": [], "places": places,
                "nets": nets, "exports": exports, "subportSuggestions": [], "suggestions": [], "findings": findings,
                "counts": {"error": len(findings), "warning": 0, "info": 0, "accepted": 0}}

    def _view(self, operation: dict[str, Any]) -> dict[str, Any]:
        view = self._derive(json.loads(operation["document"]), operation["sources"])
        result = {"kind": "view", "view": view}
        if "baseline" in operation:
            before = self._derive(json.loads(operation["baseline"]), operation["sources"])
            result["delta"] = {"counts": {"before": before["counts"], "after": view["counts"]}}
        return result

    def _changes(self, operation: dict[str, Any]) -> dict[str, Any]:
        return {"kind": "changes", "changes": []}

    def _board_at(self, operation: dict[str, Any], at: str) -> dict[str, Any] | None:
        occurrences, found = json.loads(operation["document"])["occurrences"], None
        for step in at.split("/"):
            found = next((o for o in occurrences if o["id"] == step), None)
            if found is None:
                return None
            source = found["source"]
            level = operation["packages"].get(f"{source.get('systemId')}@{source.get('revision')}")
            occurrences = json.loads(level)["occurrences"] if level else []
        key = f"{found['source'].get('projectId')}@{found['source'].get('commit')}"
        ready = operation["sources"]["boards"].get(key, {}).get("status") == "ready"
        return self._boards[key] if ready else None

    def _trace(self, operation: dict[str, Any]) -> dict[str, Any]:
        start = operation["start"]
        board = self._board_at(operation, start["at"])
        nets = {p["net"] for c in (board or {"components": []})["components"] for p in c["pins"]}
        if start.get("net") not in nets:
            return {"kind": "trace", "trace": None}
        return {"kind": "trace", "trace": {"status": self._status(operation), "names": [start["net"]], "segments": [
            {"at": start["at"], "net": start["net"]}]}}

    def _nets(self, operation: dict[str, Any]) -> dict[str, Any]:
        hits = [{"start": {"at": occ["id"], "net": p["net"]}, "label": p["net"], "board": [occ["name"]], "names": [],
                 "boards": 1, "pins": 1}
                for occ in json.loads(operation["document"])["occurrences"]
                for c in (self._board_at(operation, occ["id"]) or {"components": []})["components"]
                for p in c["pins"] if operation["query"].lower() in p["net"].lower()]
        return {"kind": "nets", "status": self._status(operation), "nets": hits[:operation["limit"]], "total": len(hits)}

    @staticmethod
    def _status(operation: dict[str, Any]) -> str:
        return "pending" if any(b["status"] == "pending" for b in operation["sources"]["boards"].values()) else "ready"

    def _revision(self, operation: dict[str, Any]) -> dict[str, Any]:
        document = json.loads(operation["document"])
        view = self._derive(document, operation["sources"])
        contains: set[str] = set()
        for occ in document["occurrences"]:
            if occ["kind"] == "package":
                source = occ["source"]
                inner = operation["sources"]["revisions"].get(f"{source['systemId']}@{source['revision']}") or {}
                contains |= {source["systemId"], *inner.get("contains", [])}
        blockers = []
        if view["status"] == "pending":
            blockers.append({"reason": "pending", "detail": "a board is still being prepared"})
        if view["counts"]["error"]:
            blockers.append({"reason": "errors", "detail": "it has open errors"})
        return {"kind": "revision", "view": view, "contains": sorted(contains), "blockers": blockers}


__all__ = ["REAL", "FakeWorker"]
