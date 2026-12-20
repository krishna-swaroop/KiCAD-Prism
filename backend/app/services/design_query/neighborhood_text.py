"""The MCP rendering of a neighbourhood: one compact text block, no JSON.

Follows the MCP result conventions (audit-reports/mcp-token-diet-2026-12-21):
scalars as ``key: value``, sections with a ``shown/total`` line, a header row and
``|``-separated rows, pins as ``REF.PIN``, booleans as ``1``/``0``, `` +N`` on a
cut cell, and one ``more:`` line only when something was cut.

The REST route and the SDK keep the full object; only ``get_neighborhood`` over
MCP uses this. ``BUDGET`` is a byte cap on the whole text: when the answer is
larger the renderer steps down a fixed ladder: fewer pins per net, parts,
floating pins and outside parts first, then fewer nets, then no nets, with
boundary rows kept longest. The start part's pins come first in every cell and
the net split across distances survives each net step. Every ``shown/total``
counts the rows actually printed, so a cut section says how much is missing.
A part whose reference is shared prints as ``REF[id]`` in pin and outside cells
and has an ``id`` column in ``parts`` (the id ``get_component`` accepts).
"""

from __future__ import annotations

import json
from typing import Any

from app.services.design_query.neighborhood import share_out

#: Bytes of text, including the untrusted-data prefix line the caller adds.
BUDGET = 6000

#: One step of the ladder: the most each part of the answer may print. The renderer
#: tries the steps in order until the text fits ``BUDGET``; later steps print less.
_Step = tuple[int, int, int, int, int, int, int]
_LADDER: tuple[_Step, ...] = (
    # pins/net, parts, floating, outside parts/port, nets, ports, power nets
    (5, 40, 24, 6, 24, 16, 8),
    (3, 30, 16, 4, 24, 16, 8),
    (2, 20, 10, 3, 24, 16, 8),
    (1, 12, 6, 2, 24, 16, 8),
    (1, 6, 3, 1, 24, 16, 8),
    (0, 0, 0, 0, 24, 16, 8),
    (0, 0, 0, 0, 16, 12, 6),
    (0, 0, 0, 0, 10, 8, 4),
    (0, 0, 0, 0, 6, 6, 2),
    (0, 0, 0, 0, 0, 4, 0),  # nets go before boundary does
    (0, 0, 0, 0, 0, 0, 0),
)
_MORE = "more: get_net(name) / get_component(ref)"
#: What the data-prefix line the transport adds costs, so the cap holds for the final text.
_PREFIX_BYTES = 80


def _cell(value: Any) -> str:
    text = str(value)
    return json.dumps(text, ensure_ascii=False) if ("|" in text or "\n" in text) else text


def _cut(items: list[str], shown: int, total: int) -> str:
    """``a,b,c +N``: the first ``shown`` items and how many more the full list has (``+N`` when none show)."""

    text = ",".join(_cell(item) for item in items[:shown])
    more = total - min(shown, len(items))
    if more <= 0:
        return text
    return f"{text} +{more}" if text else f"+{more}"


def _label(reference: Any, part_id: Any) -> str:
    """``REF``, or ``REF[id]`` for a reference more than one part carries."""

    return f"{reference}[{part_id}]" if part_id else str(reference)


def _pin(row: dict[str, Any]) -> str:
    return f"{_label(row['reference'], row.get('id'))}.{row['pin']}"


def _section(title: str, shown: int, total: int, header: str, rows: list[str]) -> list[str]:
    """``title shown/total`` and, when rows are printed, the header row and the rows."""

    if total <= 0 and shown <= 0:
        return []
    lines = [f"{title} {shown}/{total}"]
    if rows:
        lines.append(header)
        lines.extend(rows)
    return lines


