"""The ``prism.system.v5`` document: a system's authored decisions.

It holds occurrences and their pinned sources, mates and links, sub-ports,
exports, harnesses, patch connectors, connector savers, connectors marked stack-through, where things sit in 3D, dismissed suggestions, accepted findings and the sheet layout.
Everything else is derived on read. The ops that edit it are applied by the
engine (``native/src/rs/prism-systems/src/ops.rs``), all or nothing.
"""

from __future__ import annotations

from typing import Any, Iterable, Mapping

SCHEMA = "prism.system.v5"
VERSION = 1

#: What a person arranges or waves away rather than designs. Changing only these is
#: not a change to export.
PRESENTATION = ("layout", "retiredIds", "harnessNumbers", "dismissedSuggestions", "dismissedSubportSuggestions")

#: Ops the engine checks against the boards: they read connectors, their mounts and their reserved pins.
_READING = ("connect", "set-stack-through", "accept-suggestions", "add-harness", "move-wires")
#: What an op may set on wires that puts one on a pin, or says why it is there.
_WIRED = ("a", "b", "note")
#: Where a harness names a catalog part.
_PART_KEYS = ("part", "contact", "contacts", "seal", "seals", "plug", "fuse")


def empty() -> dict[str, Any]:
    return {
        "schema": SCHEMA, "version": VERSION, "occurrences": [], "connections": [], "subports": [],
        "exports": [], "bodies": [], "poses": {}, "harnesses": [], "harnessNumbers": {}, "dismissedSubportSuggestions": [], "dismissedSuggestions": [], "acceptedFindings": [],
        "layout": {}, "retiredIds": [],
    }


def _design_occurrences(occurrences: Iterable[Mapping[str, Any]]) -> list[dict[str, Any]]:
    out: list[dict[str, Any]] = []
    for occ in occurrences:
        source = occ.get("source")
        if occ.get("kind") == "board" and isinstance(source, Mapping) and "follow" in source:
            out.append({**occ, "source": {k: v for k, v in source.items() if k != "follow"}})
        else:
            out.append(dict(occ))
    return out


def design(document: Mapping[str, Any]) -> dict[str, Any]:
    """``document`` without its presentation. Where a harness is laid out, and how its
    bundles are turned, stay as ``formboard``: its drawings print that. Blocks on the sheet,
    pins in the wiring view and whether a board watches updates are only presentation."""
    laid = {key: {axis: at.get(axis) for axis in (("lx", "ly") if "lx" in at else ("turn",))}
            for key, at in (document.get("layout") or {}).items() if "lx" in at or "turn" in at}
    base = {key: value for key, value in document.items() if key not in PRESENTATION}
    if isinstance(base.get("occurrences"), list):
        base["occurrences"] = _design_occurrences(base["occurrences"])
    return {**base, **({"formboard": laid} if laid else {})}


def harness_parts(document: Mapping[str, Any]) -> set[str] | None:
    """Every MPN the document's harnesses, patch connectors and connector savers name, or None when it has none of them."""
    holders = [*(document.get("harnesses") or []), *(document.get("patches") or []), *(document.get("savers") or {}).values()]
    found: set[str] = set()
    waiting: list[Any] = list(holders)
    while waiting:
        value = waiting.pop()
        if isinstance(value, list):
            waiting += value
        elif isinstance(value, dict):
            for key, item in value.items():
                named = item if isinstance(item, list) else [item]
                if key in _PART_KEYS and all(isinstance(mpn, str) for mpn in named):
                    found.update(named)
                else:
                    waiting.append(item)
    return found if holders else None


def _accepts(op: Any) -> bool:
    """Whether the op accepts a problem as it is now, which the engine has to find first."""
    return isinstance(op, dict) and op.get("op") == "accept-finding" and op.get("fingerprint") is None


def _reads(op: Any) -> bool:
    if not isinstance(op, dict):
        return False
    if op.get("op") in _READING or _accepts(op):
        return True
    if op.get("list") != "wires":
        return False
    changed = op.get("set")
    return op.get("op") == "add-harness-items" or (
        op.get("op") == "set-harness-items" and isinstance(changed, dict) and any(key in changed for key in _WIRED))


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
    """What the engine reads for a batch: the occurrences its connecting ops may name, the document's and each one it
    adds; and, when it accepts a problem, all the view reads, for the problem to be the one the view tells.
    None when the batch needs nothing read."""
    batch = list(ops)
    if not any(_reads(op) for op in batch):
        return None
    added = [{"id": op["id"], "kind": op["kind"], "source": op["source"]} for op in batch if _readable(op)]
    accepts = any(_accepts(op) for op in batch)
    return {"occurrences": [*(document.get("occurrences") or []), *added], "newer": accepts,
            "harness": harness_parts(document) if accepts else None}


__all__ = ["PRESENTATION", "SCHEMA", "VERSION", "design", "empty", "harness_parts", "placed"]
