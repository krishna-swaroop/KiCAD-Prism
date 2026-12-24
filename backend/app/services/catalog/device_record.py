"""A bought-out device's record: what its maker's ICD says about its connectors.

A device is a catalog component of kind ``device``. It has no symbol or footprint; its
revision's ``interface_json`` holds this record instead, so it is versioned, reviewed and
released with everything else about the component.

Places are in the 3D model's own frame, mm, Z up, as a mechanical drawing gives them.
:func:`build` turns the record into the interface ``device_interface`` reads from a symbol,
which is what a system uses, and into its findings.
"""

from __future__ import annotations

import math
from typing import Annotated, Any

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, field_validator, model_validator

from app.services.catalog import device_interface as di

SCHEMA = "prism.device_record.v1"
KIND = "device"

_Text = StringConstraints(strip_whitespace=True, min_length=1, max_length=120)
Mpn = Annotated[str, _Text]
Coordinate = Annotated[float, Field(ge=-1e6, le=1e6, allow_inf_nan=False)]
Vector = tuple[Coordinate, Coordinate, Coordinate]

#: |normal · key| above this is not perpendicular (about 0.6°).
_PERPENDICULAR = 0.01


def _unit(vector: Vector) -> Vector:
    length = math.sqrt(sum(v * v for v in vector))
    if length < 1e-6:
        raise ValueError("a direction cannot be zero")
    return tuple(round(v / length, 9) + 0.0 for v in vector)  # type: ignore[return-value]


def _distinct(values: list[str]) -> list[str]:
    return list({v.casefold(): v for v in reversed(values)}.values())[::-1]


class DevicePlace(BaseModel):
    """Where a connector is on the device's 3D model."""

    model_config = ConfigDict(extra="forbid")

    #: The middle of its mating face, x, y and z in mm.
    pointMm: Vector
    #: The way its mating part comes off it.
    normal: Vector
    #: The way pin 1 is along the connector, across ``normal``; null when it is not known.
    key: Vector | None = None

    @field_validator("normal", "key")
    @classmethod
    def _one_long(cls, value: Vector | None) -> Vector | None:
        return None if value is None else _unit(value)

    @model_validator(mode="after")
    def _across(self) -> "DevicePlace":
        if self.key is not None and abs(sum(a * b for a, b in zip(self.normal, self.key, strict=True))) > _PERPENDICULAR:
            raise ValueError("pin 1's direction must be across the mating direction")
        return self


class DevicePin(BaseModel):
    model_config = ConfigDict(extra="forbid")

    number: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=40, pattern="^[^/]*$")]
    name: Annotated[str, StringConstraints(strip_whitespace=True, max_length=120)] = ""
    #: The device's pins with the same label, on any connector, are one net inside it.
    joined: Annotated[str, StringConstraints(strip_whitespace=True, max_length=120)] = ""
    #: The maker says to leave it open.
    noConnect: bool = False

    @model_validator(mode="after")
    def _open_or_joined(self) -> "DevicePin":
        if self.noConnect and self.joined:
            raise ValueError(f"pin {self.number} is joined and do not connect")
        return self


class DeviceConnector(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120, pattern="^[^/]*$")]
    #: The part number of the connector on the device.
    part: Annotated[str, StringConstraints(strip_whitespace=True, max_length=120)] = ""
    #: The part numbers it mates with, the preferred one first.
    matingParts: list[Mpn] = Field(default_factory=list, max_length=50)
    #: The contacts its mating part takes; a harness picks one by the size of its wire.
    contacts: list[Mpn] = Field(default_factory=list, max_length=50)
    backshell: Annotated[str, StringConstraints(strip_whitespace=True, max_length=120)] = ""
    at: DevicePlace | None = None
    #: In the maker's order.
    pins: list[DevicePin] = Field(default_factory=list, max_length=2000)

    @field_validator("matingParts", "contacts")
    @classmethod
    def _once(cls, value: list[str]) -> list[str]:
        return _distinct(value)

    @model_validator(mode="after")
    def _own_numbers(self) -> "DeviceConnector":
        numbers = [p.number for p in self.pins]
        if len(set(numbers)) != len(numbers):
            twice = next(n for n in numbers if numbers.count(n) > 1)
            raise ValueError(f"{self.name} has pin {twice} twice")
        return self


