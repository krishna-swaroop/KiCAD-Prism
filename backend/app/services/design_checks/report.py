"""KiCad ERC and DRC reports as one flat list of violations.

``kicad-cli sch erc --format json`` nests its violations under one entry per
sheet; ``kicad-cli pcb drc --format json`` keeps three lists on the report
(``violations``, ``unconnected_items`` and, with ``--schematic-parity``,
``schematic_parity``). Release Studio keeps those reports as ``evidence/erc.json``
and ``evidence/drc.json`` after ``canonicalize_drc_erc_json``; this module reads
the same canonical shape, from a standalone run or from a release build.

Everything here is a pure function of the report: no files, no KiCad.

A violation is ``kind`` (``erc``, ``drc``, ``unconnected``, ``parity``), ``rule``
(KiCad's ``type``), ``severity`` (``error``, ``warning`` or ``exclusion``: a
violation the designer excluded in KiCad is an exclusion whatever its severity
was), a description, the first item's position, and the references and nets the
items name. References and nets are read out of KiCad's item descriptions
(``Pad 1 [GND] of U1 on F.Cu``), which is the only place the report states them.
"""

from __future__ import annotations

import re
from typing import Any, Iterable, Mapping, Sequence

KINDS = ("erc", "drc", "unconnected", "parity")
#: The kinds one run produces: ERC and DRC. DRC's report also carries two lists of its own.
RUN_KINDS = ("erc", "drc")
SEVERITIES = ("error", "warning", "exclusion")
#: Items kept on a violation: a ground-plane clearance can name hundreds.
ITEMS_KEPT = 6

_REFERENCE = re.compile(r"^[A-Za-z#][A-Za-z0-9_#.\-]*\d[A-Za-z0-9_.\-]*$")
_OF = re.compile(r"\bof ([^\s,\]\[()]+)")
_NAMED = re.compile(r"\b(?:footprint|symbol|component)\s+([^\s,\]\[()]+)", re.IGNORECASE)
_NET = re.compile(r"\[([^\]]+)\]")
#: DRC items name their net in brackets; ERC brackets hold pin types (``[Passive, Line]``).
_NET_KINDS = frozenset({"drc", "unconnected"})
_NO_NET = frozenset({"<no net>", "no net", ""})


def _numbers(value: Any) -> float | None:
    return float(value) if isinstance(value, (int, float)) and not isinstance(value, bool) else None


def _item(item: Mapping[str, Any]) -> dict[str, Any]:
    position = item.get("pos") if isinstance(item.get("pos"), Mapping) else None
    x, y = (_numbers(position.get("x")), _numbers(position.get("y"))) if position else (None, None)
    return {"description": str(item.get("description") or ""), "x": x, "y": y}


def _severity(violation: Mapping[str, Any]) -> str:
    if violation.get("excluded") or violation.get("ignored") or violation.get("waived"):
        return "exclusion"
    return str(violation.get("severity") or "error").strip().lower() or "error"


def _references(descriptions: Iterable[str]) -> list[str]:
    found: list[str] = []
    for text in descriptions:
        for pattern in (_OF, _NAMED):
            for match in pattern.finditer(text):
                candidate = match.group(1).strip(".")
                if _REFERENCE.match(candidate) and candidate not in found:
                    found.append(candidate)
    return found


def _nets(descriptions: Iterable[str]) -> list[str]:
    found: list[str] = []
    for text in descriptions:
        for match in _NET.finditer(text):
            name = match.group(1).strip()
            if name.casefold() not in _NO_NET and name not in found:
                found.append(name)
    return found


def _violation(kind: str, index: int, raw: Mapping[str, Any], sheet: str | None) -> dict[str, Any]:
    items = [_item(item) for item in raw.get("items") or () if isinstance(item, Mapping)]
    descriptions = [str(raw.get("description") or ""), *(item["description"] for item in items)]
    located = next((item for item in items if item["x"] is not None and item["y"] is not None), None)
    return {
        "id": f"{kind}:{index}",
        "kind": kind,
        "rule": str(raw.get("type") or "unknown"),
        "severity": _severity(raw),
        "description": str(raw.get("description") or ""),
        "sheet": sheet,
        "x": located["x"] if located else None,
        "y": located["y"] if located else None,
        "references": _references(descriptions),
        "nets": _nets(descriptions) if kind in _NET_KINDS else [],
        "items": items[:ITEMS_KEPT],
        "itemCount": len(items),
    }


