"""Change review: what moving an occurrence to its newer source would change (design note §7, D19).

For each occurrence with a newer source (``ViewService.candidates``) the review
lists the interface differences, and what they touch in the system: the
connections on changed or removed connectors and the view's delta (findings
raised and cleared, connection status) from deriving the system against the
candidate. Accepting is the ``accept-change`` op; keeping the pin is doing nothing.
"""

from __future__ import annotations

import copy
import math
from typing import Any, Mapping

from app.systems import derive, view as system_view

#: Pads or datum origins closer than this are not a move, mm.
MOVE_TOLERANCE_MM = 0.01


def _pins(connector: Mapping[str, Any]) -> dict[str, Mapping[str, Any]]:
    return {str(p["number"]): p for p in connector.get("pins") or []}


def _moved(a: Mapping[str, Any] | None, b: Mapping[str, Any] | None) -> bool:
    if not a or not b:
        return bool(a) != bool(b)
    return (math.dist(a["origin"], b["origin"]) > MOVE_TOLERANCE_MM
            or any(math.dist(a[k], b[k]) > 1e-6 for k in ("normal", "key")))


def _pads_moved(a: Mapping[str, Any], b: Mapping[str, Any]) -> bool:
    pads_a = sorted((str(p["pin"]), float(p["x"]), float(p["y"])) for p in a.get("pads") or [])
    pads_b = sorted((str(p["pin"]), float(p["x"]), float(p["y"])) for p in b.get("pads") or [])
    if [p[0] for p in pads_a] != [p[0] for p in pads_b]:
        return True
    return any(math.dist(pa[1:], pb[1:]) > MOVE_TOLERANCE_MM for pa, pb in zip(pads_a, pads_b))


def interface_diff(before: Mapping[str, Mapping[str, Any]], after: Mapping[str, Mapping[str, Any]]) -> dict[str, Any]:
    """Connectors added and removed, and per kept connector its pin, net, part and geometry changes."""
    changed = []
    for name in sorted(set(before) & set(after)):
        a, b = before[name], after[name]
        pins_a, pins_b = _pins(a), _pins(b)
        common = sorted(set(pins_a) & set(pins_b))
        entry = {
            "name": name,
            "pinsAdded": sorted(set(pins_b) - set(pins_a)),
            "pinsRemoved": sorted(set(pins_a) - set(pins_b)),
            "pinsRenamed": [{"pin": n, "from": pins_a[n].get("name"), "to": pins_b[n].get("name")}
                            for n in common if pins_a[n].get("name") != pins_b[n].get("name")],
            "netsChanged": [{"pin": n, "from": pins_a[n].get("net"), "to": pins_b[n].get("net")}
                            for n in common if pins_a[n].get("net") != pins_b[n].get("net")],
            "mpnChanged": None if (a.get("mpn") or None) == (b.get("mpn") or None)
            else {"from": a.get("mpn"), "to": b.get("mpn")},
            "datumMoved": _moved(a.get("datum"), b.get("datum")) or _pads_moved(a, b),
        }
        if any(entry[k] for k in ("pinsAdded", "pinsRemoved", "pinsRenamed", "netsChanged", "mpnChanged",
                                   "datumMoved")):
            changed.append(entry)
    return {"connectorsAdded": sorted(set(after) - set(before)),
            "connectorsRemoved": sorted(set(before) - set(after)),
            "connectorsChanged": changed}


def moved(document: Mapping[str, Any], occ_id: str, candidate: Mapping[str, Any]) -> dict[str, Any]:
    """``document`` with the occurrence's source moved to ``candidate``."""
    result = copy.deepcopy(dict(document))
    for occ in result.get("occurrences") or []:
        if occ["id"] == occ_id:
            occ["source"].update(candidate)
    return result


def review(service: system_view.ViewService, system: Mapping[str, Any], *,
           occurrence: str | None = None) -> dict[str, Any]:
    """Every available change of ``system``, or only ``occurrence``'s."""
    document = system["document"]
    interfaces, catalog = service.sources(document)
    candidates = service.candidates(document, catalog)
    before = derive.derive(document, interfaces, catalog, changes=candidates)
    names = {o["id"]: o for o in document.get("occurrences") or []}
    items = []
    for occ_id, candidate in sorted(candidates.items()):
        if occurrence and occ_id != occurrence:
            continue
        candidate_doc = moved(document, occ_id, candidate)
        after_interfaces, after_catalog = service.sources(candidate_doc)
        after = derive.derive(candidate_doc, after_interfaces, after_catalog,
                              changes=service.candidates(candidate_doc, after_catalog))
        source = after_interfaces.get(occ_id) or {}
        diff = interface_diff((interfaces.get(occ_id) or {}).get("connectors") or {}, source.get("connectors") or {})
        touched = set(diff["connectorsRemoved"]) | {c["name"] for c in diff["connectorsChanged"]}
        connections = sorted({c["id"] for c in document.get("connections") or []
                              for end in (c["a"], c["b"]) if end["occ"] == occ_id and end["conn"] in touched})
        exports = sorted({e["id"] for e in document.get("exports") or []
                          if e["end"]["occ"] == occ_id and e["end"]["conn"] in touched})
        occ = names[occ_id]
        field = next(iter(candidate))
        items.append({
            "occurrence": occ_id, "name": occ["name"], "kind": occ["kind"],
            "from": {field: occ["source"][field]}, "to": dict(candidate),
            "status": source.get("status", "failed"), "detail": source.get("detail"),
            "interface": diff, "connections": connections, "exports": exports,
            "delta": system_view.delta({**before, "status": "ready"}, {**after, "status": source.get("status", "ready")}),
            "accept": {"op": "accept-change", "id": occ_id, "to": candidate[field]},
        })
    return {"systemId": system["id"], "revision": system["revision"], "etag": system["etag"], "changes": items}


__all__ = ["MOVE_TOLERANCE_MM", "interface_diff", "moved", "review"]
