"""What a harness hands to whoever builds it: its wire list, connector tables and BOM as rows and CSV.

Everything is laid out from the view the engine derived, or the one a revision
froze; nothing is worked out here. ``harness_drawing`` prints the same rows.
A length nobody knows is said to be unknown, never written as 0.
"""

from __future__ import annotations

import csv
import io
from typing import Any, Iterable, Mapping

from app.core import errors

WIRE_COLUMNS = (
    "wire", "signal", "from", "from_connector", "from_pin", "from_pin_name", "to", "to_connector", "to_pin", "to_pin_name",
    "awg", "color", "stripe", "part", "cable", "core", "twist", "label", "markers", "cut_length_mm", "length_source",
    "bundles", "assembly", "note",
)
CONNECTOR_COLUMNS = (
    "connector", "name", "part", "pin", "pin_name", "net", "status", "wire", "signal", "awg", "color", "stripe", "to", "to_pin",
    "contact", "seal", "plug",
)
MATING_COLUMNS = ("connector", "label", "part", "piece", "mates", "mates_label", "mates_part", "mates_piece", "pins")
BOM_COLUMNS = ("kind", "mpn", "manufacturer", "description", "quantity", "length_mm", "unknown_lengths", "used_on")

#: How a wire finishes when it takes no cavity.
LANDS = {"backshell": "Backshell", "open": "Cut back"}
#: ``lengthBasis`` as printed.
TOOLS = {"solidcraft": "SolidCraft"}
SOURCES = {"typed": "Typed", "bundles": "Bundles", None: "Unknown"}

Row = dict[str, Any]


class HarnessNotFound(errors.NotFound):
    code = "system_harness_not_found"
    default_detail = "This system has no such harness"


class PieceNotFound(errors.NotFound):
    code = "system_harness_piece_not_found"
    default_detail = "This harness has no such piece"


def harness(view: Mapping[str, Any], harness_id: str) -> Mapping[str, Any]:
    found = next((h for h in view.get("harnesses") or [] if h["id"] == harness_id), None)
    if found is None:
        raise HarnessNotFound()
    return found


def number(value: float | None) -> str:
    """A length or size to a tenth, without a trailing zero."""
    return "" if value is None else f"{value:.1f}".removesuffix(".0")


def piece(h: Mapping[str, Any], end_id: str) -> Mapping[str, Any]:
    """The harness as only the piece ``end_id`` is in: what is built on its own, up to its patch connectors."""
    found = next((p for p in h["assemblies"] if end_id in p["ends"]), None)
    if found is None:
        raise PieceNotFound()
    inside = {item["id"] for item in [*h["ends"], *h["nodes"]] if item["assembly"] == found["number"]}
    wires = [w for w in h["wires"] if w["a"]["at"] in inside]
    grouped = {w.get(key) for w in wires for key in ("cable", "twist")}
    return {**h, "name": f"{h['name']} {found['name']}", "whole": h, "bom": found["bom"],
            "ends": [e for e in h["ends"] if e["id"] in inside], "nodes": [n for n in h["nodes"] if n["id"] in inside],
            "bundles": [b for b in h["bundles"] if b["a"] in inside], "wires": wires,
            "cables": [c for c in h["cables"] if c["id"] in grouped]}


def place_names(h: Mapping[str, Any]) -> dict[str, str]:
    """What each place is called next to its designator."""
    called = designators(h.get("whole", h))
    return {p["id"]: p.get("name") or p.get("label") or (f"Mates {called[p['mate']]}" if p.get("mate") else "")
            for p in [*h["ends"], *h["nodes"]]}


def designators(h: Mapping[str, Any]) -> dict[str, str]:
    return {item["id"]: item["designator"] for key in ("ends", "nodes", "bundles", "wires", "cables") for item in h[key]}


def _pin(end: Mapping[str, Any]) -> str:
    return end.get("cavity") or LANDS.get(end.get("land") or "", "")


def wire_rows(h: Mapping[str, Any]) -> list[Row]:
    """One row per wire, in the harness's order."""
    names, called = place_names(h), designators(h)
    pins = {(e["id"], p["number"]): p for e in h["ends"] for p in e["pins"]}
    rows = []
    for w in h["wires"]:
        row: Row = {"wire": w["designator"], "signal": w.get("signal")}
        for side, end in (("from", w["a"]), ("to", w["b"])):
            row |= {side: called[end["at"]], f"{side}_connector": names[end["at"]], f"{side}_pin": _pin(end),
                    f"{side}_pin_name": (pins.get((end["at"], end.get("cavity"))) or {}).get("name")}
        rows.append(row | {
            "awg": w.get("gauge"), "color": w.get("color"), "stripe": w.get("stripe"), "part": w.get("cutFrom"),
            "cable": called.get(w.get("cable") or ""), "core": w.get("core"), "twist": called.get(w.get("twist") or ""),
            "label": w.get("label"), "markers": w.get("markers") or [], "cut_length_mm": w.get("cutMm"),
            "length_source": SOURCES[w.get("lengthBasis")], "bundles": [called[b] for b in w["route"]],
            "assembly": w["assembly"], "note": w.get("note"),
        })
    return rows


