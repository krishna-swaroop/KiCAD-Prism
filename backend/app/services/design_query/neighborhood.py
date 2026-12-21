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
expanded; each carries the passives on the rail (below). With
``exclude_power_nets=False`` they are walked like any net and carry
``power: true``. A power-typed pin that nothing else touches (KiCad types it
``power_in+no_connect``) is a single-pin net: it is ``floatingPins``, never a
power connection.

Rail passives
-------------
For each of the start part's rails, ``powerConnections[].passives`` lists the
two-pin parts directly on that rail whose other pin is on another of the start
part's own rails: a decoupling or bulk capacitor is a part with one pin on the
rail and the other on the part's ground (the rail/GND pair of the part). Each
such part is listed once, under the rail of the pair with fewer pins (the
supply, not the ground, which would list every one of them again). The index
carries no layout, so "near the part" is the same sheet first, then reference
order. A part with no ground pin of its own lists none.

Rails with no power pin anywhere on them (for example ``GND`` on a board of
passives and connectors only) are therefore walked as signal nets.

Nets with a single terminal (an unconnected pin) are not nets of the circuit:
they are listed apart as ``floatingPins`` and do not count against the net cap.

Output is bounded (see the ``MAX_*`` constants); anything cut sets
``truncated``. Counts in ``totals`` are those of the full neighbourhood, and
``boundaryPorts`` is computed from every net, not only the listed ones.

``ranked=True`` is for a presenter that fills a byte budget itself (the MCP
text): rows come in priority order, not cut by the row caps above but by one
bound that holds on any board, ``RANKED_POOL`` rows a list (a 6 kB answer cannot
hold more). The order is the start part's own nets (by its pin order), then its
direct neighbours' nets, then depth 2. A neighbour's *other* nets (those that do
not touch the start part) are ranked round-robin: every neighbour's best net
first, then every neighbour's second. A neighbour with at most
``NEIGHBOUR_NETS`` other nets lists them all (a divider resistor's far side is
the circuit); a hub with more lists only those that reach another part inside
(up to the same share), since the rest say nothing about this part. So an FPGA or
a connector next to a regulator adds nothing but the nets that tie it to the
regulator, and the regulator's own circuit comes first. Cut nets are still in
``totals``.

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
#: natural order. They bound the default (capped) answer; ``ranked`` uses the
#: ``RANKED_*`` bounds below.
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
#: Passives listed per rail, and sheet paths listed for the start part.
MAX_PASSIVES = 12
MAX_SHEETS = 8

#: ``ranked`` bounds. A text answer is at most 6 kB and its smallest row is about
#: ten bytes, so no list can use more than this many rows: the bound follows the
#: budget, not any board.
RANKED_POOL = 300
#: Pins listed per net (the start part's own pins first) and outside parts per port.
RANKED_PINS = 12
RANKED_OUTSIDE = 6
#: The most nets one neighbour contributes besides those it shares with the start
#: part (its fair share, whatever its size; see the module docstring).
NEIGHBOUR_NETS = 6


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


@dataclass
class _Row:
    """One net of the neighbourhood with the members the answer is built from."""

    net: _Net
    hop: int
    members: list[dict[str, Any]]
    inside: list[dict[str, Any]]
    outside: list[dict[str, Any]]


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
        self._pin_sheets: dict[str, dict[str, set[str]]] = {}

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

    def adopt(self, record: dict[str, Any]) -> None:
        """Make a part the index lists only as an assembly occurrence a known part."""

        folded = str(record.get("reference") or "").casefold()
        if not self._by_ref.get(folded):
            self._by_ref[folded] = [record]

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

    def is_rail(self, net: _Net, exclude_power_nets: bool) -> bool:
        """A power net that is walked past (``exclude_power_nets``) and listed as a power connection.

        A net with one terminal is an unconnected pin, whatever its pin type
        (KiCad types an unconnected power pin ``power_in+no_connect``): it is
        never a rail, so it lands in ``floatingPins``.
        """

        return exclude_power_nets and bool(self.power_pin_types(net)) and len(self.members(net)) > 1

    def pin_sheets(self, net_uid: str) -> dict[str, set[str]]:
        """``schematicPinUuid -> sheet paths`` over one net's per-sheet records."""

        found = self._pin_sheets.get(net_uid)
        if found is None:
            found = {}
            for ref in (self._records_by_uid.get(net_uid) or {}).get("schematicRefs") or []:
                if not ref.get("sheetPath"):
                    continue
                for pin_uuid in ref.get("pinUuids") or []:
                    found.setdefault(str(pin_uuid), set()).add(str(ref["sheetPath"]))
            self._pin_sheets[net_uid] = found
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


