"""A deterministic hygiene audit of a revision's BOM and its schematic-to-PCB link.

The audit cross-checks three things the bundle already holds: the BOM
(``build_bom`` over ``projections/semantic-index.json``), the board's footprints
(``projections/placements.json``) and the symbols' own fields. It never asks a
distributor and never reads KiCad files: the same revision always gives the same
findings, in the same order.

Findings, each with a ``code`` and a severity (``error`` stops a build being right,
``warning`` is worth a look, ``info`` is context):

- ``footprint_missing_placed``: a symbol has no footprint, yet the board has a part of
  its reference. (error)
- ``placed_not_in_schematic``: the board has a part no symbol names. Mounting holes and
  fiducials usually are. (warning)
- ``schematic_not_placed``: an assembled symbol with a footprint that the board does not
  have; symbols marked off-board do not count. (warning)
- ``blank_mpn`` / ``blank_manufacturer`` / ``blank_footprint``: an assembled BOM line with
  nothing in the field, naming the parts that are blank. (error, warning, error)
- ``mixed_mpn`` / ``mixed_manufacturer`` / ``mixed_footprint``: one value of the BOM groups
  parts that disagree, so the line prints ``Mixed``. (warning)
- ``package_mismatch``: a passive's footprint is one package size and its part number
  names another (``R_0402`` with ``CRCW0603...``). (warning)
- ``temperature_range``: a part's ``Temp_max``/``Temp_min`` rating does not cover the
  required range. (error)
"""

from __future__ import annotations

import re
from typing import Any, Iterable, Mapping, Sequence

from app.services.design_query import bom as design_bom
from app.services.mcp.compact_core import bom_field

SEVERITIES = ("error", "warning", "info")
#: The operating ceiling a rating is held to when the caller names none.
DEFAULT_MAX_TEMP_C = 85.0

MPN = "Manufacturer Part Number"
MANUFACTURER = "Manufacturer"
TEMP_MAX = "Temp_max (C)"
TEMP_MIN = "Temp_min (C)"

#: Imperial chip package codes and the metric size KiCad's footprint names carry beside them.
_PACKAGES = {
    "0201": "0603",
    "0402": "1005",
    "0603": "1608",
    "0805": "2012",
    "1206": "3216",
    "1210": "3225",
    "1812": "4532",
    "2010": "5025",
    "2512": "6332",
}
_METRIC_TO_IMPERIAL = {metric: imperial for imperial, metric in _PACKAGES.items()}
_IMPERIAL = "|".join(_PACKAGES)
#: ``R_0603_1608Metric``, ``C_0402``: the code stands alone between separators.
_FOOTPRINT_CODE = re.compile(rf"(?<![0-9])({_IMPERIAL})(?![0-9])")
_FOOTPRINT_METRIC = re.compile(r"(?<![0-9])(\d{4})Metric")
#: ``CRCW0603100KFKEA``, ``RC0402FR``, ``C0805C104K``: the code follows the series letters the part number
#: starts with. Later digits are the value (``ERJ3EKF1210V`` is a 121 ohm 0603).
_MPN_CODE = re.compile(rf"^[A-Z]{{1,6}}[-_ ]?({_IMPERIAL})")
#: A footprint of a chip passive: only these are held to the package size of a part number.
_PASSIVE = re.compile(r"^(?:Resistor|Capacitor|Inductor)_SMD:|(?:^|:)(?:R|C|L|FB)_", re.IGNORECASE)


def footprint_package(footprint: str) -> str | None:
    """The imperial chip size a passive footprint names (``Resistor_SMD:R_0603_1608Metric`` -> ``0603``)."""

    name = footprint.rsplit(":", 1)[-1]
    if not _PASSIVE.search(footprint):
        return None
    code = _FOOTPRINT_CODE.search(name)
    if code:
        return code.group(1)
    metric = _FOOTPRINT_METRIC.search(name)
    return _METRIC_TO_IMPERIAL.get(metric.group(1)) if metric else None


def mpn_package(mpn: str) -> str | None:
    """The imperial chip size a part number names after its series letters (``CRCW0603100KFKEA`` -> ``0603``)."""

    match = _MPN_CODE.search(mpn.strip().upper())
    return match.group(1) if match else None


