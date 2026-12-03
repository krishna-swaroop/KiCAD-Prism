"""A board's system interface at one commit (design note §3.1).

The bundle is not changed for System Builder V4. Two projections that every
bundle already holds are combined here:

- ``projections/system-interface.json`` (``prism.system_interface.v1``): per
  component, the MPN, the pins with their schematic and board nets, pin names
  and types, the footprint placement, the pads in the board frame and the 3D
  model reference;
- ``projections/occurrences.json``: every symbol's fields, keyed by the same
  KIID paths.

On top of them this module decides which components are connectors (D6, D18)
and gives each pad in the footprint's library frame, which the catalog's
connector datum is written in (D15). v1's own ``candidate`` field follows the
removed V1 rules and is ignored.
"""

from __future__ import annotations

import math
import re
from dataclasses import dataclass, field
from typing import Any, Iterable, Mapping

from app.services.design_bundle import consumer

SYSTEM_INTERFACE = "projections/system-interface.json"
OCCURRENCES = "projections/occurrences.json"
MEMBERS = (SYSTEM_INTERFACE, OCCURRENCES)
CONSUMER = "SYSTEMS"

#: ``Prism.Connector`` after folding: case and punctuation do not matter.
CONNECTOR_FIELD = "prismconnector"
_YES = frozenset({"yes", "true", "1"})
_NO = frozenset({"no", "false", "0"})

#: Footprint-frame coordinates are rounded like v1's board frame (1e-4 mm).
_DECIMALS = 4

Point = tuple[float, float]


@dataclass(frozen=True)
class Pad:
    """A footprint pad. ``number`` is ``""`` for an unnumbered (mechanical) pad."""

    number: str
    #: Board frame, +y up, as v1 gives it.
    board_mm: Point
    #: The footprint's library frame (KiCad's Y down, front side), as in its ``.kicad_mod``.
    footprint_mm: Point


@dataclass(frozen=True)
class Pin:
    number: str
    nets: tuple[str, ...]
    pcb_nets: tuple[str, ...] | None
    names: tuple[str, ...]
    types: tuple[str, ...]
    power_net: bool


@dataclass(frozen=True)
class Placement:
    side: str
    #: Footprint anchor in the board frame, +y up.
    position_mm: Point
    rotation_deg: float
    footprint_name: str
    pads: tuple[Pad, ...]
    model: Mapping[str, Any] | None


@dataclass(frozen=True)
class Component:
    reference: str
    port_key: str
    member_keys: tuple[str, ...]
    lib_id: str
    footprint: str
    value: str
    mpn: str | None
    dnp: bool
    fields: Mapping[str, str]
    connector: bool
    #: ``field``, ``library``, ``catalog`` or ``none``.
    reason: str
    pins: tuple[Pin, ...]
    placement: Placement | None


@dataclass(frozen=True)
class Diagnostic:
    code: str
    reference: str
    detail: str


@dataclass(frozen=True)
class BoardInterface:
    has_pcb: bool
    thickness_mm: float | None
    outline_mm: tuple[Point, Point] | None
    components: tuple[Component, ...]
    diagnostics: tuple[Diagnostic, ...] = field(default=())

    @property
    def connectors(self) -> tuple[Component, ...]:
        return tuple(component for component in self.components if component.connector)

    def component(self, reference: str) -> Component | None:
        return next((item for item in self.components if item.reference == reference), None)


def _fold(name: str) -> str:
    return re.sub(r"[^a-z0-9]", "", name.casefold())


def _library(identifier: str) -> str:
    return identifier.split(":", 1)[0] if ":" in identifier else ""


def _is_test_point(lib_id: str) -> bool:
    return lib_id.rsplit(":", 1)[-1].casefold().startswith("testpoint")


def connector_field(fields: Mapping[str, str]) -> str | None:
    """The raw ``Prism.Connector`` value, or None when the symbol has no such field."""

    for name, value in fields.items():
        if _fold(name) == CONNECTOR_FIELD:
            return value
    return None


def classify(
    lib_id: str,
    footprint: str,
    fields: Mapping[str, str],
    mpn: str | None,
    connector_mpns: frozenset[str] = frozenset(),
) -> tuple[bool, str]:
    """Whether a component is a system connector, and why (D6, D18).

    In order: ``Prism.Connector`` yes or no; a test point is never one; a lib id
    or footprint library named ``Connector…``; an MPN the catalog files as a
    connector (``connector_mpns``, casefolded). The reference designator plays
    no part. An unreadable ``Prism.Connector`` value falls through to the other
    rules (and is reported by :func:`compose`).
    """

    explicit = (connector_field(fields) or "").strip().casefold()
    if explicit in _YES:
        return True, "field"
    if explicit in _NO:
        return False, "field"
    if _is_test_point(lib_id):
        return False, "none"
    for identifier in (lib_id, footprint):
        if _library(identifier).casefold().startswith("connector"):
            return True, "library"
    if mpn and mpn.strip().casefold() in connector_mpns:
        return True, "catalog"
    return False, "none"


def footprint_frame(board_mm: Iterable[float], position_mm: Iterable[float], rotation_deg: float, side: str) -> Point:
    """A board-frame pad position in its footprint's library frame.

    v1 writes ``x = fx + lx·c + ly·s`` and ``y = −(fy − lx·s + ly·c)`` for the
    file-local ``(lx, ly)``, anchor ``(fx, fy)`` (KiCad's Y down) and
    ``c, s = cos, sin(rotation)``. This inverts it. A footprint on the back is
    stored with its library Y negated (checked on a KiCad-saved board), so the
    back side negates ``ly`` once more.
    """

    x, y_up = board_mm
    anchor_x, anchor_y_up = position_mm
    angle = math.radians(rotation_deg)
    c, s = math.cos(angle), math.sin(angle)
    dx = x - anchor_x
    dy = -y_up + anchor_y_up
    local_x = dx * c - dy * s
    local_y = dx * s + dy * c
    if side == "bottom":
        local_y = -local_y
    return (_round(local_x), _round(local_y))