def _sheets(graph: _Graph, record: dict[str, Any], terminals: list[dict[str, Any]]) -> list[str]:
    """Every sheet instance path (names form) the part's symbol sits on.

    The index keeps one ``schematicRefs`` entry per component, so a multi-unit
    part (an FPGA drawn over five sheets) names one sheet there. The others come
    from the part's pins: a pin's UUID is listed under the sheet it is drawn on in
    its net's per-sheet records. A pin on a net that spans repeated sheet
    instances names every instance (its UUID is the file's, not the instance's),
    so only pins that resolve to exactly one sheet count. The index's own sheet
    comes first.
    """

    found: list[str] = []
    first = next(
        (str(ref["sheetInstancePath"]) for ref in record.get("schematicRefs") or [] if ref.get("sheetInstancePath")),
        None,
    )
    if first:
        found.append(first)
    more: set[str] = set()
    for terminal in terminals:
        pin_uuid, net_uid = terminal.get("schematicPinUuid"), terminal.get("netUid")
        if not pin_uuid or not net_uid:
            continue
        paths = graph.pin_sheets(str(net_uid)).get(str(pin_uuid), set())
        if len(paths) == 1:
            more |= paths
    return found + sorted(more - set(found), key=design_index.natural_key)


def _part_rails(graph: _Graph, key: str, reference: str) -> list[str]:
    """The power rails (net names) the part's pins tie to: a pull-up's far pin is on its supply.

    Any net with a ``power_in``/``power_out`` pin and more than one pin, whether the walk
    excludes power nets or not; the start part's own rails are listed in ``powerConnections``.
    """

    found: dict[str, str] = {}
    for terminal in graph.part_terminals(key, reference):
        net = graph.net_of(terminal)
        if net is not None and net.key not in found and graph.power_pin_types(net) and len(graph.members(net)) > 1:
            found[net.key] = net.name
    return sorted(found.values(), key=design_index.natural_key)


def _part(graph: _Graph, key: str, reference: str, distance: int, *, start: bool = False) -> dict[str, Any]:
    """A part row. ``id`` is set only when the reference is not unique in the revision:
    the footprint UUID (PCB), else the occurrence id (schematic), else the component id.
    A neighbour also lists its ``rails``."""

    record = graph.record(key)
    row: dict[str, Any] = {
        "reference": reference,
        "value": str(record.get("value") or ""),
        "footprint": str(record.get("footprint") or ""),
        "distance": distance,
        "id": _id(graph, key, reference),
        "sheet": None,
        "sheets": [],
        "rails": [] if start else _part_rails(graph, key, reference),
    }
    if start:
        sheets = _sheets(graph, record, graph.part_terminals(key, reference))
        row["sheet"] = sheets[0] if sheets else None
        row["sheets"] = sheets[:MAX_SHEETS]
    return row


@dataclass
class _Walk:
    """The parts and nets within ``depth`` hops of ``start``, in full."""

    graph: _Graph
    record: dict[str, Any]
    start: str
    depth: int
    #: Part keys with their hops from the start, and their references.
    distance: dict[str, int]
    names: dict[str, str]
    #: Every net of the neighbourhood with more than one pin, nearest first.
    table: dict[str, _Row]
    #: Nets with one pin: the net and that pin.
    single: list[tuple[_Net, dict[str, Any]]]
    #: The start part's rails, with its pins on each.
    power_connections: dict[str, tuple[_Net, list[dict[str, Any]]]]


