"""The checks to make on a finished harness before it is plugged in: what joins, what each part reads, what stays open.

The engine works out which points a harness's wires join (``continuity``); this
lays them out as rows, and as a checklist to fill in. Every check is on the
harness alone. Two grounds that meet only on a board are open here, and a check
with an end plugged in would show them joined.
"""

from __future__ import annotations

from dataclasses import dataclass, replace
from typing import Any, Mapping

from app.core import errors
from app.release_studio.documents.layout import Table
from app.release_studio.documents.pdf import render_pdf_pages
from app.systems import harness_drawing as drawing, masking
from app.systems.harness_outputs import designators, place_names

COLUMNS = ("number", "check", "signal", "from", "from_connector", "from_pin", "to", "to_connector", "to_pin", "expect", "wires", "result")
#: What a tester is taught from, which finds what is open by itself.
TESTER_COLUMNS = ("from", "from_pin", "to", "to_pin", "type", "expect", "signal")
JOINED, PART, OPEN, EMPTY = "Continuity", "Part", "Isolation", "Empty pins"

Row = dict[str, Any]


class NoChecks(errors.NotFound):
    code = "system_continuity_not_found"
    default_detail = "This revision was exported without continuity checks. Export the system again."


class NothingToCheck(errors.Invalid):
    code = "system_continuity_empty"
    default_detail = "This harness has no wires to check"


class PinsHidden(errors.Forbidden):
    code = "system_pins_hidden"
    default_detail = "This harness has pins on a board you cannot see, so a tester could not tell them apart"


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


#: Most steps taken from one net to find the ways on. Past it, all that could join two nets is named.
_STEPS = 2000
Parts = Mapping[int, list[Mapping[str, Any]]]


@dataclass(frozen=True)
class Run:
    """What joins two nets a probe reaches: one part, a chain of them, or parts that branch (``way`` then has only the
    ends). ``blocked`` when its diodes let nothing through either way, ``one_way`` when they let it through from first to
    last only, and ``unread`` when there were too many ways to tell."""

    way: tuple[int, ...]
    parts: tuple[str, ...]
    branched: bool = False
    blocked: bool = False
    one_way: bool = False
    unread: bool = False


def _far(part: Mapping[str, Any], net: int) -> int:
    return part["nets"][part["nets"][0] == net]


def _ways(start: int, on: Parts, reached: list[bool]) -> list[Run] | None:
    """Every way from a net through parts and unprobed nets to another probed one, no net twice; None when there are
    too many to follow."""
    found: list[Run] = []
    waiting, steps = [Run((start,), ())], 0
    while waiting:
        run = waiting.pop()
        for p in on[run.way[-1]]:
            steps += 1
            if steps > _STEPS:
                return None
            far = _far(p, run.way[-1])
            if far in run.way:
                continue
            longer = Run((*run.way, far), (*run.parts, p["id"]))
            if not reached[far]:
                waiting.append(longer)
            elif run.parts and far > start:
                found.append(longer)
    return found


def _around(start: int, on: Parts, reached: list[bool]) -> tuple[set[int], set[str]]:
    """The probed nets that parts and unprobed nets join a net to, and those parts."""
    nets, parts, waiting = {start}, set(), [start]
    while waiting:
        at = waiting.pop()
        for p in on[at]:
            far = _far(p, at)
            if at == start and reached[far]:
                continue
            parts.add(p["id"])
            if far not in nets:
                nets.add(far)
                if not reached[far]:
                    waiting.append(far)
    return {n for n in nets if reached[n] and n > start}, parts


def _conducts(run: Run, anode: Mapping[str, int]) -> tuple[bool, bool]:
    """Whether its diodes let a current through from its first net to its last, and back."""
    ahead = [anode[p] == n for n, p in zip(run.way, run.parts) if p in anode]
    return all(ahead), not any(ahead)


