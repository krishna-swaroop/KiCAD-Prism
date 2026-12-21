"""The MCP rendering of a neighbourhood: one compact text block, no JSON.

Follows the MCP result conventions (audit-reports/mcp-token-diet-2026-12-21):
scalars as ``key: value``, sections with a ``shown/total`` line, a header row and
``|``-separated rows, pins as ``REF.PIN``, `` +N`` on a cut cell, and one ``more:``
line only when something was cut.

The REST route and the SDK keep the full object; only ``get_neighborhood`` over
MCP uses this. The renderer fills ``BUDGET`` bytes by priority instead of cutting
every section to a fixed row count: rows are added in order of importance until
the next one would not fit, and every ``shown/total`` counts the rows printed.
The order, for a hood built with ``ranked=True``:

1. the start part's rails (``power``): each rail, the start part's pins on it,
   and the two-pin parts on the part's own rail/ground pair (its decoupling);
2. the start part's own nets (``nets``, in the order of its pins) and its own
   unconnected pins (``floating``);
3. its direct neighbours (``parts``, a neighbour on more of the part's nets
   first), then the neighbours' other nets, a fair share per neighbour;
4. depth 2, then the neighbours' unconnected pins.

A net row ends with ``out``, the parts outside the neighbourhood on the net
(empty: every member is inside), so a boundary net is named once. Net names are
printed as KiCad's netlist spells them (``{slash}`` is ``/``); when a design also has
a real ``a/b`` net beside ``a{slash}b``, both print the index spelling, so each name
round-trips through ``get_net``.

A neighbour's ``rails`` cell names the power nets its pins tie to (a pull-up's far pin
is on its supply), so one call answers which rail a divider or enable resistor is on.

A part whose reference is shared prints as ``REF[id]`` in pin and outside cells
and has an ``id`` column in ``parts`` (the id ``get_component`` accepts).
"""

from __future__ import annotations

import json
from typing import Any

from app.services.design_query import index as design_index

#: Bytes of text, including the untrusted-data prefix line the caller adds.
BUDGET = 6000
#: What the data-prefix line the transport adds costs, so the cap holds for the final text.
_PREFIX_BYTES = 80
_MORE = "more: get_neighborhood(reference=...) / get_net(net=...) / get_component(reference=...)"

#: Cell bounds, as ``(pins of other parts beside the start part's own on a net row, the
#: start part's pins on a rail, passives on a rail, outside parts on a net row, rails on a
#: part row)``. The
#: start part's own pins on a net are never cut. ``render`` tries the levels in order
#: and keeps the first whose full text fits the budget, so a small neighbourhood is
#: printed whole and a large one falls back to the tight bounds, which leave room for
#: more rows. The generous bounds equal the caps of the ranked data (``neighborhood``).
_CAPS = (
    (12, 40, 12, 6, 4),
    (8, 12, 6, 4, 3),
    (6, 6, 4, 4, 3),
)
SHEETS = 4
OWN_FLOATING_FIRST = 48


def _cell(value: Any) -> str:
    text = str(value)
    return json.dumps(text, ensure_ascii=False) if ("|" in text or "\n" in text) else text


def _item(value: Any) -> str:
    """A list item: quoted when it holds a separator of its own."""

    text = str(value)
    return json.dumps(text, ensure_ascii=False) if ("|" in text or "\n" in text or "," in text) else text


def _cut(items: list[str], shown: int, total: int) -> tuple[str, bool]:
    """``a,b,c +N``: the first ``shown`` items and how many more the full list has; and whether any is cut."""

    text = ",".join(_item(item) for item in items[:shown])
    more = total - min(shown, len(items))
    if more <= 0:
        return text, False
    return (f"{text} +{more}" if text else f"+{more}"), True


def _label(reference: Any, part_id: Any) -> str:
    """``REF``, or ``REF[id]`` for a reference more than one part carries."""

    return f"{reference}[{part_id}]" if part_id else str(reference)


def _pin(row: dict[str, Any]) -> str:
    return f"{_label(row['reference'], row.get('id'))}.{row['pin']}"


def _name(name: Any, collisions: frozenset[str] = frozenset()) -> str:
    """A net name the way KiCad's netlist spells it, or as the index spells it when another net prints the same."""

    return design_index.printed_net_name(str(name), collisions)


def _row(cells: list[str]) -> str:
    """A table row; trailing empty cells are dropped."""

    return "|".join(cells).rstrip("|")