def flatten(kind: str, report: Mapping[str, Any]) -> list[dict[str, Any]]:
    """Every violation of a canonical ``erc`` or ``drc`` report, in the report's own order.

    A DRC report yields its ``drc``, ``unconnected`` and ``parity`` violations,
    in that order. Ids number each list apart (``drc:0``, ``unconnected:0``),
    and stay put while the report does: the canonical report is sorted.
    """

    found: list[dict[str, Any]] = []
    if kind == "erc":
        index = 0
        for raw in report.get("violations") or ():
            if isinstance(raw, Mapping):
                found.append(_violation("erc", index, raw, None))
                index += 1
        for sheet in report.get("sheets") or ():
            if not isinstance(sheet, Mapping):
                continue
            path = str(sheet.get("path") or "/")
            for raw in sheet.get("violations") or ():
                if isinstance(raw, Mapping):
                    found.append(_violation("erc", index, raw, path))
                    index += 1
        return found
    for list_key, target in (("violations", "drc"), ("unconnected_items", "unconnected"), ("schematic_parity", "parity")):
        for index, raw in enumerate(item for item in report.get(list_key) or () if isinstance(item, Mapping)):
            found.append(_violation(target, index, raw, None))
    return found


def summarize(violations: Sequence[Mapping[str, Any]]) -> dict[str, Any]:
    """Counts by kind, severity and rule: the answer to "how bad is it" without the list."""

    by_kind: dict[str, int] = {}
    by_severity: dict[str, int] = {}
    by_rule: dict[tuple[str, str], dict[str, Any]] = {}
    for violation in violations:
        kind, severity, rule = str(violation["kind"]), str(violation["severity"]), str(violation["rule"])
        by_kind[kind] = by_kind.get(kind, 0) + 1
        by_severity[severity] = by_severity.get(severity, 0) + 1
        entry = by_rule.setdefault((kind, rule), {"kind": kind, "rule": rule, "count": 0, "bySeverity": {}})
        entry["count"] += 1
        entry["bySeverity"][severity] = entry["bySeverity"].get(severity, 0) + 1
    rules = sorted(by_rule.values(), key=lambda entry: (-entry["count"], KINDS.index(entry["kind"]), entry["rule"]))
    return {
        "total": len(violations),
        "byKind": {kind: by_kind[kind] for kind in KINDS if kind in by_kind},
        "bySeverity": {severity: by_severity[severity] for severity in sorted(by_severity, key=_severity_rank)},
        "byRule": rules,
    }


def _severity_rank(severity: str) -> tuple[int, str]:
    return (SEVERITIES.index(severity), severity) if severity in SEVERITIES else (len(SEVERITIES), severity)


def select(
    violations: Iterable[Mapping[str, Any]],
    *,
    kind: str | None = None,
    severity: str | None = None,
    rule: str | None = None,
    reference: str | None = None,
    net: str | None = None,
) -> list[dict[str, Any]]:
    """The violations matching every filter given. Rule, reference and net compare case-insensitively and whole."""

    rule_key = (rule or "").strip().casefold()
    reference_key = (reference or "").strip().casefold()
    net_key = (net or "").strip().casefold()
    chosen: list[dict[str, Any]] = []
    for violation in violations:
        if kind and violation["kind"] != kind:
            continue
        if severity and violation["severity"] != severity:
            continue
        if rule_key and str(violation["rule"]).casefold() != rule_key:
            continue
        if reference_key and reference_key not in (str(value).casefold() for value in violation["references"]):
            continue
        if net_key and net_key not in (str(value).casefold() for value in violation["nets"]):
            continue
        chosen.append(dict(violation))
    return chosen