def _walk(index: dict[str, Any], reference: str, depth: int, exclude_power_nets: bool) -> _Walk:
    """Walk outward from ``reference`` (``ReferenceNotFound`` if unknown)."""

    graph = _Graph(index)
    # The lookup ``get_component`` makes: ``REF[id]`` picks a component by id; a bare
    # reference goes through ``componentByReference`` (the later component wins when
    # it repeats), else the first case-insensitive match; a part only the assembly
    # names (no pin, off the board) is a part with nothing around it.
    record = design_index.find_component(graph.doc, reference)
    if record is None:
        raise ReferenceNotFound(reference)
    graph.adopt(record)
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
                if net is None or graph.is_rail(net, exclude_power_nets):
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
            if graph.is_rail(net, exclude_power_nets):
                if part == start:
                    power_connections.setdefault(net.key, (net, []))[1].append(terminal)
                continue
            if net.key not in net_hop:
                net_hop[net.key] = hops
                nets[net.key] = net

    table: dict[str, _Row] = {}
    single: list[tuple[_Net, dict[str, Any]]] = []
    for key in sorted(nets, key=lambda k: (net_hop[k], design_index.natural_key(nets[k].name), k)):
        net = nets[key]
        members = graph.members(net)
        if len(members) == 1:
            single.append((net, members[0]))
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
        table[key] = _Row(net, net_hop[key], members, inside, outside)
    return _Walk(graph, record, start, depth, distance, names, table, single, power_connections)


def connected_nets(
    index: dict[str, Any], reference: str, depth: int = 1, include_power_nets: bool = False
) -> dict[str, Any]:
    """The nets and parts of ``reference``'s neighbourhood by name, not cut to any row cap.

    The nets are those of ``neighborhood(ranked=True)`` in its priority order, its hub
    rule included: ``netsLeftOut`` counts the nets that rule leaves out. The start
    part's rails are never walked; ``include_power_nets`` adds them after the others,
    else they are only named.
    """

    walk = _walk(index, reference, depth, True)
    order, _cut = _rank_nets(walk.graph, walk.start, walk.distance, walk.table)
    parts = sorted(
        (key for key in walk.distance if key != walk.start),
        key=lambda key: (walk.distance[key], design_index.natural_key(walk.names[key]), key),
    )
    rails = sorted((net.name for net, _pins in walk.power_connections.values()), key=design_index.natural_key)
    return {
        "reference": walk.names[walk.start],
        "depth": walk.depth,
        "nets": [walk.table[key].net.name for key in order] + (rails if include_power_nets else []),
        "parts": [_label(walk.names[key], _id(walk.graph, key, walk.names[key])) for key in parts],
        "powerNets": rails,
        "netsLeftOut": len(walk.table) - len(order),
    }