def _is_start(pin: dict[str, Any], start: dict[str, Any]) -> bool:
    return pin["reference"] == start["reference"] and pin.get("id") == start.get("id")


def _plan(hood: dict[str, Any]) -> list[tuple[str, int]]:
    """Every row that can be printed, as ``(section, index)``, most important first.

    Each section's rows are a prefix of its list (the hood is already in priority
    order), so printing the first ``n`` items prints a prefix of every section.
    """

    start = hood["start"]
    nets = hood["nets"]
    floating = hood["floatingPins"]
    own_floating = [i for i, pin in enumerate(floating) if _is_start(pin, start)]
    plan: list[tuple[str, int]] = [("power", i) for i in range(len(hood["powerConnections"]))]
    # The start part's unconnected pins are a few bytes each and answer a question no
    # other section can, so up to ``OWN_FLOATING_FIRST`` of them come before its net
    # rows (a big FPGA's net rows would otherwise use the whole budget); the rest after.
    plan += [("floating", i) for i in own_floating[:OWN_FLOATING_FIRST]]
    plan += [("nets", i) for i, net in enumerate(nets) if net["distance"] == 0]
    plan += [("floating", i) for i in own_floating[OWN_FLOATING_FIRST:]]
    parts = hood["parts"]
    for distance in sorted({part["distance"] for part in parts} | {net["distance"] for net in nets} - {0}):
        plan += [("parts", i) for i, part in enumerate(parts) if part["distance"] == distance]
        plan += [("nets", i) for i, net in enumerate(nets) if net["distance"] == distance]
    plan += [("floating", i) for i in range(len(floating)) if i not in set(own_floating)]
    return plan


def _counts(plan: list[tuple[str, int]], n: int) -> dict[str, int]:
    counts = {"power": 0, "nets": 0, "parts": 0, "floating": 0}
    for section, _index in plan[:n]:
        counts[section] += 1
    return counts


