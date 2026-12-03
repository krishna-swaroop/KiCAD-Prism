"""The ``prism.system.v4`` document (design note §4.2, §4.3).

The document stores only authored decisions: occurrences and their pinned
sources, connections, sub-ports, exports, dismissed suggestions, accepted
findings and the sheet layout. Everything else is derived on read.

The ops that edit it are applied by the engine (``prism-kicad system``,
``native/src/rs/prism-systems/src/ops.rs``), all or nothing. A refused op
raises :class:`~app.systems.engine.OpRefused` naming its index and a reason
code, so a client can repair its plan (§14.2 rule 6).
"""

from __future__ import annotations

import json
from typing import Any, Callable

from app.systems.engine import REQUEST_SCHEMA, OpRefused, run_cli

SCHEMA = "prism.system.v4"
VERSION = 1


def empty() -> dict[str, Any]:
    return {
        "schema": SCHEMA, "version": VERSION, "occurrences": [], "connections": [], "subports": [],
        "exports": [], "dismissedSubportSuggestions": [], "dismissedSuggestions": [], "acceptedFindings": [],
        "layout": {}, "retiredIds": [],
    }


def apply_ops(document: dict[str, Any], ops: list[Any], *, actor: str, now: str,
              run: Callable[[dict[str, Any]], dict[str, Any]] = run_cli,
              nesting: dict[str, Any] | None = None, sources: dict[str, Any] | None = None) -> dict[str, Any]:
    """The document after every op in ``ops``, in order; ``document`` is not changed.

    ``nesting`` (``{"system", "containing"}``: the system's id and every release that contains it)
    refuses a package that would make the system contain itself, reason ``cycle`` (§8). ``sources``
    (``Engine.sources``) refuses a B2B end on a connector whose mount is ``cable``, reason
    ``cable-connector`` (D32).
    Raises :class:`OpRefused` for the first op that cannot be applied, and nothing is applied.
    """
    operation: dict[str, Any] = {
        "kind": "apply", "document": json.dumps(document, ensure_ascii=False, separators=(",", ":")),
        "ops": json.dumps(ops, ensure_ascii=False), "actor": actor, "now": now}
    if nesting is not None:
        operation["nesting"] = nesting
    if sources is not None:
        operation["sources"] = sources
    result = run({"schema": REQUEST_SCHEMA, "operation": operation})
    if result["kind"] == "refused":
        refusal = result["refusal"]
        raise OpRefused(refusal["index"], refusal["op"], refusal["reason"], refusal["detail"])
    return json.loads(result["document"])


def _readable(op: dict[str, Any]) -> bool:
    source = op.get("source")
    if not isinstance(source, dict) or not isinstance(op.get("id"), str):
        return False
    needed = {"board": ("projectId", "commit"), "device": ("componentId", "revisionId"),
              "package": ("systemId", "release")}.get(op.get("kind"))
    return needed is not None and all(source.get(k) is not None for k in needed)


#: Ops the engine checks against the boards: connecting ops read connector mounts (D32), the harness wiring
#: ops read each end's pins (PHASE2-DESIGN §5).
_READING = ("connect", "accept-suggestions", "autowire", "colour-wires")


def placed(document: dict[str, Any], ops: list[Any]) -> dict[str, Any] | None:
    """The occurrences whose connectors a batch's ``connect``, ``accept-suggestions``, ``autowire`` or
    ``colour-wires`` ops may name: the document's and every readable one the batch adds. None when the batch
    has none of those ops, so no source is read."""
    if not any(isinstance(op, dict) and op.get("op") in _READING for op in ops):
        return None
    occurrences = list(document.get("occurrences") or [])
    occurrences += [{"id": op["id"], "kind": op["kind"], "source": op["source"]} for op in ops
                    if isinstance(op, dict) and op.get("op") == "add-occurrence" and _readable(op)]
    return {"occurrences": occurrences}


__all__ = ["SCHEMA", "VERSION", "OpRefused", "apply_ops", "empty", "placed"]
