"""Stack-through connectors: the catalog's mount, and what the engine has to read for a mate."""

from __future__ import annotations

import json

from app.services import catalog_schema_migrations
from app.services.catalog import connector_datum
from app.services.mcp import tools_systems


def test_a_part_can_be_stack_through() -> None:
    assert connector_datum.part_mount({connector_datum.MOUNT: " Stack-through "}) == "stack-through"
    assert connector_datum.part_mount({connector_datum.MOUNT: "stacked"}) is None


def test_the_migration_adds_the_mount_to_an_unchanged_list_only() -> None:
    said = []

    class Connection:
        def execute(self, sql: str, params: tuple) -> None:
            said.append((sql, params))

    step = next(run for _, name, run in catalog_schema_migrations.MIGRATIONS if name == "stack_through_mount")
    step(Connection())
    (sql, (now, _, before)), = said
    assert "builtin:connector_mount" in sql and "enum_values_json = %s" in sql.split("WHERE")[1]
    assert json.loads(before) == ["board", "panel", "cable"]
    assert json.loads(now) == ["board", "panel", "cable", "stack-through"]


def test_mcp_tells_the_sides_a_mate_takes() -> None:
    assert tools_systems._faces({"faces": {"a": "top", "b": "bottom"}}) == "top:bottom"
    assert tools_systems._faces({"faces": {"b": "top"}}) == ":top"
    assert tools_systems._faces({}) is None
