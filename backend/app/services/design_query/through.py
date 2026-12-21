"""Trace a net through its series passives (``get_net`` with ``follow_passives``).

A signal often leaves an IC through a resistor, a ferrite bead, an inductor or a
jumper before it reaches the next part, and the net the IC pin sits on is then
only half the answer: ``get_net(MCU_TX)`` lists the MCU and a 33R, not the
connector the 33R feeds. ``trace`` follows the net across those two-pin parts
for up to two hops and says where each path ends.

Rules, all data-driven (``projections/semantic-index.json`` only):

* A *series passive* is a part with exactly two distinct pins whose reference
  prefix is ``R``, ``L``, ``FB``, ``F`` (fuse), ``JP`` or ``SJ`` (a ``0R`` is an
  ``R``). A capacitor is a shunt, not a path: it is never followed or listed as
  an endpoint, and a diode or LED is an endpoint like any other part.
* A path ends at a *rail* (the net has a ``power_in`` or ``power_out`` pin, or
  its name is a ground such as ``GND``, ``AGND`` or ``VSS``), at a part that is
  not a series passive (an IC, a connector, a test point), or at ``depth``.
* Starting on a rail traces nothing: a rail touches every part on the board.

The default ``get_net`` answer never calls this module, so it is unchanged.
"""

from __future__ import annotations

import re
from typing import Any

from app.services.design_query import index as design_index
from app.services.design_query.neighborhood import POWER_PIN_TYPES

#: Reference prefixes of the two-pin parts a signal passes through.
SERIES_PREFIXES = frozenset({"R", "L", "FB", "F", "JP", "SJ"})
#: The most hops followed.
MAX_DEPTH = 2
#: Paths listed, and the endpoint pins listed on one path.
MAX_ROWS = 24
MAX_PINS = 8

_PREFIX = re.compile(r"^([A-Za-z]+)")
_GROUND = re.compile(r"(^|[/_.\-])(?:[ADPS]?GND|VSS|EARTH)[A-Z0-9_]*$", re.IGNORECASE)


def _prefix(reference: str) -> str:
    found = _PREFIX.match(reference)
    return found.group(1).upper() if found else ""


class _Tracer:
    def __init__(self, index: dict[str, Any]) -> None:
        self.doc = design_index.indexed(index)
        self._members: dict[str, list[dict[str, Any]]] = {}
        self._parts: dict[str, list[dict[str, Any]]] = {}
        self._rail: dict[str, bool] = {}

    @staticmethod
    def key(record: dict[str, Any]) -> str:
        uid = record.get("netUid")
        return f"uid:{uid}" if uid else f"name:{record.get('name')}"

    def members(self, record: dict[str, Any]) -> list[dict[str, Any]]:
        key = self.key(record)
        found = self._members.get(key)
        if found is None:
            found = design_index.terminals_of_net(self.doc, record, by_component=True)
            self._members[key] = found
        return found

    def record_of(self, terminal: dict[str, Any]) -> dict[str, Any] | None:
        name = terminal.get("netName") or terminal.get("schematicNetName")
        found = design_index.net_record(self.doc, str(name)) if name else None
        if found is not None:
            return found
        if terminal.get("netUid") or name:
            return {"netUid": terminal.get("netUid"), "name": name}
        return None

    def is_rail(self, record: dict[str, Any]) -> bool:
        key = self.key(record)
        found = self._rail.get(key)
        if found is None:
            members = self.members(record)
            powered = len(members) > 1 and any(str(m.get("pinType")) in POWER_PIN_TYPES for m in members)
            found = powered or bool(_GROUND.search(design_index.unescape_net_name(str(record.get("name") or ""))))
            self._rail[key] = found
        return found

    def part(self, terminal: dict[str, Any]) -> list[dict[str, Any]]:
        """The part's terminals, one per pin number."""

        uid = str(terminal.get("componentUid") or "")
        reference = str(terminal.get("reference") or "")
        key = uid or f"ref:{reference.casefold()}"
        found = self._parts.get(key)
        if found is None:
            shared = sum(1 for c in self.doc.get("components") or [] if str(c.get("reference") or "") == reference) > 1
            raw = design_index.terminals_of_component(self.doc, uid or None, reference, match_reference=not shared)
            found = list({str(t.get("pin") or ""): t for t in raw}.values())
            self._parts[key] = found
        return found

    def series(self, terminal: dict[str, Any]) -> list[dict[str, Any]] | None:
        """The two pins of a series passive, or ``None`` when the part is not one."""

        if _prefix(str(terminal.get("reference") or "")) not in SERIES_PREFIXES:
            return None
        pins = self.part(terminal)
        return pins if len(pins) == 2 else None

    def shunt(self, terminal: dict[str, Any]) -> bool:
        return _prefix(str(terminal.get("reference") or "")) == "C" and len(self.part(terminal)) == 2

    def value(self, terminal: dict[str, Any]) -> str:
        document = self.doc
        return design_index._terminal_value((document._value_by_uid, document._value_by_ref), terminal)


