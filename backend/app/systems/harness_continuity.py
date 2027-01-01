"""The checks to make on a finished harness before it is plugged in: what joins, what each part reads, what stays open.

The engine works out which points a harness's wires join (``continuity``); this
lays them out as rows, and as a checklist to fill in. Every check is on the
harness alone. Two grounds that meet only on a board are open here, and a check
with an end plugged in would show them joined.
"""

from __future__ import annotations

from typing import Any, Mapping

from app.core import errors
from app.release_studio.documents.layout import Table
from app.release_studio.documents.pdf import render_pdf_pages
from app.systems import harness_drawing as drawing
from app.systems.harness_outputs import designators, place_names

COLUMNS = ("number", "check", "signal", "from", "from_connector", "from_pin", "to", "to_connector", "to_pin", "expect", "wires", "result")
JOINED, PART, OPEN, EMPTY = "Continuity", "Part", "Isolation", "Empty pins"

Row = dict[str, Any]


class NoChecks(errors.NotFound):
    code = "system_continuity_not_found"
    default_detail = "This revision was exported without continuity checks. Export the system again."


class NothingToCheck(errors.Invalid):
    code = "system_continuity_empty"
    default_detail = "This harness has no wires to check"


def _runs(pins: list[str]) -> str:
    """``1, 4–6, A01–A20``: neighbours in the connector's order that count up by one under the same letters."""
    def split(pin: str) -> tuple[str, str]:
        letters = pin.rstrip("0123456789")
        return letters, pin[len(letters):]

    runs: list[list[str]] = []
    for pin in pins:
        (row, last), (letters, digits) = split(runs[-1][-1]) if runs else ("", ""), split(pin)
        if last and digits and row == letters and digits == str(int(last) + 1).zfill(len(last)):
            runs[-1].append(pin)
        else:
            runs.append([pin])
    return ", ".join(run[0] if len(run) == 1 else f"{run[0]}{', ' if len(run) == 2 else '–'}{run[-1]}" for run in runs)


Run = tuple[list[int], list[str]]


def _between(nets: list[Mapping[str, Any]], parts: list[Mapping[str, Any]], diodes: set[str]) -> list[Run]:
    """What joins two nets a probe reaches, as the nets on the way and the parts between them: each part alone, then the
    shortest chain through nets no probe reaches. A chain runs the way its first diode conducts."""
    whole = [p for p in parts if None not in p["nets"] and p["nets"][0] != p["nets"][1]]
    reached = [bool(net["points"]) for net in nets]
    runs: list[Run] = [(list(p["nets"]), [p["id"]]) for p in whole if all(reached[n] for n in p["nets"])]
    on: dict[int, list[Mapping[str, Any]]] = {}
    for p in whole:
        for side in p["nets"]:
            on.setdefault(side, []).append(p)
    anode = {p["id"]: p["nets"][0] for p in whole if p["id"] in diodes}
    for start in sorted(n for n in on if reached[n]):
        ways: list[Run] = [([start], [])]
        seen = {start}
        for way, chain in ways:  # grows while it is read, the shortest first
            if chain and reached[way[-1]]:
                if way[-1] > start:
                    wrong = next((anode[p] != n for n, p in zip(way, chain) if p in anode), False)
                    runs.append((way[::-1], chain[::-1]) if wrong else (way, chain))
                continue
            for p in on[way[-1]]:
                far = p["nets"][p["nets"][0] == way[-1]]
                if far not in seen and (chain or not reached[far]):
                    seen.add(far)
                    ways.append(([*way, far], [*chain, p["id"]]))
    return runs


