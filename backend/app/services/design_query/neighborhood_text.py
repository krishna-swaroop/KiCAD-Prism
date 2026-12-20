"""The MCP rendering of a neighbourhood: one compact text block, no JSON.

Follows the MCP result conventions (audit-reports/mcp-token-diet-2026-12-21):
scalars as ``key: value``, sections with a ``shown/total`` line, a header row and
``|``-separated rows, pins as ``REF.PIN``, booleans as ``1``/``0``, `` +N`` on a
cut cell, and one ``more:`` line only when something was cut.

The REST route and the SDK keep the full object; only ``get_neighborhood`` over
MCP uses this. ``BUDGET`` is a byte cap on the whole text: when the answer is
larger the renderer steps down a fixed ladder (fewer pins per net, fewer parts
and floating pins) and keeps every listed net, boundary row and the start
part's pins, so the net split across distances survives.
"""

from __future__ import annotations

import json
from typing import Any

#: Bytes of text, including the untrusted-data prefix line the caller adds.
BUDGET = 6000

#: ``(pins per net, parts, floating pins, outside parts per port)`` per step, most detail first.
_LADDER = (
    (5, 40, 24, 6),
    (3, 30, 16, 4),
    (2, 20, 10, 3),
    (1, 12, 6, 2),
    (1, 6, 3, 1),
    (0, 0, 0, 0),
)
_MORE = "more: get_net(name) / get_component(ref)"
#: What the data-prefix line the transport adds costs, so the cap holds for the final text.
_PREFIX_BYTES = 80


def _cell(value: Any) -> str:
    text = str(value)
    return json.dumps(text, ensure_ascii=False) if ("|" in text or "\n" in text) else text


def _cut(items: list[str], shown: int, total: int) -> str:
    """``a,b,c +N``: the first ``shown`` items and how many more the full list has."""

    text = ",".join(_cell(item) for item in items[:shown])
    more = total - min(shown, len(items))
    return f"{text} +{more}" if more > 0 else text


def _pin(row: dict[str, Any]) -> str:
    return f"{row['reference']}.{row['pin']}"


def _render(hood: dict[str, Any], commit: str | None, step: tuple[int, int, int, int]) -> tuple[str, bool]:
    pins_per_net, max_parts, max_floating, max_outside = step
    totals = hood["totals"]
    cut = bool(hood["truncated"])
    lines: list[str] = []
    start = hood["start"]
    lines.append(f"start: {_cell(start['reference'])}" + (f" {_cell(start['value'])}" if start["value"] else ""))
    if start.get("id"):
        lines.append(f"id: {_cell(start['id'])}")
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
    cut = cut or len(parts) < totals["parts"]
    lines.append(f"parts {len(parts)}/{totals['parts']}")
    if parts:
        ids = any(p.get("id") for p in parts)
        lines.append("ref|value|d" + ("|id" if ids else ""))
        lines.extend(
            f"{_cell(p['reference'])}|{_cell(p['value'])}|{p['distance']}" + (f"|{_cell(p.get('id') or '')}" if ids else "")
            for p in parts
        )

    nets = hood["nets"]
    cut = cut or len(nets) < totals["nets"]
    lines.append(f"nets {len(nets)}/{totals['nets']}")
    if nets:
        walked = any(net["power"] for net in nets)
        lines.append("name|d|b|" + ("p|" if walked else "") + "pins")
        for net in nets:
            pins = [_pin(pin) for pin in net["pins"]]
            cells = [_cell(net["name"]), str(net["distance"]), "1" if net["boundary"] else "0"]
            if walked:
                cells.append("1" if net["power"] else "0")
            cells.append(_cut(pins, pins_per_net, net["pinCount"]))
            lines.append("|".join(cells))
            cut = cut or net["pinCount"] > min(pins_per_net, len(pins))

    ports = hood["boundaryPorts"]
    cut = cut or len(ports) < totals["boundaryNets"]
    if ports or totals["boundaryNets"]:
        lines.append(f"boundary {len(ports)}/{totals['boundaryNets']}")
        lines.append("net|outside")
        for port in ports:
            outside = _cut(port["outsideParts"], max_outside, port["outsidePartCount"])
            lines.append(f"{_cell(port['net'])}|{outside}")
            cut = cut or port["outsidePartCount"] > min(max_outside, len(port["outsideParts"]))

    power = hood["powerConnections"]
    cut = cut or len(power) < totals["powerNets"]
    if power or totals["powerNets"]:
        lines.append(f"power {len(power)}/{totals['powerNets']}")
        lines.append("net|pins")
        for row in power:
            pins = [_pin(pin) for pin in row["pins"]]
            lines.append(f"{_cell(row['net'])}|{_cut(pins, max(1, pins_per_net), row['pinCount'])}")
            cut = cut or row["pinCount"] > min(max(1, pins_per_net), len(pins))

    floating = hood["floatingPins"][:max_floating]
    cut = cut or len(floating) < totals["floatingPins"]
    if floating or totals["floatingPins"]:
        lines.append(f"floating {len(floating)}/{totals['floatingPins']}")
        lines.append("pins")
        lines.append(_cut([_pin(pin) for pin in floating], len(floating), totals["floatingPins"]))

    if cut:
        lines.append(_MORE)
    return "\n".join(lines), cut


def render(hood: dict[str, Any], commit: str | None = None, budget: int = BUDGET) -> str:
    """The neighbourhood as compact text of at most ``budget`` bytes (prefix line included)."""

    text = ""
    for step in _LADDER:
        text, _cut_flag = _render(hood, commit, step)
        if len(text.encode("utf-8")) + _PREFIX_BYTES <= budget:
            return text
    # Last resort: whole lines up to the budget; ``more:`` stays last.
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
