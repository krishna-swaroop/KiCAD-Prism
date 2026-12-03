"""The derived system view (design note §5, §6). Pure: every input is already read.

:func:`derive` takes the stored document, each occurrence's interface (its
connectors, already in one shape whatever the source) and the catalog facts
(``catalog.system_parts.gather``), and returns the view:

- **occurrences** with their source status and connectors;
- **connections** with each B2B mate's pin mapping (D16): from the pair's
  ``pinMap`` when it has one, else from geometry, by putting both pin fields in
  the first connector's datum frame with the second turned as ``keyRelation``
  says and pairing pads within :data:`PAIR_TOLERANCE_MM`;
- **nets**: system nets, the union of each occurrence's local nets through the
  mapped pins;
- **exports** with the pins each one exposes;
- **findings** (§6), each with a stable key so an acceptance survives
  recomputation.

Geometry needs pads in the mating face, so it maps only connectors that mate
along their footprint's Z axis; a right-angle connector needs a pin map.
"""

from __future__ import annotations

import math
import re
from typing import Any, Iterable, Mapping

#: Pads closer than this after the transform are the same position, mm (§5.3).
PAIR_TOLERANCE_MM = 0.1

ERROR, WARNING, INFO = "error", "warning", "info"
SEVERITIES = (ERROR, WARNING, INFO)

#: Pin types that drive a net; two of the same kind on one mapped pair conflict (§6).
_DRIVERS = ("output", "power_out")

Vector = tuple[float, float, float]


# ---------------------------------------------------------------- small helpers


def _token(text: str) -> str:
    """A finding-key fragment: no whitespace."""
    return re.sub(r"\s+", "_", str(text).strip()) or "_"


def _connected(net: str | None) -> bool:
    return bool(net) and not str(net).casefold().startswith("unconnected-")


def _cross(a: Vector, b: Vector) -> Vector:
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def _dot(a: Iterable[float], b: Iterable[float]) -> float:
    return sum(x * y for x, y in zip(a, b))


class _Findings:
    def __init__(self, accepted: Mapping[str, Mapping[str, Any]]) -> None:
        self.items: list[dict[str, Any]] = []
        self._keys: set[str] = set()
        self._accepted = accepted

    def add(self, code: str, severity: str, subject: str, message: str, items: Iterable[str]) -> None:
        key = f"{code}:{subject}"
        if key in self._keys:
            return
        self._keys.add(key)
        accepted = self._accepted.get(key)
        self.items.append({"key": key, "code": code, "severity": severity, "message": message,
                           "items": sorted(set(items)),
                           "accepted": None if accepted is None else {k: accepted[k] for k in ("note", "by", "at")}})


# ---------------------------------------------------------------- geometry


def _frame(datum: Mapping[str, Any]) -> tuple[Vector, Vector, Vector, Vector] | None:
    """(origin, key, third axis, normal), or None when the pads are not in the mating face."""
    origin, normal, key = (tuple(float(v) for v in datum[name]) for name in ("origin", "normal", "key"))
    if abs(abs(normal[2]) - 1.0) > 1e-6:
        return None
    return origin, key, _cross(normal, key), normal  # type: ignore[return-value]


def _local(pads: list[dict[str, Any]], frame: tuple[Vector, Vector, Vector, Vector]) -> list[tuple[str, float, float]]:
    origin, key, third, _normal = frame
    found = []
    for pad in pads:
        d = (float(pad["x"]) - origin[0], float(pad["y"]) - origin[1], -origin[2])
        found.append((str(pad["pin"]), _dot(d, key), _dot(d, third)))
    return found


