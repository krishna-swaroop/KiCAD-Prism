"""Workspace configuration for the Remote Symbol panel.

Two small documents live in ``catalog_meta``:

- ``remote_panel_layout`` — which levels are browse screens, filters or hidden.
- ``remote_taxonomy_profile`` — the field mapping used by ``remote_taxonomy``.

Both are edited from Settings → Workspace → Remote Symbol. A missing or invalid
document falls back to the shipped defaults, so an older installation keeps
working.
"""

from __future__ import annotations

import json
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

DEFAULT_LAYOUT: dict[str, Any] = {
    "version": 1,
    "levels": {
        "family": {"mode": "browse", "label": "Category"},
        "kind": {"mode": "browse", "label": "Kind"},
        "mounting": {"mode": "filter", "label": "Mounting"},
        "size": {"mode": "filter", "label": "Size"},
    },
}


def _read(conn: Any, key: str) -> dict[str, Any] | None:
    row = conn.execute("SELECT value FROM catalog_meta WHERE key = %s", (key,)).fetchone()
    if not row:
        return None
    try:
        data = json.loads(row["value"])
    except (TypeError, ValueError):
        return None
    return data if isinstance(data, dict) else None


def _normalize_layout(raw: dict[str, Any] | None) -> dict[str, Any]:
    levels = raw.get("levels") if isinstance(raw, dict) else None
    result: dict[str, Any] = {"version": 1, "levels": {}}
    for key, default in DEFAULT_LAYOUT["levels"].items():
        item = levels.get(key) if isinstance(levels, dict) else None
        mode = item.get("mode") if isinstance(item, dict) else None
        label = item.get("label") if isinstance(item, dict) else None
        result["levels"][key] = {
            "mode": mode if mode in LEVEL_MODES[key] else default["mode"],
            "label": str(label or default["label"]).strip()[:40] or default["label"],
        }
    return result


def load_layout(conn: Any) -> dict[str, Any]:
    return _normalize_layout(_read(conn, LAYOUT_KEY))


def validate_layout(raw: dict[str, Any]) -> dict[str, Any]:
    if not isinstance(raw, dict) or not isinstance(raw.get("levels"), dict):
        raise ValueError("The layout must have a levels object.")
    for key, allowed in LEVEL_MODES.items():
        item = raw["levels"].get(key)
        if not isinstance(item, dict):
            raise ValueError(f"Missing layout level: {key}.")
        if item.get("mode") not in allowed:
            raise ValueError(
                f"Unsupported mode for {key}: {item.get('mode')!r}."
            )
    return _normalize_layout(raw)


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
    "DEFAULT_LAYOUT",
    "LAYOUT_KEY",
    "LEVEL_MODES",
    "PROFILE_KEY",
    "load_layout",
    "load_profile",
    "save",
    "validate_layout",
    "validate_profile",
]
