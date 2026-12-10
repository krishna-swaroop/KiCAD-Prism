"""Reads over the ``remote_component_heads`` projection for desktop KiCad.

The projection is maintained by PostgreSQL triggers (see
``postgres_projections.py``); these reads never hydrate revisions. Payload shape
mirrors the full component payload closely enough for the remote provider and
must stay stable for installed KiCad clients.

The panel's taxonomy (family, kind, mounting, size) is derived from the
existing category, custom fields and package name by ``remote_taxonomy``. The
reads filter and group on that derivation, so the panel can offer one key
without a catalog data migration.
"""

from __future__ import annotations

from collections import Counter
from typing import Any

from app.services.catalog.component_read_models import (
    cad_availability,
    inventory_payloads_from_source_rows,
    remote_place_enabled,
)
from app.services.catalog.metadata_normalization import IDENTITY_KIND_MPN
from app.services.catalog.normalization import json_loads
from app.services.catalog.preview_renderer import PREVIEW_STATUS_READY
from app.services.catalog.remote_config import active_layout, load_layout, load_profile
from app.services.catalog.remote_taxonomy import classify_component


REMOTE_HEADS_MAX_PAGE_SIZE = 200
REMOTE_HEAD_TIEBREAKER = "component_id"
_PROJECTION_VERSION_SQL = "SELECT value FROM catalog_meta WHERE key = 'remote_component_heads_version'"


def _taxonomy(raw: Any, profile: dict[str, Any] | None = None) -> Any:
    return classify_component(
        str(raw.get("category") or ""),
        json_loads(raw.get("extra_fields"), {}),
        str(raw.get("package_name") or ""),
        profile=profile,
    )


def _filter_value(raw: Any, source: str) -> str:
    if source == "category":
        return str(raw.get("category") or "").strip()
    if source == "package_name":
        return str(raw.get("package_name") or "").strip()
    if source.startswith("extra_fields."):
        key = source.split(".", 1)[1]
        fields = json_loads(raw.get("extra_fields"), {})
        value = fields.get(key) if isinstance(fields, dict) else None
        return "" if value is None else str(value).strip()
    return ""


def _custom_values(raw: Any, filters: list[dict[str, Any]]) -> dict[str, str]:
    return {
        str(item.get("key")): _filter_value(raw, str(item.get("source") or ""))
        for item in filters
    }


def remote_head_payload(
    raw: Any,
    profile: dict[str, Any] | None = None,
    filter_values: dict[str, str] | None = None,
) -> dict[str, Any]:
    """Shape one projection row as a released, remote-visible component."""
    row = dict(raw)
    has_symbol = bool(row.get("has_symbol"))
    has_footprint = bool(row.get("has_footprint"))
    identity_kind = str(row.get("identity_kind") or IDENTITY_KIND_MPN)
    availability_state, missing_assets = cad_availability(has_symbol, has_footprint)
    extra_fields = json_loads(row.get("extra_fields"), {})
    taxonomy = _taxonomy(row, profile)
    assets: list[dict[str, Any]] = []
    if has_symbol:
        assets.append(
            {
                "asset_type": "symbol",
                "target_library": str(row.get("symbol_library") or ""),
                "target_name": str(row.get("symbol_name") or ""),
            }
        )
    if has_footprint:
        assets.append({"asset_type": "footprint"})
    previews: list[dict[str, Any]] = []
    for kind in ("symbol", "footprint"):
        preview_id = str(row.get(f"{kind}_preview_id") or "")
        if preview_id:
            previews.append(
                {
                    "id": preview_id,
                    "kind": kind,
                    "status": PREVIEW_STATUS_READY,
                    "file_path": "projected",
                    "generation_error": "",
                }
            )
    return {
        "id": str(row["component_id"]),
        "slug": str(row["slug"]),
        "name": str(row["name"]),
        "identity_kind": identity_kind,
        "manufacturer": str(row["manufacturer"]),
        "mpn": str(row["mpn"]),
        "description": str(row["description"]),
        "extra_fields": extra_fields,
        "family": taxonomy.family,
        "kind": taxonomy.kind,
        "mounting": taxonomy.mounting,
        "size": taxonomy.size,
        "filter_values": filter_values or {},
        "package_name": str(row["package_name"]),
        "category": str(row["category"]),
        "datasheet_url": str(row["datasheet_url"]),
        "summary": str(row["summary"]),
        "version": f"{int(row['version'])}.0.0",
        "library_name": str(row.get("symbol_library") or ""),
        "symbol_name": str(row.get("symbol_name") or ""),
        "assets": assets,
        "previews": previews,
        "availability_state": availability_state,
        "missing_assets": missing_assets,
        "place_enabled": remote_place_enabled(
            is_active=True,
            identity_kind=identity_kind,
            missing_assets=missing_assets,
            release_status="released",
        ),
        "release_status": "released",
        "workflow_stage": "released",
        "supply": {
            "sources": inventory_payloads_from_source_rows(
                json_loads(row.get("inventory_sources"), [])
            )[1]
        },
        "default_representation_id": str(row.get("default_representation_id") or ""),
        "representation_count": int(row.get("representation_count") or 0),
        "symbol_variant_count": int(row.get("symbol_variant_count") or 0),
        "footprint_variant_count": int(row.get("footprint_variant_count") or 0),
        "representations": [],
    }


def _counts(counter: Counter[str]) -> list[dict[str, Any]]:
    return [
        {"name": name, "count": count}
        for name, count in sorted(counter.items(), key=lambda item: (-item[1], item[0]))
        if name
    ]