def geometry_map(a: Mapping[str, Any], b: Mapping[str, Any], turn: int) -> dict[str, str] | None:
    """``a pin -> b pin`` by position with B's key ``turn`` (+1 aligned, −1 opposite) to A's.

    Mated, B's normal opposes A's and its key is ``turn``·A's key, so B's third
    axis is −``turn``·A's: a B pad at (u, w) in its own frame sits at
    (``turn``·u, −``turn``·w) in A's. None when either datum's pads are not in
    its mating face. A pin whose pads land on two different partners is left out.
    """
    frame_a, frame_b = _frame(a["datum"]), _frame(b["datum"])
    if frame_a is None or frame_b is None:
        return None
    b_pads = [(pin, turn * u, -turn * w) for pin, u, w in _local(b["pads"], frame_b)]
    partners: dict[str, set[str]] = {}
    reverse: dict[str, set[str]] = {}
    for pin_a, ua, wa in _local(a["pads"], frame_a):
        for pin_b, ub, wb in b_pads:
            if math.hypot(ua - ub, wa - wb) <= PAIR_TOLERANCE_MM:
                partners.setdefault(pin_a, set()).add(pin_b)
                reverse.setdefault(pin_b, set()).add(pin_a)
    return {pin_a: next(iter(found)) for pin_a, found in partners.items()
            if len(found) == 1 and len(reverse[next(iter(found))]) == 1}


# ---------------------------------------------------------------- connectors and parts


def _part(connector: Mapping[str, Any], parts: Mapping[str, Any]) -> dict[str, Any] | None:
    mpn = str(connector.get("mpn") or "").strip().lower()
    return parts.get(mpn) if mpn else None


def _datum(connector: Mapping[str, Any], part: Mapping[str, Any] | None) -> dict[str, Any] | None:
    """A board connector's catalog datum; a device's (or a package port's) own, in its own frame (§5.2)."""
    if connector.get("owner") != "board":
        return connector.get("datum")
    return part.get("datum") if part else None


def _public_connector(connector: Mapping[str, Any], part: Mapping[str, Any] | None) -> dict[str, Any]:
    return {
        "name": connector["name"],
        "mpn": connector.get("mpn") or None,
        "part": None if part is None else {k: part[k] for k in ("componentId", "mpn", "name", "manufacturer")},
        "mount": connector.get("mount") or (part or {}).get("mount"),
        "hasDatum": _datum(connector, part) is not None,
        "pinCount": len(connector["pins"]),
        "pins": [{k: pin.get(k) for k in ("number", "name", "type", "net")} for pin in connector["pins"]],
    }


# ---------------------------------------------------------------- nets


class _Union:
    def __init__(self) -> None:
        self.parent: dict[str, str] = {}

    def find(self, item: str) -> str:
        self.parent.setdefault(item, item)
        while self.parent[item] != item:
            self.parent[item] = self.parent[self.parent[item]]
            item = self.parent[item]
        return item

    def union(self, a: str, b: str) -> None:
        ra, rb = self.find(a), self.find(b)
        if ra != rb:
            self.parent[max(ra, rb)] = min(ra, rb)


def pin_key(occ: str, conn: str, pin: str) -> str:
    return f"{occ}/{conn}/{pin}"


def node(occ: str, conn: str, pin: Mapping[str, Any]) -> str:
    """A connected pin's local net (shared by every pin on it), else the pin itself."""
    return f"{occ}#{pin['net']}" if _connected(pin.get("net")) else pin_key(occ, conn, str(pin["number"]))


# ---------------------------------------------------------------- the view


