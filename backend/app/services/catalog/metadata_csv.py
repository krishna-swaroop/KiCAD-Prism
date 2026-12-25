"""Pure metadata CSV preparation, rendering, parsing, and comparison."""

from __future__ import annotations

import csv
from dataclasses import dataclass
from decimal import Decimal, InvalidOperation
import io
import re
from typing import Any, Iterable, Iterator, Mapping

from app.services.catalog.metadata_descriptors import BUILTIN_METADATA_DESCRIPTORS
from app.services.catalog.metadata_schema import METADATA_SCHEMA_VERSION
from app.services.catalog.normalization import json_loads as _json_loads


CSV_SPREADSHEET_TEXT_GUARD = "\u200b"

# Each streamed chunk costs a thread hop, an ASGI send and a gzip flush, so rows are sent in groups.
CSV_EXPORT_CHUNK_CHARS = 64 * 1024

# Columns that name a stored library file as ``Library:Name``, for rows that create a component.
ASSET_COLUMN_LABELS: dict[str, str] = {
    "symbol": "Symbol",
    "footprint": "Footprint",
    "3dmodel": "3D model",
    "spice": "SPICE model",
}

_RESERVED_HEADERS = frozenset(
    {"_prism_schema_version", "component_id", "expected_revision_id", "revision", "workflow_stage"}
)


def _header_words(header: str) -> str:
    return " ".join(re.findall(r"[a-z0-9]+", header.casefold()))


# Hand-written files name columns as people do: by label, by create-form name, or with these.
_HEADER_ALIASES: dict[str, str] = {
    **{_header_words(alias): field.key for field in BUILTIN_METADATA_DESCRIPTORS for alias in field.aliases},
    "mfr": "manufacturer",
    "part number": "mpn",
    "package": "package_name",
}


@dataclass(frozen=True)
class PreparedMetadataCsvExport:
    """Ordered field groups and headers for a metadata CSV export."""

    fixed_fields: tuple[dict[str, Any], ...]
    custom_fields: tuple[dict[str, Any], ...]
    headers: tuple[str, ...]
    schema_version: str


@dataclass(frozen=True)
class MetadataCsvRow:
    """One CSV row; no component id means the row may create a component."""

    number: int
    component_id: str
    expected_revision_id: str
    patch: dict[str, str]
    # Asset type -> the ``Library:Name`` it refers to.
    assets: dict[str, str]


@dataclass(frozen=True)
class ParsedMetadataCsvPreview:
    """Parsed metadata preview rows and unknown-field proposals."""

    parsed_rows: list[MetadataCsvRow]
    proposed_fields: list[dict[str, Any]]


@dataclass(frozen=True)
class FilteredMetadataCsvChanges:
    """Rows and proposals that remain after comparing current metadata."""

    items: list[dict[str, Any]]
    skipped_unchanged_rows: int
    used_proposals: list[dict[str, Any]]


