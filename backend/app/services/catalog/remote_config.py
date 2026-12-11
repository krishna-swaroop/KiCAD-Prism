"""Workspace configuration for the Remote Symbol panel.

Two small documents live in ``catalog_meta``:

- ``remote_panel_layout`` — presets, level modes, labels, displays, custom
  filters and their order.
- ``remote_taxonomy_profile`` — the field mapping used by ``remote_taxonomy``.

Both are edited from Settings → Workspace → Remote Symbol. A missing or invalid
document falls back to the shipped defaults, so an older installation keeps
working.
"""

from __future__ import annotations

import json
import re
from typing import Any

from app.services.catalog.remote_taxonomy import load_profile as load_file_profile

LAYOUT_KEY = "remote_panel_layout"
PROFILE_KEY = "remote_taxonomy_profile"

LEVEL_MODES: dict[str, frozenset[str]] = {
    "family": frozenset({"browse"}),
    "kind": frozenset({"browse", "filter", "off"}),
    "mounting": frozenset({"filter", "off"}),
    "size": frozenset({"filter", "off"}),
}

LEVEL_DISPLAYS: dict[str, frozenset[str]] = {
    "family": frozenset({"list"}),
    "kind": frozenset({"list"}),
    "mounting": frozenset({"buttons", "dropdown"}),
    "size": frozenset({"buttons", "dropdown"}),
}

FILTER_DISPLAYS = frozenset({"buttons", "dropdown"})
FILTER_KEY = re.compile(r"^[a-z][a-z0-9_]{1,24}$")
SOURCE_FIELDS = frozenset({"category", "package_name"})
ROLES = frozenset({"admin", "designer", "viewer", "qa"})

DEFAULT_LEVELS: dict[str, dict[str, Any]] = {
    "family": {"mode": "browse", "label": "Category", "display": "list"},
    "kind": {
        "mode": "browse",
        "label": "Kind",
        "display": "list",
        "show_counts": True,
        "sort": "count",
    },
    "mounting": {"mode": "filter", "label": "Mounting", "display": "buttons"},
    "size": {"mode": "filter", "label": "Size", "display": "buttons"},
}

FILTER_ORDER = ["kind", "mounting", "size"]

DEFAULT_LAYOUT: dict[str, Any] = {
    "version": 3,
    "levels": DEFAULT_LEVELS,
    "filters": [],
    "order": FILTER_ORDER,
}

DEFAULT_DOC: dict[str, Any] = {
    "version": 3,
    "active": "Default",
    "presets": [{"name": "Default", "layout": DEFAULT_LAYOUT, "roles": []}],
}


def _normalize_roles(raw: Any) -> list[str]:
    if not isinstance(raw, list):
        return []
    result: list[str] = []
    for role in raw:
        value = str(role).strip().lower()
        if value in ROLES and value not in result:
            result.append(value)
    return result


def _read(conn: Any, key: str) -> dict[str, Any] | None:
    row = conn.execute("SELECT value FROM catalog_meta WHERE key = %s", (key,)).fetchone()
    if not row:
        return None
    try:
        data = json.loads(row["value"])
    except (TypeError, ValueError):
        return None
    return data if isinstance(data, dict) else None


def _display(key: str, value: Any, default: str) -> str:
    if key in LEVEL_DISPLAYS:
        allowed = LEVEL_DISPLAYS[key]
    else:
        allowed = FILTER_DISPLAYS
    if value == "chips":
        value = "buttons"
    elif value == "select":
        value = "dropdown"
    return value if value in allowed else default


def _normalize_level(key: str, raw: Any) -> dict[str, Any]:
    default = DEFAULT_LEVELS[key]
    item = raw if isinstance(raw, dict) else {}
    mode = item.get("mode")
    result: dict[str, Any] = {
        "mode": mode if mode in LEVEL_MODES[key] else default["mode"],
        "label": str(item.get("label") or default["label"]).strip()[:40] or default["label"],
        "display": _display(key, item.get("display"), default["display"]),
    }
    if key == "kind":
        result["show_counts"] = bool(item.get("show_counts", default["show_counts"]))
        sort = item.get("sort")
        result["sort"] = sort if sort in {"name", "count"} else default["sort"]
    return result