def derive(
    document: Mapping[str, Any],
    interfaces: Mapping[str, Mapping[str, Any]],
    catalog: Mapping[str, Any],
    *,
    changes: Mapping[str, Mapping[str, Any]] | None = None,
) -> dict[str, Any]:
    """The view of ``document``.

    ``changes``: ``occurrence id -> newer source`` (``ViewService.candidates``), raised as ``change.available``.
    ``interfaces``: ``occurrence id -> {status: ready|pending|failed, detail, connectors: {name: connector}}``;
    a connector is ``{name, owner: board|device|package, mpn, mount?, datum?, pins: [{number, name, type, net,
    device?}], pads: [{pin, x, y}]}``; ``datum`` is a device's or a package port's own, ``device`` marks a
    device pin (it has no net of its own). A device's stored errors come as ``deviceErrors``.
    """
    parts = catalog.get("parts") or {}
    pairs = catalog.get("pairs") or {}
    accepted = {f["key"]: f for f in document.get("acceptedFindings") or []}
    findings = _Findings(accepted)
    occurrences = {o["id"]: o for o in document.get("occurrences") or []}

    view_occurrences = []
    for occ in occurrences.values():
        source = interfaces.get(occ["id"]) or {"status": "failed", "detail": "not read", "connectors": {}}
        if source["status"] == "pending":
            findings.add("source.pending", INFO, occ["id"], f"{occ['name']} is still being prepared", [occ["id"]])
        elif source["status"] == "failed":
            findings.add("source.failed", ERROR, occ["id"], f"{occ['name']}: {source.get('detail') or 'cannot be read'}",
                         [occ["id"]])
        for error in source.get("deviceErrors") or []:
            findings.add("device.not-ready", ERROR, occ["id"],
                         f"{occ['name']}: {error.get('message', error.get('code', ''))}", [occ["id"]])
        candidate = (changes or {}).get(occ["id"])
        if candidate:
            (field, value), = candidate.items()
            findings.add("change.available", INFO, f"{occ['id']}:{_token(value)}",
                         f"{occ['name']}: {field} {str(occ['source'][field])[:12]} → {str(value)[:12]} is ready for review",
                         [occ["id"]])
        view_occurrences.append({
            "id": occ["id"], "name": occ["name"], "kind": occ["kind"], "source": occ["source"],
            "status": source["status"],
            "change": candidate or None,
            "connectors": [_public_connector(c, _part(c, parts)) for c in source.get("connectors", {}).values()],
        })

    def connector(occ_id: str, name: str) -> Mapping[str, Any] | None:
        return ((interfaces.get(occ_id) or {}).get("connectors") or {}).get(name)

    def ready(occ_id: str) -> bool:
        return (interfaces.get(occ_id) or {}).get("status") == "ready"

    def part_findings(occ_id: str, conn: Mapping[str, Any], item: str) -> dict[str, Any] | None:
        part = _part(conn, parts)
        subject = f"{occ_id}/{_token(conn['name'])}"
        where = f"{occurrences[occ_id]['name']} {conn['name']}"
        if part is None:
            reason = "has no MPN" if not conn.get("mpn") else f"{conn['mpn']} is not in the catalog"
            findings.add("conn.part-unresolved", WARNING, subject, f"{where} {reason}", [occ_id, item])
        elif conn.get("owner") == "board" and _datum(conn, part) is None:
            detail = part.get("datumError") or "no datum"
            findings.add("conn.datum-missing", WARNING, subject, f"{where}: {part['mpn']} has {detail}", [occ_id, item])
        return part

    # B2B connections -------------------------------------------------------------
    union = _Union()
    usage: dict[tuple[str, str], list[str]] = {}
    for connection in document.get("connections") or []:
        for end in (connection["a"], connection["b"]):
            usage.setdefault((end["occ"], end["conn"]), []).append(connection["id"])
    for (occ_id, conn_name), ids in usage.items():
        if len(ids) > 1:
            findings.add("mate.conn-reused", ERROR, f"{occ_id}/{_token(conn_name)}",
                         f"{occurrences[occ_id]['name']} {conn_name} is used by {', '.join(ids)}", [occ_id, *ids])

    view_connections = []
    for connection in document.get("connections") or []:
        cid, end_a, end_b = connection["id"], connection["a"], connection["b"]
        entry: dict[str, Any] = {"id": cid, "kind": connection["kind"], "a": end_a, "b": end_b, "status": "unmapped",
                                 "basis": None, "pair": None, "pins": []}
        view_connections.append(entry)
        if not (ready(end_a["occ"]) and ready(end_b["occ"])):
            entry["status"] = "unknown"
            continue
        ca, cb = connector(end_a["occ"], end_a["conn"]), connector(end_b["occ"], end_b["conn"])
        missing = [f"{occurrences[e['occ']]['name']} {e['conn']}" for e, c in ((end_a, ca), (end_b, cb)) if c is None]
        if missing:
            findings.add("mate.end-missing", ERROR, cid, f"{cid}: {', '.join(missing)} no longer exists",
                         [cid, end_a["occ"], end_b["occ"]])
            continue
        if len(ca["pins"]) != len(cb["pins"]):
            findings.add("mate.pin-count", ERROR, cid,
                         f"{cid}: {end_a['conn']} has {len(ca['pins'])} pins, {end_b['conn']} has {len(cb['pins'])}",
                         [cid])
        part_a, part_b = part_findings(end_a["occ"], ca, cid), part_findings(end_b["occ"], cb, cid)
        mapping: dict[str, str] | None = None
        if part_a is not None and part_b is not None:
            pair = pairs.get(f"{part_a['componentId']}|{part_b['componentId']}")
            entry["pair"] = None if pair is None else {k: pair.get(k) for k in
                                                         ("matedGapMm", "matedGapTolMm", "keyRelation", "pinMap")}
            if pair is None or pair.get("matedGapMm") is None or not pair.get("keyRelation"):
                why = "are not paired" if pair is None else "have no mated gap or key relation"
                findings.add("mate.pair-missing", WARNING, cid, f"{cid}: {part_a['mpn']} and {part_b['mpn']} {why}",
                             [cid])
            elif pair.get("pinMap"):
                mapping, entry["basis"] = dict(pair["pinMap"]), "pin-map"
            else:
                da, db = _datum(ca, part_a), _datum(cb, part_b)
                if da is not None and db is not None:
                    a_side, b_side = {**ca, "datum": da}, {**cb, "datum": db}
                    turns = {"aligned": (1,), "opposite": (-1,), "either": (1, -1)}[pair["keyRelation"]]
                    found = [geometry_map(a_side, b_side, turn) for turn in turns]
                    if any(m is None for m in found):
                        findings.add("mate.unmapped-pins", WARNING, cid,
                                     f"{cid}: a right-angle connector's pins cannot be placed; add a pin map", [cid])
                    elif len({tuple(sorted(m.items())) for m in found}) > 1:
                        findings.add("mate.unmapped-pins", WARNING, cid,
                                     f"{cid}: the key relation is 'either', so the pin order is open; add a pin map",
                                     [cid])
                    else:
                        mapping, entry["basis"] = found[0], "geometry"
        if mapping is None:
            continue
        pins_a = {str(p["number"]): p for p in ca["pins"]}
        pins_b = {str(p["number"]): p for p in cb["pins"]}
        rows = [(pins_a[a], pins_b[b]) for a, b in mapping.items() if a in pins_a and b in pins_b]
        mapped_b = {str(pb["number"]) for _pa, pb in rows}
        unmapped = len(pins_a) - len(rows) + len(pins_b) - len(mapped_b)
        entry["status"] = "mapped" if unmapped == 0 else "partial"
        if unmapped:
            findings.add("mate.unmapped-pins", WARNING, cid, f"{cid}: {unmapped} pins have no partner", [cid])
        for pa, pb in sorted(rows, key=lambda r: _natural(str(r[0]["number"]))):
            node_a, node_b = node(end_a["occ"], end_a["conn"], pa), node(end_b["occ"], end_b["conn"], pb)
            union.union(node_a, node_b)
            entry["pins"].append({"a": {k: pa.get(k) for k in ("number", "name", "type", "net")},
                                  "b": {k: pb.get(k) for k in ("number", "name", "type", "net")},
                                  "node": node_a})
            subject = f"{cid}:{_token(pa['number'])}"
            pair_text = f"{cid} {end_a['conn']}-{pa['number']} ↔ {end_b['conn']}-{pb['number']}"
            type_a, type_b = str(pa.get("type") or ""), str(pb.get("type") or "")
            if type_a == type_b and type_a in _DRIVERS:
                findings.add("mate.pin-type-conflict", ERROR, subject, f"{pair_text}: {type_a} meets {type_b}", [cid])
            net_a, net_b = pa.get("net"), pb.get("net")
            if _connected(net_a) and _connected(net_b) and _short(net_a) != _short(net_b):
                findings.add("mate.net-name-differs", WARNING, subject, f"{pair_text}: {net_a} meets {net_b}", [cid])
            elif _connected(net_a) != _connected(net_b) and not (_device_pin(pa) or _device_pin(pb)):
                findings.add("mate.one-side-unconnected", INFO, subject, f"{pair_text}: one side has no net", [cid])

    # system nets ---------------------------------------------------------------
    groups: dict[str, list[str]] = {}
    for item in list(union.parent):
        groups.setdefault(union.find(item), []).append(item)
    nets, net_ids = [], {}
    for root, nodes in groups.items():
        nodes.sort()
        local = [n for n in nodes if "#" in n]
        names = sorted({_short(n.split("#", 1)[1]) for n in local})
        net_ids[root] = f"net:{nodes[0]}"
        nets.append({
            "id": net_ids[root],
            "name": names[0] if len(names) == 1 else None,
            "label": names[0] if len(names) == 1 else " / ".join(names) if names else nodes[0],
            "nets": [{"occ": n.split("#", 1)[0], "net": n.split("#", 1)[1]} for n in local],
            "pins": [n for n in nodes if "#" not in n],
        })
    for entry in view_connections:
        for row in entry["pins"]:
            row["net"] = net_ids[union.find(row.pop("node"))]
    nets.sort(key=lambda n: (n["label"].casefold(), n["id"]))

    # sub-ports and exports ------------------------------------------------------
    subports = {s["id"]: s for s in document.get("subports") or []}
    for subport in subports.values():
        if not ready(subport["occ"]):
            continue
        conn = connector(subport["occ"], subport["conn"])
        numbers = {str(p["number"]) for p in conn["pins"]} if conn else set()
        for pin in subport["pins"]:
            if pin not in numbers:
                findings.add("subport.pin-missing", ERROR, f"{subport['id']}:{_token(pin)}",
                             f"{subport['name']}: {subport['conn']} has no pin {pin}", [subport["id"], subport["occ"]])
    view_exports = []
    names: dict[str, list[str]] = {}
    for export in document.get("exports") or []:
        names.setdefault(export["name"].casefold(), []).append(export["id"])
        end = export["end"]
        conn = connector(end["occ"], end["conn"]) if ready(end["occ"]) else None
        pins: list[dict[str, Any]] = []
        if ready(end["occ"]) and conn is None:
            findings.add("export.end-missing", ERROR, export["id"],
                         f"{export['name']}: {end['occ']} {end['conn']} no longer exists", [export["id"], end["occ"]])
        elif conn is not None:
            by_number = {str(p["number"]): p for p in conn["pins"]}
            wanted = subports[end["subport"]]["pins"] if end.get("subport") in subports else list(by_number)
            pins = [{k: by_number[n].get(k) for k in ("number", "name", "type", "net")} for n in wanted if n in by_number]
        view_exports.append({"id": export["id"], "name": export["name"], "end": end, "pins": pins,
                             "connector": None if conn is None else _exported(conn, _part(conn, parts), pins)})
    for ids in names.values():
        if len(ids) > 1:
            name = next(e["name"] for e in document["exports"] if e["id"] == ids[0])
            findings.add("export.name-duplicate", ERROR, _token(name.casefold()),
                         f"{len(ids)} exports are named {name}", ids)

    ordered = sorted(findings.items, key=lambda f: (SEVERITIES.index(f["severity"]), f["key"]))
    open_ = [f for f in ordered if f["accepted"] is None]
    return {
        "occurrences": view_occurrences,
        "connections": view_connections,
        "nets": nets,
        "exports": view_exports,
        "findings": ordered,
        "counts": {**{s: sum(1 for f in open_ if f["severity"] == s) for s in SEVERITIES},
                   "accepted": len(ordered) - len(open_)},
    }


