"""Design blocks in Library Manager: import, edit, review, release, distribute.

A facade beside the component catalog (``catalog_service.design_blocks``). It
owns its transactions and uses the catalog connection and file store.

Every change makes a new revision and seals it at once: the manifest hash
covers the metadata, the file hashes and the catalog links. Review evidence
names that hash, so an approval never covers an edit made after it.
Transitions follow ``workflow_policy``, the same rules as components.

Block files are stored content-addressed under ``<store>/design-blocks``. A
block is a library asset, like a symbol file, so review reads its KiCad files
directly.
"""

from __future__ import annotations

from contextlib import AbstractContextManager
import hashlib
import json
import os
from pathlib import Path
import tempfile
from typing import Any, Callable
import uuid

from app.core import errors, preconditions
from app.services.catalog import audit_chain
from app.services.catalog.normalization import canonical_json, sha256_text, utc_now_iso
from app.services.catalog.placement_stamp import placed_symbols
from app.services.catalog.project_placements import (
    STATUS_COLUMNS,
    STATUS_JOINS,
    CatalogProjectPlacements,
    placement_status,
)
from app.services.catalog.runtime import CatalogRuntime
from app.services.catalog.workflow_policy import (
    WORKFLOW_STAGES,
    can_transition,
    check_transition,
    normalize_workflow_stage,
    review_decision_for,
    stage_after_edit,
    transition_exists,
)
from app.services.design_blocks import kicad_format
from app.services.design_blocks.kicad_format import BlockFiles
from app.services.design_blocks.nicknames import kicad_nickname
from app.services.design_blocks.project_usage import block_usage

AUDIT_TABLE = "design_block_audit_events"
MANIFEST_SCHEMA = "prism.design_block_manifest_a0"
#: A part status beside the catalog placement statuses: no component matched.
NOT_IN_CATALOG = "not_in_catalog"
FILE_KINDS = ("schematic", "board", "metadata")


def design_block_etag(block_id: str, revision_id: str) -> str:
    return preconditions.etag("design-block", block_id, revision_id)


def _revision_conflict(block_id: str, current_revision_id: str) -> errors.StaleVersion:
    return errors.StaleVersion(
        "Design block revision conflict: refresh the block before saving",
        code="revision_conflict",
        headers={"ETag": design_block_etag(block_id, current_revision_id)},
    )


