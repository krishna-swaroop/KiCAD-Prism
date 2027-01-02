"""What a harness hands to whoever builds it: its wire list, connector tables and BOM as rows and CSV.

Everything is laid out from the view the engine derived, or the one a revision
froze; nothing is worked out here. ``harness_drawing`` prints the same rows.
A length nobody knows is said to be unknown, never written as 0.
"""

from __future__ import annotations

import csv
import io
import re
from typing import Any, Iterable, Mapping

from app.core import errors
from app.services.catalog.metadata_csv import CSV_SPREADSHEET_TEXT_GUARD
from app.services.design_query.index import unescape_net_name

#: Leading characters spreadsheets interpret as a formula when a CSV is opened.
_FORMULA_LEADS = ("=", "+", "-", "@", "\t", "\r")

WIRE_COLUMNS = (
    "wire", "signal", "from", "from_connector", "from_pin", "from_pin_name", "to", "to_connector", "to_pin", "to_pin_name",
    "awg", "mm2", "color", "stripe", "part", "cable", "core", "twist", "label", "markers", "cut_length_mm", "length_source",
    "bundles", "note", "from_strip_mm", "to_strip_mm", "not_in_catalog", "comes_with",
)
CONNECTOR_COLUMNS = (
    "connector", "name", "part", "pin", "pin_name", "net", "status", "wire", "signal", "awg", "mm2", "color", "stripe", "to", "to_pin",
    "contact", "seal", "plug", "not_checked", "strip_mm", "finish",
)
MATING_COLUMNS = ("connector", "label", "part", "mates", "mates_part", "mates_harnesses", "saver", "pins", "finish")
BOM_COLUMNS = ("kind", "mpn", "manufacturer", "description", "quantity", "total_length_mm", "unknown_lengths", "used_on")

CUT_COLUMNS = ("wires", "quantity", "kind", "part", "awg", "mm2", "color", "stripe", "markers", "cut_length_mm", "length_source", "strip_a_mm",
               "strip_b_mm", "unknown")

#: Which version of what a file is of, on every row: a table that is renamed or pasted still says so.
ABOUT_COLUMNS = ("system", "harness", "part_number", "part_revision", "revision", "date", "hidden_boards")

#: How wires finish at a connector without a housing.
FINISHES = {"ring": "Ring terminals", "spade": "Spade terminals", "ferrule": "Ferrules", "solder": "Soldered", "prewired": "Pre-wired"}
#: How a wire finishes when it takes no cavity.
LANDS = {"backshell": "Backshell", "open": "Cut back"}
#: ``lengthBasis`` as printed.
TOOLS = {"solidcraft": "SolidCraft"}
SOURCES = {"bought": "Bought", "typed": "Typed", "bundles": "Bundles", None: "Unknown"}

Row = dict[str, Any]


class HarnessNotFound(errors.NotFound):
    code = "system_harness_not_found"
    default_detail = "This system has no such harness"


def harness(view: Mapping[str, Any], harness_id: str) -> Mapping[str, Any]:
    """The view's harness, with what is on the far half of each patch connector it ``meets``, and which harness
    brings each housing it has ``shared``."""
    found = next((h for h in view.get("harnesses") or [] if h["id"] == harness_id), None)
    if found is None:
        raise HarnessNotFound()
    names = {h["id"]: h["name"] for h in view["harnesses"]}
    patches = {p["id"]: p for p in view.get("patches") or []}
    meets = {}
    for end in found["ends"]:
        if end["kind"] == "patch" and (patch := patches.get(end["patch"])):
            far = patch["harnesses"][1 if end["half"] == "a" else 0]
            meets[end["id"]] = {"part": patch.get("part"), "harnesses": [names[i] for i in far if i != harness_id]}
    shared = {e["id"]: names.get(e["housingIn"], e["housingIn"]) for e in found["ends"] if e.get("housingIn")}
    return {**found, "meets": meets, "shared": shared}


def number(value: float | None) -> str:
    """A length or size to a tenth, without a trailing zero."""
    return "" if value is None else f"{value:.1f}".removesuffix(".0")


def place_name(place: Mapping[str, Any]) -> str:
    """What it mates, and its own name when it has one."""
    name, label = place.get("name"), place.get("label")
    return f"{name} ({label})" if name and label else name or label or ""


def place_names(h: Mapping[str, Any]) -> dict[str, str]:
    """What each place is called next to its designator."""
    return {p["id"]: place_name(p) for p in [*h["ends"], *h["nodes"]]}


def part_name(h: Mapping[str, Any]) -> str:
    """The harness's own part number and revision, as printed."""
    return " rev ".join(filter(None, (h.get("partNumber"), h.get("partRevision")))) if h.get("partNumber") else ""


