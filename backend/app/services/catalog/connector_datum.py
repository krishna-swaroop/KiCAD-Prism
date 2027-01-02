"""A connector part's mating datum.

Every connector has one mating datum, written in its footprint's library frame
(mm, KiCad's Y down, Z up from the footprint plane):

- **Origin** ``x y z``: the centre of the pin field, projected onto the
  housing's front face;
- **Normal**: the mating direction, out of the front face towards the partner;
- **Key**: the housing's long axis, signed towards pin 1.

A direction is an axis token (``+X``, ``-z``) or a vector ``(nx, ny, nz)``,
normalised on reading. Normal and Key must be perpendicular.

On a catalog connector part the three are metadata fields in the
``connector-datum`` group, stored in the revision's ``extra_fields`` and seeded
by catalog migration 26, so they are versioned and reviewed with the revision.
The group also holds the connector's **mount**: ``board`` or
``panel`` (rigid, placed with a body), ``cable`` (it ends a cable) or
``stack-through`` (on a board, and it takes another board on each side).
A device writes the same grammar in its own symbol fields
(``Prism.<conn>.Origin`` …), which is why the parsers here are public.
"""

from __future__ import annotations

import math
import re
from dataclasses import dataclass
from typing import Any, Mapping

GROUP = "connector-datum"
ORIGIN = "connector_datum_origin"
NORMAL = "connector_datum_normal"
KEY = "connector_datum_key"
MOUNT = "connector_mount"
#: A board connector with its socket above the board and the same pins below it, as PC/104 has: a board goes on each side.
STACK_THROUGH = "stack-through"
#: The mounts migration 26 seeded before stack-through, for migration 34 to know an unchanged list.
FIRST_MOUNTS = ("board", "panel", "cable")
MOUNTS = (*FIRST_MOUNTS, STACK_THROUGH)

#: (field key, label, unit) seeded by catalog migration 26.
DATUM_FIELDS: tuple[tuple[str, str, str], ...] = (
    (ORIGIN, "Datum origin", "mm"),
    (NORMAL, "Datum normal", ""),
    (KEY, "Datum key", ""),
)

#: Every field migration 26 seeds in the group: (key, label, type, unit, enum values).
SEEDED_FIELDS: tuple[tuple[str, str, str, str, tuple[str, ...]], ...] = (
    *((key, label, "text", unit, ()) for key, label, unit in DATUM_FIELDS),
    (MOUNT, "Connector mount", "enum", "", MOUNTS),
)

Vector = tuple[float, float, float]

#: |Normal · Key| above this is not perpendicular (about 0.6°).
PERPENDICULAR_TOLERANCE = 0.01

_AXES: dict[str, Vector] = {"X": (1.0, 0.0, 0.0), "Y": (0.0, 1.0, 0.0), "Z": (0.0, 0.0, 1.0)}
_AXIS = re.compile(r"^([+-]?)([XYZ])$", re.IGNORECASE)
_NUMBER = r"[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?"
_VECTOR = re.compile(rf"^\(\s*({_NUMBER})\s*[, ]\s*({_NUMBER})\s*[, ]\s*({_NUMBER})\s*\)$")
_ORIGIN = re.compile(rf"^({_NUMBER})[\s,]+({_NUMBER})[\s,]+({_NUMBER})$")


class DatumError(ValueError):
    """A datum value that cannot be read; the message names the field and why."""


@dataclass(frozen=True)
class Datum:
    origin: Vector
    normal: Vector
    key: Vector

    def as_dict(self) -> dict[str, list[float]]:
        return {"origin": list(self.origin), "normal": list(self.normal), "key": list(self.key)}


def parse_origin(text: str) -> Vector:
    """``"x y z"`` (spaces or commas) in mm."""

    match = _ORIGIN.match(text.strip())
    if not match:
        raise DatumError(f"expected three numbers in mm, got {text!r}")
    values = tuple(float(part) for part in match.groups())
    if not all(math.isfinite(value) for value in values):
        raise DatumError(f"expected finite numbers, got {text!r}")
    return values  # type: ignore[return-value]


def parse_direction(text: str) -> Vector:
    """An axis token (``+X``, ``-z``) or a vector ``(nx, ny, nz)``, as a unit vector."""

    raw = text.strip()
    axis = _AXIS.match(raw)
    if axis:
        sign = -1.0 if axis.group(1) == "-" else 1.0
        return tuple(sign * part for part in _AXES[axis.group(2).upper()])  # type: ignore[return-value]
    vector = _VECTOR.match(raw)
    if not vector:
        raise DatumError(f"expected an axis such as +X or a vector (nx, ny, nz), got {text!r}")
    values = tuple(float(part) for part in vector.groups())
    length = math.sqrt(sum(part * part for part in values))
    if not math.isfinite(length) or length == 0:
        raise DatumError(f"a direction needs a non-zero length, got {text!r}")
    return tuple(part / length for part in values)  # type: ignore[return-value]


def datum(origin: str, normal: str, key: str) -> Datum:
    """A datum from its three texts; raises :class:`DatumError` naming the bad one."""

    parsed: dict[str, Any] = {}
    for name, text, parse in (("Origin", origin, parse_origin), ("Normal", normal, parse_direction),
                              ("Key", key, parse_direction)):
        try:
            parsed[name] = parse(text)
        except DatumError as error:
            raise DatumError(f"{name}: {error}") from None
    dot = sum(a * b for a, b in zip(parsed["Normal"], parsed["Key"]))
    if abs(dot) > PERPENDICULAR_TOLERANCE:
        raise DatumError("Normal and Key must be perpendicular")
    return Datum(parsed["Origin"], parsed["Normal"], parsed["Key"])


def part_datum(extra_fields: Mapping[str, Any]) -> Datum | None:
    """A catalog part's datum, or None when it has none of the three fields.

    Raises :class:`DatumError` when some are set but the datum cannot be read
    (missing one, unparseable, or not perpendicular).
    """

    texts = {name: str(extra_fields.get(name) or "").strip() for name in (ORIGIN, NORMAL, KEY)}
    if not any(texts.values()):
        return None
    missing = [label for name, label, _unit in DATUM_FIELDS if not texts[name]]
    if missing:
        raise DatumError(f"missing {', '.join(missing)}")
    return datum(texts[ORIGIN], texts[NORMAL], texts[KEY])


def part_mount(extra_fields: Mapping[str, Any]) -> str | None:
    """A catalog part's mount (one of :data:`MOUNTS`), or None when unset or unknown."""

    value = str(extra_fields.get(MOUNT) or "").strip().lower()
    return value if value in MOUNTS else None