class DesignBlocksFacade:
    def __init__(
        self,
        *,
        connect: Callable[[], AbstractContextManager[Any]],
        initialize: Callable[[], None],
        runtime: CatalogRuntime,
    ) -> None:
        self._connect = connect
        self._initialize = initialize
        self._runtime = runtime

    # -- files ---------------------------------------------------------------

    @property
    def _files_root(self) -> Path:
        return self._runtime.store_root / "design-blocks"

    def _file_path(self, sha256: str) -> Path:
        return self._files_root / sha256[:2] / sha256

    def _store_file(self, payload: bytes) -> str:
        sha256 = hashlib.sha256(payload).hexdigest()
        path = self._file_path(sha256)
        if not path.exists():
            path.parent.mkdir(parents=True, exist_ok=True)
            with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as handle:
                handle.write(payload)
            os.replace(handle.name, path)
        return sha256

    def _read_file(self, sha256: str) -> bytes:
        try:
            return self._file_path(sha256).read_bytes()
        except FileNotFoundError as exc:
            raise errors.NotFound("Design block file is missing from the store") from exc

    # -- rows ----------------------------------------------------------------

    @staticmethod
    def _block_row(conn: Any, block_id: str, *, lock: bool = False) -> dict[str, Any]:
        row = conn.execute(
            "SELECT * FROM design_blocks WHERE id = %s" + (" FOR UPDATE" if lock else ""), (block_id,)
        ).fetchone()
        if not row:
            raise errors.NotFound("Design block not found")
        return dict(row)

    @staticmethod
    def _revision_row(conn: Any, block_id: str, revision_id: str) -> dict[str, Any]:
        row = conn.execute(
            "SELECT * FROM design_block_revisions WHERE id = %s AND block_id = %s", (revision_id, block_id)
        ).fetchone()
        if not row:
            raise errors.NotFound("Design block revision not found")
        return dict(row)

    @staticmethod
    def _parts(conn: Any, revision_id: str) -> list[dict[str, Any]]:
        rows = conn.execute(
            f"""
            SELECT placement.*, {STATUS_COLUMNS},
                   head.name AS component_name, head.mpn AS component_mpn
            FROM design_block_parts placement
            {STATUS_JOINS}
            LEFT JOIN component_revisions head ON head.id = COALESCE(
                NULLIF(component.released_revision_id, ''), component.current_revision_id
            )
            WHERE placement.revision_id = %s
            ORDER BY placement.reference, placement.symbol_uuid
            """,
            (revision_id,),
        ).fetchall()
        return [_part_payload(dict(row)) for row in rows]

    # -- reads ---------------------------------------------------------------

    def list_blocks(
        self, *, query: str = "", library: str = "", stage: str = "", limit: int = 50, offset: int = 0
    ) -> dict[str, Any]:
        self._initialize()
        clauses = ["TRUE"]
        params: list[Any] = []
        if query.strip():
            pattern = f"%{query.strip()}%"
            clauses.append(
                "(block.name ILIKE %s OR block.library ILIKE %s OR revision.description ILIKE %s "
                "OR revision.keywords ILIKE %s)"
            )
            params += [pattern] * 4
        if library:
            clauses.append("block.library = %s")
            params.append(library)
        if stage:
            clauses.append("revision.release_status = %s")
            params.append(normalize_workflow_stage(stage))
        where = " AND ".join(clauses)
        with self._connect() as conn:
            total = conn.execute(
                f"""
                SELECT COUNT(*) AS total FROM design_blocks block
                JOIN design_block_revisions revision ON revision.id = block.current_revision_id
                WHERE {where}
                """,
                tuple(params),
            ).fetchone()["total"]
            rows = conn.execute(
                f"""
                SELECT block.*, revision.version, revision.release_status, revision.description,
                       revision.keywords, revision.board_sha256
                FROM design_blocks block
                JOIN design_block_revisions revision ON revision.id = block.current_revision_id
                WHERE {where}
                ORDER BY block.library, block.name
                LIMIT %s OFFSET %s
                """,
                (*params, limit, offset),
            ).fetchall()
        return {"items": [_summary_payload(dict(row)) for row in rows], "total": int(total)}

    def get_block(self, block_id: str) -> dict[str, Any]:
        self._initialize()
        with self._connect() as conn:
            return self._block_payload(conn, self._block_row(conn, block_id))

    def _block_payload(self, conn: Any, block: dict[str, Any]) -> dict[str, Any]:
        revision = self._revision_row(conn, str(block["id"]), str(block["current_revision_id"]))
        return {
            "id": block["id"],
            "library": block["library"],
            "name": block["name"],
            "kicad_lib_id": f"{kicad_nickname(str(block['library']))}:{block['name']}",
            "released_revision_id": block["released_revision_id"],
            "created_by": block["created_by"],
            "created_at": block["created_at"],
            "updated_at": block["updated_at"],
            "etag": design_block_etag(str(block["id"]), str(revision["id"])),
            "current_revision": {**_revision_payload(revision), "parts": self._parts(conn, str(revision["id"]))},
        }

    def list_revisions(self, block_id: str) -> list[dict[str, Any]]:
        self._initialize()
        with self._connect() as conn:
            self._block_row(conn, block_id)
            rows = conn.execute(
                "SELECT * FROM design_block_revisions WHERE block_id = %s ORDER BY version DESC", (block_id,)
            ).fetchall()
            return [_revision_payload(dict(row)) for row in rows]

    def get_revision(self, block_id: str, revision_id: str) -> dict[str, Any]:
        self._initialize()
        with self._connect() as conn:
            revision = self._revision_row(conn, block_id, revision_id)
            return {**_revision_payload(revision), "parts": self._parts(conn, revision_id)}

    def revision_file(self, block_id: str, revision_id: str, kind: str) -> tuple[bytes, str]:
        """The bytes and KiCad file name of one file of a block revision."""
        if kind not in FILE_KINDS:
            raise errors.NotFound("Unknown design block file")
        self._initialize()
        with self._connect() as conn:
            block = self._block_row(conn, block_id)
            revision = self._revision_row(conn, block_id, revision_id)
        name = str(block["name"])
        if kind == "metadata":
            return _revision_metadata_json(revision), f"{name}.json"
        sha256 = str(revision["schematic_sha256" if kind == "schematic" else "board_sha256"])
        if not sha256:
            raise errors.NotFound("This design block has no board")
        return self._read_file(sha256), f"{name}.{'kicad_sch' if kind == 'schematic' else 'kicad_pcb'}"

    def audit(self, block_id: str) -> list[dict[str, Any]]:
        self._initialize()
        with self._connect() as conn:
            self._block_row(conn, block_id)
            rows = conn.execute(
                f"SELECT * FROM {AUDIT_TABLE} WHERE block_id = %s ORDER BY sequence", (block_id,)
            ).fetchall()
        return [{**dict(row), "details": json.loads(str(row["details_json"]))} for row in rows]

    def review_evidence(self, block_id: str) -> dict[str, list[dict[str, Any]]]:
        self._initialize()
        with self._connect() as conn:
            self._block_row(conn, block_id)
            decisions = conn.execute(
                "SELECT * FROM design_block_review_decisions WHERE block_id = %s ORDER BY created_at, id", (block_id,)
            ).fetchall()
            releases = conn.execute(
                "SELECT * FROM design_block_release_records WHERE block_id = %s ORDER BY created_at, id", (block_id,)
            ).fetchall()
        return {"decisions": [dict(row) for row in decisions], "releases": [dict(row) for row in releases]}

    def blocks_using_component(self, component_id: str) -> list[dict[str, Any]]:
        """Blocks whose current or released revision places ``component_id``."""
        self._initialize()
        with self._connect() as conn:
            rows = conn.execute(
                """
                SELECT DISTINCT block.id, block.library, block.name, revision.version, revision.release_status,
                       part.reference
                FROM design_block_parts part
                JOIN design_block_revisions revision ON revision.id = part.revision_id
                JOIN design_blocks block ON block.id = revision.block_id
                WHERE part.component_id = %s
                  AND revision.id IN (block.current_revision_id, block.released_revision_id)
                ORDER BY block.library, block.name, revision.version, part.reference
                """,
                (component_id,),
            ).fetchall()
        return [dict(row) for row in rows]

    def project_usage(self, block_id: str) -> list[dict[str, Any]]:
        """Projects whose newest scanned commit places the block. The caller filters by visibility."""
        self._initialize()
        with self._connect() as conn:
            self._block_row(conn, block_id)
            return block_usage(conn, block_id)

    def released_libraries(self) -> list[dict[str, Any]]:
        """Every library with its released blocks: what the desktop agent installs."""
        self._initialize()
        with self._connect() as conn:
            rows = conn.execute(
                """
                SELECT block.library, block.name, revision.*
                FROM design_blocks block
                JOIN design_block_revisions revision ON revision.id = block.released_revision_id
                ORDER BY block.library, block.name
                """
            ).fetchall()
        libraries: dict[str, list[dict[str, Any]]] = {}
        for row in rows:
            revision = dict(row)
            metadata = _revision_metadata_json(revision)
            libraries.setdefault(str(row["library"]), []).append(
                {
                    "block_id": row["block_id"],
                    "name": row["name"],
                    "revision_id": revision["id"],
                    "version": revision["version"],
                    "manifest_hash": revision["manifest_hash"],
                    "files": {
                        "schematic": revision["schematic_sha256"],
                        "board": revision["board_sha256"],
                        "metadata": hashlib.sha256(metadata).hexdigest(),
                    },
                }
            )
        return [
            {"library": library, "kicad_nickname": kicad_nickname(library), "blocks": blocks}
            for library, blocks in libraries.items()
        ]

    # -- writes --------------------------------------------------------------

    def import_archive(self, payload: bytes, *, library: str = "", actor: str = "") -> list[dict[str, Any]]:
        """Create one block for each block in the archive, all or none.

        ``library`` names the Prism library; without it the archive's
        ``.kicad_blocks`` name is used. A block that already exists is refused:
        a new version of a block is a file update on that block. Names are
        compared without case: Windows and macOS keep ``Buck`` and ``buck`` in
        one directory, so KiCad would see one of them.
        """
        found_library, blocks = kicad_format.read_archive(payload)
        library = kicad_format.check_library_name(library or found_library)
        self._initialize()
        with self._connect() as conn:
            # Imports into one library take turns, so two imports can not both pass the check below.
            conn.execute("SELECT pg_advisory_xact_lock(hashtext(%s))", (f"design-block-library:{library}",))
            existing = conn.execute(
                "SELECT name FROM design_blocks WHERE library = %s AND lower(name) = ANY(%s::text[])",
                (library, [block.name.lower() for block in blocks]),
            ).fetchall()
            if existing:
                names = ", ".join(sorted(str(row["name"]) for row in existing))
                raise errors.Conflict(f"Design blocks already exist in library {library}: {names}", code="block_exists")
            created = []
            for block in blocks:
                created.append(self._create_block(conn, library, block, actor=actor))
            conn.commit()
            return [self._block_payload(conn, self._block_row(conn, block_id)) for block_id in created]

    def _create_block(self, conn: Any, library: str, files: BlockFiles, *, actor: str) -> str:
        now = utc_now_iso()
        block_id = str(uuid.uuid4())
        conn.execute(
            """
            INSERT INTO design_blocks (id, library, name, created_by, created_at, updated_at)
            VALUES (%s, %s, %s, %s, %s, %s)
            """,
            (block_id, library, files.name, actor, now, now),
        )
        self._write_revision(
            conn,
            block_id,
            parent=None,
            stage="open",
            description=files.description,
            keywords=files.keywords,
            fields=files.fields,
            schematic=files.schematic,
            board=files.board,
            summary="Imported from a KiCad design block",
            actor=actor,
            event_type="block.imported",
        )
        return block_id

    def update_metadata(
        self,
        block_id: str,
        *,
        description: str | None = None,
        keywords: str | None = None,
        fields: dict[str, str] | None = None,
        expected_revision_id: str = "",
        actor: str = "",
    ) -> dict[str, Any]:
        self._initialize()
        with self._connect() as conn:
            _block, current = self._lock_for_edit(conn, block_id, expected_revision_id)
            changes: dict[str, Any] = {"description": description, "keywords": keywords, "fields": fields}
            self._derive_revision(
                conn, block_id, current, summary="Update design block metadata", actor=actor,
                **{key: value for key, value in changes.items() if value is not None},
            )
            conn.commit()
            return self._block_payload(conn, self._block_row(conn, block_id))

    def replace_files(
        self,
        block_id: str,
        *,
        schematic: bytes,
        board: bytes | None,
        expected_revision_id: str = "",
        actor: str = "",
    ) -> dict[str, Any]:
        """A new revision with new KiCad files. ``board=None`` makes a schematic-only block."""
        kicad_format.check_schematic(schematic)
        if board is not None:
            kicad_format.check_board(board)
        self._initialize()
        with self._connect() as conn:
            _block, current = self._lock_for_edit(conn, block_id, expected_revision_id)
            self._derive_revision(
                conn, block_id, current, summary="Replace design block files", actor=actor,
                schematic=schematic, board=board,
            )
            conn.commit()
            return self._block_payload(conn, self._block_row(conn, block_id))

    def _lock_for_edit(
        self, conn: Any, block_id: str, expected_revision_id: str
    ) -> tuple[dict[str, Any], dict[str, Any]]:
        block = self._block_row(conn, block_id, lock=True)
        current_id = str(block["current_revision_id"])
        if expected_revision_id and expected_revision_id != current_id:
            raise _revision_conflict(block_id, current_id)
        return block, self._revision_row(conn, block_id, current_id)

    def _derive_revision(
        self, conn: Any, block_id: str, current: dict[str, Any], *, summary: str, actor: str, **changes: Any
    ) -> str:
        """A new revision from ``current`` with ``changes``; an edit goes back to work (``stage_after_edit``)."""
        values: dict[str, Any] = {
            "stage": stage_after_edit(normalize_workflow_stage(str(current["release_status"]))),
            "description": str(current["description"]),
            "keywords": str(current["keywords"]),
            "fields": json.loads(str(current["fields_json"])),
        }
        if "schematic" not in changes:
            values["schematic"] = self._read_file(str(current["schematic_sha256"]))
            values["board"] = self._read_file(str(current["board_sha256"])) if current["board_sha256"] else None
        values.update(changes)
        return self._write_revision(
            conn, block_id, parent=current, summary=summary, actor=actor, event_type="revision.created", **values
        )

    def _write_revision(
        self,
        conn: Any,
        block_id: str,
        *,
        parent: dict[str, Any] | None,
        stage: str,
        description: str,
        keywords: str,
        fields: dict[str, str],
        schematic: bytes,
        board: bytes | None,
        summary: str,
        actor: str,
        event_type: str,
    ) -> str:
        """Insert a revision and its catalog links, seal it, audit it and make it current."""
        block = self._block_row(conn, block_id)
        schematic_sha256 = self._store_file(schematic)
        board_sha256 = self._store_file(board) if board is not None else ""
        version = int(parent["version"]) + 1 if parent else 1
        revision_id = str(uuid.uuid4())
        now = utc_now_iso()
        fields = {str(key): str(value) for key, value in fields.items()}
        parts = _catalog_parts(conn, schematic.decode("utf-8", errors="replace"), str(block["name"]))
        manifest_hash = sha256_text(
            canonical_json(
                {
                    "schema": MANIFEST_SCHEMA,
                    "block_id": block_id,
                    "library": block["library"],
                    "name": block["name"],
                    "version": version,
                    "description": description,
                    "keywords": keywords,
                    "fields": fields,
                    "schematic_sha256": schematic_sha256,
                    "board_sha256": board_sha256,
                    "parts": parts,
                }
            )
        )
        conn.execute(
            """
            INSERT INTO design_block_revisions (
                id, block_id, version, parent_revision_id, change_summary, release_status, description, keywords,
                fields_json, schematic_sha256, board_sha256, created_by, created_at, updated_at
            ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            """,
            (
                revision_id, block_id, version, str(parent["id"]) if parent else "", summary, stage, description,
                keywords, canonical_json(fields), schematic_sha256, board_sha256, actor, now, now,
            ),
        )
        for part in parts:
            conn.execute(
                """
                INSERT INTO design_block_parts
                    (revision_id, reference, symbol_uuid, lib_id, component_id, catalog_revision_id, basis)
                VALUES (%s, %s, %s, %s, %s, %s, %s)
                """,
                (revision_id, part["reference"], part["symbol_uuid"], part["lib_id"], part["component_id"],
                 part["catalog_revision_id"], part["basis"]),
            )
        # Sealed last: from here the revision and its parts can not change.
        conn.execute(
            "UPDATE design_block_revisions SET manifest_hash = %s WHERE id = %s", (manifest_hash, revision_id)
        )
        conn.execute(
            "UPDATE design_blocks SET current_revision_id = %s, updated_at = %s WHERE id = %s",
            (revision_id, now, block_id),
        )
        audit_chain.append_event(
            conn, AUDIT_TABLE, block_id, revision_id=revision_id, event_type=event_type, actor=actor,
            details={"version": version, "manifest_hash": manifest_hash, "change_summary": summary},
        )
        return revision_id

    def set_release_status(
        self,
        block_id: str,
        next_stage: str,
        *,
        actor: str = "",
        actor_role: str = "",
        review_note: str = "",
        self_approval_override_reason: str = "",
        expected_revision_id: str = "",
        expected_manifest_hash: str = "",
    ) -> dict[str, Any]:
        """Move the current revision to ``next_stage`` and record the evidence.

        With ``actor_role``, the role must be allowed the move from the stage
        read under the block lock (``workflow_policy.can_transition``).
        """
        next_stage = normalize_workflow_stage(next_stage)
        if next_stage not in WORKFLOW_STAGES:
            raise errors.BadRequest("Unsupported release status")
        self._initialize()
        with self._connect() as conn:
            block, revision = self._lock_for_edit(conn, block_id, expected_revision_id)
            if expected_manifest_hash and expected_manifest_hash != str(revision["manifest_hash"]):
                raise errors.Conflict(
                    "Design block manifest conflict: refresh the block before changing workflow",
                    code="manifest_conflict",
                )
            current_stage = normalize_workflow_stage(str(revision["release_status"]))
            if current_stage == "released" and next_stage == "open":
                _check_role(actor_role, current_stage, next_stage)
                self._derive_revision(
                    conn, block_id, revision, summary="Create draft from released revision", actor=actor, stage="open"
                )
                conn.commit()
                return self._block_payload(conn, self._block_row(conn, block_id))
            if transition_exists(current_stage, next_stage):
                # The role decides before the people rules: a designer is refused, not told about two people.
                _check_role(actor_role, current_stage, next_stage)
            try:
                check_transition(
                    current_stage,
                    next_stage,
                    actor=actor,
                    author=str(revision["created_by"]),
                    review_note=review_note,
                    self_approval_override_reason=self_approval_override_reason,
                )
            except ValueError as exc:
                raise errors.BadRequest(str(exc)) from exc
            if next_stage == current_stage:
                return self._block_payload(conn, block)
            revision_id = str(revision["id"])
            manifest_hash = str(revision["manifest_hash"])
            approval = None
            if next_stage == "released":
                approval = conn.execute(
                    """
                    SELECT id FROM design_block_review_decisions
                    WHERE block_id = %s AND revision_id = %s AND manifest_hash = %s
                      AND decision IN ('approved', 'emergency_override')
                    ORDER BY created_at DESC, id DESC LIMIT 1
                    """,
                    (block_id, revision_id, manifest_hash),
                ).fetchone()
                if not approval:
                    raise errors.BadRequest("Cannot release a design block without approval of this exact revision")
            now = utc_now_iso()
            conn.execute(
                "UPDATE design_block_revisions SET release_status = %s, updated_at = %s WHERE id = %s",
                (next_stage, now, revision_id),
            )
            if next_stage == "released":
                conn.execute(
                    "UPDATE design_blocks SET released_revision_id = %s, updated_at = %s WHERE id = %s",
                    (revision_id, now, block_id),
                )
            elif next_stage == "archived" and block["released_revision_id"]:
                self._withdraw_release(conn, block_id, str(block["released_revision_id"]), revision_id, actor, now)
            else:
                conn.execute("UPDATE design_blocks SET updated_at = %s WHERE id = %s", (now, block_id))
            decision = review_decision_for(
                current_stage, next_stage, self_approval_override=bool(self_approval_override_reason.strip())
            )
            if decision:
                conn.execute(
                    """
                    INSERT INTO design_block_review_decisions (
                        id, block_id, revision_id, reviewer, reviewer_role, decision, note, manifest_hash, created_at
                    ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
                    """,
                    (
                        str(uuid.uuid4()), block_id, revision_id, actor, actor_role, decision,
                        self_approval_override_reason.strip() or review_note.strip(), manifest_hash, now,
                    ),
                )
            if next_stage == "released":
                conn.execute(
                    """
                    INSERT INTO design_block_release_records (
                        id, block_id, revision_id, release_label, manifest_hash, released_by, approval_decision_id,
                        created_at
                    ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                    ON CONFLICT (block_id, revision_id, manifest_hash) DO NOTHING
                    """,
                    (
                        str(uuid.uuid4()), block_id, revision_id, f"r{int(revision['version'])}", manifest_hash,
                        actor, str(approval["id"]) if approval else "", now,
                    ),
                )
            audit_chain.append_event(
                conn, AUDIT_TABLE, block_id, revision_id=revision_id, event_type="workflow.transitioned", actor=actor,
                details={
                    "from": current_stage,
                    "to": next_stage,
                    "review_note": review_note.strip(),
                    "self_approval_override_reason": self_approval_override_reason.strip(),
                },
            )
            conn.commit()
            return self._block_payload(conn, self._block_row(conn, block_id))

    @staticmethod
    def _withdraw_release(
        conn: Any, block_id: str, released_revision_id: str, archived_revision_id: str, actor: str, now: str
    ) -> None:
        """Archiving withdraws the release, whichever revision is current."""
        conn.execute(
            "UPDATE design_blocks SET released_revision_id = '', updated_at = %s WHERE id = %s", (now, block_id)
        )
        if released_revision_id == archived_revision_id:
            return
        conn.execute(
            "UPDATE design_block_revisions SET release_status = 'archived', updated_at = %s "
            "WHERE id = %s AND release_status = 'released'",
            (now, released_revision_id),
        )
        audit_chain.append_event(
            conn, AUDIT_TABLE, block_id, revision_id=released_revision_id, event_type="workflow.transitioned",
            actor=actor, details={"from": "released", "to": "archived", "archived_with_revision": archived_revision_id},
        )