def designators(h: Mapping[str, Any]) -> dict[str, str]:
    return {item["id"]: item["designator"] for key in ("ends", "nodes", "bundles", "wires", "cables") for item in h[key]}


def _pin(end: Mapping[str, Any]) -> str:
    return end.get("cavity") or LANDS.get(end.get("land") or "", "")


#: What an end adds to a cut, as printed.
ADDED = {"insertion": "insertion depth", "entry": "entry length"}


def _strip(wire: Mapping[str, Any], side: str) -> float | None:
    return ((wire.get("lengths") or {}).get(side) or {}).get("strip", {}).get("mm")


def _lacking(wire: Mapping[str, Any]) -> list[str]:
    """What a cut that follows the bundles leaves out because the catalog has no length for it."""
    if wire.get("lengthBasis") != "bundles":
        return []
    return [f"{wire[side]['at'].upper()}{'-' + _pin(wire[side]) if _pin(wire[side]) else ''} {name} of {term['missing']}"
            for side in ("a", "b") for key, name in ADDED.items()
            if (term := ((wire.get("lengths") or {}).get(side) or {}).get(key)) and term.get("missing")]


def _unstripped(wire: Mapping[str, Any]) -> list[str]:
    """The ends that are stripped, nobody knows how far: no contact is chosen, or the catalog does not say."""
    return [f"{wire[side]['at'].upper()}{'-' + _pin(wire[side]) if _pin(wire[side]) else ''} strip length{' of ' + term['missing'] if term.get('missing') else ''}"
            for side in ("a", "b") if (term := ((wire.get("lengths") or {}).get(side) or {}).get("strip")) is not None and term.get("mm") is None]


def wire_rows(h: Mapping[str, Any]) -> list[Row]:
    """One row per wire, in the harness's order."""
    names, called = place_names(h), designators(h)
    pins = {(e["id"], p["number"]): p for e in h["ends"] for p in e["pins"]}
    guessed = {b["id"] for b in h["bundles"] if b.get("estimated")}
    rows = []
    for w in h["wires"]:
        row: Row = {"wire": w["designator"], "signal": w.get("signal")}
        for side, end in (("from", w["a"]), ("to", w["b"])):
            row |= {side: called[end["at"]], f"{side}_connector": names[end["at"]], f"{side}_pin": _pin(end),
                    f"{side}_pin_name": (pins.get((end["at"], end.get("cavity"))) or {}).get("name")}
        rows.append(row | {
            "awg": w.get("gauge"), "mm2": w.get("sizeMm2"), "color": w.get("color"), "stripe": w.get("stripe"), "part": w.get("cutFrom"),
            "cable": called.get(w.get("cable") or ""), "core": w.get("core"), "twist": called.get(w.get("twist") or ""),
            "label": w.get("label"), "markers": w.get("markers") or [], "cut_length_mm": w.get("cutMm"),
            "length_source": "Estimated" if w.get("lengthBasis") == "bundles" and guessed.intersection(w["route"]) else SOURCES[w.get("lengthBasis")], "bundles": [called[b] for b in w["route"]],
            "note": w.get("note"), "from_strip_mm": _strip(w, "a"), "to_strip_mm": _strip(w, "b"), "not_in_catalog": _lacking(w),
            "comes_with": called.get(w.get("comesWith") or ""),
        })
    return rows


MIXED = "mixed"


def _shared_strips(cores: list[tuple[Mapping[str, Any], Row]]) -> Row:
    """How far all the cores of a cable are stripped at each of its ends, as its first core runs; ``MIXED`` where they differ."""
    out: dict[str, set[Any]] = {"strip_a_mm": set(), "strip_b_mm": set()}
    for wire, row in cores:
        start = cores[0][0]["a"]["at"]
        turned = wire["a"]["at"] != start and wire["b"]["at"] == start
        out["strip_a_mm"].add(row["to_strip_mm" if turned else "from_strip_mm"])
        out["strip_b_mm"].add(row["from_strip_mm" if turned else "to_strip_mm"])
    return {key: next(iter(found), None) if len(found) < 2 else MIXED for key, found in out.items()}


