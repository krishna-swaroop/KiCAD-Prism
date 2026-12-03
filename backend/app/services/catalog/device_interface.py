"""A system device's interface, read from its symbol and footprint (System Builder V4, scope D12, D20, §9).

A device is an ordinary catalog part whose symbol carries per-connector fields
``Prism.<conn>.Part``, ``.MatingPart``, ``.Origin``, ``.Normal`` and ``.Key``.
Its numbered pins and pads are ``<conn>-<pin>`` (``P1-3``, ``P1-SH``); pads with
no number are mechanical and ignored.

:func:`parse` turns the two files into the interface (connectors, their pins
with name and electrical type, their pads with positions in footprint
coordinates, and the datum fields) plus the findings that need nothing but the
files: the structural §9.3 rules (errors) and an ambiguous key (warning). The
rules that look at other catalog parts run when the interface is read
(``device_store.readiness``), because those parts change on their own.
"""

from __future__ import annotations

from dataclasses import dataclass
import math
from pathlib import Path
import re
from typing import Any

from app.services.catalog.connector_datum import DatumError, datum

SCHEMA = "prism.device_interface.v1"
#: Bump when parsing or the stored findings change; older rows are parsed again on read.
PARSER_VERSION = 1

ERROR = "error"
WARNING = "warning"

FIELDS = ("Part", "MatingPart", "Origin", "Normal", "Key")
_FIELD = re.compile(r"^Prism\.([A-Za-z][A-Za-z0-9]*)\.(Part|MatingPart|Origin|Normal|Key)$")
_NUMBER = re.compile(r"^([A-Za-z][A-Za-z0-9]*)-(.+)$")
#: Pin-field extents within this of each other make a square housing, mm.
SQUARE_TOLERANCE_MM = 0.05


@dataclass(frozen=True)
class Parsed:
    is_device: bool
    interface: dict[str, Any] | None
    findings: list[dict[str, Any]]


def finding(code: str, severity: str, message: str, connector: str | None = None) -> dict[str, Any]:
    return {"code": code, "severity": severity, "connector": connector, "message": message}


def _natural(text: str) -> tuple:
    return tuple(int(part) if part.isdigit() else part for part in re.split(r"(\d+)", text))


def device_fields(properties: dict[str, str]) -> dict[str, dict[str, str]]:
    """``conn -> {field: value}`` for every ``Prism.<conn>.<field>`` symbol property."""
    found: dict[str, dict[str, str]] = {}
    for key, value in properties.items():
        match = _FIELD.match(key.strip())
        if match:
            found.setdefault(match.group(1), {})[match.group(2)] = str(value or "").strip()
    return found


def _split(number: str) -> tuple[str, str] | None:
    match = _NUMBER.match(number)
    return (match.group(1), match.group(2)) if match else None


