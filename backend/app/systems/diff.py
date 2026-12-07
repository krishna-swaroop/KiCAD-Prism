"""Structured diff between two system snapshots (releases or working revision).

Classifies every change across occurrences, B2B mates, harnesses (wires & BOM),
system nets, and findings, plus summarises EAIT re-ring-out scope and whether
firmware pin/net contracts broke.
"""

from __future__ import annotations

from typing import Any, Mapping


def _occ_summary(occ: Mapping[str, Any]) -> dict[str, Any]:
    return {
        "id": occ.get("id"),
        "name": occ.get("name"),
        "kind": occ.get("kind"),
        "source": dict(occ.get("source") or {}),
    }


def _diff_occurrences(
    before: Mapping[str, Any], after: Mapping[str, Any]
) -> dict[str, list[dict[str, Any]]]:
    a = {str(o["id"]): o for o in before.get("occurrences") or [] if isinstance(o, Mapping)}
    b = {str(o["id"]): o for o in after.get("occurrences") or [] if isinstance(o, Mapping)}
    added = [_occ_summary(b[k]) for k in sorted(b.keys() - a.keys())]
    removed = [_occ_summary(a[k]) for k in sorted(a.keys() - b.keys())]
    changed: list[dict[str, Any]] = []
    for k in sorted(a.keys() & b.keys()):
        oa, ob = _occ_summary(a[k]), _occ_summary(b[k])
        if oa["source"] != ob["source"] or oa["name"] != ob["name"]:
            changed.append({"id": k, "name": ob["name"], "from": oa, "to": ob})
    return {"added": added, "removed": removed, "changed": changed}


def _pin_map(conn: Mapping[str, Any]) -> dict[tuple[str, str], tuple[str | None, str | None]]:
    out: dict[tuple[str, str], tuple[str | None, str | None]] = {}
    for row in conn.get("pins") or []:
        pa, pb = row.get("a") or {}, row.get("b") or {}
        out[(str(pa.get("number") or ""), str(pb.get("number") or ""))] = (pa.get("net"), pb.get("net"))
    return out


def _diff_connections(
    before: Mapping[str, Any], after: Mapping[str, Any]
) -> dict[str, list[dict[str, Any]]]:
    a = {str(c["id"]): c for c in before.get("connections") or [] if isinstance(c, Mapping)}
    b = {str(c["id"]): c for c in after.get("connections") or [] if isinstance(c, Mapping)}
    added = [{"id": k, "a": b[k].get("a"), "b": b[k].get("b"), "status": b[k].get("status")}
             for k in sorted(b.keys() - a.keys())]
    removed = [{"id": k, "a": a[k].get("a"), "b": a[k].get("b"), "status": a[k].get("status")}
               for k in sorted(a.keys() - b.keys())]
    changed: list[dict[str, Any]] = []
    for k in sorted(a.keys() & b.keys()):
        pa, pb = _pin_map(a[k]), _pin_map(b[k])
        if pa != pb or a[k].get("status") != b[k].get("status"):
            changed_pins = sorted(
                {pair for pair in (pa.keys() | pb.keys()) if pa.get(pair) != pb.get(pair)}
            )
            changed.append({
                "id": k,
                "a": b[k].get("a"),
                "b": b[k].get("b"),
                "statusFrom": a[k].get("status"),
                "statusTo": b[k].get("status"),
                "pinsChanged": [f"{x}↔{y}" for x, y in changed_pins[:50]],
                "pinsChangedCount": len(changed_pins),
            })
    return {"added": added, "removed": removed, "changed": changed}


def _wire_sig(w: Mapping[str, Any]) -> dict[str, Any]:
    def _end(e: Mapping[str, Any] | None) -> str:
        e = e or {}
        if e.get("termination"):
            return f"{e.get('end')}:{e.get('termination')}"
        return f"{e.get('end')}:{e.get('cavity') or ''}"

    col = w.get("colour") or {}
    colour = f"{col.get('base')}/{col.get('stripe')}" if col.get("stripe") else col.get("base")
    return {
        "a": _end(w.get("a")),
        "b": _end(w.get("b")),
        "signal": w.get("signal"),
        "awg": w.get("awg"),
        "colour": colour,
        "lengthMm": round(float(w["lengthMm"]), 1) if w.get("lengthMm") is not None else None,
        "cable": (w.get("cable") or {}).get("id"),
        "core": (w.get("cable") or {}).get("core"),
    }


def _diff_one_harness(ha: Mapping[str, Any], hb: Mapping[str, Any]) -> dict[str, Any] | None:
    wa = {str(w["id"]): _wire_sig(w) for w in ha.get("wires") or [] if isinstance(w, Mapping)}
    wb = {str(w["id"]): _wire_sig(w) for w in hb.get("wires") or [] if isinstance(w, Mapping)}
    wires_added = [{"id": k, **wb[k]} for k in sorted(wb.keys() - wa.keys())]
    wires_removed = [{"id": k, **wa[k]} for k in sorted(wa.keys() - wb.keys())]
    wires_changed: list[dict[str, Any]] = []
    for k in sorted(wa.keys() & wb.keys()):
        if wa[k] != wb[k]:
            fields = [f for f in wa[k] if wa[k][f] != wb[k][f]]
            wires_changed.append({"id": k, "fields": fields, "from": wa[k], "to": wb[k]})
    if not (wires_added or wires_removed or wires_changed or ha.get("name") != hb.get("name")):
        return None
    return {
        "id": hb.get("id"),
        "name": hb.get("name"),
        "wiresAdded": wires_added,
        "wiresRemoved": wires_removed,
        "wiresChanged": wires_changed,
    }