def _check_role(actor_role: str, current_stage: str, next_stage: str) -> None:
    if actor_role and not can_transition(actor_role, current_stage, next_stage):
        raise errors.Forbidden("Catalog workflow transition not allowed for this role")


def _catalog_parts(conn: Any, schematic_text: str, block_name: str) -> list[dict[str, str]]:
    """One row per symbol and reference: the catalog component and revision it matches, if any.

    The symbol UUID keeps symbols apart that share a reference, as unannotated
    ``R?`` symbols do. The block's ``.kicad_sch`` is a library file stored by
    Prism, not a project revision, so reading it here is not the commit scan
    that R1 keeps out of Python.
    """
    symbols = placed_symbols(schematic_text, f"{block_name}.kicad_sch")
    parts = [
        {
            "reference": reference,
            "symbol_uuid": symbol.symbol_uuid,
            "lib_id": symbol.lib_id,
            "component_id": component_id,
            "catalog_revision_id": revision_id,
            "basis": basis,
        }
        for symbol, component_id, revision_id, basis in CatalogProjectPlacements.match_symbols(conn, symbols)
        for reference in symbol.references
    ]
    return sorted(parts, key=lambda part: (part["reference"], part["symbol_uuid"]))


def _part_payload(row: dict[str, Any]) -> dict[str, Any]:
    """A catalog link with its state against the catalog now."""
    return {
        "reference": row["reference"],
        "symbol_uuid": row["symbol_uuid"],
        "lib_id": row["lib_id"],
        "component_id": row["component_id"],
        "catalog_revision_id": row["catalog_revision_id"],
        "basis": row["basis"],
        "component_name": row.get("component_name") or "",
        "component_mpn": row.get("component_mpn") or "",
        "status": placement_status(row) if row["component_id"] else NOT_IN_CATALOG,
    }