def neighborhood(
    index: dict[str, Any],
    reference: str,
    depth: int = 1,
    exclude_power_nets: bool = True,
    ranked: bool = False,
) -> dict[str, Any]:
    """The neighbourhood of ``reference`` within ``depth`` hops (``ReferenceNotFound`` if unknown)."""

    walk = _walk(index, reference, depth, exclude_power_nets)
    graph, record, start, depth = walk.graph, walk.record, walk.start, walk.depth
    distance, names, table, power_connections = walk.distance, walk.names, walk.table, walk.power_connections
    start_ref = names[start]
    pin_cap = RANKED_PINS if ranked else MAX_PINS_PER_NET
    outside_cap = RANKED_OUTSIDE if ranked else MAX_OUTSIDE_PARTS
    floating: list[dict[str, Any]] = []
    for net, member in walk.single:
        pin = _pin(graph, member)
        floating.append(
            {
                "reference": pin["reference"],
                "id": pin["id"],
                "pin": pin["pin"],
                "net": net.name,
                "_part": graph.key_of(member),
            }
        )
    floating.sort(
        key=lambda f: (
            f["_part"] != start,
            distance[f["_part"]],
            design_index.natural_key(f["reference"]),
            design_index.natural_key(f["pin"]),
        )
    )
    listed_floating = floating
    if ranked:
        # A neighbour's unconnected pins are not the start part's: the start part's all,
        # then at most a fair share (``NEIGHBOUR_NETS``) of each neighbour's.
        taken: dict[str, int] = {}
        listed_floating = []
        for entry in floating:
            taken[entry["_part"]] = taken.get(entry["_part"], 0) + 1
            if entry["_part"] == start or taken[entry["_part"]] <= NEIGHBOUR_NETS:
                listed_floating.append(entry)
    floating = [{k: v for k, v in entry.items() if k != "_part"} for entry in floating]
    listed_floating = [{k: v for k, v in entry.items() if k != "_part"} for entry in listed_floating]

    truncated = False
    rows: dict[str, dict[str, Any]] = {}
    ports: dict[str, dict[str, Any]] = {}
    for key, row in table.items():
        rows[key] = {
            "name": row.net.name,
            "netClass": row.net.net_class,
            "distance": row.hop,
            "power": bool(graph.power_pin_types(row.net)),
            "boundary": bool(row.outside),
            "pinCount": len(row.inside),
            "pins": [_pin(graph, m) for m in row.inside[:pin_cap]],
        }
        truncated = truncated or len(row.inside) > pin_cap
        if row.outside:
            # One entry per component (``REF`` or ``REF[id]``), not per reference.
            owners = {graph.key_of(m): _label(_ref(m), _id(graph, graph.key_of(m), _ref(m))) for m in row.outside}
            outside_parts = sorted(owners.values(), key=lambda label: (design_index.natural_key(label), label))
            truncated = truncated or len(outside_parts) > outside_cap
            ports[key] = {
                "net": row.net.name,
                "distance": row.hop,
                "outsidePartCount": len(outside_parts),
                "outsidePinCount": len(row.outside),
                "outsideParts": outside_parts[:outside_cap],
            }

    part_keys = [k for k in distance if k != start]
    if ranked:
        order, hub_cut = _rank_nets(graph, start, distance, table)
        keys = order[:RANKED_POOL]
        shown_rows = [rows[k] for k in keys]
        shown_ports = [ports[k] for k in keys if k in ports]
        shared: dict[str, int] = {}
        for net_key in keys:
            if table[net_key].hop == 0:
                for part in {graph.key_of(m) for m in table[net_key].inside}:
                    shared[part] = shared.get(part, 0) + 1
        # Parts nearest first; a direct neighbour on more of the start part's nets first.
        part_keys.sort(
            key=lambda k: (distance[k], -shared.get(k, 0) if distance[k] == 1 else 0,
                           design_index.natural_key(names[k]), k)
        )
        part_rows = [_part(graph, k, names[k], distance[k]) for k in part_keys]
        truncated = truncated or hub_cut or len(order) > RANKED_POOL
        truncated = truncated or len(part_rows) > RANKED_POOL or len(listed_floating) < len(floating)
        part_rows = part_rows[:RANKED_POOL]
        floating_rows = listed_floating[:RANKED_POOL]
    else:
        ordered = sorted(
            rows, key=lambda k: (rows[k]["distance"], design_index.natural_key(rows[k]["name"]), k)
        )
        shown_rows = share_out([rows[k] for k in ordered])
        listed = {row["name"] for row in shown_rows}
        # Ports of boundary nets that are listed in ``nets`` first, then the rest nearest first,
        # so a ``boundary: true`` row has its port row whenever the port cap allows.
        shown_ports = sorted(
            (ports[k] for k in ordered if k in ports), key=lambda port: port["net"] not in listed
        )
        part_rows = [
            _part(graph, key, names[key], distance[key])
            for key in sorted(
                part_keys, key=lambda k: (distance[k], design_index.natural_key(names[k]), k)
            )
        ]
        floating_rows = floating
        truncated = (
            truncated
            or len(part_rows) > MAX_PARTS
            or len(shown_rows) < len(rows)
            or len(shown_ports) > MAX_PORTS
            or len(floating) > MAX_FLOATING
            or len(power_connections) > MAX_POWER_NETS
        )
        part_rows = part_rows[:MAX_PARTS]
        shown_ports = shown_ports[:MAX_PORTS]
        floating_rows = floating[:MAX_FLOATING]

    power_rows, passives_cut = _power_rows(graph, start, record, power_connections, ranked)
    truncated = truncated or passives_cut
    if not ranked:
        truncated = truncated or any(len(pins) > MAX_POWER_PINS for _net, pins in power_connections.values())
    return {
        "start": _part(graph, start, start_ref, 0, start=True),
        "depth": depth,
        "excludePowerNets": exclude_power_nets,
        "parts": part_rows,
        "nets": shown_rows,
        "boundaryPorts": shown_ports,
        "floatingPins": floating_rows,
        "powerConnections": power_rows if ranked else power_rows[:MAX_POWER_NETS],
        "totals": {
            "parts": len(distance) - 1,
            "nets": len(rows),
            "boundaryNets": len(ports),
            "floatingPins": len(floating),
            "powerNets": len(power_rows),
        },
        "truncated": truncated,
    }


