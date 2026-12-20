"""The electrical neighbourhood ("blast radius") of one part, from the semantic index.

Given a reference and a depth of 1 or 2, walk the netlist outward from the part:
each hop takes every net a part in the frontier touches and every part on those
nets. The neighbourhood is the parts within ``depth`` hops. The answer names the
start part, the parts reached, every net any of those parts touches (a part at
the depth limit is not expanded, but its nets are still listed) with the pins
that are inside, whether each net is *internal* (every member is inside) or a
*boundary* net (it reaches parts outside), and for each boundary net where it
leads (``boundaryPorts``). At depth 1 the start part's nets are always internal;
the boundary is the neighbours' other nets.

Only ``projections/semantic-index.json`` is read (``prism.semantic_index.a3``,
``native/src/tsp/prism/semantic-index-a3.tsp``). Fields used: ``components[]``,
``nets[]`` (``netUid``, ``name``, ``netClass``, ``aliases``) and
``terminals[]`` (``reference``, ``pin``, ``pinName``, ``pinType``, ``netUid``,
``netName``).

Power nets
----------
A net is a power net when at least one of its terminals has ``pinType``
``POWER_IN`` or ``POWER_OUT`` (KiCad's ``power_in`` / ``power_out`` pin types).
That is the only machine-readable power marker the index carries, so the rule
reads data and never net names:

* The index does not say which nets a power *symbol* drives: power symbols are
  not components or terminals, and their UUIDs sit in ``nets[].schematicRefs[]``
  ``labelUuids`` mixed with labels and ports. A rail whose only connection to a
  power symbol is a power symbol (no ``power_in``/``power_out`` pin on any part
  of the net) is therefore *not* recognised.
* ``nets[].netClass`` is a free-form, user-named class (``Default``, ``Thin``,
  ``GND``, ``Power`` ...) with no contract field saying it is a power class, so
  it is not used.

Power nets are excluded from traversal by default (``exclude_power_nets=True``):
they join every part on a rail to every other. The start part's own power nets
are still returned in ``powerConnections`` with its pins on them, but are not
expanded. With ``exclude_power_nets=False`` they are walked like any net and
carry ``power: true``.

Rails with no power pin anywhere on them (for example ``GND`` on a board of
passives and connectors only) are therefore walked as signal nets.

Nets with a single terminal (an unconnected pin) are not nets of the circuit:
they are listed apart as ``floatingPins`` and do not count against the net cap.

Output is bounded (see the ``MAX_*`` constants); anything cut sets
``truncated``. Counts in ``totals`` are those of the full neighbourhood, and
``boundaryPorts`` is computed from every net, not only the listed ones.

Notes for readers of the result:

* ``powerConnections`` and ``totals.powerNets`` are empty/0 with
  ``exclude_power_nets=false``: the power nets are then ordinary rows of ``nets``
  (``power: true``).
* A pin row, or an ``outsideParts`` entry, may name a part that truncation cut
  from ``parts``.
* Parts are identified by component, so two parts that share a reference (an
  unannotated ``R?``, a reference collision) stay two parts. Their rows carry
  an ``id`` (footprint UUID, else occurrence id, else component id); a unique
  reference has none. A pin of such a part is still written ``REF.PIN``, which
  names both. A duplicated reference written bare starts at the component
  ``get_component`` returns for it; write ``REF[id]`` to choose one.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

from app.services.design_query import index as design_index

#: Pin types (the semantic index's own spelling) that make a net a power net.
POWER_PIN_TYPES = frozenset({"POWER_IN", "POWER_OUT"})

MAX_DEPTH = 2
#: Output bounds, measured on ``rs-cynthion`` IC1 (a 400-pin part): with these the
#: compact JSON of a depth-2 answer stays under the MCP text threshold
#: (``invoke.MAX_TEXT_BYTES``, 20 kB). Rows are listed nearest first, then in
#: natural order.
MAX_PARTS = 40
#: Nets listed, shared out across distances so a part with many own nets cannot
#: crowd out the nets of its neighbours (``share_out``).
MAX_NETS = 24
#: Pins listed per net, and per power connection.
MAX_PINS_PER_NET = 5
MAX_POWER_PINS = 4
#: Power connections, boundary ports and floating pins listed.
MAX_POWER_NETS = 8
MAX_PORTS = 16
MAX_FLOATING = 24
#: Outside parts named per boundary port.
MAX_OUTSIDE_PARTS = 6


class ReferenceNotFound(LookupError):
    """No component carries the requested reference."""


@dataclass(frozen=True)
class _Net:
    key: str
    record: dict[str, Any]

    @property
    def name(self) -> str:
        return str(self.record.get("name") or "")

    @property
    def net_class(self) -> str:
        return str(self.record.get("netClass") or "")


class _Graph:
    """Lookups over one parsed index, filled lazily so a query touches only its own nets."""

    def __init__(self, index: dict[str, Any]) -> None:
        self.doc = design_index.indexed(index)
        self._records_by_uid = {
            str(net["netUid"]): net for net in (self.doc.get("nets") or []) if net.get("netUid")
        }
        self._by_ref: dict[str, list[dict[str, Any]]] = {}
        self._by_uid: dict[str, dict[str, Any]] = {}
        for component in self.doc.get("components") or []:
            self._by_ref.setdefault(str(component.get("reference") or "").casefold(), []).append(component)
            if component.get("componentUid"):
                self._by_uid[str(component["componentUid"])] = component
        self._members: dict[str, list[dict[str, Any]]] = {}
        self._power: dict[str, tuple[str, ...]] = {}

    def key_of(self, terminal: dict[str, Any]) -> str:
        """A part's identity: its ``componentUid``, or the reference when the terminal has no component."""

        uid = terminal.get("componentUid")
        if uid and str(uid) in self._by_uid:
            return str(uid)
        return "ref:" + _ref(terminal).casefold()

    def key_of_record(self, record: dict[str, Any]) -> str:
        uid = record.get("componentUid")
        return str(uid) if uid else "ref:" + str(record.get("reference") or "").casefold()

    def record(self, key: str) -> dict[str, Any]:
        if key in self._by_uid:
            return self._by_uid[key]
        found = self._by_ref.get(key.removeprefix("ref:"))
        return found[0] if found else {}

    def unique(self, reference: str) -> bool:
        return len(self._by_ref.get(reference.casefold(), ())) <= 1

    def part_terminals(self, key: str, reference: str) -> list[dict[str, Any]]:
        uid = key if key in self._by_uid else None
        return design_index.terminals_of_component(
            self.doc, uid, reference, match_reference=self.unique(reference)
        )

    def net_of(self, terminal: dict[str, Any]) -> _Net | None:
        uid = terminal.get("netUid")
        name = terminal.get("netName") or terminal.get("schematicNetName")
        if uid:
            record = self._records_by_uid.get(str(uid)) or {"netUid": uid, "name": name or ""}
            return _Net(f"uid:{uid}", record)
        if name:
            record = design_index.net_record(self.doc, str(name)) or {"name": name}
            return _Net(f"name:{record.get('name') or name}", record)
        return None

    def members(self, net: _Net) -> list[dict[str, Any]]:
        found = self._members.get(net.key)
        if found is None:
            found = design_index.terminals_of_net(self.doc, net.record, by_component=True)
            self._members[net.key] = found
        return found

    def power_pin_types(self, net: _Net) -> tuple[str, ...]:
        """The power pin types on the net's terminals (empty: not a power net)."""

        found = self._power.get(net.key)
        if found is None:
            found = tuple(
                sorted({str(t.get("pinType")) for t in self.members(net)} & POWER_PIN_TYPES)
            )
            self._power[net.key] = found
        return found


