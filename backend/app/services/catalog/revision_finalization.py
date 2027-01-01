"""Seal a cloned revision: refresh previews, hash the manifest, append audit."""

from __future__ import annotations

from typing import Any

from app.core import policy
from app.services.catalog import device_store
from app.services.catalog.normalization import utc_now_iso
from app.services.catalog.preview_pipeline import CatalogPreviewPipeline
from app.services.catalog.revision_kernel import CatalogRevisionKernel
from app.services.catalog.runtime import CatalogRuntime


class CatalogRevisionFinalizer:
    """Complete a revision write inside the caller's transaction.

    Every mutation that clones a revision ends here so the manifest hash and the
    audit chain always describe the revision's final asset and preview state.
    """

    def __init__(
        self,
        revision_kernel: CatalogRevisionKernel,
        preview_pipeline: CatalogPreviewPipeline,
    ) -> None:
        self._revision_kernel = revision_kernel
        self._preview_pipeline = preview_pipeline

    def finalize_revision(
        self,
        conn: Any,
        runtime: CatalogRuntime,
        *,
        component_id: str,
        revision_id: str,
        event_type: str,
        actor: str = "",
        details: dict[str, Any] | None = None,
    ) -> str:
        """Refresh previews and the device interface, persist the manifest hash, and audit; return the hash."""
        self._preview_pipeline.refresh_revision_preview_outputs(conn, runtime, revision_id)
        if policy.systems_enabled():
            device_store.refresh(conn, revision_id)
        else:
            device_store.forget(conn, revision_id)
        manifest_hash = self._revision_kernel.revision_manifest_hash(conn, revision_id)
        conn.execute(
            "UPDATE component_revisions SET manifest_hash = %s, updated_at = %s WHERE id = %s",
            (manifest_hash, utc_now_iso(), revision_id),
        )
        self._revision_kernel.append_audit_event(
            conn,
            component_id=component_id,
            revision_id=revision_id,
            event_type=event_type,
            actor=actor,
            details={**(details or {}), "manifest_hash": manifest_hash},
        )
        return manifest_hash

    def amend_draft(
        self, conn: Any, *, component_id: str, revision: dict[str, Any], changes: dict[str, Any], actor: str, details: dict[str, Any],
    ) -> bool:
        """Change a sealed draft in place and seal it again; False when it needs a new revision.

        Only one that is being worked on and was never reviewed or released, and only the
        columns that hold a part's pinout: the database refuses any other. And only its
        author's own, since whoever wrote a revision may not approve it, and its author is
        the one named in it. The audit trail keeps the hash it had.
        """
        own = actor and actor.casefold() == str(revision["created_by"] or "").casefold()
        if not own or str(revision["release_status"]) not in ("open", "in_progress"):
            return False
        revision_id = str(revision["id"])
        seen = conn.execute(
            "SELECT EXISTS (SELECT 1 FROM component_review_decisions WHERE revision_id = %s) "
            "OR EXISTS (SELECT 1 FROM component_release_records WHERE revision_id = %s) AS seen", (revision_id, revision_id)
        ).fetchone()
        if seen["seen"]:
            return False
        manifest_hash = self._revision_kernel.revision_manifest_hash(conn, revision_id, changes)
        columns = {**changes, "manifest_hash": manifest_hash, "updated_at": utc_now_iso()}
        conn.execute("SET LOCAL prism.catalog_amend = 'on'")
        conn.execute(
            f"UPDATE component_revisions SET {', '.join(f'{column} = %s' for column in columns)} WHERE id = %s",
            (*columns.values(), revision_id),
        )
        conn.execute("SET LOCAL prism.catalog_amend = 'off'")
        self._revision_kernel.append_audit_event(
            conn, component_id=component_id, revision_id=revision_id, event_type="revision.amended", actor=actor,
            details={**details, "previous_manifest_hash": str(revision["manifest_hash"] or ""), "manifest_hash": manifest_hash},
        )
        return True


__all__ = ["CatalogRevisionFinalizer"]