def _between(nets: list[Mapping[str, Any]], parts: list[Mapping[str, Any]], anode: Mapping[str, int]) -> list[Run]:
    """Each part alone between two probed nets, then what joins two of them through nets no probe reaches, running the
    way it conducts."""
    whole = [p for p in parts if None not in p["nets"] and p["nets"][0] != p["nets"][1]]
    reached = [bool(net["points"]) for net in nets]
    on: dict[int, list[Mapping[str, Any]]] = {}
    for p in whole:
        for side in p["nets"]:
            on.setdefault(side, []).append(p)

    def listed(ids: set[str]) -> tuple[str, ...]:
        return tuple(p["id"] for p in whole if p["id"] in ids)

    runs = [Run(tuple(p["nets"]), (p["id"],)) for p in whole if all(reached[n] for n in p["nets"])]
    for start in sorted(n for n in on if reached[n]):
        ways = _ways(start, on, reached)
        if ways is None:
            others, joining = _around(start, on, reached)
            runs += [Run((start, far), listed(joining), branched=True, unread=bool(joining & anode.keys())) for far in sorted(others)]
            continue
        found: dict[int, list[Run]] = {}
        for way in ways:
            found.setdefault(way.way[-1], []).append(way)
        for far, several in sorted(found.items()):
            through = [_conducts(way, anode) for way in several]
            ahead, back = any(a for a, _ in through), any(b for _, b in through)
            run = several[0] if len(several) == 1 else Run((start, far), listed({p for way in several for p in way.parts}), branched=True)
            if back and not ahead:
                run = replace(run, way=run.way[::-1], parts=run.parts if run.branched else run.parts[::-1])
            runs.append(replace(run, blocked=not ahead and not back, one_way=ahead != back))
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

    anode = {p["id"]: p["nets"][0] for p in checks["parts"] if nodes[p["id"]]["kind"] == "diode"}

    def reads(run: Run) -> str:
        """What a meter should say between the two ends of ``run``."""
        listed = ", ".join(f"{called[p]}: {said(p)}" for p in run.parts)
        fuses = all(nodes[p]["kind"] == "fuse" for p in run.parts)
        if run.blocked:
            return f"{', '.join(map(part, run.parts))}, {'combined' if run.branched else 'in series'}: open both ways"
        if run.unread:
            return f"Joined by {', '.join(map(part, run.parts))}: not worked out"
        if run.branched:
            # Diodes here may face either way; what they do together is said once.
            each = ", ".join(f"{called[p]}: {'diode' if p in anode else said(p)}" for p in run.parts)
            return f"{', '.join(map(part, run.parts))}: closed" if fuses else f"{each}, combined{', conducts this way only' if run.one_way else ''}"
        return f"{listed}, in series" if len(run.parts) > 1 else listed

    runs = _between(nets, checks["parts"], anode)
    by_pair: dict[frozenset[int], list[Run]] = {}
    by_net: dict[int, list[Run]] = {}
    for run in runs:
        by_pair.setdefault(frozenset((run.way[0], run.way[-1])), []).append(run)
        by_net.setdefault(run.way[0], []).append(run)
        if run.way[-1] != run.way[0]:
            by_net.setdefault(run.way[-1], []).append(run)
    for run in runs:
        near, far = run.way[0], run.way[-1]
        beside = [" and ".join(map(part, other.parts)) for other in by_pair[frozenset((near, far))] if other != run]
        kinds = {nodes[p]["kind"] for p in run.parts}
        out.append({"check": PART, "type": None if run.blocked else kinds.pop().capitalize() if len(run.parts) == 1 else "Several parts", "signal": signal(nets[near]), **probe(nets[near]["points"][0], "from"), **probe(nets[far]["points"][0], "to"),
                    "expect": f"{reads(run)}, with {', '.join(beside)} across it" if beside else reads(run),
                    "wires": [called[w] for n in run.way for w in nets[n]["wires"]]})
    reached = [i for i, net in enumerate(nets) if net["points"]]
    if len(reached) > 1:
        for i in reached:
            through = ", ".join(" and ".join(map(part, run.parts)) for run in by_net.get(i, ()))
            out.append({"check": OPEN, "signal": signal(nets[i]), **probe(nets[i]["points"][0], "from"), "to": "Every other net",
                        "expect": f"Open, but for {through}" if through else "Open", "wires": [called[w] for w in nets[i]["wires"]]})
    for end in h["ends"]:
        empty = [p["number"] for p in end["pins"] if not p["wires"]]
        if empty:
            out.append({"check": EMPTY, "from": called[end["id"]], "from_connector": names[end["id"]], "from_pin": _runs(empty),
                        "to": "Every net", "expect": "Open"})
    return [{"number": n, **row} for n, row in enumerate(out, 1)]


def tester_rows(h: Mapping[str, Any], *, found: list[Row] | None = None) -> list[Row]:
    """What joins and through which part, from pin to pin: splices are inside, where no tester reaches. A diode conducts
    from ``from`` to ``to``; what diodes keep open either way is left out."""
    source = rows(h) if found is None else found
    kept = [row for row in ({"type": "Wire", **row} for row in source if row["check"] in (JOINED, PART)) if row["type"]]
    if any(masking.HIDDEN in (row["from_pin"], row["to_pin"]) for row in kept):
        raise PinsHidden()
    return kept


def _table(title: str, columns: tuple[tuple[str, str, float], ...], found: list[Row]) -> Table:
    """``columns`` are heading, row key and width. One without a key is for writing in."""
    def cell(row: Row, key: str) -> str:
        if key in ("from", "to"):
            return " ".join(filter(None, (row.get(key), row.get(f"{key}_connector"))))
        value = row.get(key)
        return " ".join(value) if isinstance(value, list) else "" if value is None else str(value)

    return Table(columns=tuple(c[0] for c in columns), widths=tuple(c[2] for c in columns), title=drawing._text(title, "display"),
                 rows=tuple(tuple(drawing._text(cell(row, key)) for _, key, _ in columns) for row in found), max_cell_lines=40, row_height=5.4)


def tables(h: Mapping[str, Any], *, found: list[Row] | None = None) -> list[Table]:
    items = rows(h) if found is None else found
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
    return [signed, *(_table(title, columns, picked) for check, title, columns in shapes if (picked := [r for r in items if r["check"] == check]))]


def sheets(h: Mapping[str, Any], title: drawing.Title, *, found: list[Row] | None = None) -> list[Any]:
    h = {**h, "designator": h["id"].upper()}
    drawn = drawing._table_sheets(tables(h, found=found), h["name"])
    return [drawing._finish(builder, i, len(drawn), h, title) for i, builder in enumerate(drawn, 1)]


def pdf(h: Mapping[str, Any], title: drawing.Title, *, found: list[Row] | None = None) -> bytes:
    return render_pdf_pages(sheets(h, title, found=found))


__all__ = ["COLUMNS", "NoChecks", "NothingToCheck", "PinsHidden", "TESTER_COLUMNS", "pdf", "rows", "sheets", "tables", "tester_rows"]