def _ref(terminal: dict[str, Any]) -> str:
    return str(terminal.get("reference") or "")


def _id(graph: _Graph, key: str, reference: str) -> str | None:
    """The part's id when its reference is shared with another component, else ``None``."""

    if graph.unique(reference):
        return None
    return design_index.preferred_id(graph.record(key))


def _label(reference: str, part_id: str | None) -> str:
    """How a cell names a part: ``REF``, or ``REF[id]`` when the reference is not unique."""

    return f"{reference}[{part_id}]" if part_id else reference


def _pin(graph: _Graph, terminal: dict[str, Any]) -> dict[str, Any]:
    return {
        "reference": _ref(terminal),
        "id": _id(graph, graph.key_of(terminal), _ref(terminal)),
        "pin": str(terminal.get("pin") or ""),
        "pinName": str(terminal.get("pinName") or ""),
        "pinType": terminal.get("pinType") or None,
    }


def _part(graph: _Graph, key: str, reference: str, distance: int, *, start: bool = False) -> dict[str, Any]:
    """A part row. ``id`` is set only when the reference is not unique in the revision:
    the footprint UUID (PCB), else the occurrence id (schematic), else the component id."""

    record = graph.record(key)
    row: dict[str, Any] = {
        "reference": reference,
        "value": str(record.get("value") or ""),
        "footprint": str(record.get("footprint") or ""),
        "distance": distance,
        "id": _id(graph, key, reference),
        "sheet": None,
    }
    if start:
        sheet = next((ref.get("sheetInstancePath") for ref in record.get("schematicRefs") or []), None)
        row["sheet"] = sheet or None
    return row


