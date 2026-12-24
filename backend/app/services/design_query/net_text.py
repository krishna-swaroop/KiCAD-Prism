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
decoupling or divider question needs no ``get_component`` per part. A ``type`` column
(``pins|value|type``) names the pin types that are not ``passive``, in pin order
(``power_in``, ``input``, ...); it is left out when every pin is passive or untyped.
With ``follow_passives`` a ``through`` table follows::

    through 2
    via|net|stop|pins
    R5=33R|USB_DP|ic|J1.A6,J1.B6

each row a path across series passives (``via``, ``REF=value`` joined by ``>``) to the
net it lands on, why it stops there (``power``, ``ic``, ``depth``, ``end``) and the pins
it reaches (``+N`` when more than fit). The name is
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


def _pin_type(value: Any) -> str:
    text = str(value or "").strip().lower()
    return "" if text == "passive" else text


def _through(paths: Any, collisions: frozenset[str]) -> list[str]:
    """The ``through`` table's lines: nothing at all is ``through 0``, so a caller sees the trace ran."""

    paths = [path for path in paths or [] if isinstance(path, dict)]
    lines = [f"through {len(paths)}"]
    if not paths:
        return lines
    lines.append("via|net|stop|pins")
    for path in paths:
        via = ">".join(
            _cell(f"{part.get('reference')}={part.get('value')}" if part.get("value") else str(part.get("reference")))
            for part in path.get("via") or []
        )
        shown = [f"{pin['reference']}.{pin['pin']}" for pin in path.get("pins") or []]
        extra = int(path.get("pinCount") or 0) - len(shown)
        reached = ",".join(shown) + (f" +{extra}" if extra > 0 else "")
        net = design_index.printed_net_name(str(path.get("net") or ""), collisions)
        lines.append(f"{via}|{_cell(net)}|{path.get('stop') or ''}|{_cell(reached)}".rstrip("|"))
    return lines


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
    grouped: dict[str, tuple[list[str], str, list[str]]] = {}
    for pin in pins:
        found = grouped.setdefault(str(pin["reference"]), ([], str(pin.get("value") or ""), []))
        found[0].append(f"{pin['reference']}.{pin['pin']}")
        kind = _pin_type(pin.get("pinType"))
        if kind and kind not in found[2]:
            found[2].append(kind)
    typed = any(types for _cells, _value, types in grouped.values())
    if typed:
        rows = [
            f"{_cell(','.join(cells))}|{_cell(value)}|{_cell(','.join(types))}".rstrip("|")
            for cells, value, types in grouped.values()
        ]
    else:
        rows = [f"{_cell(','.join(cells))}|{_cell(value)}".rstrip("|") for cells, value, _types in grouped.values()]
    header = "pins|value|type" if typed else "pins|value"
    through = _through(net["through"], collisions) if "through" in net else []
    tail = [f"link: {link}"] if link else []

    def text(shown: int, more: bool) -> str:
        lines = [*head]
        if rows:
            lines.append(f"parts {shown}/{len(rows)}")
            if shown:
                lines.append(header)
                lines.extend(rows[:shown])
        lines.extend(through)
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
