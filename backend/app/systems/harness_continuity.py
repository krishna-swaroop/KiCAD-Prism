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
    between: dict[tuple[int, ...], list[str]] = {}
    beside: dict[int, list[str]] = {}
    for p in checks["parts"]:
        sides = [n for n in p["nets"] if n is not None]
        if len(sides) == 2 and sides[0] != sides[1]:
            between.setdefault(tuple(sorted(sides)), []).append(p["id"])
            for side in sides:
                beside.setdefault(side, []).append(p["id"])
    for p in checks["parts"]:
        near, far = ((nets[n]["points"] or [None])[0] if n is not None else None for n in p["nets"])
        # With a side no probe reaches, or its sides joined, there is nothing to read.
        if near is None or far is None or p["nets"][0] == p["nets"][1]:
            continue
        with_it = [part(o) for o in between[tuple(sorted(p["nets"]))] if o != p["id"]]
        node = nodes[p["id"]]
        value = node.get("value")
        said = {"diode": "conducts this way only", "fuse": f"closed, {value}" if value else "closed"}.get(node["kind"]) or value or "value not set"
        reads = f"{called[p['id']]}: {said}"
        out.append({"check": PART, "signal": signal(nets[p["nets"][0]]), **probe(near, "from"), **probe(far, "to"),
                    "expect": f"{reads}, with {', '.join(with_it)} across it" if with_it else reads,
                    "wires": [called[w] for n in p["nets"] for w in nets[n]["wires"]]})
    reached = [i for i, net in enumerate(nets) if net["points"]]
    if len(reached) > 1:
        for i in reached:
            through = ", ".join(part(p) for p in beside.get(i, []))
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
        (PART, "RESISTORS AND DIODES", (number, *start, *end, ("EXPECT", "expect", 72.0), read, ok)),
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