def _number(value: Any) -> float | None:
    text = str(value if value is not None else "").strip()
    if not text or text == "Mixed":
        return None
    try:
        return float(text.replace("°C", "").replace("C", "").strip())
    except ValueError:
        return None


def _natural(text: str) -> list[Any]:
    return [int(part) if part.isdigit() else part.casefold() for part in re.split(r"(\d+)", text)]


def _finding(
    code: str, severity: str, message: str, references: Iterable[str], *, value: str | None = None
) -> dict[str, Any]:
    return {
        "code": code,
        "severity": severity,
        "message": message,
        "references": sorted(set(references), key=_natural),
        "value": value,
    }


def _placed_references(placements: Mapping[str, Any] | None) -> set[str] | None:
    """The references on the board, or ``None`` when the revision has no placements to compare with."""

    if not isinstance(placements, Mapping) or not isinstance(placements.get("footprints"), list):
        return None
    return {
        str(footprint.get("reference") or "")
        for footprint in placements["footprints"]
        if isinstance(footprint, Mapping) and footprint.get("reference")
    }


def _schematic_pcb(
    components: Sequence[Mapping[str, Any]], placed: set[str]
) -> list[dict[str, Any]]:
    findings: list[dict[str, Any]] = []
    by_reference = {str(component.get("reference") or ""): component for component in components}
    blank = [
        reference
        for reference, component in by_reference.items()
        if reference in placed and not str(component.get("footprint") or "").strip()
    ]
    if blank:
        findings.append(
            _finding("footprint_missing_placed", "error", "Symbol has no footprint, but the board has a part with its reference", blank)
        )
    orphans = [reference for reference in placed if reference not in by_reference]
    if orphans:
        findings.append(
            _finding("placed_not_in_schematic", "warning", "Board part has no symbol in the schematic", orphans)
        )
    unplaced = [
        reference
        for reference, component in by_reference.items()
        if design_bom.is_assembled(component)
        and str(component.get("footprint") or "").strip()
        and reference not in placed
        and design_bom.component_fields(component).get("kicad_on_board", "").lower() != "false"
    ]
    if unplaced:
        findings.append(
            _finding("schematic_not_placed", "warning", "Assembled symbol has a footprint, but the board has no such part", unplaced)
        )
    return findings


def _line_fields(
    lines: Sequence[Mapping[str, Any]], components: Sequence[Mapping[str, Any]]
) -> list[dict[str, Any]]:
    """Blank and ``Mixed`` MPN, manufacturer and footprint on the assembled BOM lines.

    The line's own cell says ``Mixed`` as soon as one part is blank, so the parts
    are read one by one: the blank ones are named as blank, and the line is mixed
    only when the others disagree.
    """

    by_reference = {str(component.get("reference") or ""): component for component in components}
    findings: list[dict[str, Any]] = []
    for line in lines:
        references = [str(reference) for reference in line.get("references") or ()]
        label = str((line.get("fields") or {}).get("Value") or "") or None
        rows = {reference: design_bom.component_fields(by_reference.get(reference) or {}) for reference in references}
        for name, code, noun, blank_severity in (
            (MPN, "mpn", "MPN", "error"),
            (MANUFACTURER, "manufacturer", "manufacturer", "warning"),
            ("Footprint", "footprint", "footprint", "error"),
        ):
            values = {reference: bom_field(fields, name) for reference, fields in rows.items()}
            blank = [reference for reference, value in values.items() if not value]
            if blank:
                findings.append(
                    _finding(f"blank_{code}", blank_severity, f"Assembled part has no {noun}", blank, value=label)
                )
            distinct = {value for value in values.values() if value}
            if len(distinct) > 1 or "Mixed" in distinct:
                findings.append(
                    _finding(f"mixed_{code}", "warning", f"One BOM value groups parts with different {noun}s", references, value=label)
                )
    return findings