def _status(pin: Mapping[str, Any], wired: bool) -> str:
    if pin.get("reserved"):
        return "Reserved"
    return "Wired" if wired else "Plugged" if pin.get("plug") else "Empty"


def end_rows(h: Mapping[str, Any], end: Mapping[str, Any]) -> list[Row]:
    """Every cavity of an end in the connector's order, a row for each wire on it, then the wires that take none."""
    called = designators(h)
    wires = {w["id"]: w for w in h["wires"]}

    def row(pin: Mapping[str, Any], wire: Mapping[str, Any] | None, land: str = "") -> Row:
        out: Row = {"connector": end["designator"], "name": end.get("name") or end.get("label"), "part": end.get("part"),
                    "pin": land or pin["number"], "pin_name": pin.get("name"), "net": pin.get("net"),
                    "status": "Wired" if land else _status(pin, wire is not None),
                    "contact": pin.get("contact"), "seal": pin.get("seal"), "plug": pin.get("plug")}
        if wire is not None:
            here = wire["a"]["at"] == end["id"] and (land or wire["a"].get("cavity") == pin["number"])
            far = wire["b"] if here else wire["a"]
            out |= {"wire": wire["designator"], "signal": wire.get("signal"), "awg": wire.get("gauge"),
                    "color": wire.get("color"), "stripe": wire.get("stripe"), "to": called[far["at"]], "to_pin": _pin(far)}
        return out

    rows, seen = [], set()
    for pin in end["pins"]:
        seen.update(pin["wires"])
        rows += [row(pin, wires[w]) for w in pin["wires"]] or [row(pin, None)]
    for wire in h["wires"]:
        for side in (wire["a"], wire["b"]):
            if side["at"] == end["id"] and (side.get("land") or (wire["id"] not in seen and not side.get("cavity"))):
                rows.append(row({"number": ""}, wire, LANDS.get(side.get("land") or "", "Joined")))
    return rows


def connector_rows(h: Mapping[str, Any]) -> list[Row]:
    return [row for end in h["ends"] for row in end_rows(h, end)]


def mating_rows(h: Mapping[str, Any]) -> list[Row]:
    """What plugs into what on assembly: every connector into its board, and each patch pair once."""
    whole = h.get("whole", h)
    ends = {e["id"]: e for e in whole["ends"]}
    pieces = {e: p["name"] for p in whole["assemblies"] for e in p["ends"]}
    rows, seen = [], set()
    for end in h["ends"]:
        if end["kind"] not in ("connector", "inline") or end["id"] in seen:
            continue
        mate = ends.get(end.get("mate") or "", {})
        seen.add(mate.get("id"))
        rows.append({"connector": end["designator"], "label": end.get("label"), "part": end.get("part"), "piece": pieces.get(end["id"]),
                     "mates": mate.get("designator") or end.get("name"), "mates_label": mate.get("label"), "mates_part": mate.get("part"),
                     "mates_piece": pieces.get(mate.get("id", "")), "pins": len(end["pins"])})
    return rows


def bom_rows(h: Mapping[str, Any]) -> list[Row]:
    """The engine's count. ``length_mm`` is what is known; it is empty when no piece's length is."""
    return [{
        "kind": b["kind"], "mpn": b.get("mpn"), "manufacturer": b.get("manufacturer"), "description": b.get("description"),
        "quantity": b["quantity"], "length_mm": b.get("lengthMm") if b["quantity"] > b["unknownLengths"] else None,
        "unknown_lengths": b["unknownLengths"], "used_on": b["items"],
    } for b in h["bom"]]


def _cell(value: Any) -> str:
    if isinstance(value, list):
        return " ".join(str(v) for v in value)
    return number(value) if isinstance(value, float) else "" if value is None else str(value)


def csv_text(columns: Iterable[str], rows: Iterable[Row]) -> str:
    columns = tuple(columns)
    out = io.StringIO()
    writer = csv.writer(out, lineterminator="\n")
    writer.writerow(columns)
    writer.writerows([_cell(row.get(column)) for column in columns] for row in rows)
    return out.getvalue()


#: File name → its columns and rows.
TABLES = {
    "wires.csv": (WIRE_COLUMNS, wire_rows),
    "connectors.csv": (CONNECTOR_COLUMNS, connector_rows),
    "bom.csv": (BOM_COLUMNS, bom_rows),
    "matings.csv": (MATING_COLUMNS, mating_rows),
}

__all__ = ["BOM_COLUMNS", "CONNECTOR_COLUMNS", "HarnessNotFound", "LANDS", "MATING_COLUMNS", "PieceNotFound", "SOURCES", "TABLES", "WIRE_COLUMNS", "bom_rows",
           "connector_rows", "csv_text", "designators", "end_rows", "harness", "mating_rows", "number", "piece", "place_names", "wire_rows"]