class DeviceRecord(BaseModel):
    model_config = ConfigDict(extra="forbid")

    connectors: list[DeviceConnector] = Field(default_factory=list, max_length=200)

    @model_validator(mode="after")
    def _own_names(self) -> "DeviceRecord":
        names = [c.name for c in self.connectors]
        if len(set(names)) != len(names):
            raise ValueError(f"{next(n for n in names if names.count(n) > 1)} is there twice")
        return self

    @model_validator(mode="after")
    def _joined_to_something(self) -> "DeviceRecord":
        on: dict[str, list[str]] = {}
        for connector in self.connectors:
            for pin in connector.pins:
                if pin.joined:
                    on.setdefault(pin.joined, []).append(f"{connector.name}.{pin.number}")
        alone = next((pins[0] for pins in on.values() if len(pins) < 2), None)
        if alone:
            raise ValueError(f"{alone} is joined to no other pin")
        return self


def stored(record: DeviceRecord) -> dict[str, Any]:
    return {"schema": SCHEMA, **record.model_dump(mode="json")}


def _across(normal: list[float]) -> list[float]:
    """Some direction across ``normal``: the axis furthest from it, squared up."""
    axis = min(range(3), key=lambda i: abs(normal[i]))
    along = normal[axis]
    return list(_unit(tuple((1.0 if i == axis else 0.0) - along * normal[i] for i in range(3))))  # type: ignore[arg-type]


def _datum(at: dict[str, Any] | None) -> dict[str, list[float]] | None:
    """The place in the frame datums are written in: KiCad's, where Y runs down."""
    if at is None:
        return None

    def down(vector: Any) -> list[float]:
        x, y, z = vector
        return [x, -y + 0.0, z]

    return {"origin": down(at["pointMm"]), "normal": down(at["normal"]), "key": down(at.get("key") or _across(at["normal"]))}


def build(document: dict[str, Any], *, has_model: bool) -> di.Parsed:
    """The device interface of a stored record, and what is missing from it."""
    connectors = document.get("connectors") or []
    findings: list[dict[str, Any]] = []

    def say(code: str, severity: str, message: str, name: str | None = None) -> None:
        findings.append(di.finding(code, severity, message, name))

    if not connectors:
        say("device.no-connectors", di.ERROR, "No connectors")
    if not has_model:
        say("device.model-missing", di.WARNING, "No 3D model")
    out = []
    for c in connectors:
        name = c["name"]
        if not c["pins"]:
            say("device.no-pins", di.ERROR, "No pins", name)
        if not c["part"]:
            say("device.part-missing", di.WARNING, "No part number", name)
        if not c["matingParts"]:
            say("device.mating-part-missing", di.WARNING, "No mating part", name)
        if c["at"] is None:
            say("device.not-placed", di.WARNING, "Not placed", name)
        out.append({
            "name": name, "part": c["part"], "matingParts": c["matingParts"], "contacts": c["contacts"],
            "backshell": c["backshell"], "datum": _datum(c["at"]),
            "pins": [{"number": f"{name}-{p['number']}", "pin": p["number"], "name": p["name"],
                      "type": "no_connect" if p.get("noConnect") else "", **({"joined": p["joined"]} if p.get("joined") else {})}
                     for p in c["pins"]],
            "pads": [],
        })
    # The one placement its model has: as the file is.
    models = [{"file": "", "offset": [0, 0, 0], "rotate": [0, 0, 0], "scale": [1, 1, 1]}] if has_model else []
    return di.Parsed(True, {"schema": di.SCHEMA, "symbol": "", "footprint": "", "connectors": out, "models": models}, findings)


__all__ = ["KIND", "DeviceConnector", "DevicePin", "DevicePlace", "DeviceRecord", "build", "stored"]