def neighborhood(
    index: dict[str, Any],
    reference: str,
    depth: int = 1,
    exclude_power_nets: bool = True,
) -> dict[str, Any]:
    """The neighbourhood of ``reference`` within ``depth`` hops (``ReferenceNotFound`` if unknown)."""

    graph = _Graph(index)
    # The lookup ``get_component`` makes: ``REF[id]`` picks a component by id; a bare
    # reference goes through ``componentByReference`` (the later component wins when
    # it repeats), else the first case-insensitive match.
    record = design_index.find_component(graph.doc, reference)
    if record is None:
        raise ReferenceNotFound(reference)
    depth = max(1, min(int(depth), MAX_DEPTH))
    start_ref = str(record.get("reference") or reference)
    start = graph.key_of_record(record)
    names: dict[str, str] = {start: start_ref}

    # Parts: breadth-first over non-power nets, identified by component (two
    # unannotated ``R?`` are two parts). A part at ``depth`` hops is inside but
    # not expanded.
    distance: dict[str, int] = {start: 0}
    frontier = [start]
    for hop in range(1, depth + 1):
        reached: list[str] = []
        for part in frontier:
            for terminal in graph.part_terminals(part, names[part]):
                net = graph.net_of(terminal)
                if net is None or (exclude_power_nets and graph.power_pin_types(net)):
                    continue
                for member in graph.members(net):
                    key = graph.key_of(member)
                    if _ref(member) and key not in distance:
                        distance[key] = hop
                        names[key] = _ref(member)
                        reached.append(key)
        frontier = reached

    # Nets: every non-power net any inside part touches, tagged with the distance of
    # its nearest part. The start part's power nets are its power connections.
    net_hop: dict[str, int] = {}
    nets: dict[str, _Net] = {}
    power_connections: dict[str, tuple[_Net, list[dict[str, Any]]]] = {}
    for part, hops in sorted(distance.items(), key=lambda item: item[1]):
        for terminal in graph.part_terminals(part, names[part]):
            net = graph.net_of(terminal)
            if net is None:
                continue
            if exclude_power_nets and graph.power_pin_types(net):
                if part == start:
                    power_connections.setdefault(net.key, (net, []))[1].append(terminal)
                continue
            if net.key not in net_hop:
                net_hop[net.key] = hops
                nets[net.key] = net

    rows: list[dict[str, Any]] = []
    ports: list[dict[str, Any]] = []
    floating: list[dict[str, Any]] = []
    truncated = False
    for key in sorted(nets, key=lambda k: (net_hop[k], design_index.natural_key(nets[k].name), k)):
        net = nets[key]
        members = graph.members(net)
        if len(members) == 1:
            only = members[0]
            pin = _pin(graph, only)
            floating.append({"reference": pin["reference"], "id": pin["id"], "pin": pin["pin"], "net": net.name})
            continue
        # The start part's own pins first, so a pin cut never drops the part asked about.
        inside = sorted(
            (m for m in members if graph.key_of(m) in distance),
            key=lambda m: (
                graph.key_of(m) != start,
                design_index.natural_key(_ref(m)),
                design_index.natural_key(str(m.get("pin") or "")),
            ),
        )
        outside = [m for m in members if graph.key_of(m) not in distance]
        rows.append(
            {
                "name": net.name,
                "netClass": net.net_class,
                "distance": net_hop[key],
                "power": bool(graph.power_pin_types(net)),
                "boundary": bool(outside),
                "pinCount": len(inside),
                "pins": [_pin(graph, m) for m in inside[:MAX_PINS_PER_NET]],
            }
        )
        truncated = truncated or len(inside) > MAX_PINS_PER_NET
        if outside:
            # One entry per component (``REF`` or ``REF[id]``), not per reference.
            owners = {graph.key_of(m): _label(_ref(m), _id(graph, graph.key_of(m), _ref(m))) for m in outside}
            outside_parts = sorted(owners.values(), key=lambda label: (design_index.natural_key(label), label))
            truncated = truncated or len(outside_parts) > MAX_OUTSIDE_PARTS
            ports.append(
                {
                    "net": net.name,
                    "distance": net_hop[key],
                    "outsidePartCount": len(outside_parts),
                    "outsidePinCount": len(outside),
                    "outsideParts": outside_parts[:MAX_OUTSIDE_PARTS],
                }
            )

    part_rows = [
        _part(graph, key, names[key], hops)
        for key, hops in sorted(
            ((k, d) for k, d in distance.items() if k != start),
            key=lambda item: (item[1], design_index.natural_key(names[item[0]]), item[0]),
        )
    ]
    power_rows = []
    for net, pins in sorted(power_connections.values(), key=lambda item: design_index.natural_key(item[0].name)):
        ordered = sorted(pins, key=lambda t: design_index.natural_key(str(t.get("pin") or "")))
        truncated = truncated or len(ordered) > MAX_POWER_PINS
        power_rows.append(
            {
                "net": net.name,
                "netClass": net.net_class,
                "pinTypes": list(graph.power_pin_types(net)),
                "pinCount": len(ordered),
                "pins": [_pin(graph, t) for t in ordered[:MAX_POWER_PINS]],
            }
        )

    shown = share_out(rows)
    listed = {row["name"] for row in shown}
    # Ports of boundary nets that are listed in ``nets`` first, then the rest nearest first,
    # so a ``boundary: true`` row has its port row whenever the port cap allows.
    ports.sort(key=lambda port: port["net"] not in listed)
    truncated = (
        truncated
        or len(part_rows) > MAX_PARTS
        or len(shown) < len(rows)
        or len(ports) > MAX_PORTS
        or len(floating) > MAX_FLOATING
        or len(power_rows) > MAX_POWER_NETS
    )
    return {
        "start": _part(graph, start, start_ref, 0, start=True),
        "depth": depth,
        "excludePowerNets": exclude_power_nets,
        "parts": part_rows[:MAX_PARTS],
        "nets": shown,
        "boundaryPorts": ports[:MAX_PORTS],
        "floatingPins": floating[:MAX_FLOATING],
        "powerConnections": power_rows[:MAX_POWER_NETS],
        "totals": {
            "parts": len(part_rows),
            "nets": len(rows),
            "boundaryNets": len(ports),
            "floatingPins": len(floating),
            "powerNets": len(power_rows),
        },
        "truncated": truncated,
    }


