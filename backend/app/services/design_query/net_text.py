"""The MCP rendering of one net: one compact text block, no JSON.

Same conventions as ``neighborhood_text`` (audit-reports/mcp-token-diet-2026-12-21).
The REST route and the SDK keep the full object; only ``get_net`` over MCP uses
this::

    net: +3V3
    class: Power
    pins: 41
    parts 18/18
    pins|value
    C12.1,C13.1|100nF
    U5.12,U5.30|STM32F405

A row is one part: its pins on the net as ``REF.PIN`` and its value, so a
decoupling or divider question needs no ``get_component`` per part. The name is
printed as KiCad's netlist spells it (``{slash}`` is ``/``), or as the index spells it
when another net of the design prints the same (``a{slash}b`` beside a real ``a/b``), so
a printed name is always one ``get_net`` accepts. A net with more
parts than ``BUDGET`` holds (``GND``) lists the first parts in reference order
and says ``parts shown/total``; the pin count is always the whole net's.
"""

from __future__ import annotations

import json
from typing import Any

from app.services.design_query import index as design_index

#: Bytes of text, including the untrusted-data prefix line the caller adds.
BUDGET = 6000
_PREFIX_BYTES = 80
_MORE = "more: get_neighborhood(reference=...) / get_component(reference=...)"


def _cell(value: Any) -> str:
    text = str(value)
    return json.dumps(text, ensure_ascii=False) if ("|" in text or "\n" in text) else text


def render(
    structured: dict[str, Any],
    commit: str | None = None,
    link: str | None = None,
    budget: int = BUDGET,
    collisions: frozenset[str] = frozenset(),
) -> str:
    """The net as compact text of at most ``budget`` bytes (prefix line included)."""

    net = structured["net"]
    head = [f"net: {_cell(design_index.printed_net_name(str(net['name']), collisions))}"]
    if net.get("netClass") and net["netClass"] != "Default":
        head.append(f"class: {_cell(net['netClass'])}")
    aliases = [design_index.printed_net_name(str(alias), collisions) for alias in net.get("aliases") or []]
    if aliases:
        head.append("alias: " + ",".join(_cell(alias) for alias in aliases))
    if commit:
        head.append(f"rev: {commit}")
    pins = net.get("pins") or []
    head.append(f"pins: {len(pins)}")

    # One row per part, in reference order: its pins on the net and its value.
    grouped: dict[str, tuple[list[str], str]] = {}
    for pin in pins:
        found = grouped.setdefault(str(pin["reference"]), ([], str(pin.get("value") or "")))
        found[0].append(f"{pin['reference']}.{pin['pin']}")
    rows = [f"{_cell(','.join(cells))}|{_cell(value)}".rstrip("|") for cells, value in grouped.values()]
    tail = [f"link: {link}"] if link else []

    def text(shown: int, more: bool) -> str:
        lines = [*head]
        if rows:
            lines.append(f"parts {shown}/{len(rows)}")
            if shown:
                lines.append("pins|value")
                lines.extend(rows[:shown])
        if more:
            lines.append(_MORE)
        return "\n".join([*lines, *tail])

    def fits(body: str) -> bool:
        return len(body.encode("utf-8")) + _PREFIX_BYTES <= budget

    whole = text(len(rows), False)
    if fits(whole):
        return whole
    # Cut: rows grow the text one by one (the ``more:`` line is in every cut text), so bisect.
    low, high = 0, len(rows) - 1
    while low < high:
        middle = (low + high + 1) // 2
        if fits(text(middle, True)):
            low = middle
        else:
            high = middle - 1
    return text(low, True)