def _key_ambiguous(pads: list[dict[str, Any]], pin_one: dict[str, Any] | None, normal: tuple) -> bool:
    """A square pin field with pin 1 on a diagonal leaves the key axis open (scope §9.1).

    Judged only for a connector that mates along the footprint's Z axis, where the pads
    lie in the mating face; a right-angle connector's face is not in the pad plane.
    """
    if pin_one is None or len(pads) < 2 or abs(abs(normal[2]) - 1.0) > 1e-6:
        return False
    xs = [pad["x"] for pad in pads]
    ys = [pad["y"] for pad in pads]
    width, height = max(xs) - min(xs), max(ys) - min(ys)
    if abs(width - height) > SQUARE_TOLERANCE_MM:
        return False
    cx, cy = (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2
    return abs(abs(pin_one["x"] - cx) - abs(pin_one["y"] - cy)) <= SQUARE_TOLERANCE_MM


def build(
    *,
    symbol_name: str,
    properties: dict[str, str],
    pins: list[dict[str, str]],
    footprint_name: str,
    pads: list[dict[str, Any]],
    has_model: bool,
    models: list[dict[str, Any]] | None = None,
) -> Parsed:
    """The interface and file-only findings from already-read symbol and footprint data.

    ``pins`` are ``{number, name, type}``; ``pads`` are ``{number, x, y}`` in footprint mm;
    ``models`` are the footprint's ``(model)`` placements ``{file, offset, rotate, scale}``.
    A part with no ``Prism.<conn>.*`` field is not a device.
    """
    fields = device_fields(properties)
    if not fields:
        return Parsed(False, None, [])
    findings: list[dict[str, Any]] = []
    by_conn_pins: dict[str, list[dict[str, Any]]] = {}
    by_conn_pads: dict[str, list[dict[str, Any]]] = {}
    for kind, items, target in (("pin", pins, by_conn_pins), ("pad", pads, by_conn_pads)):
        for item in items:
            number = str(item.get("number") or "").strip()
            if not number:
                continue
            split = _split(number)
            if split is None:
                findings.append(finding("device.pin-pattern", ERROR, f"{kind} {number} is not <conn>-<pin>"))
                continue
            target.setdefault(split[0], []).append({**item, "number": number, "pin": split[1]})
    symbol_numbers = {p["number"] for items in by_conn_pins.values() for p in items}
    pad_numbers = {p["number"] for items in by_conn_pads.values() for p in items}
    for number in sorted(symbol_numbers - pad_numbers, key=_natural):
        findings.append(finding("device.pin-pad-mismatch", ERROR, f"symbol pin {number} has no pad",
                                _split(number)[0]))
    for number in sorted(pad_numbers - symbol_numbers, key=_natural):
        findings.append(finding("device.pin-pad-mismatch", ERROR, f"pad {number} has no symbol pin",
                                _split(number)[0]))
    if not has_model:
        findings.append(finding("device.model-missing", ERROR, "no 3D model is attached"))

    connectors = []
    for name in sorted(set(fields) | set(by_conn_pins) | set(by_conn_pads), key=_natural):
        values = fields.get(name, {})
        conn_pins = sorted(by_conn_pins.get(name, []), key=lambda p: _natural(p["pin"]))
        conn_pads = sorted(by_conn_pads.get(name, []), key=lambda p: _natural(p["pin"]))
        if not conn_pins and not conn_pads:
            findings.append(finding("device.field-orphan", ERROR, "fields for a connector with no pins", name))
        missing = [field for field in FIELDS if not values.get(field)]
        if (conn_pins or conn_pads) and missing:
            findings.append(finding("device.field-missing", ERROR, f"missing Prism.{name}.{', '.join(missing)}", name))
        parsed_datum = None
        if all(values.get(field) for field in ("Origin", "Normal", "Key")):
            try:
                parsed_datum = datum(values["Origin"], values["Normal"], values["Key"])
            except DatumError as error:
                findings.append(finding("device.datum-invalid", ERROR, str(error), name))
        pin_one = next((p for p in conn_pads if p["pin"] == "1"), None)
        if parsed_datum and _key_ambiguous(conn_pads, pin_one, parsed_datum.normal):
            findings.append(finding("device.key-ambiguous", WARNING,
                                    "square pin field with pin 1 on a diagonal: Key cannot be checked", name))
        connectors.append({
            "name": name,
            "part": values.get("Part", ""),
            "matingParts": [part.strip() for part in values.get("MatingPart", "").split(",") if part.strip()],
            "origin": values.get("Origin", ""),
            "normal": values.get("Normal", ""),
            "key": values.get("Key", ""),
            "datum": ({"origin": list(parsed_datum.origin), "normal": list(parsed_datum.normal),
                       "key": list(parsed_datum.key)} if parsed_datum else None),
            "pins": [{"number": p["number"], "pin": p["pin"], "name": p.get("name", ""), "type": p.get("type", "")}
                     for p in conn_pins],
            "pads": [{"number": p["number"], "pin": p["pin"], "x": p["x"], "y": p["y"]} for p in conn_pads],
        })
    interface = {"schema": SCHEMA, "symbol": symbol_name, "footprint": footprint_name, "connectors": connectors,
                 "models": list(models or [])}
    return Parsed(True, interface, findings)


def _symbol(path: Path, name: str) -> tuple[str, dict[str, str], list[dict[str, str]]]:
    from kicad_monkey.kicad_symbol_lib import KiCadSymbolLib

    library = KiCadSymbolLib.from_file(path)
    symbol = library.get_symbol(name) if name else None
    symbol = symbol or library.get_symbol(library.symbol_names()[0])
    properties = {str(p.key): str(p.value) for p in symbol.properties}
    pins: dict[str, dict[str, str]] = {}
    for pin in symbol.get_all_pins():
        number = str(pin.number or "").strip()
        if number and number not in pins:
            kind = getattr(pin.electrical_type, "value", pin.electrical_type)
            pins[number] = {"number": number, "name": str(pin.name or ""), "type": str(kind or "")}
    return str(symbol.name), properties, list(pins.values())


def _footprint(path: Path) -> tuple[str, list[dict[str, Any]], list[dict[str, Any]]]:
    from kicad_monkey import kicad_pcb_footprint, kicad_sexpr

    footprint = kicad_pcb_footprint.Footprint.from_sexp(kicad_sexpr.parse_sexp(path.read_text(encoding="utf-8")))
    pads: dict[str, dict[str, Any]] = {}
    for pad in footprint.pads:
        number = str(pad.number or "").strip()
        if number and number not in pads:
            x, y = float(pad.at_x or 0.0), float(pad.at_y or 0.0)
            if math.isfinite(x) and math.isfinite(y):
                pads[number] = {"number": number, "x": round(x, 4), "y": round(y, 4)}
    models = [{"file": str(model.path), "offset": list(model.offset), "rotate": list(model.rotate),
               "scale": list(model.scale)} for model in footprint.models]
    return str(footprint.library_link or path.stem), list(pads.values()), models


def parse(*, symbol_path: Path, symbol_name: str, footprint_path: Path, has_model: bool) -> Parsed:
    """Read the files and :func:`build` the interface. A file KiCad's parser cannot read is a device
    error only when the symbol could be read and declares device fields."""
    name, properties, pins = _symbol(symbol_path, symbol_name)
    if not device_fields(properties):
        return Parsed(False, None, [])
    try:
        footprint_name, pads, models = _footprint(footprint_path)
    except Exception as error:  # noqa: BLE001 - any parser failure is reported, not raised
        return Parsed(True, None, [finding("device.unreadable", ERROR, f"footprint cannot be read: {error}")])
    return build(symbol_name=name, properties=properties, pins=pins, footprint_name=footprint_name, pads=pads,
                 has_model=has_model, models=models)