def _render(hood: dict[str, Any], commit: str | None, step: _Step) -> str:
    """The text for one ladder step. Every ``shown/total`` counts the rows actually printed."""

    pins_per_net, max_parts, max_floating, max_outside, max_nets, max_ports, max_power = step
    totals = hood["totals"]
    cut = bool(hood["truncated"])
    lines: list[str] = []
    start = hood["start"]
    lines.append(f"start: {_cell(_label(start['reference'], start.get('id')))}" + (f" {_cell(start['value'])}" if start["value"] else ""))
    if start["footprint"]:
        lines.append(f"footprint: {_cell(start['footprint'])}")
    if start.get("sheet"):
        lines.append(f"sheet: {_cell(start['sheet'])}")
    if hood["depth"] != 1:
        lines.append(f"depth: {hood['depth']}")
    if not hood["excludePowerNets"]:
        lines.append("power_nets: walked")
    if commit:
        lines.append(f"rev: {commit}")

    parts = hood["parts"][:max_parts]
    ids = any(p.get("id") for p in parts)
    part_rows = [
        f"{_cell(p['reference'])}|{_cell(p['value'])}|{p['distance']}" + (f"|{_cell(p.get('id') or '')}" if ids else "")
        for p in parts
    ]
    lines += _section("parts", len(parts), totals["parts"], "ref|value|d" + ("|id" if ids else ""), part_rows)
    cut = cut or len(parts) < totals["parts"]

    nets = hood["nets"] if max_nets >= len(hood["nets"]) else share_out(hood["nets"], max_nets)
    walked = any(net["power"] for net in nets)
    net_rows = []
    for net in nets:
        pins = [_pin(pin) for pin in net["pins"]]
        cells = [_cell(net["name"]), str(net["distance"]), "1" if net["boundary"] else "0"]
        if walked:
            cells.append("1" if net["power"] else "0")
        cells.append(_cut(pins, pins_per_net, net["pinCount"]))
        net_rows.append("|".join(cells))
        cut = cut or net["pinCount"] > min(pins_per_net, len(pins))
    lines += _section("nets", len(nets), totals["nets"], "name|d|b|" + ("p|" if walked else "") + "pins", net_rows)
    cut = cut or len(nets) < totals["nets"]

    ports = hood["boundaryPorts"][:max_ports]
    port_rows = []
    for port in ports:
        port_rows.append(f"{_cell(port['net'])}|{_cut(port['outsideParts'], max_outside, port['outsidePartCount'])}")
        cut = cut or port["outsidePartCount"] > min(max_outside, len(port["outsideParts"]))
    lines += _section("boundary", len(ports), totals["boundaryNets"], "net|outside", port_rows)
    cut = cut or len(ports) < totals["boundaryNets"]

    power = hood["powerConnections"][:max_power]
    power_rows = []
    for row in power:
        shown = max(1, pins_per_net)
        pins = [_pin(pin) for pin in row["pins"]]
        power_rows.append(f"{_cell(row['net'])}|{_cut(pins, shown, row['pinCount'])}")
        cut = cut or row["pinCount"] > min(shown, len(pins))
    lines += _section("power", len(power), totals["powerNets"], "net|pins", power_rows)
    cut = cut or len(power) < totals["powerNets"]

    floating = hood["floatingPins"][:max_floating]
    lines += _section(
        "floating", len(floating), totals["floatingPins"], "pins",
        [",".join(_cell(_pin(pin)) for pin in floating)] if floating else [],
    )
    cut = cut or len(floating) < totals["floatingPins"]

    if cut:
        lines.append(_MORE)
    return "\n".join(lines)


def render(hood: dict[str, Any], commit: str | None = None, budget: int = BUDGET) -> str:
    """The neighbourhood as compact text of at most ``budget`` bytes (prefix line included)."""

    text = ""
    for step in _LADDER:
        text = _render(hood, commit, step)
        if len(text.encode("utf-8")) + _PREFIX_BYTES <= budget:
            return text
    # Only a start part or sheet name of absurd length gets here: whole lines, ``more:`` last.
    room = budget - _PREFIX_BYTES - len(_MORE) - 1
    kept: list[str] = []
    used = 0
    for line in text.splitlines():
        if line == _MORE:
            continue
        size = len(line.encode("utf-8")) + 1
        if used + size > room:
            break
        kept.append(line)
        used += size
    return "\n".join([*kept, _MORE])