def share_out(rows: list[dict[str, Any]], cap: int = MAX_NETS) -> list[dict[str, Any]]:
    """At most ``cap`` (``MAX_NETS``) rows with the budget shared across distances.

    A part with more own nets than the cap would otherwise fill the list with
    distance-0 nets and hide its neighbours'. Distance 0 (the start part's own
    nets) gets a floor of half the cap (or all it has); the other distances
    share the rest equally, and what they do not use goes back to distance 0.
    So depth 1 splits 12/12 and depth 2 splits 12/6/6 when every distance has
    enough nets. Inside a distance boundary nets come first, then natural order;
    the result is ordered by distance.
    """

    groups: dict[int, list[dict[str, Any]]] = {}
    for row in rows:
        groups.setdefault(row["distance"], []).append(row)
    quota = dict.fromkeys(groups, 0)
    quota[0] = min(len(groups.get(0, ())), cap // 2)
    remaining = cap - quota[0]
    open_groups = sorted(distance for distance in groups if distance > 0)
    while remaining > 0 and open_groups:
        share = max(1, remaining // len(open_groups))
        for distance in list(open_groups):
            take = min(share, len(groups[distance]) - quota[distance], remaining)
            quota[distance] += take
            remaining -= take
            if quota[distance] >= len(groups[distance]):
                open_groups.remove(distance)
            if remaining == 0:
                break
    if 0 in groups:
        quota[0] += min(remaining, len(groups[0]) - quota[0])
    shown: list[dict[str, Any]] = []
    for distance in sorted(groups):
        ordered = sorted(groups[distance], key=lambda row: (not row["boundary"], design_index.natural_key(row["name"])))
        shown.extend(ordered[: quota[distance]])
    return shown