class CatalogMetadataCsv:
    """Stateless metadata CSV operations."""

    @staticmethod
    def prepare_export(
        fields: list[dict[str, Any]],
        field_keys: list[str] | None = None,
        *,
        schema_version: str = METADATA_SCHEMA_VERSION,
    ) -> PreparedMetadataCsvExport:
        selected = list(fields)
        if field_keys is not None:
            requested = {str(key) for key in field_keys}
            known = {str(field["key"]) for field in fields}
            unknown = sorted(requested - known)
            if unknown:
                raise ValueError(f"Unknown or archived metadata field(s): {', '.join(unknown)}")
            selected = [field for field in fields if str(field["key"]) in requested]
        custom_fields = tuple(field for field in selected if field["storage_kind"] == "extra")
        fixed_fields = tuple(field for field in selected if field["storage_kind"] == "column")
        headers = (
            "_prism_schema_version",
            "component_id",
            "expected_revision_id",
            "revision",
            "workflow_stage",
            *(str(field["key"]) for field in fixed_fields),
            *(f"custom:{field['key']}" for field in custom_fields),
        )
        return PreparedMetadataCsvExport(
            fixed_fields=fixed_fields,
            custom_fields=custom_fields,
            headers=headers,
            schema_version=schema_version,
        )

    @staticmethod
    def render_header(prepared: PreparedMetadataCsvExport) -> str:
        output = io.StringIO()
        csv.DictWriter(output, fieldnames=prepared.headers, extrasaction="ignore").writeheader()
        return output.getvalue()

    @staticmethod
    def render_row(prepared: PreparedMetadataCsvExport, row: Mapping[str, Any]) -> str:
        extras = _json_loads(row["extra_fields"], {})
        payload = {
            "_prism_schema_version": prepared.schema_version,
            "component_id": str(row["component_id"]), "expected_revision_id": str(row["id"]),
            "revision": str(row["version"]), "workflow_stage": str(row["release_status"]),
        }
        payload.update({
            field["key"]: CatalogMetadataCsv.metadata_csv_export_value(
                field, str(row[field["storage_key"]] or "")
            )
            for field in prepared.fixed_fields
        })
        payload.update({
            f"custom:{field['key']}": CatalogMetadataCsv.metadata_csv_export_value(
                field, str(extras.get(field["storage_key"], "")),
            )
            for field in prepared.custom_fields
        })
        output = io.StringIO()
        csv.DictWriter(output, fieldnames=prepared.headers, extrasaction="ignore").writerow(payload)
        return output.getvalue()

    @staticmethod
    def render_row_chunks(
        prepared: PreparedMetadataCsvExport, rows: Iterable[Mapping[str, Any]]
    ) -> Iterator[str]:
        """Render rows into chunks of about ``CSV_EXPORT_CHUNK_CHARS``, never splitting a row."""
        pending: list[str] = []
        size = 0
        for row in rows:
            text = CatalogMetadataCsv.render_row(prepared, row)
            pending.append(text)
            size += len(text)
            if size >= CSV_EXPORT_CHUNK_CHARS:
                yield "".join(pending)
                pending.clear()
                size = 0
        if pending:
            yield "".join(pending)

    @staticmethod
    def metadata_csv_export_value(field: dict[str, Any], value: str) -> str:
        # CSV has no type information and spreadsheet applications aggressively
        # coerce text such as 0207, TRUE, dates, and long part numbers. An invisible
        # text marker survives spreadsheet save/export and is removed on re-import.
        if value and str(field.get("type") or "text") in {"text", "enum"}:
            return f"{CSV_SPREADSHEET_TEXT_GUARD}{value}"
        return value

    @staticmethod
    def metadata_csv_import_value(field: dict[str, Any] | None, value: str) -> str:
        normalized = str(value or "").removeprefix(CSV_SPREADSHEET_TEXT_GUARD).strip()
        if field and str(field.get("type") or "text") == "boolean":
            lowered = normalized.casefold()
            if lowered in {"true", "1", "yes"}:
                return "true"
            if lowered in {"false", "0", "no"}:
                return "false"
        return normalized

    @staticmethod
    def metadata_csv_values_equal(
        field: dict[str, Any] | None, before: str, after: str
    ) -> bool:
        if before == after:
            return True
        field_type = str((field or {}).get("type") or "text")
        before_folded = before.casefold()
        after_folded = after.casefold()
        boolean_tokens = {"true": True, "1": True, "yes": True, "false": False, "0": False, "no": False}
        if field_type == "boolean":
            return boolean_tokens.get(before_folded) == boolean_tokens.get(after_folded)
        if before_folded in {"true", "false"} and after_folded in {"true", "false"}:
            return before_folded == after_folded
        if field_type == "number":
            try:
                return Decimal(before) == Decimal(after)
            except InvalidOperation:
                return False
        return False

    @staticmethod
    def parse_preview(
        file_content: str, fields: list[dict[str, Any]]
    ) -> ParsedMetadataCsvPreview:
        reader = csv.DictReader(io.StringIO(file_content.lstrip("\ufeff")))
        if not reader.fieldnames:
            raise ValueError("CSV file is empty")
        fields_by_key = {field["key"]: field for field in fields}
        key_by_words = {
            **_HEADER_ALIASES,
            **{_header_words(str(field.get("label") or "")): str(field["key"]) for field in fields},
            **{_header_words(str(field["key"])): str(field["key"]) for field in fields},
        }
        asset_by_words = {_header_words(label): asset_type for asset_type, label in ASSET_COLUMN_LABELS.items()}
        proposed: list[dict[str, Any]] = []
        header_to_key: dict[str, str] = {}
        header_to_asset: dict[str, str] = {}
        for header in reader.fieldnames:
            if header in _RESERVED_HEADERS:
                continue
            key = header.removeprefix("custom:")
            words = _header_words(key)
            if key not in fields_by_key and words in key_by_words:
                key = key_by_words[words]
            if key not in fields_by_key and header == key and words in asset_by_words:
                header_to_asset[header] = asset_by_words[words]
                continue
            if key not in fields_by_key:
                proposed_key = re.sub(r"[^a-z0-9_]+", "_", key.casefold()).strip("_")
                if not proposed_key:
                    continue
                proposal = {
                    "key": proposed_key, "label": key, "description": "Imported from CSV",
                    "type": "text", "enum_values": [],
                }
                if proposed_key not in {item["key"] for item in proposed}:
                    proposed.append(proposal)
                header_to_key[header] = proposed_key
            else:
                header_to_key[header] = key
        for key in set(header_to_key.values()):
            same = [header for header, mapped in header_to_key.items() if mapped == key]
            if len(same) > 1:
                raise ValueError(f"Columns {' and '.join(same)} are the same field")
        parsed_rows: list[MetadataCsvRow] = []
        for index, row in enumerate(reader, start=2):
            component_id = str(row.get("component_id") or "").strip()
            revision_id = str(row.get("expected_revision_id") or "").strip()
            if bool(component_id) != bool(revision_id):
                raise ValueError(f"Row {index}: fill both component_id and expected_revision_id, or neither")
            patch = {
                field_key: CatalogMetadataCsv.metadata_csv_import_value(
                    fields_by_key.get(field_key)
                    or next((field for field in proposed if field["key"] == field_key), None),
                    str(row.get(header) or ""),
                )
                for header, field_key in header_to_key.items()
            }
            assets = {
                asset_type: value
                for header, asset_type in header_to_asset.items()
                if (value := CatalogMetadataCsv.metadata_csv_import_value(None, str(row.get(header) or "")))
            }
            if not component_id and not assets and not any(patch.values()):
                continue  # a blank line of the spreadsheet
            parsed_rows.append(MetadataCsvRow(index, component_id, revision_id, patch, assets))
        return ParsedMetadataCsvPreview(
            parsed_rows=parsed_rows,
            proposed_fields=proposed,
        )

    @staticmethod
    def filter_preview_changes(
        parsed_rows: list[MetadataCsvRow],
        current_rows: Mapping[str, Mapping[str, Any]],
        fields: Mapping[str, dict[str, Any]],
        proposed: list[dict[str, Any]],
        *,
        errors: Mapping[str, list[str]],
        creates: list[dict[str, Any]],
    ) -> FilteredMetadataCsvChanges:
        """Drop unchanged rows; ``errors`` block a component's row and ``creates`` are new components."""
        proposed_by_key = {str(field["key"]): field for field in proposed}
        items: list[dict[str, Any]] = []
        skipped_unchanged = 0
        for row in parsed_rows:
            component_id, revision_id, patch = row.component_id, row.expected_revision_id, row.patch
            current = current_rows.get(component_id)
            if not current:
                # Preserve missing/inactive rows so the staged review can explain them.
                items.append({"component_id": component_id, "expected_revision_id": revision_id, "patch": patch})
                continue
            extras = _json_loads(current.get("extra_fields"), {})
            changed_patch: dict[str, str] = {}
            for field_key, value in patch.items():
                field = fields.get(field_key) or proposed_by_key.get(field_key)
                if not field:
                    changed_patch[field_key] = value
                    continue
                storage_kind = str(field.get("storage_kind") or "extra")
                storage_key = str(field.get("storage_key") or field_key)
                before = str(current.get(storage_key) or "") if storage_kind == "column" else str(extras.get(storage_key, ""))
                if not CatalogMetadataCsv.metadata_csv_values_equal(field, before, value):
                    changed_patch[field_key] = value
            row_errors = errors.get(component_id, [])
            if changed_patch or row_errors:
                items.append({
                    "component_id": component_id,
                    "expected_revision_id": revision_id,
                    "patch": changed_patch,
                    "errors": row_errors,
                })
            else:
                skipped_unchanged += 1
        items.extend(creates)
        used_field_keys = {field_key for item in items for field_key in item["patch"]}
        used_proposals = [field for field in proposed if str(field["key"]) in used_field_keys]
        return FilteredMetadataCsvChanges(
            items=items,
            skipped_unchanged_rows=skipped_unchanged,
            used_proposals=used_proposals,
        )


__all__ = [
    "ASSET_COLUMN_LABELS",
    "CSV_EXPORT_CHUNK_CHARS",
    "CSV_SPREADSHEET_TEXT_GUARD",
    "CatalogMetadataCsv",
    "FilteredMetadataCsvChanges",
    "MetadataCsvRow",
    "ParsedMetadataCsvPreview",
    "PreparedMetadataCsvExport",
]