def _normalize_filter(raw: Any, index: int) -> dict[str, Any] | None:
    if not isinstance(raw, dict):
        return None
    key = str(raw.get("key") or f"extra_{index + 1}").strip()
    if not FILTER_KEY.match(key):
        key = f"extra_{index + 1}"
    source = str(raw.get("source") or "").strip()
    if not source:
        return None
    return {
        "key": key,
        "label": str(raw.get("label") or key).strip()[:40] or key,
        "source": source,
        "display": _display("custom", raw.get("display"), "buttons"),
    }


def _normalize_order(raw: Any, filter_keys: list[str]) -> list[str]:
    values = raw if isinstance(raw, list) else []
    order = [value for value in values if value in filter_keys]
    for value in filter_keys:
        if value not in order:
            order.append(value)
    return order


def normalize_layout(raw: Any) -> dict[str, Any]:
    data = raw if isinstance(raw, dict) else {}
    levels = data.get("levels") if isinstance(data.get("levels"), dict) else {}
    filters: list[dict[str, Any]] = []
    seen: set[str] = set()
    for index, item in enumerate(data.get("filters") or []):
        normalized = _normalize_filter(item, index)
        if normalized and normalized["key"] not in seen:
            seen.add(normalized["key"])
            filters.append(normalized)
    filter_keys = FILTER_ORDER + [item["key"] for item in filters]
    return {
        "version": 3,
        "levels": {key: _normalize_level(key, levels.get(key)) for key in DEFAULT_LEVELS},
        "filters": filters,
        "order": _normalize_order(data.get("order"), filter_keys),
    }


def normalize_layout_doc(raw: Any) -> dict[str, Any]:
    data = raw if isinstance(raw, dict) else {}
    presets = data.get("presets")
    if not isinstance(presets, list):
        return {
            "version": 3,
            "active": "Default",
            "presets": [
                {
                    "name": "Default",
                    "layout": normalize_layout(data),
                    "roles": [],
                }
            ],
        }
    normalized: list[dict[str, Any]] = []
    seen: set[str] = set()
    for item in presets:
        if not isinstance(item, dict):
            continue
        name = str(item.get("name") or "").strip()[:40]
        if not name or name in seen:
            continue
        seen.add(name)
        normalized.append(
            {
                "name": name,
                "layout": normalize_layout(item.get("layout")),
                "roles": _normalize_roles(item.get("roles")),
            }
        )
    if not normalized:
        normalized = [
            {
                "name": "Default",
                "layout": normalize_layout(DEFAULT_LAYOUT),
                "roles": [],
            }
        ]
    active = str(data.get("active") or "").strip()
    if active not in seen:
        active = normalized[0]["name"]
    return {"version": 3, "active": active, "presets": normalized}


def visible_layout_doc(doc: dict[str, Any], role: str | None) -> dict[str, Any]:
    """The presets one panel user may choose. Admins see the whole document."""
    if role == "admin":
        return doc
    presets = [
        preset
        for preset in doc.get("presets") or []
        if not preset.get("roles") or role in preset.get("roles", [])
    ]
    if not presets:
        presets = [
            {
                "name": "Default",
                "layout": normalize_layout(DEFAULT_LAYOUT),
                "roles": [],
            }
        ]
    active = str(doc.get("active") or "")
    if not any(preset.get("name") == active for preset in presets):
        active = str(presets[0].get("name") or "Default")
    return {**doc, "active": active, "presets": presets}


def active_layout(doc: dict[str, Any]) -> dict[str, Any]:
    presets = doc.get("presets") or []
    active = doc.get("active")
    for preset in presets:
        if preset.get("name") == active:
            return preset.get("layout") or normalize_layout(DEFAULT_LAYOUT)
    return presets[0].get("layout") if presets else normalize_layout(DEFAULT_LAYOUT)


def load_layout(conn: Any) -> dict[str, Any]:
    return normalize_layout_doc(_read(conn, LAYOUT_KEY))


