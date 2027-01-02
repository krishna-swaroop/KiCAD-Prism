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


def _readable(op: Any) -> bool:
    if not isinstance(op, dict) or op.get("op") != "add-occurrence" or not isinstance(op.get("id"), str):
        return False
    source = op.get("source")
    needed = {"board": ("projectId", "commit"), "device": ("componentId", "revisionId"),
              "package": ("systemId", "revision")}.get(str(op.get("kind")))
    if needed is None or not isinstance(source, dict):
        return False
    return all(isinstance(source.get(key), int if key == "revision" else str) for key in needed)


def _link_id(stretch: Any) -> str | None:
    if isinstance(stretch, str):
        return stretch
    if isinstance(stretch, Mapping) and isinstance(stretch.get("link"), str):
        return stretch["link"]
    return None


def placed(document: Mapping[str, Any], ops: Iterable[Any]) -> dict[str, Any] | None:
    """What the engine reads for a batch: only the occurrences the batch's ops inspect,
    or all occurrences when an op derives the full view (``accept-suggestions`` or
    ``accept-finding`` without a fingerprint). None when the batch needs nothing read."""
    batch = list(ops)
    whole = False
    accepts = False
    mate_ops = False
    harness_ids: set[str] = set()
    needed_ids: set[str] = set()

    for op in batch:
        if not isinstance(op, dict):
            continue
        name = op.get("op")
        if name == "accept-suggestions":
            whole = True
        elif _accepts(op):
            whole = True
            accepts = True
        elif name == "connect" and op.get("kind") == "mate":
            mate_ops = True
            for side in ("a", "b"):
                end = op.get(side)
                if isinstance(end, dict) and isinstance(end.get("occ"), str):
                    needed_ids.add(end["occ"])
        elif name == "set-stack-through":
            mate_ops = True
            items = op.get("items")
            if isinstance(items, dict):
                for key in items:
                    if isinstance(key, str) and "/" in key:
                        needed_ids.add(key.split("/", 1)[0])
        elif name == "add-harness":
            content = op.get("content")
            if isinstance(content, dict) and content.get("wires") and isinstance(op.get("id"), str):
                harness_ids.add(op["id"])
        elif name == "move-wires":
            if isinstance(op.get("harness"), str):
                harness_ids.add(op["harness"])
        elif name == "add-harness-items" and op.get("list") == "wires":
            if isinstance(op.get("harness"), str):
                harness_ids.add(op["harness"])
        elif name == "set-harness-items" and op.get("list") == "wires":
            changed = op.get("set")
            if isinstance(changed, dict) and any(key in changed for key in _WIRED) and isinstance(op.get("harness"), str):
                harness_ids.add(op["harness"])

    if not whole and not mate_ops and not harness_ids:
        return None
    added = [{"id": op["id"], "kind": op["kind"], "source": op["source"]} for op in batch if _readable(op)]
    all_occurrences = [*(document.get("occurrences") or []), *added]
    if whole:
        return {"occurrences": all_occurrences, "newer": accepts,
                "harness": harness_parts(document) if accepts else None}

    if mate_ops:
        for conn in document.get("connections") or []:
            if conn.get("kind") == "mate":
                for side in ("a", "b"):
                    end = conn.get(side)
                    if isinstance(end, dict) and isinstance(end.get("occ"), str):
                        needed_ids.add(end["occ"])
    if harness_ids:
        link_occs: dict[str, set[str]] = {}
        for conn in document.get("connections") or []:
            cid = conn.get("id")
            if isinstance(cid, str):
                link_occs[cid] = {
                    end["occ"] for side in ("a", "b")
                    for end in [conn.get(side)] if isinstance(end, dict) and isinstance(end.get("occ"), str)
                }
        for op in batch:
            if isinstance(op, dict) and op.get("op") == "connect" and isinstance(op.get("id"), str):
                link_occs[op["id"]] = {
                    end["occ"] for side in ("a", "b")
                    for end in [op.get(side)] if isinstance(end, dict) and isinstance(end.get("occ"), str)
                }
        for harness in document.get("harnesses") or []:
            if harness.get("id") not in harness_ids:
                continue
            for end in harness.get("ends") or []:
                if isinstance(end, dict) and isinstance(end.get("occ"), str):
                    needed_ids.add(end["occ"])
            for stretch in harness.get("links") or []:
                lid = _link_id(stretch)
                if lid:
                    needed_ids.update(link_occs.get(lid, ()))
        for op in batch:
            if not isinstance(op, dict) or op.get("op") not in ("add-harness", "set-harness"):
                continue
            if op.get("id") not in harness_ids:
                continue
            links = op.get("links")
            if isinstance(links, list):
                for stretch in links:
                    lid = _link_id(stretch)
                    if lid:
                        needed_ids.update(link_occs.get(lid, ()))
            holder = op.get("content") if op.get("op") == "add-harness" else op
            if isinstance(holder, dict) and isinstance(holder.get("ends"), list):
                for end in holder["ends"]:
                    if isinstance(end, dict) and isinstance(end.get("occ"), str):
                        needed_ids.add(end["occ"])

    occurrences = [occ for occ in all_occurrences if occ.get("id") in needed_ids]
    return {"occurrences": occurrences, "newer": False, "harness": None}


__all__ = ["PRESENTATION", "SCHEMA", "VERSION", "design", "empty", "harness_parts", "placed"]
