"""Catalog migration 26: what System Builder reads from the catalog.

Four additions made together: the connector datum and mount fields, how two mating
parts mate, stored device interfaces, and datums per footprint.
"""

from __future__ import annotations

import json
from typing import Any

from app.services.catalog.connector_datum import GROUP as DATUM_GROUP, SEEDED_FIELDS as DATUM_SEEDED_FIELDS
from app.services.catalog.normalization import utc_now_iso


def _connector_datum_fields(conn: Any) -> None:
    """A connector part's mating datum and mount, the ``connector-datum`` fields.

    Seeded like migration 15's harness fields: built-in, optional, stored in ``extra_fields`` and
    versioned with the revision, after every existing field. A database that already has a field
    with one of these keys keeps its own.
    """
    row = conn.execute(
        "SELECT COALESCE(MAX(display_order), -1) AS value FROM catalog_field_definitions"
    ).fetchone()
    order = int(row["value"] if row and row["value"] is not None else -1) + 1
    now = utc_now_iso()
    for index, (key, label, field_type, unit, enum_values) in enumerate(DATUM_SEEDED_FIELDS):
        conn.execute(
            """
            INSERT INTO catalog_field_definitions (
                id, field_key, label, description, field_group, field_type, unit,
                enum_values_json, storage_kind, storage_key, built_in, required,
                display_order, archived, created_by, updated_by, created_at, updated_at
            ) VALUES (%s, %s, %s, '', %s, %s, %s, %s, 'extra', %s, 1, 0, %s, 0, 'system', 'system', %s, %s)
            ON CONFLICT DO NOTHING
            """,
            (f"builtin:{key}", key, label, DATUM_GROUP, field_type, unit, json.dumps(list(enum_values)), key,
             order + index, now, now),
        )


def _mates_with_pair_data(conn: Any) -> None:
    """How two mating parts mate.

    ``mated_gap_mm`` is the signed distance between the two datums along the normal when fully
    mated; ``key_relation`` relates the two keys; ``pin_map`` overrides the geometric pin mapping
    as ``{part_a pin: part_b pin}`` in storage order. All are symmetric or stored in storage order,
    so the ``part_a < part_b`` rule holds. All are optional: a pair without them is still a pair.
    """
    for statement in (
        "ALTER TABLE catalog_mates_with ADD COLUMN IF NOT EXISTS mated_gap_mm DOUBLE PRECISION",
        "ALTER TABLE catalog_mates_with ADD COLUMN IF NOT EXISTS mated_gap_tol_mm DOUBLE PRECISION",
        "ALTER TABLE catalog_mates_with ADD COLUMN IF NOT EXISTS key_relation TEXT",
        "ALTER TABLE catalog_mates_with ADD COLUMN IF NOT EXISTS pin_map JSONB",
        "ALTER TABLE catalog_mates_with ADD COLUMN IF NOT EXISTS updated_by TEXT",
        "ALTER TABLE catalog_mates_with ADD COLUMN IF NOT EXISTS updated_at TEXT",
        "ALTER TABLE catalog_mates_with DROP CONSTRAINT IF EXISTS catalog_mates_with_key_relation_check",
        "ALTER TABLE catalog_mates_with ADD CONSTRAINT catalog_mates_with_key_relation_check"
        " CHECK (key_relation IS NULL OR key_relation IN ('aligned', 'opposite', 'either'))",
        "ALTER TABLE catalog_mates_with DROP CONSTRAINT IF EXISTS catalog_mates_with_gap_tol_check",
        "ALTER TABLE catalog_mates_with ADD CONSTRAINT catalog_mates_with_gap_tol_check"
        " CHECK (mated_gap_tol_mm IS NULL OR mated_gap_tol_mm >= 0)",
    ):
        conn.execute(statement)


def _device_interfaces(conn: Any) -> None:
    """A revision's device interface, parsed from its symbol and footprint.

    One row per parsed revision, devices or not, so a non-device is not parsed again on every read.
    ``findings`` holds only the rules that need nothing but the files; ``parser_version`` lets a newer
    parser replace older rows on read.
    """
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS catalog_device_interfaces (
            revision_id TEXT PRIMARY KEY REFERENCES component_revisions(id) ON DELETE CASCADE,
            is_device BOOLEAN NOT NULL,
            interface JSONB,
            findings JSONB NOT NULL DEFAULT '[]'::jsonb,
            parser_version INTEGER NOT NULL,
            parsed_at TEXT NOT NULL
        )
        """
    )


def _footprint_datums(conn: Any) -> None:
    """A connector part's datum per footprint, which wins over the part datum.

    One row per part and footprint id (``Lib:Name`` or the name alone), beside the part like its pair
    data: the footprint, not the revision, decides which datum applies. The three texts use the part
    datum's grammar (``catalog.connector_datum``) and are checked on write.
    """
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS catalog_footprint_datums (
            component_id TEXT NOT NULL REFERENCES components(id) ON DELETE CASCADE,
            footprint    TEXT NOT NULL,
            origin       TEXT NOT NULL,
            normal       TEXT NOT NULL,
            datum_key    TEXT NOT NULL,
            updated_by   TEXT NOT NULL DEFAULT '',
            updated_at   TEXT NOT NULL,
            PRIMARY KEY (component_id, footprint)
        )
        """
    )


def migrate(conn: Any) -> None:
    _connector_datum_fields(conn)
    _mates_with_pair_data(conn)
    _device_interfaces(conn)
    _footprint_datums(conn)
