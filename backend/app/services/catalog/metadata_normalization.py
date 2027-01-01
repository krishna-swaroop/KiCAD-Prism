"""Pure catalog metadata normalization and search primitives."""

from __future__ import annotations

import re
from typing import Any, Iterable

from app.services.catalog.harness_fields import harness_facts
from app.services.catalog.metadata_descriptors import (
    BUILTIN_KEYWORD_KEYS,
    BUILTIN_SEARCH_DOCUMENT_KEYS,
    BUILTIN_METADATA_DESCRIPTORS,
    read_builtin_metadata_value,
)


IDENTITY_KIND_MPN = "mpn"
IDENTITY_KIND_PROVISIONAL_IPN = "provisional_ipn"
MPN_SOURCE_MANUFACTURER = "manufacturer"
MPN_SOURCE_PROVISIONAL_IPN = "provisional_ipn"


def custom_field_key(name: object) -> str:
    """Canonical storage key for a custom metadata field name or label."""
    return re.sub(r"[^a-z0-9_]+", "_", str(name).strip().casefold()).strip("_")


# Hidden properties that record which catalog revision a placed symbol came
# from. Both names are reserved: no custom field may take them, a project
# import treats them as instance context, and when stamping, catalog fields
# and properties already in the stored symbol with these names are replaced.
PLACEMENT_STAMP_FIELDS = ("Prism_Component", "Prism_Revision")
_STAMP_FIELD_KEYS = frozenset(custom_field_key(name) for name in PLACEMENT_STAMP_FIELDS)


def is_reserved_stamp_key(name: object) -> bool:
    """Whether ``name`` is a stamp name under custom-field key canonicalization."""
    return custom_field_key(name) in _STAMP_FIELD_KEYS


def dedupe(values: Iterable[str]) -> list[str]:
    seen: set[str] = set()
    ordered: list[str] = []
    for value in values:
        if value and value not in seen:
            seen.add(value)
            ordered.append(value)
    return ordered


def normalize_identity_value(value: Any) -> str:
    """Canonical catalog identity normalization: trim and lowercase only."""
    return str(value or "").strip().lower()


def metadata_search_document(payload: dict[str, Any]) -> str:
    fixed = " ".join(
        str(payload.get(key) or "")
        for key in ("name", *BUILTIN_SEARCH_DOCUMENT_KEYS)
    ).strip()
    extra_fields = payload.get("extra_fields") or {}
    extra = " ".join(
        f"{key} {value}" for key, value in dict(extra_fields).items() if str(value or "").strip()
    )
    return f"{fixed} {extra}".strip()


def metadata_keywords(payload: dict[str, Any]) -> list[str]:
    return dedupe([str(payload.get(key) or "") for key in BUILTIN_KEYWORD_KEYS])


def fts_query(query: str) -> str:
    tokens = re.findall(r"[A-Za-z0-9_]+", query.strip().lower())
    return " ".join(f"{token}*" for token in tokens[:8])


def normalize_metadata(payload: dict[str, Any]) -> dict[str, Any]:
    requested_kind = str(payload.get("identity_kind") or "").strip().lower()
    mpn_source = str(payload.get("mpn_source") or "").strip().lower()
    identity_kind = requested_kind or (
        IDENTITY_KIND_PROVISIONAL_IPN
        if mpn_source in {MPN_SOURCE_PROVISIONAL_IPN, "fallback_ipn"}
        else IDENTITY_KIND_MPN
    )
    if identity_kind not in {IDENTITY_KIND_MPN, IDENTITY_KIND_PROVISIONAL_IPN}:
        raise ValueError("identity_kind must be 'mpn' or 'provisional_ipn'")
    normalized = {
        descriptor.key: read_builtin_metadata_value(payload, descriptor)
        for descriptor in BUILTIN_METADATA_DESCRIPTORS
    }
    normalized.update(
        {
            "identity_kind": identity_kind,
            "identity_source": str(payload.get("identity_source") or "").strip(),
            "source_internal_part_number": str(
                payload.get("source_internal_part_number")
                or payload.get("internal_part_number")
                or ""
            ).strip(),
        }
    )
    extra_fields = dict(payload.get("extra_fields") or payload.get("fields") or {})
    for descriptor in BUILTIN_METADATA_DESCRIPTORS:
        # A device's ICD often comes by mail and has no address, and a pigtail or a tape has none at all.
        if descriptor.key == "datasheet_url" and (payload.get("kind") == "device" or harness_facts(extra_fields)):
            continue
        if descriptor.normalize_required and not normalized[descriptor.key]:
            raise ValueError(f"{descriptor.key} is required")
    if identity_kind == IDENTITY_KIND_MPN and not normalized["mpn"]:
        raise ValueError("mpn is required for manufacturer-part identities")
    if identity_kind == IDENTITY_KIND_PROVISIONAL_IPN:
        normalized["mpn"] = ""
        if not normalized["identity_source"]:
            raise ValueError("identity_source is required for provisional parts")
        if not normalized["source_internal_part_number"]:
            normalized["source_internal_part_number"] = str(payload.get("name") or "").strip()
        if not normalized["source_internal_part_number"]:
            raise ValueError("source_internal_part_number is required for provisional parts")
    # An explicit name wins. Database-library imports carry an internal part
    # number that is not the manufacturer part number, and deriving the name
    # from `mpn` would drop it from the record entirely.
    normalized["name"] = (
        str(payload.get("name") or "").strip()
        or normalized["mpn"]
        or normalized["value"]
    )
    normalized["summary"] = normalized["description"]
    normalized["normalized_manufacturer"] = normalize_identity_value(normalized["manufacturer"])
    normalized["normalized_mpn"] = normalize_identity_value(normalized["mpn"])
    normalized["normalized_part_number"] = normalize_identity_value(
        normalized["mpn"]
        if identity_kind == IDENTITY_KIND_MPN
        else normalized["source_internal_part_number"]
    )
    normalized["mpn_source"] = (
        MPN_SOURCE_MANUFACTURER if identity_kind == IDENTITY_KIND_MPN else MPN_SOURCE_PROVISIONAL_IPN
    )
    normalized["extra_fields"] = {
        str(key): str(value or "")
        for key, value in extra_fields.items()
        if str(key).strip()
    }
    if "harness_role" in normalized["extra_fields"]:  # the database reads it too, and does not trim
        normalized["extra_fields"]["harness_role"] = normalized["extra_fields"]["harness_role"].strip()
    return normalized


__all__ = [
    "IDENTITY_KIND_MPN",
    "IDENTITY_KIND_PROVISIONAL_IPN",
    "MPN_SOURCE_MANUFACTURER",
    "MPN_SOURCE_PROVISIONAL_IPN",
    "PLACEMENT_STAMP_FIELDS",
    "custom_field_key",
    "dedupe",
    "fts_query",
    "is_reserved_stamp_key",
    "metadata_keywords",
    "metadata_search_document",
    "normalize_identity_value",
    "normalize_metadata",
]