def validate_layout(raw: dict[str, Any]) -> dict[str, Any]:
    """Validate one layout (not the preset document)."""
    if not isinstance(raw, dict) or not isinstance(raw.get("levels"), dict):
        raise ValueError("The layout must have a levels object.")
    for key, allowed in LEVEL_MODES.items():
        item = raw["levels"].get(key)
        if not isinstance(item, dict):
            raise ValueError(f"Missing layout level: {key}.")
        if item.get("mode") not in allowed:
            raise ValueError(f"Unsupported mode for {key}: {item.get('mode')!r}.")
    filters = raw.get("filters")
    if filters is not None and not isinstance(filters, list):
        raise ValueError("The filters must be a list.")
    keys: set[str] = set(FILTER_ORDER)
    for index, item in enumerate(filters or []):
        if not isinstance(item, dict):
            raise ValueError("Every custom filter must be an object.")
        key = str(item.get("key") or "").strip()
        if not FILTER_KEY.match(key):
            raise ValueError(f"Invalid filter key: {key!r}.")
        if key in keys:
            raise ValueError(f"Duplicate filter key: {key}.")
        source = str(item.get("source") or "").strip()
        if not (source in SOURCE_FIELDS or source.startswith("extra_fields.")):
            raise ValueError(f"Unsupported filter source: {source!r}.")
        if _display("custom", item.get("display"), "buttons") not in FILTER_DISPLAYS:
            raise ValueError(f"Unsupported display for filter {key}.")
        keys.add(key)
    order = raw.get("order")
    if order is not None:
        if not isinstance(order, list):
            raise ValueError("The order must be a list.")
        for key in order:
            if key not in keys:
                raise ValueError(f"Unknown filter in the order: {key!r}.")
    return normalize_layout(raw)


def validate_layout_doc(raw: dict[str, Any]) -> dict[str, Any]:
    if isinstance(raw, dict) and "presets" not in raw and "levels" in raw:
        return normalize_layout_doc(raw)
    if not isinstance(raw, dict) or not isinstance(raw.get("presets"), list):
        raise ValueError("The layout document must have a presets list.")
    presets = raw["presets"]
    if not presets:
        raise ValueError("At least one preset is required.")
    names: set[str] = set()
    for item in presets:
        if not isinstance(item, dict):
            raise ValueError("Every preset must be an object.")
        name = str(item.get("name") or "").strip()
        if not name:
            raise ValueError("Every preset needs a name.")
        if name in names:
            raise ValueError(f"Duplicate preset name: {name}.")
        names.add(name)
        roles = item.get("roles")
        if roles is not None:
            if not isinstance(roles, list):
                raise ValueError(f"Preset roles must be a list: {name}.")
            for role in roles:
                if str(role).strip().lower() not in ROLES:
                    raise ValueError(f"Unknown role for preset {name}: {role!r}.")
        validate_layout(item.get("layout"))
    active = str(raw.get("active") or "").strip()
    if active not in names:
        raise ValueError("The active preset must be one of the presets.")
    return normalize_layout_doc(raw)


def load_profile(conn: Any) -> dict[str, Any]:
    return _read(conn, PROFILE_KEY) or load_file_profile()


def validate_profile(raw: dict[str, Any]) -> dict[str, Any]:
    if not isinstance(raw, dict) or not isinstance(raw.get("family"), list):
        raise ValueError("The profile must have a family extractor list.")
    return raw


def save(conn: Any, key: str, value: dict[str, Any]) -> None:
    conn.execute(
        """
        INSERT INTO catalog_meta(key, value) VALUES (%s, %s)
        ON CONFLICT(key) DO UPDATE SET value = EXCLUDED.value
        """,
        (key, json.dumps(value, ensure_ascii=False, separators=(",", ":"))),
    )


__all__ = [
    "DEFAULT_DOC",
    "DEFAULT_LAYOUT",
    "LAYOUT_KEY",
    "LEVEL_DISPLAYS",
    "LEVEL_MODES",
    "PROFILE_KEY",
    "ROLES",
    "active_layout",
    "load_layout",
    "load_profile",
    "normalize_layout",
    "normalize_layout_doc",
    "save",
    "validate_layout",
    "validate_layout_doc",
    "validate_profile",
    "visible_layout_doc",
]