class CatalogRemoteHeads:
    """Paginated search and category reads over the remote heads projection."""

    @staticmethod
    def projection_version(conn: Any) -> str:
        row = conn.execute(_PROJECTION_VERSION_SQL).fetchone()
        return str(row["value"]) if row else "0"

    @classmethod
    def list_heads(
        cls,
        conn: Any,
        *,
        query: str = "",
        category: str | None = None,
        kind: str | None = None,
        mounting: str | None = None,
        size: str | None = None,
        filters: dict[str, str] | None = None,
        page: int = 1,
        page_size: int = 50,
        include_total: bool = True,
    ) -> dict[str, Any]:
        normalized_page = max(1, int(page))
        normalized_size = max(1, min(REMOTE_HEADS_MAX_PAGE_SIZE, int(page_size)))
        offset = (normalized_page - 1) * normalized_size
        query_text = query.strip()
        filters: list[str] = []
        params: list[Any] = []
        if query_text:
            filters.append(
                "(LOWER(search_document) LIKE LOWER(%s) "
                "OR LOWER(mpn) LIKE LOWER(%s) "
                "OR LOWER(name) LIKE LOWER(%s))"
            )
            wildcard = f"%{query_text}%"
            params.extend([wildcard, wildcard, wildcard])
        where_sql = f"WHERE {' AND '.join(filters)}" if filters else ""
        if query_text:
            order_sql = (
                "ORDER BY CASE "
                "WHEN LOWER(mpn) = LOWER(%s) THEN 0 "
                "WHEN LOWER(mpn) LIKE LOWER(%s) THEN 1 "
                "WHEN LOWER(name) LIKE LOWER(%s) THEN 2 "
                f"ELSE 3 END, updated_at DESC, {REMOTE_HEAD_TIEBREAKER}"
            )
            order_params: list[Any] = [query_text, f"{query_text}%", f"{query_text}%"]
        else:
            order_sql = f"ORDER BY updated_at DESC, {REMOTE_HEAD_TIEBREAKER}"
            order_params = []

        rows = conn.execute(
            f"SELECT * FROM remote_component_heads {where_sql} {order_sql}",
            tuple(params + order_params),
        ).fetchall()
        profile = load_profile(conn)
        layout = active_layout(load_layout(conn))
        custom_filters = layout.get("filters") or []
        requested_filters = filters or {}
        matched: list[Any] = []
        matched_values: dict[str, dict[str, str]] = {}
        for raw in rows:
            taxonomy = _taxonomy(raw, profile)
            if category is not None and taxonomy.family != category:
                continue
            if kind and taxonomy.kind != kind:
                continue
            if mounting and taxonomy.mounting != mounting:
                continue
            if size and taxonomy.size != size:
                continue
            custom = _custom_values(raw, custom_filters)
            if any(
                value and custom.get(key, "") != value
                for key, value in requested_filters.items()
            ):
                continue
            matched.append(raw)
            matched_values[str(raw.get("component_id"))] = custom

        total: int | None = len(matched) if include_total else None
        page_rows = matched[offset : offset + normalized_size]
        projection_version = cls.projection_version(conn)
        has_more = offset + len(page_rows) < len(matched)
        return {
            "items": [
                remote_head_payload(
                    raw,
                    profile,
                    matched_values.get(str(raw.get("component_id"))),
                )
                for raw in page_rows
            ],
            "total": total,
            "has_more": has_more,
            "page": normalized_page,
            "page_size": normalized_size,
            "pages": (max(1, (len(matched) + normalized_size - 1) // normalized_size) if total is not None else None),
            "projection_version": projection_version,
        }

    @classmethod
    def list_categories(cls, conn: Any) -> dict[str, Any]:
        rows = conn.execute(
            "SELECT category, package_name, extra_fields FROM remote_component_heads"
        ).fetchall()
        profile = load_profile(conn)
        groups: dict[str, Counter[str]] = {}
        for raw in rows:
            taxonomy = _taxonomy(raw, profile)
            groups.setdefault(taxonomy.family, Counter())[taxonomy.kind] += 1
        categories = []
        for family in sorted(groups):
            counts = groups[family]
            categories.append(
                {
                    "name": family,
                    "count": sum(counts.values()),
                    "kinds": _counts(counts),
                }
            )
        return {
            "categories": categories,
            "projection_version": cls.projection_version(conn),
        }

    @classmethod
    def list_facets(
        cls,
        conn: Any,
        *,
        category: str | None = None,
        kind: str | None = None,
    ) -> dict[str, Any]:
        rows = conn.execute(
            "SELECT category, package_name, extra_fields FROM remote_component_heads"
        ).fetchall()
        profile = load_profile(conn)
        layout = active_layout(load_layout(conn))
        custom_filters = layout.get("filters") or []
        custom_counts: dict[str, Counter[str]] = {
            str(item.get("key")): Counter() for item in custom_filters
        }
        mountings: Counter[str] = Counter()
        sizes: Counter[str] = Counter()
        for raw in rows:
            taxonomy = _taxonomy(raw, profile)
            if category is not None and taxonomy.family != category:
                continue
            if kind and taxonomy.kind != kind:
                continue
            mountings[taxonomy.mounting] += 1
            sizes[taxonomy.size] += 1
            for key, value in _custom_values(raw, custom_filters).items():
                if value:
                    custom_counts[key][value] += 1
        return {
            "mountings": _counts(mountings),
            "sizes": _counts(sizes),
            "filters": [
                {
                    "key": str(item.get("key")),
                    "label": str(item.get("label")),
                    "values": _counts(custom_counts[str(item.get("key"))]),
                }
                for item in custom_filters
            ],
            "projection_version": cls.projection_version(conn),
        }


__all__ = [
    "REMOTE_HEADS_MAX_PAGE_SIZE",
    "REMOTE_HEAD_TIEBREAKER",
    "CatalogRemoteHeads",
    "remote_head_payload",
]