def _packages(components: Sequence[Mapping[str, Any]]) -> list[dict[str, Any]]:
    grouped: dict[tuple[str, str, str], list[str]] = {}
    for component in components:
        if not design_bom.is_assembled(component):
            continue
        footprint = str(component.get("footprint") or "").strip()
        mpn = bom_field(component.get("fields") or {}, MPN)
        wanted = footprint_package(footprint) if footprint else None
        named = mpn_package(mpn) if mpn else None
        # ``C0603X5R`` is a metric 0603 (an imperial 0201) from some makers: not a mismatch on 0201.
        if wanted and named and named not in (wanted, _PACKAGES[wanted]):
            grouped.setdefault((wanted, named, mpn), []).append(str(component.get("reference") or ""))
    return [
        _finding(
            "package_mismatch",
            "warning",
            f"Footprint is {wanted} but the part number names {named}",
            references,
            value=mpn,
        )
        for (wanted, named, mpn), references in sorted(grouped.items())
    ]


def _temperature(
    components: Sequence[Mapping[str, Any]], min_temp_c: float | None, max_temp_c: float
) -> tuple[list[dict[str, Any]], int]:
    """Parts rated for less than the range required; and how many parts carried a rating at all."""

    grouped: dict[str, list[str]] = {}
    checked = 0
    for component in components:
        if not design_bom.is_assembled(component):
            continue
        fields = component.get("fields") or {}
        rated_max, rated_min = _number(bom_field(fields, TEMP_MAX)), _number(bom_field(fields, TEMP_MIN))
        if rated_max is None and rated_min is None:
            continue
        checked += 1
        reasons = []
        if rated_max is not None and rated_max < max_temp_c:
            reasons.append(f"rated to {rated_max:g} C, below the required {max_temp_c:g} C")
        if min_temp_c is not None and rated_min is not None and rated_min > min_temp_c:
            reasons.append(f"rated from {rated_min:g} C, above the required {min_temp_c:g} C")
        for reason in reasons:
            grouped.setdefault(reason, []).append(str(component.get("reference") or ""))
    return (
        [_finding("temperature_range", "error", f"Part {reason}", references) for reason, references in sorted(grouped.items())],
        checked,
    )


def audit(
    components: list[dict[str, Any]],
    placements: Mapping[str, Any] | None,
    *,
    assembly: str = "assembly",
    min_temp_c: float | None = None,
    max_temp_c: float | None = None,
) -> dict[str, Any]:
    """The audit of one revision: counts, findings grouped by code, and the findings.

    ``assembly`` picks which BOM the line checks read (``assembly`` is what is built;
    ``all`` adds the parts that are not fitted). ``max_temp_c`` defaults to 85 C and
    ``min_temp_c`` to no lower bound; only parts that state a rating are held to them.
    """

    required_max = DEFAULT_MAX_TEMP_C if max_temp_c is None else float(max_temp_c)
    bom = design_bom.build_bom(components, assembly)
    placed = _placed_references(placements)
    findings: list[dict[str, Any]] = []
    if placed is not None:
        findings += _schematic_pcb(components, placed)
    findings += _line_fields(bom["lines"], components)
    findings += _packages(components)
    temperature, rated = _temperature(components, min_temp_c, required_max)
    findings += temperature

    rank = {severity: index for index, severity in enumerate(SEVERITIES)}
    findings.sort(key=lambda finding: (rank[finding["severity"]], finding["code"], str(finding["value"] or ""), finding["message"]))
    counts = {severity: sum(1 for finding in findings if finding["severity"] == severity) for severity in SEVERITIES}
    groups: dict[str, dict[str, Any]] = {}
    for finding in findings:
        group = groups.setdefault(
            finding["code"], {"code": finding["code"], "severity": finding["severity"], "findings": 0, "parts": 0}
        )
        group["findings"] += 1
        group["parts"] += len(finding["references"])
    return {
        "assembly": assembly,
        "placementsAvailable": placed is not None,
        "limits": {"minTempC": min_temp_c, "maxTempC": required_max},
        "counts": counts,
        "stats": {
            "components": len(components),
            "placed": len(placed) if placed is not None else None,
            "bomLines": len(bom["lines"]),
            "ratedParts": rated,
        },
        "groups": list(groups.values()),
        "findings": findings,
    }
