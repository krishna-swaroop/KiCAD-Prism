"""Workflow transitions, release gates, and component retirement.

Release is fail-closed: every gate that cannot be proven satisfied raises
before any row changes. Review decisions and release records are written once
per transition and never rewritten. Nothing here commits.
"""

from __future__ import annotations

import json
from typing import Any
import uuid

from app.core import errors, policy
from app.services.catalog import device_store, harness_catalog, harness_parts
from app.services.catalog.conflicts import manifest_conflict, revision_conflict
from app.services.catalog.component_read_models import (
    VALIDATION_STATUS_FAILED,
    VALIDATION_STATUS_NOT_RUN,
    VALIDATION_STATUS_SKIPPED,
    CatalogComponentReadModels,
)
from app.services.catalog.klc_validation import CatalogKlcValidation
from app.services.catalog.locking import CatalogLockOperations
from app.services.catalog.metadata_normalization import IDENTITY_KIND_MPN
from app.services.catalog.normalization import utc_now_iso
from app.services.catalog.revision_finalization import CatalogRevisionFinalizer
from app.services.catalog.revision_kernel import (
    WORKFLOW_STAGES,
    CatalogRevisionKernel,
    normalize_workflow_stage,
)
from app.services.catalog.runtime import CatalogRuntime
from app.services.catalog.workflow_policy import WORKFLOW_TRANSITIONS, can_transition

_RELEASE_BLOCKING_VALIDATION = frozenset(
    {VALIDATION_STATUS_FAILED, VALIDATION_STATUS_SKIPPED, VALIDATION_STATUS_NOT_RUN}
)


def _compact_json(value: Any) -> str:
    return json.dumps(value, sort_keys=True, separators=(",", ":"))


def review_decision_for(
    current_status: str,
    release_status: str,
    *,
    self_approval_override: bool,
) -> str:
    """Name the review decision a transition records, or ``""`` for none."""
    if current_status == "qa_review" and release_status == "done":
        return "emergency_override" if self_approval_override else "approved"
    if current_status == "qa_review" and release_status == "in_progress":
        return "changes_requested"
    if current_status == "done" and release_status == "released":
        return "released"
    if release_status == "archived":
        return "archived"
    return ""