def _round(value: float) -> float:
    rounded = round(value, _DECIMALS)
    return 0.0 if rounded == 0 else rounded


def _pair(values: Any) -> Point:
    return (float(values[0]), float(values[1]))


def _fields_by_key(occurrences: Mapping[str, Any]) -> dict[str, Mapping[str, str]]:
    return {str(symbol["kiidPath"]): symbol.get("properties") or {} for symbol in occurrences.get("symbols", ())}


def _fields_for(component: Mapping[str, Any], by_key: Mapping[str, Mapping[str, str]]) -> Mapping[str, str]:
    """The symbol fields of a component: its port unit's, else the first unit found."""

    for key in (component["portKey"], *component.get("memberKeys", ())):
        if key in by_key:
            return dict(by_key[key])
    return {}


def _placement(geometry: Mapping[str, Any] | None) -> Placement | None:
    if not geometry:
        return None
    position = _pair(geometry["positionMm"])
    rotation = float(geometry["rotationDeg"])
    side = str(geometry["side"])
    pads = tuple(
        Pad(
            number=str(pad["pad"]),
            board_mm=_pair(pad["positionMm"]),
            footprint_mm=footprint_frame(pad["positionMm"], position, rotation, side),
        )
        for pad in geometry.get("pads", ())
    )
    return Placement(
        side=side,
        position_mm=position,
        rotation_deg=rotation,
        footprint_name=str(geometry.get("footprintName") or ""),
        pads=pads,
        model=geometry.get("model"),
    )


def _pin(pin: Mapping[str, Any]) -> Pin:
    pcb = pin.get("pcbNets")
    return Pin(
        number=str(pin["pad"]),
        nets=tuple(pin.get("nets") or ()),
        pcb_nets=None if pcb is None else tuple(pcb),
        names=tuple(pin.get("pinNames") or ()),
        types=tuple(pin.get("pinTypes") or ()),
        power_net=bool(pin.get("powerNet")),
    )


def compose(
    system_interface: Mapping[str, Any],
    occurrences: Mapping[str, Any],
    connector_mpns: Iterable[str] = (),
) -> BoardInterface:
    """The board interface from the two projections (pure; no I/O)."""

    mpns = frozenset(mpn.strip().casefold() for mpn in connector_mpns if mpn)
    by_key = _fields_by_key(occurrences)
    components: list[Component] = []
    diagnostics: list[Diagnostic] = []
    for item in system_interface.get("components", ()):
        fields = _fields_for(item, by_key)
        raw = connector_field(fields)
        if raw is not None and raw.strip().casefold() not in _YES | _NO:
            diagnostics.append(
                Diagnostic("connector-field-invalid", str(item["reference"]), f"Prism.Connector = {raw!r}")
            )
        is_connector, reason = classify(
            str(item["libId"]), str(item.get("footprint") or ""), fields, item.get("mpn"), mpns
        )
        components.append(
            Component(
                reference=str(item["reference"]),
                port_key=str(item["portKey"]),
                member_keys=tuple(item.get("memberKeys") or (item["portKey"],)),
                lib_id=str(item["libId"]),
                footprint=str(item.get("footprint") or ""),
                value=str(item.get("value") or ""),
                mpn=item.get("mpn"),
                dnp=bool(item.get("dnp")),
                fields=fields,
                connector=is_connector,
                reason=reason,
                pins=tuple(_pin(pin) for pin in item.get("pins", ())),
                placement=_placement(item.get("geometry")),
            )
        )
    outline = system_interface.get("boardOutlineMm")
    return BoardInterface(
        has_pcb=bool(system_interface.get("hasPcb")),
        thickness_mm=system_interface.get("boardThicknessMm"),
        outline_mm=None if not outline else (_pair(outline["minMm"]), _pair(outline["maxMm"])),
        components=tuple(components),
        diagnostics=tuple(diagnostics),
    )


def mpns(system_interface: Mapping[str, Any]) -> list[str]:
    """Every component MPN in a ``system-interface`` projection, for the catalog lookup of rule 4."""

    return sorted({str(item["mpn"]) for item in system_interface.get("components", ()) if item.get("mpn")})


def load(project_id: str, commit: str, *, requested_by: str = "") -> tuple[dict[str, Any], dict[str, Any]]:
    """The two projections at ``commit``, for :func:`compose` once the catalog is asked about their MPNs.

    Raises ``DesignDataPending`` / ``DesignDataFailed`` like :func:`read`.
    """

    answer = consumer.bundle_read(CONSUMER, project_id, commit, MEMBERS, requested_by=requested_by)
    return answer.json(SYSTEM_INTERFACE), answer.json(OCCURRENCES)


def read(
    project_id: str,
    commit: str,
    *,
    connector_mpns: Iterable[str] = (),
    requested_by: str = "",
) -> BoardInterface:
    """The board interface at ``commit``.

    Raises the bundle's typed answers: ``DesignDataPending`` while the bundle
    builds (HTTP 202) and ``DesignDataFailed`` when it cannot (HTTP 422).
    """

    answer = consumer.bundle_read(CONSUMER, project_id, commit, MEMBERS, requested_by=requested_by)
    return compose(answer.json(SYSTEM_INTERFACE), answer.json(OCCURRENCES), connector_mpns)
