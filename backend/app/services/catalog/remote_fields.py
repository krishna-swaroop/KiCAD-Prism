"""The existing fields a custom panel filter may point at."""

from __future__ import annotations

from typing import Any

BUILTIN_SOURCES: tuple[tuple[str, str], ...] = (
    ("category", "Category"),
    ("package_name", "Package"),
    ("name", "Name"),
    ("manufacturer", "Manufacturer"),
    ("mpn", "MPN"),
    ("description", "Description"),
    ("value", "Value"),
)


def list_sources(conn: Any) -> list[dict[str, str]]:
    rows = conn.execute(
        """
        SELECT DISTINCT jsonb_object_keys(extra_fields::jsonb) AS key
        FROM component_revisions
        WHERE release_status = 'released'
          AND extra_fields IS NOT NULL
          AND extra_fields <> '{}'
        """
    ).fetchall()
    extra = sorted({str(row["key"]) for row in rows if row["key"]})
    sources = [{"source": source, "label": label} for source, label in BUILTIN_SOURCES]
    sources.extend(
        {"source": f"extra_fields.{key}", "label": key} for key in extra
    )
    return sources


__all__ = ["BUILTIN_SOURCES", "list_sources"]