class CatalogReleaseWorkflow:
    """Move a component's current revision between workflow stages."""

    def __init__(
        self,
        catalog_locks: CatalogLockOperations,
        revision_kernel: CatalogRevisionKernel,
        read_models: CatalogComponentReadModels,
        finalizer: CatalogRevisionFinalizer,
        klc: CatalogKlcValidation,
    ) -> None:
        self._catalog_locks = catalog_locks
        self._revision_kernel = revision_kernel
        self._read_models = read_models
        self._finalizer = finalizer
        self._klc = klc

    def set_release_status(
        self,
        conn: Any,
        runtime: CatalogRuntime,
        component_id: str,
        release_status: str,
        *,
        actor: str = "",
        self_approval_override_reason: str = "",
        review_note: str = "",
        actor_role: str = "",
        expected_revision_id: str = "",
        expected_manifest_hash: str = "",
    ) -> None:
        release_status = normalize_workflow_stage(release_status)
        if release_status not in WORKFLOW_STAGES:
            raise ValueError("Unsupported release status")
        self._catalog_locks.lock_component_for_mutation(conn, component_id)
        component = self._revision_kernel.component_row(conn, component_id)
        if not component:
            raise ValueError("Component not found")
        revision = self._revision_kernel.revision_row(conn, str(component["current_revision_id"]))
        if not revision:
            raise ValueError("Component revision not found")
        if expected_revision_id and str(revision["id"]) != expected_revision_id:
            raise revision_conflict(
                "Component revision conflict: refresh the component before changing workflow",
                component_id=component_id, current_revision_id=str(revision["id"]),
            )
        if expected_manifest_hash and str(revision.get("manifest_hash") or "") != expected_manifest_hash:
            raise manifest_conflict()
        current_status = normalize_workflow_stage(str(revision["release_status"]))
        # Checked here, under the lock: a stage read before it may have changed since.
        # A request for the stage the part is already in changes nothing, so a
        # repeated approval stays the no-op it was.
        if actor_role and release_status != current_status and not can_transition(
            actor_role, current_status, release_status
        ):
            raise errors.Forbidden("Catalog workflow transition not allowed for this role")
        if current_status == "released" and release_status == "open":
            revision = self._open_draft_from_release(conn, runtime, component_id, actor)
            current_status = normalize_workflow_stage(str(revision["release_status"]))

        if release_status != current_status and release_status not in WORKFLOW_TRANSITIONS.get(
            current_status, ()
        ):
            raise ValueError(f"Cannot transition revision from {current_status} to {release_status}")
        if actor and current_status == "qa_review" and release_status == "in_progress" and not review_note.strip():
            raise ValueError("A review note is required when requesting changes")
        if (
            actor
            and release_status == "done"
            and str(revision.get("created_by") or "").casefold() == actor.casefold()
            and not self_approval_override_reason.strip()
        ):
            raise ValueError("Two-person approval required: revision authors cannot approve their own revision")
        if (
            release_status in {"done", "released"}
            and str(component.get("identity_kind") or IDENTITY_KIND_MPN) != IDENTITY_KIND_MPN
        ):
            raise ValueError("Provisional components require a manufacturer part number before approval or release")

        revision_id = str(revision["id"])
        manifest_hash = str(revision.get("manifest_hash") or "")
        assets = self._revision_kernel.load_assets_for_revision(conn, revision["id"])
        validation = self._read_models.component_validation_summary(conn, revision_id, assets)
        policy_snapshot = {
            "two_person_approval": True,
            "klc_release_gate": self._klc.release_gate(),
        }
        if release_status == "released":
            self._assert_release_allowed(conn, revision_id, validation, component=component)

        approval_decision = None
        if release_status == "released":
            approval_decision = conn.execute(
                """
                SELECT *
                FROM component_review_decisions
                WHERE component_id = %s AND revision_id = %s AND manifest_hash = %s
                  AND decision IN ('approved', 'emergency_override')
                ORDER BY created_at DESC, id DESC
                LIMIT 1
                """,
                (component_id, revision_id, manifest_hash),
            ).fetchone()
            if actor and not approval_decision:
                raise ValueError("Cannot release component without approval evidence for this exact revision")

        now = utc_now_iso()
        conn.execute(
            "UPDATE component_revisions SET release_status = %s, updated_at = %s WHERE id = %s",
            (release_status, now, revision["id"]),
        )
        if release_status == "released":
            conn.execute(
                "UPDATE components SET released_revision_id = %s, updated_at = %s WHERE id = %s",
                (revision["id"], now, component_id),
            )
        elif release_status == "archived" and str(component.get("released_revision_id") or ""):
            # Archiving withdraws the part from placement whichever revision is
            # current: after Released -> Open the draft is current, but the
            # earlier release would otherwise keep serving KiCad (issue #1201).
            self._withdraw_release(conn, component_id, str(component["released_revision_id"]), revision_id, actor, now)
        else:
            conn.execute("UPDATE components SET updated_at = %s WHERE id = %s", (now, component_id))
        if release_status == current_status:
            return

        decision = review_decision_for(
            current_status,
            release_status,
            self_approval_override=bool(self_approval_override_reason.strip()),
        )
        if decision:
            conn.execute(
                """
                INSERT INTO component_review_decisions (
                    id, component_id, revision_id, reviewer, reviewer_role, decision, note,
                    manifest_hash, validation_json, policy_json, created_at
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                """,
                (
                    str(uuid.uuid4()),
                    component_id,
                    revision_id,
                    actor,
                    actor_role,
                    decision,
                    self_approval_override_reason.strip() or review_note.strip(),
                    manifest_hash,
                    _compact_json(validation),
                    _compact_json(policy_snapshot),
                    now,
                ),
            )
        if release_status == "released":
            conn.execute(
                """
                INSERT INTO component_release_records (
                    id, component_id, revision_id, release_label, manifest_hash, released_by,
                    approval_decision_id, validation_json, policy_json, created_at
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT(component_id, revision_id, manifest_hash) DO NOTHING
                """,
                (
                    str(uuid.uuid4()),
                    component_id,
                    revision_id,
                    f"r{int(revision['version'])}",
                    manifest_hash,
                    actor,
                    str(approval_decision["id"]) if approval_decision else "",
                    _compact_json(validation),
                    _compact_json(policy_snapshot),
                    now,
                ),
            )
        self._revision_kernel.append_audit_event(
            conn,
            component_id=component_id,
            revision_id=revision_id,
            event_type="workflow.transitioned",
            actor=actor,
            details={
                "from": current_status,
                "to": release_status,
                "self_approval_override_reason": self_approval_override_reason.strip(),
                "review_note": review_note.strip(),
            },
        )

    def release_trusted_import(
        self,
        conn: Any,
        *,
        component_id: str,
        revision_id: str,
        now: str,
        actor: str,
        release_label: str,
    ) -> None:
        """Release a sealed bulk-import revision as a trusted import.

        A trusted import skips the review stages and two-person approval, but not
        the release gates: a provisional part, an incomplete default
        representation or (under the "block" KLC gate) unvalidated assets are
        refused with ``ValueError`` before anything is written.
        """
        self._catalog_locks.lock_component_for_mutation(conn, component_id)
        component = self._revision_kernel.component_row(conn, component_id)
        if not component:
            raise ValueError("Component not found")
        if str(component.get("identity_kind") or IDENTITY_KIND_MPN) != IDENTITY_KIND_MPN:
            raise ValueError("Provisional components require a manufacturer part number before approval or release")
        assets = self._revision_kernel.load_assets_for_revision(conn, revision_id)
        validation = self._read_models.component_validation_summary(conn, revision_id, assets)
        self._assert_release_allowed(conn, revision_id, validation, component=component)
        manifest_hash = self._revision_kernel.revision_manifest_hash(conn, revision_id)
        conn.execute(
            """
            UPDATE component_revisions
            SET manifest_hash = %s, release_status = 'released', updated_at = %s
            WHERE id = %s
            """,
            (manifest_hash, now, revision_id),
        )
        conn.execute(
            "UPDATE components SET released_revision_id = %s, updated_at = %s WHERE id = %s",
            (revision_id, now, component_id),
        )
        conn.execute(
            """
            INSERT INTO component_release_records (
                id, component_id, revision_id, release_label, manifest_hash, released_by,
                approval_decision_id, validation_json, policy_json, created_at
            ) VALUES (%s, %s, %s, %s, %s, %s, '', '{}', %s, %s)
            ON CONFLICT(component_id, revision_id, manifest_hash) DO NOTHING
            """,
            (
                str(uuid.uuid4()), component_id, revision_id, release_label,
                manifest_hash, actor, _compact_json({"trusted_import": True}), now,
            ),
        )
        self._revision_kernel.append_audit_event(
            conn,
            component_id=component_id,
            revision_id=revision_id,
            event_type="component.released",
            actor=actor,
            details={"manifest_hash": manifest_hash, "trusted_import": True},
        )

    def _withdraw_release(
        self,
        conn: Any,
        component_id: str,
        released_revision_id: str,
        archived_revision_id: str,
        actor: str,
        now: str,
    ) -> None:
        """Clear the component's release; archive the released revision too when it is not the one archived."""
        conn.execute(
            "UPDATE components SET released_revision_id = '', updated_at = %s WHERE id = %s",
            (now, component_id),
        )
        if released_revision_id == archived_revision_id:
            return
        conn.execute(
            "UPDATE component_revisions SET release_status = 'archived', updated_at = %s "
            "WHERE id = %s AND release_status = 'released'",
            (now, released_revision_id),
        )
        self._revision_kernel.append_audit_event(
            conn,
            component_id=component_id,
            revision_id=released_revision_id,
            event_type="workflow.transitioned",
            actor=actor,
            details={"from": "released", "to": "archived", "archived_with_revision": archived_revision_id},
        )

    def _open_draft_from_release(
        self,
        conn: Any,
        runtime: CatalogRuntime,
        component_id: str,
        actor: str,
    ) -> dict[str, Any]:
        """Reopening a released revision clones it; the release itself is immutable."""
        summary = "Create draft from released revision"
        revision = self._revision_kernel.clone_revision(
            conn,
            component_id,
            actor=actor,
            change_kind="new_draft",
            change_summary=summary,
        )
        self._finalizer.finalize_revision(
            conn,
            runtime,
            component_id=component_id,
            revision_id=str(revision["id"]),
            event_type="revision.created",
            actor=actor,
            details={"change_kind": "new_draft", "change_summary": summary},
        )
        return self._revision_kernel.revision_row(conn, str(revision["id"])) or revision

    def _assert_release_allowed(
        self,
        conn: Any,
        revision_id: str,
        validation: dict[str, Any],
        *,
        component: dict[str, Any] | None = None,
    ) -> None:
        if str((component or {}).get("kind") or "part") == "device":
            self._assert_device_complete(conn, revision_id)
            return
        default_representation = conn.execute(
            """
            SELECT symbol_asset_id, footprint_asset_id
            FROM revision_representations
            WHERE revision_id = %s AND is_default = 1
            LIMIT 1
            """,
            (revision_id,),
        ).fetchone()
        complete = (
            default_representation
            and default_representation["symbol_asset_id"]
            and default_representation["footprint_asset_id"]
        )
        if not complete and not self._has_harness_role(conn, revision_id):
            if harness_parts.engine_pinouts(conn, [str((component or {}).get("id") or "")]):
                raise ValueError("Cannot release a part with a pinout before its harness type is saved")
            raise ValueError("Cannot release component without one complete default representation")
        # What a harness part does have is checked like any other part's.
        checked = bool(complete or validation["assets"])
        if checked and self._klc.release_gate() == "block" and validation["status"] in _RELEASE_BLOCKING_VALIDATION:
            raise ValueError("Cannot release component until required symbol and footprint assets pass KLC validation")
        if policy.systems_enabled():
            self._assert_device_complete(conn, revision_id)

    @staticmethod
    def _has_harness_role(conn: Any, revision_id: str) -> bool:
        return bool(conn.execute(
            f"SELECT 1 FROM component_revisions WHERE id = %s AND {harness_catalog.has_role('extra_fields')}", (revision_id,)
        ).fetchone())

    @staticmethod
    def _assert_device_complete(conn: Any, revision_id: str) -> None:
        device_errors = device_store.release_errors(conn, revision_id)
        if device_errors:
            codes = ", ".join(sorted({str(f["code"]) for f in device_errors}))
            raise ValueError(f"Cannot release a system device with interface errors: {codes}")

    def deactivate_component(
        self,
        conn: Any,
        component_id: str,
        *,
        actor: str = "",
        reason: str = "",
    ) -> bool:
        """Tombstone a component; identity and evidence are never hard-deleted."""
        component = self._revision_kernel.component_row(conn, component_id)
        if not component:
            return False
        if not bool(component["is_active"]):
            return True
        result = conn.execute(
            "UPDATE components SET is_active = 0, updated_at = %s WHERE id = %s",
            (utc_now_iso(), component_id),
        )
        self._revision_kernel.append_audit_event(
            conn,
            component_id=component_id,
            revision_id=str(component.get("current_revision_id") or ""),
            event_type="component.retired",
            actor=actor,
            details={"reason": reason.strip() or "Removed from the active component catalog"},
        )
        return result.rowcount > 0


__all__ = ["CatalogReleaseWorkflow", "WORKFLOW_TRANSITIONS", "review_decision_for"]