def _render(
    hood: dict[str, Any], commit: str | None, counts: dict[str, int], caps: tuple[int, int, int, int, int], collisions: frozenset[str]
) -> str:
    """The text with ``counts[section]`` rows of each section. Every ``shown/total`` counts the rows printed."""

    other_pins, rail_pins, rail_passives, outside_parts, part_rails = caps
    totals = hood["totals"]
    cut = False
    lines: list[str] = []
    start = hood["start"]
    lines.append(f"start: {_cell(_label(start['reference'], start.get('id')))}" + (f" {_cell(start['value'])}" if start["value"] else ""))
    if start["footprint"]:
        lines.append(f"footprint: {_cell(start['footprint'])}")
    sheets = start.get("sheets") or ([start["sheet"]] if start.get("sheet") else [])
    if sheets:
        text, was_cut = _cut(sheets, SHEETS, len(sheets))
        lines.append(f"sheet: {text}")
        cut = cut or was_cut
    if hood["depth"] != 1:
        lines.append(f"depth: {hood['depth']}")
    if not hood["excludePowerNets"]:
        lines.append("power_nets: walked")
    if commit:
        lines.append(f"rev: {commit}")

    # Rails: the start part's pins and the passives on the rail.
    rails = hood["powerConnections"][: counts["power"]]
    with_passives = any(rail.get("passiveCount") for rail in rails)
    rail_rows = []
    for rail in rails:
        pins, pins_cut = _cut([_pin(pin) for pin in rail["pins"]], rail_pins, rail["pinCount"])
        cells = [_cell(_name(rail["net"], collisions)), pins]
        cut = cut or pins_cut
        if with_passives:
            listed = [f"{_label(p['reference'], p.get('id'))} {p['value']}".strip() for p in rail.get("passives") or []]
            passives, passives_cut = _cut(listed, rail_passives, rail.get("passiveCount") or 0)
            cells.append(passives)
            cut = cut or passives_cut
        rail_rows.append(_row(cells))
    lines += _section("power", len(rails), totals["powerNets"], "rail|pins" + ("|passives" if with_passives else ""), rail_rows)
    cut = cut or len(rails) < totals["powerNets"]

    # Nets: the start part's own pins first in each cell, then the others; ``out`` names the
    # parts outside the neighbourhood on the net.
    nets = hood["nets"][: counts["nets"]]
    ports = {_name(port["net"], collisions): port for port in hood["boundaryPorts"]}
    walked = any(net["power"] for net in nets)
    with_out = any(net["boundary"] for net in nets)
    net_rows = []
    for net in nets:
        listed = [_pin(pin) for pin in net["pins"]]
        own = sum(1 for pin in net["pins"] if _is_start(pin, start))
        cells = [_cell(_name(net["name"], collisions)), str(net["distance"])]
        if walked:
            cells.append("1" if net["power"] else "0")
        pins, pins_cut = _cut(listed, own + other_pins, net["pinCount"])
        cells.append(pins)
        cut = cut or pins_cut
        if with_out:
            port = ports.get(_name(net["name"], collisions))
            if port is not None:
                out, out_cut = _cut(port["outsideParts"], outside_parts, port["outsidePartCount"])
                cells.append(out)
                cut = cut or out_cut
            elif net["boundary"]:
                cells.append("*")  # reaches outside; the hood carries no port row for it
        net_rows.append(_row(cells))
    header = "name|d|" + ("p|" if walked else "") + "pins" + ("|out" if with_out else "")
    lines += _section("nets", len(nets), totals["nets"], header, net_rows)
    cut = cut or len(nets) < totals["nets"]

    parts = hood["parts"][: counts["parts"]]
    ids = any(p.get("id") for p in parts)
    with_rails = any(p.get("rails") for p in parts)
    part_rows = []
    for p in parts:
        cells = [_cell(p["reference"]), _cell(p["value"]), str(p["distance"])]
        if ids:
            cells.append(_cell(p.get("id") or ""))
        if with_rails:  # the power nets the part's pins tie to (a pull-up's far pin)
            listed = [_name(rail, collisions) for rail in p.get("rails") or []]
            text, rails_cut = _cut(listed, part_rails, len(listed))
            cells.append(text)
            cut = cut or rails_cut
        part_rows.append(_row(cells))
    header = "ref|value|d" + ("|id" if ids else "") + ("|rails" if with_rails else "")
    lines += _section("parts", len(parts), totals["parts"], header, part_rows)
    cut = cut or len(parts) < totals["parts"]

    floating = hood["floatingPins"][: counts["floating"]]
    lines += _section(
        "floating", len(floating), totals["floatingPins"], "pins",
        [",".join(_cell(_pin(pin)) for pin in floating)] if floating else [],
    )
    cut = cut or len(floating) < totals["floatingPins"]

    if cut:
        lines.append(_MORE)
    return "\n".join(lines)


def _section(title: str, shown: int, total: int, header: str, rows: list[str]) -> list[str]:
    """``title shown/total`` and, when rows are printed, the header row and the rows."""

    if total <= 0 and shown <= 0:
        return []
    lines = [f"{title} {shown}/{total}"]
    if rows:
        lines.append(header)
        lines.extend(rows)
    return lines


def render(
    hood: dict[str, Any], commit: str | None = None, budget: int = BUDGET, collisions: frozenset[str] = frozenset()
) -> str:
    """The neighbourhood as compact text of at most ``budget`` bytes (prefix line included).

    Prints the longest prefix of the priority order that fits. Size grows with the
    prefix (a row never makes the text shorter), so the longest is found by bisection.
    """

    plan = _plan(hood)

    def text_of(n: int, caps: tuple[int, int, int, int, int]) -> str:
        return _render(hood, commit, _counts(plan, n), caps, collisions)

    def fits(text: str) -> bool:
        return len(text.encode("utf-8")) + _PREFIX_BYTES <= budget

    for caps in _CAPS:
        everything = text_of(len(plan), caps)
        if fits(everything):
            return everything  # nothing cut: no ``more:`` line, which the shorter prefixes carry
    caps = _CAPS[-1]
    low, high = 0, len(plan) - 1
    best = text_of(0, caps)
    if fits(best):
        while low < high:
            middle = (low + high + 1) // 2
            if fits(text_of(middle, caps)):
                low = middle
            else:
                high = middle - 1
        return text_of(low, caps)
    # Only a start part or sheet name of absurd length gets here: whole lines, ``more:`` last.
    room = budget - _PREFIX_BYTES - len(_MORE) - 1
    kept: list[str] = []
    used = 0
    for line in best.splitlines():
        if line == _MORE:
            continue
        size = len(line.encode("utf-8")) + 1
        if used + size > room:
            break
        kept.append(line)
        used += size
    return "\n".join([*kept, _MORE])