def cut_rows(h: Mapping[str, Any], *, wired: list[Row] | None = None) -> list[Row]:
    """One row for each cut a machine makes: loose wires that are cut alike together, then each cable, whose cores are
    not cut alone, with the strip length they share. What is bought with its wires is not cut."""
    rows, found = {w["id"]: row for w, row in zip(h["wires"], wire_rows(h) if wired is None else wired)}, {}
    for w in h["wires"]:
        if w.get("cable") or w.get("comesWith"):
            continue
        row = rows[w["id"]]
        cut = {"kind": "Wire", **{key: row[key] for key in ("part", "awg", "mm2", "color", "stripe", "markers", "cut_length_mm", "length_source")},
               "strip_a_mm": row["from_strip_mm"], "strip_b_mm": row["to_strip_mm"]}
        alike = found.setdefault(repr(cut), {**cut, "wires": [], "quantity": 0, "unknown": []})
        alike["wires"].append(row["wire"])
        alike["quantity"] += 1
        alike["unknown"] += [*row["not_in_catalog"], *_unstripped(w)]
    out = list(found.values())
    for c in h["cables"]:
        if c["kind"] != "cable" or c.get("bought"):
            continue
        cores = [rows[w] for w in c["wires"]]
        inside = [w for w in h["wires"] if w["id"] in c["wires"]]
        strips = _shared_strips([(w, rows[w["id"]]) for w in inside if w.get("core") != "S"])
        sources = {core["length_source"] for core in cores}
        # It is as long as its longest core.
        longest = next((core["length_source"] for core in cores if core["cut_length_mm"] == c.get("cutMm")), SOURCES[None])
        out.append({"wires": [c["designator"]], "quantity": 1, "kind": "Cable", "part": c.get("part"), "cut_length_mm": c.get("cutMm"),
                    "length_source": "Estimated" if c.get("cutMm") is not None and "Estimated" in sources else longest,
                    **{key: value for key, value in strips.items() if value != MIXED},
                    "unknown": list(dict.fromkeys([*(said for core in cores for said in core["not_in_catalog"]), *(said for w in inside for said in _unstripped(w)),
                                *(["One strip length for all cores"] if MIXED in strips.values() else [])]))})
    return out


def _status(pin: Mapping[str, Any], wired: bool) -> str:
    if pin.get("reserved"):
        return "Reserved"
    return "Wired" if wired else "Plugged" if pin.get("plug") else "Empty"


def held(end: Mapping[str, Any], finish: str | None) -> str | None:
    """How wires are held where that is not a housing: how they finish, or the cable whose connector it is."""
    return f"Comes with {end['comesWith'].upper()}" if end.get("comesWith") else FINISHES.get(finish or "")


def own_part(end: Mapping[str, Any]) -> str | None:
    """Its MPN, which the connector of a ready-made cable has none of."""
    return None if end.get("comesWith") else end.get("part")


def _finish(end: Mapping[str, Any], pin: Mapping[str, Any]) -> str:
    return ((end.get("cavities") or {}).get(pin["number"]) or {}).get("finish") or end.get("finish") or ""


def end_rows(h: Mapping[str, Any], end: Mapping[str, Any]) -> list[Row]:
    """Every cavity of an end in the connector's order, a row for each wire on it, then the wires that take none."""
    called = designators(h)
    wires = {w["id"]: w for w in h["wires"]}

    def row(pin: Mapping[str, Any], wire: Mapping[str, Any] | None, land: str = "", far: Mapping[str, Any] | None = None) -> Row:
        out: Row = {"connector": end["designator"], "name": place_name(end), "part": own_part(end),
                    "pin": land or pin["number"], "pin_name": pin.get("name"), "net": unescape_net_name(pin.get("net") or "") or None,
                    "status": "Wired" if land else _status(pin, wire is not None),
                    "contact": pin.get("contact"), "seal": pin.get("seal"), "plug": pin.get("plug"),
                    "not_checked": pin.get("unchecked") or [], "finish": held(end, _finish(end, pin))}
        if wire is not None:
            if far is None:
                here = wire["a"]["at"] == end["id"] and wire["a"].get("cavity") == pin["number"]
                far = wire["b"] if here else wire["a"]
            out |= {"strip_mm": _strip(wire, "b" if far is wire["a"] else "a"), "wire": wire["designator"], "signal": wire.get("signal"), "awg": wire.get("gauge"), "mm2": wire.get("sizeMm2"),
                    "color": wire.get("color"), "stripe": wire.get("stripe"), "to": called[far["at"]], "to_pin": _pin(far)}
        return out

    rows, seen = [], set()
    for pin in end["pins"]:
        seen.update(pin["wires"])
        rows += [row(pin, wires[w]) for w in pin["wires"]] or [row(pin, None)]
    for wire in h["wires"]:
        for side, other in ((wire["a"], wire["b"]), (wire["b"], wire["a"])):
            if side["at"] == end["id"] and (side.get("land") or (wire["id"] not in seen and not side.get("cavity"))):
                rows.append(row({"number": ""}, wire, LANDS.get(side.get("land") or "", "Joined"), other))
    return rows


def in_order(ends: Iterable[Mapping[str, Any]]) -> list[Mapping[str, Any]]:
    """Connectors as they are looked up: C2 before C10. The harness keeps them as they were added."""
    return sorted(ends, key=lambda e: _natural(e["designator"]))


def _natural(name: str) -> tuple[Any, ...]:
    return tuple((0, int(part), "") if part.isdigit() else (1, 0, part) for part in re.split(r"(\d+)", name) if part)