def _diff_harnesses(
    before: Mapping[str, Any], after: Mapping[str, Any]
) -> dict[str, list[dict[str, Any]]]:
    a = {str(h["id"]): h for h in before.get("harnesses") or [] if isinstance(h, Mapping)}
    b = {str(h["id"]): h for h in after.get("harnesses") or [] if isinstance(h, Mapping)}
    added = [{"id": k, "name": b[k].get("name"), "wires": len(b[k].get("wires") or [])}
             for k in sorted(b.keys() - a.keys())]
    removed = [{"id": k, "name": a[k].get("name"), "wires": len(a[k].get("wires") or [])}
               for k in sorted(a.keys() - b.keys())]
    changed = [
        delta
        for k in sorted(a.keys() & b.keys())
        if (delta := _diff_one_harness(a[k], b[k])) is not None
    ]
    return {"added": added, "removed": removed, "changed": changed}


def _net_members(net: Mapping[str, Any]) -> tuple[str, ...]:
    items = [f"{n.get('occ')}#{n.get('net')}" for n in net.get("nets") or []]
    items.extend(str(p) for p in net.get("pins") or [])
    return tuple(sorted(set(items)))


def _diff_nets(before: Mapping[str, Any], after: Mapping[str, Any]) -> dict[str, list[dict[str, Any]]]:
    a = {str(n["id"]): n for n in before.get("nets") or [] if isinstance(n, Mapping)}
    b = {str(n["id"]): n for n in after.get("nets") or [] if isinstance(n, Mapping)}
    added = [{"id": k, "label": b[k].get("label")} for k in sorted(b.keys() - a.keys())]
    removed = [{"id": k, "label": a[k].get("label")} for k in sorted(a.keys() - b.keys())]
    changed: list[dict[str, Any]] = []
    for k in sorted(a.keys() & b.keys()):
        ma, mb = _net_members(a[k]), _net_members(b[k])
        if ma != mb or a[k].get("label") != b[k].get("label"):
            changed.append({
                "id": k,
                "labelFrom": a[k].get("label"),
                "labelTo": b[k].get("label"),
                "addedMembers": sorted(set(mb) - set(ma)),
                "removedMembers": sorted(set(ma) - set(mb)),
            })
    return {"added": added, "removed": removed, "changed": changed}


def _diff_findings(before: Mapping[str, Any], after: Mapping[str, Any]) -> dict[str, list[dict[str, Any]]]:
    a = {str(f["key"]): f for f in before.get("findings") or [] if isinstance(f, Mapping)}
    b = {str(f["key"]): f for f in after.get("findings") or [] if isinstance(f, Mapping)}
    opened = [{"key": k, "code": b[k].get("code"), "severity": b[k].get("severity"), "message": b[k].get("message")}
              for k in sorted(b.keys() - a.keys())]
    resolved = [{"key": k, "code": a[k].get("code"), "severity": a[k].get("severity"), "message": a[k].get("message")}
                for k in sorted(a.keys() - b.keys())]
    return {"opened": opened, "resolved": resolved}


def diff_views(
    system_id: str,
    from_ref: str,
    from_view: Mapping[str, Any],
    to_ref: str,
    to_view: Mapping[str, Any],
) -> dict[str, Any]:
    """Compare two derived system views (frozen releases or working revision)."""
    occurrences = _diff_occurrences(from_view, to_view)
    connections = _diff_connections(from_view, to_view)
    harnesses = _diff_harnesses(from_view, to_view)
    nets = _diff_nets(from_view, to_view)
    findings = _diff_findings(from_view, to_view)

    re_ring_out = (
        len(connections["added"])
        + len(connections["changed"])
        + sum(int(h["wires"]) for h in harnesses["added"])
        + sum(
            len(h["wiresAdded"]) + len(h["wiresChanged"])
            for h in harnesses["changed"]
        )
    )
    rework_harnesses = sorted({
        *[str(h["id"]) for h in harnesses["added"]],
        *[str(h["id"]) for h in harnesses["removed"]],
        *[str(h["id"]) for h in harnesses["changed"]],
    })
    breaking = bool(
        occurrences["removed"]
        or occurrences["changed"]
        or connections["removed"]
        or connections["changed"]
        or harnesses["removed"]
        or any(h["wiresRemoved"] or h["wiresChanged"] for h in harnesses["changed"])
        or nets["removed"]
        or any(n["removedMembers"] or n["labelFrom"] != n["labelTo"] for n in nets["changed"])
    )
    additive = bool(
        occurrences["added"]
        or connections["added"]
        or harnesses["added"]
        or any(h["wiresAdded"] for h in harnesses["changed"])
        or nets["added"]
        or any(n["addedMembers"] for n in nets["changed"])
    )
    firmware_impact = "breaking" if breaking else "additive" if additive else "none"

    return {
        "systemId": system_id,
        "fromRef": from_ref,
        "toRef": to_ref,
        "summary": {
            "firmwareImpact": firmware_impact,
            "reRingOutCount": re_ring_out,
            "reworkHarnesses": rework_harnesses,
            "findingsOpened": len(findings["opened"]),
            "findingsResolved": len(findings["resolved"]),
        },
        "occurrences": occurrences,
        "connections": connections,
        "harnesses": harnesses,
        "nets": nets,
        "findings": findings,
    }


__all__ = ["diff_views"]
