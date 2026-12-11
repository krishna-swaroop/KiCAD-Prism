"""Resolve the panel's taxonomy levels from a field profile.

The panel browses one key: family → kind → mounting → size. The catalog does
not need new fields for that: ``remote_taxonomy_profile.json`` maps each level
to the fields and package patterns the library already has. A different library
can ship a different profile without touching this module.

Profile shape (all levels are lists of extractors, first non-empty value wins):

    {
      "family":  [{"field": "category", "map": {"Thermistors": "Resistors"}}],
      "kind":    {"by_family": {"Capacitors": [{"field": "extra_fields.dielectric"}]}},
      "mounting":{"default": [{"field": "extra_fields.mounting"},
                              {"package_rules": [{"pattern": "^C", "value": "SMD"}]}]},
      "size":    {"default": [{"field": "extra_fields.size"},
                              {"package_rules": [{"pattern": "(\\d{4})", "value": "$1"}]}]}
    }

Extractors: ``field`` (optionally ``map``, ``non_empty``, ``max_length``),
``constant``, or ``package_rules``.
"""

from __future__ import annotations

import json
import os
import re
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path
from typing import Any, Mapping

UNSPECIFIED = "Unspecified"

_PROFILE_PATH = Path(__file__).with_name("remote_taxonomy_profile.json")
_MINIMAL_PROFILE: dict[str, Any] = {
    "version": 1,
    "family": [{"field": "category"}],
}


@lru_cache(maxsize=1)
def load_profile() -> dict[str, Any]:
    """The profile shipped with this installation. Invalid JSON falls back safely.

    ``PRISM_REMOTE_TAXONOMY_PROFILE`` can point at a different file, so a
    deployment or a library can carry its own mapping without a code change.
    """
    path = Path(os.environ.get("PRISM_REMOTE_TAXONOMY_PROFILE") or _PROFILE_PATH)
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return _MINIMAL_PROFILE
    return data if isinstance(data, dict) else _MINIMAL_PROFILE


@dataclass(frozen=True)
class RemoteTaxonomy:
    family: str
    kind: str
    mounting: str
    size: str


def _read(component: Mapping[str, Any], path: str) -> str:
    if path == "category":
        return str(component.get("category") or "").strip()
    if path == "package_name":
        return str(component.get("package_name") or "").strip()
    if path.startswith("extra_fields."):
        key = path.split(".", 1)[1]
        fields = component.get("extra_fields") or {}
        value = fields.get(key) if isinstance(fields, Mapping) else None
        return "" if value is None else str(value).strip()
    return ""


def _expand(value: str, match: re.Match[str]) -> str:
    replacement = re.sub(r"\$(\d+)", r"\\g<\1>", value)
    try:
        return match.expand(replacement)
    except re.error:
        return value


def _extract(extractor: Mapping[str, Any], component: Mapping[str, Any]) -> str:
    constant = extractor.get("constant")
    if constant is not None:
        return str(constant).strip()

    field = extractor.get("field")
    if field:
        value = _read(component, str(field))
        if not value:
            return ""
        non_empty = extractor.get("non_empty")
        if non_empty is not None:
            return str(non_empty).strip()
        mapping = extractor.get("map") or {}
        value = str(mapping.get(value, value)) if isinstance(mapping, Mapping) else value
        max_length = extractor.get("max_length")
        if isinstance(max_length, int) and max_length > 0 and len(value) > max_length:
            value = value[:max_length]
        return value.strip()

    rules = extractor.get("package_rules")
    if isinstance(rules, list):
        package = _read(component, "package_name")
        for rule in rules:
            if not isinstance(rule, Mapping):
                continue
            pattern = rule.get("pattern")
            value = rule.get("value")
            if not pattern or value is None:
                continue
            match = re.search(str(pattern), package)
            if match:
                return _expand(str(value), match).strip()
    return ""


def _resolve(extractors: Any, component: Mapping[str, Any]) -> str:
    if not isinstance(extractors, list):
        return ""
    for extractor in extractors:
        if not isinstance(extractor, Mapping):
            continue
        value = _extract(extractor, component)
        if value:
            return value
    return ""


def _level(
    profile: Mapping[str, Any],
    key: str,
    component: Mapping[str, Any],
    family: str,
) -> str:
    config = profile.get(key)
    if isinstance(config, list):
        return _resolve(config, component)
    if not isinstance(config, Mapping):
        return ""
    by_family = config.get("by_family") or {}
    extractors = by_family.get(family) if isinstance(by_family, Mapping) else None
    if extractors is None:
        extractors = config.get("default")
    return _resolve(extractors, component)


def classify_component(
    category: str,
    extra_fields: Mapping[str, Any] | str | None,
    package_name: str,
    *,
    profile: Mapping[str, Any] | None = None,
) -> RemoteTaxonomy:
    """Map one component onto family, kind, mounting and size."""

    fields: Mapping[str, Any] | str | None = extra_fields
    if isinstance(fields, str):
        try:
            fields = json.loads(fields)
        except ValueError:
            fields = {}
    component = {
        "category": (category or "").strip(),
        "extra_fields": fields or {},
        "package_name": (package_name or "").strip(),
    }
    active = profile if profile is not None else load_profile()
    family = _resolve(active.get("family"), component) or component["category"] or "Uncategorized"
    return RemoteTaxonomy(
        family=family,
        kind=_level(active, "kind", component, family),
        mounting=_level(active, "mounting", component, family) or UNSPECIFIED,
        size=_level(active, "size", component, family) or UNSPECIFIED,
    )


__all__ = [
    "RemoteTaxonomy",
    "classify_component",
    "load_profile",
    "UNSPECIFIED",
]
