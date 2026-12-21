"""The ``prism.system.v5`` document: a system's authored decisions.

It holds occurrences and their pinned sources, mates and links, sub-ports,
exports, dismissed suggestions, accepted findings and the sheet layout.
Everything else is derived on read. The ops that edit it are applied by the
engine (``native/src/rs/prism-systems/src/ops.rs``), all or nothing.
"""

from __future__ import annotations

from typing import Any, Iterable, Mapping

SCHEMA = "prism.system.v5"
VERSION = 1

#: What a person arranges or waves away rather than designs. Changing only these is
#: not a change to export.
PRESENTATION = ("layout", "retiredIds", "dismissedSuggestions", "dismissedSubportSuggestions")

#: Ops the engine checks against the boards: they read connectors and their mounts.
_READING = ("connect", "accept-suggestions")


def empty() -> dict[str, Any]:
    return {
        "schema": SCHEMA, "version": VERSION, "occurrences": [], "connections": [], "subports": [],
        "exports": [], "dismissedSubportSuggestions": [], "dismissedSuggestions": [], "acceptedFindings": [],
        "layout": {}, "retiredIds": [],
    }


def design(document: Mapping[str, Any]) -> dict[str, Any]:
    """``document`` without its presentation."""
    return {key: value for key, value in document.items() if key not in PRESENTATION}


def _readable(op: Any) -> bool:
    if not isinstance(op, dict) or op.get("op") != "add-occurrence" or not isinstance(op.get("id"), str):
        return False
    source = op.get("source")
    needed = {"board": ("projectId", "commit"), "device": ("componentId", "revisionId"),
              "package": ("systemId", "revision")}.get(str(op.get("kind")))
    if needed is None or not isinstance(source, dict):
        return False
    return all(isinstance(source.get(key), int if key == "revision" else str) for key in needed)


def placed(document: Mapping[str, Any], ops: Iterable[Any]) -> dict[str, Any] | None:
    """The occurrences a batch's connecting ops may name: the document's and each one the batch adds.
    None when the batch connects nothing, so no source is read."""
    batch = list(ops)
    if not any(isinstance(op, dict) and op.get("op") in _READING for op in batch):
        return None
    added = [{"id": op["id"], "kind": op["kind"], "source": op["source"]} for op in batch if _readable(op)]
    return {"occurrences": [*(document.get("occurrences") or []), *added]}


__all__ = ["PRESENTATION", "SCHEMA", "VERSION", "design", "empty", "placed"]
