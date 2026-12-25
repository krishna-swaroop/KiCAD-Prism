"""New components in a metadata CSV: rows that carry no Prism component id.

Staging decides what each such row is. A manufacturer and part number the
catalog already holds makes the row an edit of that component, or restores it
when it was retired; a blank cell then keeps the value the component has. Any
other row is staged as a new component. Applying it creates the component in
Open, as **New** in the catalog does, and links the stored library files its
asset columns name. Nothing here commits.
"""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Any, Mapping

from app.services.catalog.asset_files import CatalogAssetFiles
from app.services.catalog.asset_imports import CatalogAssetImports
from app.services.catalog.asset_links import CatalogAssetLinks
from app.services.catalog.asset_types import PLACE_REQUIRED_ASSET_TYPES
from app.services.catalog.component_identity import ComponentIdentity, match_part_identities
from app.services.catalog.component_writer import METADATA_PATCH_COLUMNS, CatalogComponentWriter
from app.services.catalog.field_rules import CONTEXT_BULK, field_error
from app.services.catalog.metadata_csv import ASSET_COLUMN_LABELS, MetadataCsvRow
from app.services.catalog.normalization import json_loads, sanitize_name
from app.services.catalog.runtime import CatalogRuntime

# Asset references share the item's patch with metadata, under keys no field can have.
ASSET_PATCH_PREFIX = "asset:"

# What applying an item does; stored on it.
ACTION_CREATE = "create"
ACTION_RESTORE = "restore"
ACTION_UPDATE = "update"

# File systems limit a name to 255 bytes; the suffixes need some of them.
MAX_NAME_BYTES = 200


@dataclass(frozen=True)
class PlannedNewRows:
    """Rows without a component id, split into edits of existing components and new components."""

    updates: list[MetadataCsvRow]
    # Component id -> why its row cannot be applied.
    update_errors: dict[str, list[str]]
    # Items of new and restored components.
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
            held_by = str(holder["component_id"]) if holder else ""
            earlier = row_of_component.get(held_by) or (row_of_identity.get(identity) if identity else None)
            if earlier:
                creates.append(self._create_item(row, patch, [f"Same part as row {earlier}"]))
                continue
            if identity:
                row_of_identity[identity] = row.number
            if holder:
                revision_id = str(holder["revision_id"])
                row_of_component[held_by] = row.number
                # The identity cells found the component; another spelling of them is not an edit.
                edits = {key: value for key, value in patch.items() if key not in ("manufacturer", "mpn")}
                errors = self._unlinked_assets(conn, revision_id, row)
                if not holder["is_active"]:
                    creates.append({
                        "action": ACTION_RESTORE, "row": row.number, "component_id": held_by,
                        "expected_revision_id": revision_id, "patch": edits, "errors": errors,
                    })
                    continue
                updates.append(MetadataCsvRow(row.number, held_by, revision_id, edits, {}))
                if errors:
                    update_errors[held_by] = errors
                continue
            errors = [
                f"{ASSET_COLUMN_LABELS[asset_type]}: {value} is not in the library"
                for asset_type, value in row.assets.items()
                if not self._asset_is_stored(conn, runtime, asset_type, value)
            ]
            creates.append(self._create_item(row, patch, errors))
        return PlannedNewRows(updates=updates, update_errors=update_errors, creates=creates)

    @staticmethod
    def _create_item(row: MetadataCsvRow, patch: dict[str, str], errors: list[str]) -> dict[str, Any]:
        return {"action": ACTION_CREATE, "row": row.number, "patch": patch, "assets": row.assets, "errors": errors}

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
        return patch, diff, errors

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

        if self._component_writer.identity_holder(
            conn, manufacturer=payload.get("manufacturer", ""), mpn=payload.get("mpn", "")
        ):
            raise ValueError("A component with this manufacturer and part number was added after the preview")

        def link_assets(revision_id: str) -> None:
            # Symbol before footprint: the first one names the representation.
            for asset_type in ASSET_COLUMN_LABELS:
                if not (value := assets.get(asset_type)):
                    continue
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
            f"{ASSET_COLUMN_LABELS[asset_type]}: link {value} on the component, which already exists"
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
        # A purged model keeps its row but not its file.
        return dict(row) if row and Path(str(row["canonical_path"])).is_file() else None

    def _stored_path(self, runtime: CatalogRuntime, asset_type: str, value: str) -> Path | None:
        """The library file on disk. Only an exact name will do: registering the file records the name given here."""
        library, name = _reference(value)
        if any(len(part.encode()) > MAX_NAME_BYTES or sanitize_name(part, "") != part for part in (library, name)):
            return None
        if asset_type == "symbol":
            return self._asset_files.symbol_destination(runtime, library, name)
        if asset_type == "footprint":
            return self._asset_files.footprint_destination(runtime, library, name)
        return self._asset_files.aux_destination(runtime, asset_type, library, name)

    def _asset_is_stored(self, conn: Any, runtime: CatalogRuntime, asset_type: str, value: str) -> bool:
        if not all(_reference(value)):
            return False
        if self._registered_asset(conn, asset_type, value):
            return True
        path = self._stored_path(runtime, asset_type, value)
        return bool(path and path.is_file())

    def _stored_asset(self, conn: Any, runtime: CatalogRuntime, asset_type: str, value: str) -> dict[str, Any]:
        """The newest registered file of that name, or the library file on disk that no component uses yet."""
        if registered := self._registered_asset(conn, asset_type, value):
            return registered
        path = self._stored_path(runtime, asset_type, value)
        if not path or not path.is_file():
            raise ValueError(f"{ASSET_COLUMN_LABELS[asset_type]}: {value} is not in the library")
        library, name = _reference(value)
        return self._asset_imports.resolve_existing_asset(
            conn,
            runtime,
            asset_type=asset_type,
            file_path=str(path),
            target_library=library,
            target_name=name,
        )


__all__ = ["ACTION_CREATE", "ACTION_RESTORE", "ACTION_UPDATE", "ASSET_PATCH_PREFIX", "CatalogMetadataBatchCreation", "PlannedNewRows"]