def _revision_metadata_json(revision: dict[str, Any]) -> bytes:
    return kicad_format.metadata_json(
        str(revision["description"]), str(revision["keywords"]), json.loads(str(revision["fields_json"]))
    )


def _revision_payload(revision: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": revision["id"],
        "version": revision["version"],
        "parent_revision_id": revision["parent_revision_id"],
        "change_summary": revision["change_summary"],
        "workflow_stage": normalize_workflow_stage(str(revision["release_status"])),
        "description": revision["description"],
        "keywords": revision["keywords"],
        "fields": json.loads(str(revision["fields_json"])),
        "has_board": bool(revision["board_sha256"]),
        "schematic_sha256": revision["schematic_sha256"],
        "board_sha256": revision["board_sha256"],
        "manifest_hash": revision["manifest_hash"],
        "created_by": revision["created_by"],
        "created_at": revision["created_at"],
    }


def _summary_payload(row: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": row["id"],
        "library": row["library"],
        "name": row["name"],
        "kicad_lib_id": f"{kicad_nickname(str(row['library']))}:{row['name']}",
        "current_revision_id": row["current_revision_id"],
        "released_revision_id": row["released_revision_id"],
        "version": row["version"],
        "workflow_stage": normalize_workflow_stage(str(row["release_status"])),
        "description": row["description"],
        "keywords": row["keywords"],
        "has_board": bool(row["board_sha256"]),
        "updated_at": row["updated_at"],
    }


__all__ = ["DesignBlocksFacade", "FILE_KINDS", "design_block_etag"]
