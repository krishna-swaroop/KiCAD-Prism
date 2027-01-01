"""Compact text for the catalog tools.

A catalog component is identified by its ``id``; ``current_revision_id`` is the
handle a write needs (``revision_id``: refused if it moved), and every asset and
representation carries the id the next call takes. What goes: audit actors and
timestamps, content hashes, preview blobs, and the external-workflow mirror.
Search rows are a lean projection; ``get_catalog_component`` has the rest.
"""

from __future__ import annotations

from typing import Any

from app.services.mcp import compact
from app.services.mcp.compact import Output, Spec

#: Bookkeeping of a catalog component and its assets.
COMPONENT_DROP = frozenset(
    {
        "component_created_at", "component_updated_at", "created_by", "last_synced_at", "external_updated_at",
        "external_payload", "manifest_hash", "previews", "external_workflow_id", "external_workflow_source",
        "external_workflow_url", "sha256", "content_type", "source_group", "fetched_at", "is_active",
        "created_at", "updated_at", "uri", "revision_updated_at",
    }
)


def _component(body: dict[str, Any]) -> dict[str, Any]:
    """An inactive component says so (a live one is the default and says nothing)."""

    shaped = dict(body)
    if body.get("is_active") is False:
        shaped["inactive"] = True
    return shaped


COMPONENT = Spec(drop=COMPONENT_DROP, first=("id", "name", "key"), prep=_component)

#: A write that returns the component also returns its viewer link; one line is enough.
for _name in (
    "get_catalog_component",
    "create_catalog_draft",
    "update_catalog_component",
    "move_catalog_component",
    "reuse_catalog_asset",
    "update_catalog_representation",
    "remove_catalog_representation",
):
    compact.present_auto(_name, COMPONENT)

SEARCH_HEADER = ["id", "name", "mpn", "manufacturer", "category", "library", "package", "description", "kind", "availability", "stock", "assets", "missing"]


def _stock(entry: dict[str, Any]) -> str:
    inventory = entry.get("local_inventory")
    quantity = inventory.get("quantity") if isinstance(inventory, dict) else None
    if quantity is None:
        return str(entry.get("inventory_status") or "")
    unit = inventory.get("uom") or ""
    return f"{compact.number(quantity)} {unit}".rstrip()


def _search(arguments: dict[str, Any], structured: dict[str, Any]) -> Output:
    out = Output()
    rows = [entry for entry in structured.get("items") or [] if isinstance(entry, dict)]
    out.scalar("page", structured.get("page"))
    out.scalar("pages", structured.get("pages"))
    out.scalar("total", structured.get("total"))
    body = [
        [
            entry.get("id"),
            entry.get("name"),
            entry.get("mpn"),
            entry.get("manufacturer"),
            entry.get("category"),
            entry.get("library_name"),
            entry.get("package_name"),
            entry.get("description"),
            entry.get("kind"),
            entry.get("availability_state"),
            _stock(entry),
            len(entry.get("assets") or []) or None,
            len(entry.get("missing_assets") or []) or None,
        ]
        for entry in rows
    ]
    keep = [index for index in range(len(SEARCH_HEADER)) if index == 0 or any(not compact.empty(row[index]) for row in body)]
    out.table("items", [SEARCH_HEADER[index] for index in keep], [[row[index] for index in keep] for row in body], total=structured.get("total") if isinstance(structured.get("total"), int) else None)
    page = structured.get("page")
    pages = structured.get("pages")

    def more(shaped: Output) -> str | None:
        cut = shaped.cut.get("items")
        if cut:
            return f"search_catalog(limit={cut[0]}) or a narrower query"
        if isinstance(page, int) and isinstance(pages, int) and page < pages:
            return f"search_catalog(page={page + 1})"
        return None

    out.more = more
    return out


compact.renders("search_catalog", _search)

compact.present_auto(
    "list_catalog_fields",
    Spec(drop=frozenset({"id", "storage_key", "storage_kind", "display_order", "created_by", "updated_by", "created_at", "updated_at", "built_in", "schema"}), first=("key", "label")),
)
compact.present_auto("search_catalog_assets", Spec(drop=COMPONENT_DROP | {"size_bytes"}, first=("id", "name"), more_cut="narrow the query"))
compact.present_auto("attach_catalog_asset", COMPONENT)
compact.present_auto("check_catalog_asset", Spec(drop=COMPONENT_DROP | {"preview_units", "rule_url", "exit_code", "name_count"}))
compact.present_auto(
    "validate_catalog_component",
    Spec(drop=COMPONENT_DROP | {"reports", "component_id", "id", "tool_version", "finished_at", "inherited_from_revision_id", "exit_code"}, first=("asset_id", "asset_name", "checker_type")),
)
compact.present_auto("generate_catalog_previews")
compact.present_auto("create_asset_upload", Spec(drop=frozenset({"expires_at"})))
compact.present_auto("update_import_proposal")