def _rank_nets(
    graph: _Graph, start: str, distance: dict[str, int], table: dict[str, _Row]
) -> tuple[list[str], bool]:
    """Net keys in priority order, and whether the per-neighbour cap left any out.

    The start part's own nets come first, in the order of its pins. Every other
    net belongs to the parts nearest to it. Each such part ranks its nets (a net
    that reaches another part inside first, then the smaller net, then the name)
    and lists at most ``NEIGHBOUR_NETS`` of them; a net takes its best place among
    its parts. Place ``k`` of every part is listed before place ``k + 1`` of any,
    the smaller part first, so a hub never crowds out a small part's one net.
    """

    own = [k for k, row in table.items() if row.hop == 0]

    def first_pin(key: str) -> tuple[Any, ...]:
        pins = [m for m in table[key].inside if graph.key_of(m) == start]
        return design_index.natural_key(str(pins[0].get("pin") or "")) if pins else ()

    own.sort(key=lambda k: (first_pin(k), design_index.natural_key(table[k].net.name), k))
    inside_parts = {k: len({graph.key_of(m) for m in row.inside}) for k, row in table.items()}
    by_part: dict[str, list[str]] = {}
    for key, row in table.items():
        if row.hop == 0:
            continue
        for member in row.inside:
            part = graph.key_of(member)
            if distance[part] == row.hop and key not in by_part.setdefault(part, []):
                by_part[part].append(key)
    place: dict[str, tuple[Any, ...]] = {}
    for part, keys in by_part.items():
        size = len(graph.part_terminals(part, _ref_of(table, graph, keys[0], part)))
        keys.sort(
            key=lambda k: (
                -inside_parts[k],
                len(table[k].members),
                design_index.natural_key(table[k].net.name),
                k,
            )
        )
        if len(keys) > NEIGHBOUR_NETS:
            # A hub (more other nets than a fair share): only the nets that reach another
            # part inside, which tie it into this circuit; its other nets say nothing about it.
            keys = [key for key in keys if inside_parts[key] >= 2]
        for k, key in enumerate(keys[:NEIGHBOUR_NETS]):
            candidate = (table[key].hop, k, size, design_index.natural_key(table[key].net.name), key)
            if key not in place or candidate < place[key]:
                place[key] = candidate
    others = sorted(place, key=lambda key: place[key])
    return own + others, len(own) + len(others) < len(table)


