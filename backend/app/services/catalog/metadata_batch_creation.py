"""New components in a metadata CSV: rows that carry no Prism component id.

Staging decides what each such row is. A manufacturer and part number the
catalog already holds makes the row an edit of that component, where a blank
cell changes nothing. Any other row is staged as a new component: a batch item
with no component id and no expected revision. Applying it creates the
component in Open, as **New** in the catalog does, and links the stored
library files its asset columns name. Nothing here commits.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Mapping

from app.services.catalog.asset_files import CatalogAssetFiles
from app.services.catalog.asset_imports import CatalogAssetImports
from app.services.catalog.asset_links import CatalogAssetLinks
from app.services.catalog.asset_types import PLACE_REQUIRED_ASSET_TYPES
from app.services.catalog.component_identity import ComponentIdentity, match_part_identities
from app.services.catalog.component_writer import METADATA_PATCH_COLUMNS, CatalogComponentWriter
from app.services.catalog.field_rules import CONTEXT_BULK, field_error
from app.services.catalog.metadata_csv import ASSET_COLUMN_LABELS, MetadataCsvRow
from app.services.catalog.normalization import json_loads
from app.services.catalog.runtime import CatalogRuntime

# Asset references share the item's patch with metadata, under keys no field can have.
ASSET_PATCH_PREFIX = "asset:"


@dataclass(frozen=True)
class PlannedNewRows:
    """Rows without a component id, split into edits of existing components and new components."""

    updates: list[MetadataCsvRow]
    # Component id -> why its row cannot be applied.
    update_errors: dict[str, list[str]]
    creates: list[dict[str, Any]]


def _reference(value: str) -> tuple[str, str]:
    library, _, name = value.partition(":")
    return library.strip(), name.strip()


class CatalogMetadataBatchCreation:
    """Plan, validate and apply batch items that create a component."""

    def __init__(
        self,
        component_writer: CatalogComponentWriter,
        asset_files: CatalogAssetFiles,
        asset_imports: CatalogAssetImports,
        asset_links: CatalogAssetLinks,
    ) -> None:
        self._component_writer = component_writer
        self._asset_files = asset_files
        self._asset_imports = asset_imports
        self._asset_links = asset_links

    def plan(self, conn: Any, runtime: CatalogRuntime, rows: list[MetadataCsvRow]) -> PlannedNewRows:
        """Split ``rows``: those with a component id pass through, the rest are resolved by identity."""
        updates = [row for row in rows if row.component_id]
        fresh = [row for row in rows if not row.component_id]
        update_errors = {
            row.component_id: errors
            for row in updates
            if (errors := self._unlinked_assets(conn, row.expected_revision_id, row))
        }
        creates: list[dict[str, Any]] = []
        row_of_component = {row.component_id: row.number for row in updates}
        row_of_identity: dict[ComponentIdentity, int] = {}
        holders = match_part_identities(
            conn, [{"manufacturer": row.patch.get("manufacturer"), "mpn": row.patch.get("mpn")} for row in fresh]
        )
        for row, holder in zip(fresh, holders, strict=True):
            patch = {key: value for key, value in row.patch.items() if value}
            identity = ComponentIdentity.for_part(patch.get("manufacturer"), patch.get("mpn"))
            held_by = str(holder["component_id"]) if holder and holder["is_active"] else ""
            earlier = row_of_component.get(held_by) or (row_of_identity.get(identity) if identity else None)
            if earlier:
                creates.append(self._create_item(row, patch, [f"Same part as row {earlier}"]))
                continue
            if identity:
                row_of_identity[identity] = row.number
            if held_by and holder:
                revision_id = str(holder["revision_id"])
                row_of_component[held_by] = row.number
                # The identity cells found the component; another spelling of them is not an edit.
                edits = {key: value for key, value in patch.items() if key not in ("manufacturer", "mpn")}
                updates.append(MetadataCsvRow(row.number, held_by, revision_id, edits, {}))
                if errors := self._unlinked_assets(conn, revision_id, row):
                    update_errors[held_by] = errors
                continue
            errors = [
                f"{ASSET_COLUMN_LABELS[asset_type]}: {value} is not in the library"
                for asset_type, value in row.assets.items()
                if not self._asset_is_stored(conn, runtime, asset_type, value)
            ]
            if holder and row.assets:
                errors.append("This part was retired: restore it without symbol, footprint or model columns")
            creates.append(self._create_item(row, patch, errors))
        return PlannedNewRows(updates=updates, update_errors=update_errors, creates=creates)

    @staticmethod
    def _create_item(row: MetadataCsvRow, patch: dict[str, str], errors: list[str]) -> dict[str, Any]:
        return {"create_row": row.number, "patch": patch, "assets": row.assets, "errors": errors}

    @staticmethod
    def prepare(
        raw_item: Mapping[str, Any], fields: Mapping[str, Mapping[str, Any]]
    ) -> tuple[dict[str, str], list[dict[str, str]], list[str]]:
        """The patch, the diff and the errors of a new component's row."""
        values: dict[str, str] = dict(raw_item["patch"])
        patch: dict[str, str] = {}
        diff: list[dict[str, str]] = []
        errors: list[str] = list(raw_item["errors"])
        for key, field in fields.items():
            value = values.pop(key, "")
            if field.get("archived"):
                if value:
                    errors.append(f"Unknown or archived field: {key}")
                continue
            if error := field_error(field, value, context=CONTEXT_BULK):
                errors.append(f"{field['label']}: {error}")
            if value:
                patch[key] = value
                diff.append({"field": key, "label": str(field["label"]), "before": "", "after": value})
        errors.extend(f"Unknown or archived field: {key}" for key in values)
        for asset_type, value in raw_item["assets"].items():
            patch[f"{ASSET_PATCH_PREFIX}{asset_type}"] = value
            diff.append({"field": asset_type, "label": ASSET_COLUMN_LABELS[asset_type], "before": "", "after": value})
        return patch, diff, [f"Row {raw_item['create_row']}: {'; '.join(errors)}"] if errors else []

    def apply(
        self,
        conn: Any,
        runtime: CatalogRuntime,
        item: Mapping[str, Any],
        definitions: Mapping[str, Mapping[str, Any]],
        *,
        actor: str,
    ) -> str:
        """Create the item's component; returns its id."""
        payload: dict[str, Any] = {}
        extras: dict[str, str] = {}
        assets: dict[str, str] = {}
        for key, value in json_loads(item["patch_json"], {}).items():
            if key.startswith(ASSET_PATCH_PREFIX):
                assets[key.removeprefix(ASSET_PATCH_PREFIX)] = value
                continue
            field = definitions.get(key)
            if not field:
                raise ValueError(f"Metadata field {key} is unavailable")
            if field["storage_kind"] != "column":
                extras[str(field["storage_key"])] = value
            elif field["storage_key"] in METADATA_PATCH_COLUMNS:
                payload[str(field["storage_key"])] = value
            else:
                raise ValueError(f"Metadata field {key} is not writable")

        def link_assets(revision_id: str) -> None:
            for asset_type, value in assets.items():
                self._asset_links.link_asset_to_revision(
                    conn,
                    revision_id,
                    self._stored_asset(conn, runtime, asset_type, value),
                    required=asset_type in PLACE_REQUIRED_ASSET_TYPES,
                )

        return self._component_writer.create_component(
            conn,
            runtime,
            {**payload, "extra_fields": extras},
            actor=actor,
            change_summary=str(item["change_summary"]),
            link_assets=link_assets if assets else None,
            audit_details={"metadata_batch_id": str(item["metadata_batch_id"])},
        )

    @staticmethod
    def _unlinked_assets(conn: Any, revision_id: str, row: MetadataCsvRow) -> list[str]:
        if not row.assets:
            return []
        linked = {
            (str(asset["asset_type"]), str(asset["target_library"]), str(asset["target_name"]))
            for asset in conn.execute(
                "SELECT asset.asset_type, asset.target_library, asset.target_name FROM revision_assets link "
                "JOIN assets asset ON asset.id = link.asset_id WHERE link.revision_id = %s",
                (revision_id,),
            ).fetchall()
        }
        return [
            f"Row {row.number}: {ASSET_COLUMN_LABELS[asset_type]}: link {value} on the component, which already exists"
            for asset_type, value in row.assets.items()
            if (asset_type, *_reference(value)) not in linked
        ]

    @staticmethod
    def _registered_asset(conn: Any, asset_type: str, value: str) -> dict[str, Any] | None:
        library, name = _reference(value)
        row = conn.execute(
            "SELECT * FROM assets WHERE asset_type = %s AND target_library = %s AND target_name = %s "
            "ORDER BY created_at DESC, id DESC LIMIT 1",
            (asset_type, library, name),
        ).fetchone()
        return dict(row) if row else None

    def _stored_path(self, runtime: CatalogRuntime, asset_type: str, value: str) -> Any:
        library, name = _reference(value)
        if asset_type == "symbol":
            return self._asset_files.symbol_destination(runtime, library, name)
        if asset_type == "footprint":
            return self._asset_files.footprint_destination(runtime, library, name)
        return self._asset_files.aux_destination(runtime, asset_type, library, name)

    def _asset_is_stored(self, conn: Any, runtime: CatalogRuntime, asset_type: str, value: str) -> bool:
        if not all(_reference(value)):
            return False
        return bool(
            self._registered_asset(conn, asset_type, value) or self._stored_path(runtime, asset_type, value).is_file()
        )

    def _stored_asset(self, conn: Any, runtime: CatalogRuntime, asset_type: str, value: str) -> dict[str, Any]:
        """The newest registered file of that name, or the library file on disk that no component uses yet."""
        if registered := self._registered_asset(conn, asset_type, value):
            return registered
        library, name = _reference(value)
        return self._asset_imports.resolve_existing_asset(
            conn,
            runtime,
            asset_type=asset_type,
            file_path=str(self._stored_path(runtime, asset_type, value)),
            target_library=library,
            target_name=name,
        )


__all__ = ["ASSET_PATCH_PREFIX", "CatalogMetadataBatchCreation", "PlannedNewRows"]
