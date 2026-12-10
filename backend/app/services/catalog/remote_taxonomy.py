"""Derive the panel's taxonomy levels from the catalog's existing fields.

The panel browses one key: family → kind → mounting → size. The catalog does
not store all four levels as first-class fields yet, so this module maps what
it has (``category``, the ``extra_fields`` custom values and ``package_name``)
onto that key. It is deliberately a pure function so the mapping can be
unit-tested and replaced by canonical fields later.
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Any, Mapping

UNSPECIFIED = "Unspecified"

_CASE_SIZE = re.compile(r"(?i)(0402|0603|0805|1206|1210|1812|2220)")
_SMD_PACKAGE = re.compile(r"(?i)^[CR]\d{4}")
_TANTALUM_CASE = re.compile(r"(?i)^CTE-([A-E])")
_RADIAL_SIZE = re.compile(r"(?i)^CAP[_:\s]+(.+)$")
_FILM_PITCH = re.compile(r"(?i)P(\d+(?:\.\d+)?)")

_RESISTOR_KINDS: tuple[tuple[str, str], ...] = (
    ("сборк", "Резистивные сборки"),
    ("подстроеч", "Подстроечные резисторы"),
    ("термистор", "Термисторы"),
    ("варистор", "Варисторы"),
)

_THT_PACKAGE_PREFIXES = ("CAP", "FILM", "CBB", "K15", "K73", "JFW", "IONNISTR", "KNP")


@dataclass(frozen=True)
class RemoteTaxonomy:
    family: str
    kind: str
    mounting: str
    size: str


def _has_cyrillic(text: str) -> bool:
    return any("а" <= char.lower() <= "я" or char.lower() == "ё" for char in text)


def _resistor_kind(category: str) -> str | None:
    lower = category.casefold()
    if lower in {"резисторы", "resistors"}:
        return "General purpose"
    for needle, kind in _RESISTOR_KINDS:
        if needle in lower:
            return kind
    if "resistor" in lower and "network" in lower:
        return "Резистивные сборки"
    return None


def _mount_from_package(package: str) -> str:
    upper = package.upper()
    if _CASE_SIZE.search(upper) or _SMD_PACKAGE.match(upper) or upper.startswith("CTE-"):
        return "SMD"
    if (
        "RADIAL" in upper
        or "AXIAL" in upper
        or "THT" in upper
        or upper.startswith(_THT_PACKAGE_PREFIXES)
    ):
        return "THT"
    return UNSPECIFIED


def _size_from_package(package: str) -> str:
    text = package.strip()
    if not text:
        return UNSPECIFIED
    match = _CASE_SIZE.search(text)
    if match:
        return match.group(1)
    match = _TANTALUM_CASE.match(text)
    if match:
        return f"Case {match.group(1).upper()}"
    match = _RADIAL_SIZE.match(text)
    if match:
        return match.group(1).strip()[:16]
    match = _FILM_PITCH.search(text)
    if match:
        return f"P{match.group(1)}"
    return text[:16]


def _field(fields: Mapping[str, Any], *keys: str) -> str:
    for key in keys:
        value = fields.get(key)
        if value is None:
            continue
        text = str(value).strip()
        if text:
            return text
    return ""


def classify_component(
    category: str,
    extra_fields: Mapping[str, Any] | None,
    package_name: str,
) -> RemoteTaxonomy:
    """Map one component onto family, kind, mounting and size."""

    fields = extra_fields or {}
    category = (category or "").strip()
    package = (package_name or "").strip()

    if "конденсатор" in category.casefold() or category.casefold() == "capacitors":
        family = "Конденсаторы" if _has_cyrillic(category) else "Capacitors"
        kind = _field(fields, "capacitor_subcategory") or UNSPECIFIED
        mounting = "SMD" if _field(fields, "smd_package", "smd_component") else _mount_from_package(package)
        size = _field(fields, "smd_package") or _size_from_package(package)
        return RemoteTaxonomy(family, kind, mounting, size)

    resistor_kind = _resistor_kind(category)
    if resistor_kind is not None:
        family = "Резисторы" if _has_cyrillic(category) else "Resistors"
        mounting = _field(fields, "resistor_subcategory") or _mount_from_package(package)
        size = _field(fields, "smd_package") or _size_from_package(package)
        return RemoteTaxonomy(family, resistor_kind, mounting, size)

    return RemoteTaxonomy(category, "", _mount_from_package(package), _size_from_package(package))


__all__ = ["RemoteTaxonomy", "classify_component", "UNSPECIFIED"]