def rows(h: Mapping[str, Any]) -> list[Row]:
    """One row per reading, numbered through. A net is read from its first point to each other one, then once for being
    open to every other net; ``expect`` names the parts that may join it to one."""
    checks = h.get("continuity")
    if checks is None:
        raise NoChecks()
    if not h["wires"]:
        raise NothingToCheck()
    called, names = designators(h), place_names(h)
    signals = {w["id"]: w.get("signal") for w in h["wires"]}
    nodes = {n["id"]: n for n in h["nodes"]}
    nets = checks["nets"]

    def probe(point: Mapping[str, Any] | None, side: str) -> Row:
        if point is None:
            return {side: None, f"{side}_connector": None, f"{side}_pin": None}
        pin = "Backshell" if point.get("land") else point.get("cavity") or called.get(point.get("wire") or "")
        return {side: called[point["at"]], f"{side}_connector": names[point["at"]], f"{side}_pin": pin}

    def signal(net: Mapping[str, Any]) -> str | None:
        return next((signals[w] for w in net["wires"] if signals[w]), None)

    def part(item: str) -> str:
        return " ".join(filter(None, (called[item], nodes[item].get("value"))))

    out: list[Row] = []
    for net in nets:
        for far in net["points"][1:]:
            out.append({"check": JOINED, "signal": signal(net), **probe(net["points"][0], "from"), **probe(far, "to"),
                        "expect": "Joined", "wires": [called[w] for w in net["wires"]]})
    def said(item: str) -> str:
        value, kind = nodes[item].get("value"), nodes[item]["kind"]
        if kind == "fuse":
            return f"closed, {value}" if value else "closed"
        return "conducts this way only" if kind == "diode" else value or "value not set"

    runs = _between(nets, checks["parts"], {i for i, n in nodes.items() if n["kind"] == "diode"})
    for way, chain in runs:
        near, far = way[0], way[-1]
        beside = [" and ".join(map(part, other)) for on, other in runs if {on[0], on[-1]} == {near, far} and other != chain]
        reads = f"{', '.join(f'{called[p]}: {said(p)}' for p in chain)}{', in series' if len(chain) > 1 else ''}"
        out.append({"check": PART, "signal": signal(nets[near]), **probe(nets[near]["points"][0], "from"), **probe(nets[far]["points"][0], "to"),
                    "expect": f"{reads}, with {', '.join(beside)} across it" if beside else reads,
                    "wires": [called[w] for n in way for w in nets[n]["wires"]]})
    reached = [i for i, net in enumerate(nets) if net["points"]]
    if len(reached) > 1:
        for i in reached:
            through = ", ".join(" and ".join(map(part, chain)) for way, chain in runs if i in (way[0], way[-1]))
            out.append({"check": OPEN, "signal": signal(nets[i]), **probe(nets[i]["points"][0], "from"), "to": "Every other net",
                        "expect": f"Open, but for {through}" if through else "Open", "wires": [called[w] for w in nets[i]["wires"]]})
    for end in h["ends"]:
        empty = [p["number"] for p in end["pins"] if not p["wires"]]
        if empty:
            out.append({"check": EMPTY, "from": called[end["id"]], "from_connector": names[end["id"]], "from_pin": _runs(empty),
                        "to": "Every net", "expect": "Open"})
    return [{"number": n, **row} for n, row in enumerate(out, 1)]


def _table(title: str, columns: tuple[tuple[str, str, float], ...], found: list[Row]) -> Table:
    """``columns`` are heading, row key and width. One without a key is for writing in."""
    def cell(row: Row, key: str) -> str:
        if key in ("from", "to"):
            return " ".join(filter(None, (row.get(key), row.get(f"{key}_connector"))))
        value = row.get(key)
        return " ".join(value) if isinstance(value, list) else "" if value is None else str(value)

    return Table(columns=tuple(c[0] for c in columns), widths=tuple(c[2] for c in columns), title=drawing._text(title, "display"),
                 rows=tuple(tuple(drawing._text(cell(row, key)) for _, key, _ in columns) for row in found), max_cell_lines=40, row_height=5.4)


def tables(h: Mapping[str, Any]) -> list[Table]:
    found = rows(h)
    number, signal, read, ok = ("NO", "number", 10.0), ("SIGNAL", "signal", 38.0), ("READING", "", 20.0), ("OK", "", 9.0)
    start = (("FROM", "from", 34.0), ("PIN", "from_pin", 19.0))
    end = (("TO", "to", 34.0), ("PIN", "to_pin", 19.0))
    shapes = (
        (JOINED, "CONTINUITY: JOINED", (number, signal, *start, *end, read, ok)),
        (PART, "RESISTORS, DIODES AND FUSES", (number, *start, *end, ("EXPECT", "expect", 72.0), read, ok)),
        (OPEN, "ISOLATION: OPEN TO EVERY OTHER NET", (number, signal, *start, ("EXPECT", "expect", 53.0), read, ok)),
        (EMPTY, "EMPTY PINS: OPEN TO EVERY NET", (number, ("CONNECTOR", "from", 38.0), ("PINS", "from_pin", 106.0), read, ok)),
    )
    signed = _table("TEST RECORD: HARNESS UNPLUGGED AT EVERY END", (("SERIAL NUMBER", "", 45.0), ("INSTRUMENT", "", 52.0), ("TESTED BY", "", 52.0), ("DATE", "", 34.0)), [{}])
    return [signed, *(_table(title, columns, picked) for check, title, columns in shapes if (picked := [r for r in found if r["check"] == check]))]


def sheets(h: Mapping[str, Any], title: drawing.Title) -> list[Any]:
    h = {**h, "designator": h["id"].upper()}
    drawn = drawing._table_sheets(tables(h), h["name"])
    return [drawing._finish(builder, i, len(drawn), h, title) for i, builder in enumerate(drawn, 1)]


def pdf(h: Mapping[str, Any], title: drawing.Title) -> bytes:
    return render_pdf_pages(sheets(h, title))


__all__ = ["COLUMNS", "NoChecks", "NothingToCheck", "pdf", "rows", "sheets", "tables"]