def connector_rows(h: Mapping[str, Any]) -> list[Row]:
    return [row for end in in_order(h["ends"]) for row in end_rows(h, end)]


def mating_rows(h: Mapping[str, Any]) -> list[Row]:
    """What this harness plugs into on assembly, connector by connector: a board or device, or a patch connector and the
    harnesses on its other half. ``saver`` is the connector saver between them."""
    met = h.get("meets") or {}
    rows = []
    for end in in_order(h["ends"]):
        if end["kind"] not in ("connector", "patch"):
            continue
        saver, patch = end.get("saver"), met.get(end["id"]) or {}
        rows.append({"connector": end["designator"], "label": end.get("label"), "part": own_part(end), "mates": end.get("name"),
                     "mates_part": patch.get("part"), "mates_harnesses": patch.get("harnesses") or [],
                     "saver": None if saver is None else saver.get("part") or "Yes", "pins": len(end["pins"]), "finish": held(end, end.get("finish"))})
    return rows


def bom_rows(h: Mapping[str, Any]) -> list[Row]:
    """The engine's count, then the housings another harness brings. ``total_length_mm`` is what is known of all of them
    together; it is empty when none of their lengths is."""
    called = designators(h) if h.get("shared") else {}
    parts = {e["id"]: e.get("part") for e in h.get("ends") or []}
    return [{
        "kind": b["kind"], "mpn": b.get("mpn"), "manufacturer": b.get("manufacturer"), "description": b.get("description"),
        "quantity": b["quantity"], "total_length_mm": b.get("lengthMm") if b["quantity"] > b["unknownLengths"] else None,
        "unknown_lengths": b["unknownLengths"], "used_on": sorted(b["items"], key=_natural),
    } for b in h["bom"]] + [
        {"kind": "housing", "mpn": parts[end], "description": f"Shared, comes with {other}", "quantity": 0, "unknown_lengths": 0, "used_on": [called[end]]}
        for end, other in (h.get("shared") or {}).items()]


def system_bom_rows(view: Mapping[str, Any]) -> list[Row]:
    """``bom_rows`` for the whole system. ``used_on`` names each harness and what in it takes the part."""
    names = {h["id"]: h["name"] for h in view["harnesses"]}
    used = [[(names.get(u["harness"]) or "", " ".join(i["name"] for i in u["items"])) for u in b["uses"]] for b in view["bom"]]
    rows = bom_rows({"bom": [{**b, "items": []} for b in view["bom"]]})
    return [{**row, "used_on": "; ".join(f"{name}: {items}" if name else items for name, items in uses)} for row, uses in zip(rows, used)]


def _cell(value: Any, column: str = "", *, guard: bool = True) -> str:
    if value is None:
        return ""
    if isinstance(value, bool):
        return str(value)
    if isinstance(value, (int, float)):
        if column == "mm2":
            # 0.35 and 0.75 mm² are sizes of their own, not 0.4 and 0.8.
            return f"{value:g}"
        return number(value) if isinstance(value, float) else str(value)
    if isinstance(value, list):
        text = (" / " if column == "markers" else "; " if column in ("not_in_catalog", "unknown") else " ").join(str(v) for v in value)
    else:
        text = str(value)
    return f"{CSV_SPREADSHEET_TEXT_GUARD}{text}" if guard and text.startswith(_FORMULA_LEADS) else text


def csv_text(columns: Iterable[str], rows: Iterable[Row], about: Mapping[str, Any] | None = None, *, guard: bool = True) -> str:
    """``about`` is what every row says of the file, in ``ABOUT_COLUMNS``. Set ``guard=False`` for machine-read files."""
    columns = (*columns, *(ABOUT_COLUMNS if about else ()))
    out = io.StringIO()
    writer = csv.writer(out, lineterminator="\n")
    writer.writerow(columns)
    writer.writerows([_cell(row.get(column), column, guard=guard) for column in columns] for row in ({**row, **(about or {})} for row in rows))
    return out.getvalue()


#: File name → its columns and rows.
TABLES = {
    "wires.csv": (WIRE_COLUMNS, wire_rows),
    "connectors.csv": (CONNECTOR_COLUMNS, connector_rows),
    "bom.csv": (BOM_COLUMNS, bom_rows),
    "matings.csv": (MATING_COLUMNS, mating_rows),
    "cut-list.csv": (CUT_COLUMNS, cut_rows),
}

__all__ = ["ABOUT_COLUMNS", "BOM_COLUMNS", "CONNECTOR_COLUMNS", "HarnessNotFound", "LANDS", "MATING_COLUMNS", "SOURCES", "TABLES", "WIRE_COLUMNS", "bom_rows",
           "connector_rows", "csv_text", "cut_rows", "designators", "end_rows", "harness", "mating_rows", "number", "part_name", "place_name", "place_names",
           "system_bom_rows", "wire_rows"]
