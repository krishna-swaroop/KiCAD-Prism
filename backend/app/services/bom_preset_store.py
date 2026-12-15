"""Persistence for organization BOM presets (``ws_bom_presets``).

Every write validates with :func:`bom_presets.validate`, bumps ``row_version``
(the ETag) and records who made it. Names are unique without regard to case.
"""

from __future__ import annotations

from typing import Any, Mapping

from psycopg.types.json import Jsonb

from app.core import preconditions
from app.core.errors import Conflict, NotFound, StaleVersion
from app.services import bom_presets
from app.services.workspace_connection import connect

ETAG_KIND = "bom-preset"
_COLUMNS = "name, description, definition, row_version, created_at, updated_at, updated_by"


def etag_of(row: Mapping[str, Any]) -> str:
    return preconditions.etag(ETAG_KIND, row["name"], row["row_version"])


def _view(row: Mapping[str, Any]) -> dict[str, Any]:
    definition = dict(row["definition"])
    return {
        "name": row["name"],
        "description": row["description"],
        "columns": definition.get("columns", []),
        "group_by": definition.get("group_by", []),
        "sort_field": definition.get("sort_field", "Reference"),
        "filter": definition.get("filter", ""),
        "exclude_dnp": definition.get("exclude_dnp", False),
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
        "updated_by": row["updated_by"],
        "etag": etag_of(row),
    }


def list_all() -> list[dict[str, Any]]:
    with connect() as conn:
        rows = conn.execute(f"SELECT {_COLUMNS} FROM ws_bom_presets ORDER BY lower(name)").fetchall()
    return [_view(row) for row in rows]


def names() -> list[str]:
    """Preset names in display order, for Release Studio's Source stage."""

    with connect() as conn:
        rows = conn.execute("SELECT name FROM ws_bom_presets ORDER BY lower(name)").fetchall()
    return [row["name"] for row in rows]


def get(name: str) -> dict[str, Any]:
    with connect() as conn:
        row = conn.execute(f"SELECT {_COLUMNS} FROM ws_bom_presets WHERE lower(name) = lower(%s)", (name,)).fetchone()
    if row is None:
        raise NotFound(f"There is no BOM preset named {name}")
    return _view(row)


def snapshot(name: str) -> dict[str, Any] | None:
    """The definition a build records for ``name``, or None when no preset has that name."""

    with connect() as conn:
        row = conn.execute("SELECT definition FROM ws_bom_presets WHERE name = %s", (name,)).fetchone()
    if row is None:
        return None
    return bom_presets.definition(bom_presets.validate(dict(row["definition"])))


def create(fields: Mapping[str, Any], *, updated_by: str) -> dict[str, Any]:
    preset = bom_presets.validate(fields)
    with connect() as conn:
        try:
            row = conn.execute(
                f"""
                INSERT INTO ws_bom_presets (name, description, definition, updated_by)
                VALUES (%s, %s, %s, %s)
                RETURNING {_COLUMNS}
                """,
                (preset.name, preset.description, Jsonb(bom_presets.definition(preset)), updated_by),
            ).fetchone()
        except Exception as error:
            if getattr(error, "sqlstate", "") == "23505":
                raise Conflict(f"A BOM preset named {preset.name} already exists") from error
            raise
    return _view(row)


def update(
    name: str, fields: Mapping[str, Any], *, expected_version: int | None, updated_by: str
) -> dict[str, Any]:
    """Replace a preset's layout (and optionally its name)."""

    with connect() as conn:
        current = conn.execute(
            f"SELECT {_COLUMNS} FROM ws_bom_presets WHERE name = %s FOR UPDATE", (name,)
        ).fetchone()
        if current is None:
            raise NotFound(f"There is no BOM preset named {name}")
        if expected_version is not None and expected_version != current["row_version"]:
            raise StaleVersion("The BOM preset changed; reload it", headers={"ETag": etag_of(current)})
        preset = bom_presets.validate({"name": name, **fields})
        try:
            row = conn.execute(
                f"""
                UPDATE ws_bom_presets
                SET name = %s, description = %s, definition = %s, row_version = row_version + 1,
                    updated_at = now(), updated_by = %s
                WHERE name = %s
                RETURNING {_COLUMNS}
                """,
                (preset.name, preset.description, Jsonb(bom_presets.definition(preset)), updated_by, name),
            ).fetchone()
        except Exception as error:
            if getattr(error, "sqlstate", "") == "23505":
                raise Conflict(f"A BOM preset named {preset.name} already exists") from error
            raise
    return _view(row)


def delete(name: str, *, expected_version: int | None) -> None:
    with connect() as conn:
        current = conn.execute(
            f"SELECT {_COLUMNS} FROM ws_bom_presets WHERE name = %s FOR UPDATE", (name,)
        ).fetchone()
        if current is None:
            raise NotFound(f"There is no BOM preset named {name}")
        if expected_version is not None and expected_version != current["row_version"]:
            raise StaleVersion("The BOM preset changed; reload it", headers={"ETag": etag_of(current)})
        conn.execute("DELETE FROM ws_bom_presets WHERE name = %s", (name,))