def _pin_row(tracer: _Tracer, terminal: dict[str, Any]) -> dict[str, Any]:
    return {
        "reference": str(terminal.get("reference") or ""),
        "pin": str(terminal.get("pin") or ""),
        "pinName": str(terminal.get("pinName") or ""),
        "pinType": terminal.get("pinType") or None,
        "value": tracer.value(terminal),
    }


def trace(
    index: dict[str, Any], net_record: dict[str, Any], depth: int = MAX_DEPTH, limit: int | None = MAX_ROWS
) -> list[dict[str, Any]]:
    """The paths from ``net_record`` through series passives, nearest first.

    Each path is ``{via, net, power, stop, pinCount, pins}``: ``via`` the passives
    crossed (``reference`` and ``value``), ``net`` where the path lands, ``power``
    whether it is a rail, ``stop`` why it ends (``power``, ``ic``, ``depth`` or ``end``)
    and ``pins`` the non-passive pins on that net (at most ``MAX_PINS``; ``pinCount``
    counts them all). A net reached twice is listed once, by its shortest path.
    At most ``limit`` paths; ``None`` returns them all.
    """

    depth = max(0, min(int(depth), MAX_DEPTH))
    tracer = _Tracer(index)
    if depth == 0 or tracer.is_rail(net_record):
        return []
    rows: list[dict[str, Any]] = []
    seen = {tracer.key(net_record)}
    frontier: list[tuple[dict[str, Any], list[dict[str, Any]], set[str]]] = [(net_record, [], set())]
    for hop in range(1, depth + 1):
        following: list[tuple[dict[str, Any], list[dict[str, Any]], set[str]]] = []
        for record, via, crossed in frontier:
            done: set[str] = set()
            for terminal in tracer.members(record):
                pins = tracer.series(terminal)
                part = str(terminal.get("componentUid") or terminal.get("reference") or "")
                if pins is None or part in crossed or part in done:
                    continue
                done.add(part)
                own = str(terminal.get("pin") or "")
                far = next((t for t in pins if str(t.get("pin") or "") != own), None)
                far_record = tracer.record_of(far) if far is not None else None
                if far_record is None or tracer.key(far_record) in seen:
                    continue
                seen.add(tracer.key(far_record))
                path = [*via, {"reference": str(terminal.get("reference") or ""), "value": tracer.value(terminal)}]
                rail = tracer.is_rail(far_record)
                far_members = tracer.members(far_record)
                owned = {part, *crossed}
                endpoints = [
                    t for t in far_members
                    if str(t.get("componentUid") or t.get("reference") or "") not in owned
                    and tracer.series(t) is None
                    and not tracer.shunt(t)
                ]
                onward = [
                    t for t in far_members
                    if str(t.get("componentUid") or t.get("reference") or "") not in owned and tracer.series(t) is not None
                ]
                if rail:
                    stop = "power"
                elif endpoints:
                    stop = "ic"
                elif onward and hop >= depth:
                    stop = "depth"
                else:
                    stop = "end"
                rows.append(
                    {
                        "via": path,
                        "net": str(far_record.get("name") or ""),
                        "power": rail,
                        "stop": stop,
                        "pinCount": 0 if rail else len(endpoints),
                        "pins": [] if rail else [
                            _pin_row(tracer, t)
                            for t in sorted(
                                endpoints,
                                key=lambda t: (
                                    design_index.natural_key(str(t.get("reference") or "")),
                                    design_index.natural_key(str(t.get("pin") or "")),
                                ),
                            )[:MAX_PINS]
                        ],
                    }
                )
                if not rail and hop < depth:
                    following.append((far_record, path, {*crossed, part}))
                if limit is not None and len(rows) >= limit:
                    return rows
        frontier = following
    return rows


def connected_nets(index: dict[str, Any], net_record: dict[str, Any], include_power_nets: bool = False) -> dict[str, Any]:
    """The net and every net its series passives reach (``trace``, not cut), with the parts on them.

    A rail a path ends on is named in ``powerNets`` and, with ``include_power_nets``,
    is one of ``nets``; its parts are not listed.
    """

    tracer = _Tracer(index)
    paths = trace(index, net_record, limit=None)
    name = str(net_record.get("name") or "")
    rails = [path["net"] for path in paths if path["power"]]
    signals = [name, *(path["net"] for path in paths if not path["power"])]
    parts: set[str] = set()
    if not tracer.is_rail(net_record):
        for signal in signals:
            record = design_index.net_record(tracer.doc, signal) or {"name": signal}
            parts.update(str(t.get("reference") or "") for t in tracer.members(record))
    return {
        "net": name,
        "nets": signals + (rails if include_power_nets else []),
        "parts": sorted(parts - {""}, key=design_index.natural_key),
        "powerNets": rails,
        "netsLeftOut": 0,
    }