def net_nodes(net: Mapping[str, Any]) -> set[str]:
    """The union-find nodes of a system net: its local nets and its net-less pins."""
    return {f"{n['occ']}#{n['net']}" for n in net["nets"]} | set(net["pins"])


def _exported(conn: Mapping[str, Any], part: Mapping[str, Any] | None, pins: list[dict[str, Any]]) -> dict[str, Any]:
    """What a release freezes for a package port: the connector's part, mount, datum and pads (P1-07)."""
    numbers = {str(p["number"]) for p in pins}
    return {"mpn": conn.get("mpn") or None, "mount": conn.get("mount") or (part or {}).get("mount"),
            "datum": _datum(conn, part), "pads": [p for p in conn.get("pads") or [] if str(p["pin"]) in numbers]}


def _short(net: str) -> str:
    """A net name without its sheet path (``/Power/VBUS`` → ``VBUS``), for comparing across boards."""
    return str(net).rsplit("/", 1)[-1]


def _device_pin(pin: Mapping[str, Any]) -> bool:
    return bool(pin.get("device"))


def _natural(text: str) -> tuple:
    return tuple((0, int(part)) if part.isdigit() else (1, part) for part in re.split(r"(\d+)", text))


__all__ = ["ERROR", "INFO", "PAIR_TOLERANCE_MM", "SEVERITIES", "WARNING", "derive", "geometry_map", "net_nodes", "node", "pin_key"]