def _ref_of(table: dict[str, _Row], graph: _Graph, key: str, part: str) -> str:
    """The reference of ``part`` as it appears among net ``key``'s members."""

    return next(_ref(m) for m in table[key].inside if graph.key_of(m) == part)


def _power_rows(
    graph: _Graph,
    start: str,
    record: dict[str, Any],
    connections: dict[str, tuple[_Net, list[dict[str, Any]]]],
    ranked: bool,
) -> tuple[list[dict[str, Any]], bool]:
    """The start part's rails with its pins and the passives on each, and whether any list was cut."""

    rails = sorted(connections.values(), key=lambda item: design_index.natural_key(item[0].name))
    passives = _rail_passives(graph, start, record, [net for net, _pins in rails])
    cut = False
    rows = []
    for net, pins in rails:
        ordered = sorted(pins, key=lambda t: design_index.natural_key(str(t.get("pin") or "")))
        listed = passives.get(net.key, [])
        pin_cap = RANKED_POOL if ranked else MAX_POWER_PINS
        cut = cut or len(listed) > MAX_PASSIVES
        rows.append(
            {
                "net": net.name,
                "netClass": net.net_class,
                "pinTypes": list(graph.power_pin_types(net)),
                "pinCount": len(ordered),
                "pins": [_pin(graph, t) for t in ordered[:pin_cap]],
                "passiveCount": len(listed),
                "passives": [
                    {"reference": ref, "id": part_id, "value": value}
                    for ref, part_id, value in listed[:MAX_PASSIVES]
                ],
            }
        )
    return rows, cut


def _rail_passives(
    graph: _Graph, start: str, record: dict[str, Any], rails: list[_Net]
) -> dict[str, list[tuple[str, str | None, str]]]:
    """``rail key -> (reference, id, value)`` of the two-pin parts on the rail/ground pair.

    The established decoupling rule, on the index's connectivity alone: a
    capacitor decouples a part when one of its two pins is on one of the part's
    own rails and the other is on another of them (its supply and its ground).
    The part is listed under the rail of the pair with fewer pins, and never
    under the larger one, so ground does not repeat every capacitor. Same-sheet
    parts come first, then reference order (no layout is indexed).
    """

    if len(rails) < 2:
        return {}
    keys = {net.key for net in rails}
    size = {net.key: len(graph.members(net)) for net in rails}
    rank = {net.key: (size[net.key], net.name) for net in rails}
    start_sheets = set(_sheets(graph, record, graph.part_terminals(start, str(record.get("reference") or ""))))
    found: dict[str, dict[str, tuple[Any, ...]]] = {}
    for net in rails:
        if all(rank[net.key] >= rank[other.key] for other in rails if other is not net):
            continue  # the largest rail (ground) never takes a part: skip walking its members
        for member in graph.members(net):
            part = graph.key_of(member)
            if part == start or not _ref(member):
                continue
            terminals = graph.part_terminals(part, _ref(member))
            if len(terminals) != 2:
                continue
            other = next((t for t in terminals if t.get("pin") != member.get("pin")), None)
            partner = graph.net_of(other) if other is not None else None
            if partner is None or partner.key == net.key or partner.key not in keys:
                continue
            # Fewer pins wins the pair; equal sizes go to the earlier name.
            if rank[net.key] >= rank[partner.key]:
                continue
            part_record = graph.record(part)
            sheet = next(
                (ref.get("sheetInstancePath") for ref in part_record.get("schematicRefs") or []), None
            )
            found.setdefault(net.key, {})[part] = (
                (sheet not in start_sheets, design_index.natural_key(_ref(member)), part),
                (_ref(member), _id(graph, part, _ref(member)), str(part_record.get("value") or "")),
            )
    return {key: [row for _sort, row in sorted(parts.values())] for key, parts in found.items()}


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
