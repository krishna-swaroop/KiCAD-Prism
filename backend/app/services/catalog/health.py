"""Catalog health: validation, availability, and preview counters for operators."""

from __future__ import annotations

from pathlib import Path
from typing import Any

from app.core.config import settings
from app.services.catalog.component_queries import CatalogComponentQueries
from app.services.catalog.component_read_models import (
    VALIDATION_STATUS_FAILED,
    VALIDATION_STATUS_NOT_RUN,
    VALIDATION_STATUS_PASSED,
    VALIDATION_STATUS_SKIPPED,
    VALIDATION_STATUS_WARNING,
)
from app.services.catalog.klc_validation import CatalogKlcValidation
from app.services.catalog.preview_renderer import PREVIEW_STATUS_FAILED


HEALTH_PAGE_SIZE = 10000


class CatalogHealth:
    """Aggregate one health snapshot over every active component."""

    def __init__(self, component_queries: CatalogComponentQueries, klc: CatalogKlcValidation) -> None:
        self._component_queries = component_queries
        self._klc = klc

    def report(self, conn: Any, *, check_released_files: bool = False) -> dict[str, Any]:
        # Compute component counts, availability, and validation rollup directly
        # in SQL rather than paginating and hydrating every active component.
        agg_row = conn.execute(
            """
            WITH active AS (
                SELECT c.id AS component_id,
                       cr.id AS revision_id,
                       (sym_ra.asset_id IS NOT NULL AND fp_ra.asset_id IS NOT NULL) AS is_place_ready
                FROM components c
                JOIN component_revisions cr ON cr.id = c.current_revision_id
                LEFT JOIN revision_representations default_rep
                  ON default_rep.revision_id = cr.id AND default_rep.is_default = 1
                LEFT JOIN revision_assets sym_ra
                  ON sym_ra.revision_id = cr.id AND sym_ra.asset_id = default_rep.symbol_asset_id
                LEFT JOIN revision_assets fp_ra
                  ON fp_ra.revision_id = cr.id AND fp_ra.asset_id = default_rep.footprint_asset_id
                WHERE c.is_active = 1 AND c.kind = 'part'
            ),
            latest_direct AS (
                SELECT DISTINCT ON (avr.revision_id, avr.asset_id)
                       avr.revision_id, avr.asset_id, avr.status
                FROM asset_validation_runs avr
                JOIN active a ON a.revision_id = avr.revision_id
                ORDER BY avr.revision_id, avr.asset_id, avr.finished_at DESC, avr.created_at DESC
            ),
            inherited AS (
                SELECT DISTINCT ON (link.revision_id, link.asset_id)
                       link.revision_id, link.asset_id, run.status
                FROM revision_validation_evidence_links link
                JOIN active a ON a.revision_id = link.revision_id
                JOIN asset_validation_runs run ON run.id = link.source_run_id
                ORDER BY link.revision_id, link.asset_id, run.finished_at DESC, run.created_at DESC
            ),
            per_rev_val AS (
                SELECT
                    ra.revision_id,
                    CASE
                        WHEN bool_or(COALESCE(ld.status, inh.status, 'not_run') = 'failed') THEN 'failed'
                        WHEN bool_or(COALESCE(ld.status, inh.status, 'not_run') = 'warning') THEN 'warning'
                        WHEN bool_or(COALESCE(ld.status, inh.status, 'not_run') = 'skipped') THEN 'skipped'
                        WHEN bool_or(COALESCE(ld.status, inh.status, 'not_run') = 'not_run') THEN 'not_run'
                        ELSE 'passed'
                    END AS status
                FROM active a
                JOIN revision_assets ra ON ra.revision_id = a.revision_id
                JOIN assets asset ON asset.id = ra.asset_id
                LEFT JOIN latest_direct ld
                  ON ld.revision_id = ra.revision_id AND ld.asset_id = ra.asset_id
                LEFT JOIN inherited inh
                  ON inh.revision_id = ra.revision_id AND inh.asset_id = ra.asset_id
                WHERE asset.asset_type IN ('symbol', 'footprint')
                GROUP BY ra.revision_id
            ),
            per_component AS (
                SELECT
                    a.is_place_ready,
                    COALESCE(prv.status, 'not_run') AS validation_status
                FROM active a
                LEFT JOIN per_rev_val prv ON prv.revision_id = a.revision_id
            )
            SELECT
                COUNT(*) AS total_components,
                COUNT(*) FILTER (WHERE is_place_ready) AS place_ready,
                COUNT(*) FILTER (WHERE NOT is_place_ready) AS missing_files,
                COUNT(*) FILTER (WHERE validation_status = 'passed') AS val_passed,
                COUNT(*) FILTER (WHERE validation_status = 'warning') AS val_warning,
                COUNT(*) FILTER (WHERE validation_status = 'failed') AS val_failed,
                COUNT(*) FILTER (WHERE validation_status = 'skipped') AS val_skipped,
                COUNT(*) FILTER (WHERE validation_status = 'not_run') AS val_not_run
            FROM per_component
            """
        ).fetchone()
        total_components = int(agg_row["total_components"] or 0) if agg_row else 0
        place_ready = int(agg_row["place_ready"] or 0) if agg_row else 0
        missing_files = int(agg_row["missing_files"] or 0) if agg_row else 0
        validation_counts = {
            VALIDATION_STATUS_PASSED: int(agg_row["val_passed"] or 0) if agg_row else 0,
            VALIDATION_STATUS_WARNING: int(agg_row["val_warning"] or 0) if agg_row else 0,
            VALIDATION_STATUS_FAILED: int(agg_row["val_failed"] or 0) if agg_row else 0,
            VALIDATION_STATUS_SKIPPED: int(agg_row["val_skipped"] or 0) if agg_row else 0,
            VALIDATION_STATUS_NOT_RUN: int(agg_row["val_not_run"] or 0) if agg_row else 0,
        }
        # Released is the pointer's state, not the head revision's stage: a
        # component with an open draft still has a released revision.
        released_row = conn.execute(
            "SELECT COUNT(*) AS count FROM components WHERE is_active = 1 AND kind = 'part' AND released_revision_id <> ''"
        ).fetchone()
        released = int(released_row["count"] if released_row else 0)
        preview_failed_row = conn.execute(
            """
            SELECT COUNT(*) AS count
            FROM revision_preview_outputs rpo
            JOIN components c ON c.current_revision_id = rpo.revision_id
            JOIN asset_preview_versions apv ON apv.id = rpo.preview_id
            WHERE c.is_active = 1 AND apv.status = %s
            """,
            (PREVIEW_STATUS_FAILED,),
        ).fetchone()
        released_assets_missing_on_disk = (
            self._released_assets_missing_on_disk(conn) if check_released_files else None
        )
        return {
            "enabled": bool(settings.CATALOG_KLC_ENABLED),
            "checker_available": self._klc.checker_available(),
            "checker_path": str(self._klc.utils_root()),
            "release_gate": self._klc.release_gate(),
            "total_components": total_components,
            "released": released,
            "place_ready": place_ready,
            # Head revisions that are not place-ready (no symbol or footprint
            # linked); this does not look at files on disk.
            "missing_files": missing_files,
            # Opt-in (admin): None unless the caller asked for the disk check.
            "released_assets_missing_on_disk": released_assets_missing_on_disk,
            "preview_failed": int(preview_failed_row["count"] if preview_failed_row else 0),
            "validation": validation_counts,
        }


    def _released_assets_missing_on_disk(self, conn: Any) -> int:
        """Count active components whose released revision links an asset file
        that no longer exists on disk (for example removed by artifact
        maintenance). ``missing_files`` cannot show this: it counts head
        revisions without a linked symbol or footprint and never looks at
        disk. Each distinct path is stat'ed once; nothing is hashed."""
        components_by_path: dict[str, set[str]] = {}
        for row in conn.iter_rows(
            """
            SELECT c.id AS component_id, asset.canonical_path
            FROM components c
            JOIN revision_assets ra ON ra.revision_id = c.released_revision_id
            JOIN assets asset ON asset.id = ra.asset_id
            WHERE c.is_active = 1 AND c.released_revision_id <> ''
            """,
            batch_size=HEALTH_PAGE_SIZE,
        ):
            components_by_path.setdefault(str(row["canonical_path"] or ""), set()).add(str(row["component_id"]))
        broken: set[str] = set()
        for path, component_ids in components_by_path.items():
            if not Path(path).is_file():
                broken |= component_ids
        return len(broken)


__all__ = ["HEALTH_PAGE_SIZE", "CatalogHealth"]
