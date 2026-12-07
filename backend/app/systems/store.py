"""``ws_systems``: stored system documents with an integer revision (design note §4.1, §4.3).

A system is visible to a caller when its folder admits the caller's role, the
same rule as projects. Writes are guarded by the revision (``If-Match``); a
stale one raises :class:`StaleSystem` (412) with the current ETag. Every applied
batch is audited in ``ws_system_events`` and announced as ``system.revised`` on
the event log, in the same transaction. A dry run checks the revision and the
ops and returns the document it would store, writing nothing (D25).

A release (§8) freezes the document, its exact sources, the view and the
systems it contains at any depth. It needs a ready view with no open errors.
Ops that would make a system contain itself are refused (``cycle``): the engine
is given the releases whose ``contains`` names the system.
"""

from __future__ import annotations

import uuid
from typing import Any, Callable, ContextManager, Optional

from psycopg.types.json import Jsonb

from app.core import errors, policy, preconditions
from app.core.roles import Role
from app.services import event_log
from app.services.workspace_connection import connect as workspace_connection
from app.systems import document as system_document
from app.systems.engine import Engine, OpRefused, full_commit, pinned_scene, resolved, run_cli

ETAG_KIND = "system"
EVENT_REVISED = "system.revised"
EVENT_RELEASED = "system.released"
MAX_OPS = 500
MAX_LABEL = 200


class SystemNotFound(errors.NotFound):
    code = "system_not_found"
    default_detail = "System not found"


class StaleSystem(errors.StaleVersion):
    code = "system_stale"

    def __init__(self, system_id: str, revision: int) -> None:
        super().__init__(
            "The system changed since you read it; reload it and plan your change again.",
            headers={"ETag": preconditions.etag(ETAG_KIND, system_id, revision)},
            currentRevision=revision,
        )


class ReleaseBlocked(errors.Invalid):
    code = "system_release_blocked"


def topic(system_id: str) -> str:
    return f"system:{system_id}"


_COLUMNS = (
    "s.id, s.name, s.folder_id, s.document, s.revision, s.created_by, s.created_at, s.updated_by, s.updated_at"
)


def _public(row: Any) -> dict[str, Any]:
    return {
        "etag": preconditions.etag(ETAG_KIND, row["id"], int(row["revision"])),
        "id": row["id"], "name": row["name"], "folderId": row["folder_id"], "revision": int(row["revision"]),
        "document": row["document"], "createdBy": row["created_by"], "createdAt": row["created_at"].isoformat(),
        "updatedBy": row["updated_by"], "updatedAt": row["updated_at"].isoformat(),
    }


def _listed(row: Any) -> dict[str, Any]:
    """A list row: no document; counts only while they describe this revision; the latest release."""

    system = _public(row)
    del system["document"]
    current = row["counts_revision"] is not None and int(row["counts_revision"]) == system["revision"]
    system["counts"] = row["counts"] if current else None
    system["latestRelease"] = None if row["release_number"] is None else {
        "number": int(row["release_number"]), "label": row["release_label"],
        "releasedAt": row["released_at"].isoformat()}
    return system


_RELEASE_COLUMNS = "system_id, number, label, system_revision, contains, view, released_by, released_at"


def _release(row: Any) -> dict[str, Any]:
    view = row["view"] or {}
    return {
        "systemId": row["system_id"], "number": int(row["number"]), "label": row["label"],
        "revision": None if row["system_revision"] is None else int(row["system_revision"]),
        "contains": list(row["contains"] or []), "exports": [e.get("name") for e in view.get("exports") or []],
        "counts": view.get("counts") or {}, "releasedBy": row["released_by"],
        "releasedAt": row["released_at"].isoformat(),
    }


def _nesting(conn: Any, system_id: str) -> dict[str, Any]:
    """The system and every release that contains it at any depth (§8)."""
    rows = conn.execute(
        "SELECT system_id, number FROM ws_system_releases WHERE %s = ANY(contains) ORDER BY system_id, number",
        (system_id,),
    ).fetchall()
    return {"system": system_id, "containing": [f"{r['system_id']}@{int(r['number'])}" for r in rows]}


def _check_op_sources(conn: Any, role: Role, document: dict[str, Any], ops: list[Any]) -> None:
    """Reject ops referencing a project or system in a folder hidden from ``role``."""
    project_ids: set[str] = set()
    system_ids: set[str] = set()
    by_occ = {o.get("id"): o for o in document.get("occurrences") or [] if isinstance(o, dict)}
    for op in ops:
        if not isinstance(op, dict):
            continue
        name = op.get("op")
        if name == "add-occurrence":
            source = op.get("source") if isinstance(op.get("source"), dict) else {}
            if op.get("kind") == "board" and source.get("projectId"):
                project_ids.add(str(source["projectId"]))
            elif op.get("kind") == "package" and source.get("systemId"):
                system_ids.add(str(source["systemId"]))
        elif name == "accept-change":
            occ = by_occ.get(op.get("id"))
            source = (occ or {}).get("source") if isinstance((occ or {}).get("source"), dict) else {}
            if (occ or {}).get("kind") == "board" and source.get("projectId"):
                project_ids.add(str(source["projectId"]))
            elif (occ or {}).get("kind") == "package" and source.get("systemId"):
                system_ids.add(str(source["systemId"]))
    params = policy.folder_visibility_params(role)
    for project_id in sorted(project_ids):
        row = conn.execute(
            f"SELECT (f.id IS NULL OR {policy.folder_visible_sql('f')}) AS allowed "
            "FROM ws_projects p LEFT JOIN ws_folders f ON f.id = p.folder_id WHERE p.id = %(id)s",
            {"id": project_id, **params},
        ).fetchone()
        if row is not None and not row["allowed"]:
            raise errors.NotFound("Referenced board is not accessible", code="source_not_accessible")
    for ref_system_id in sorted(system_ids):
        row = conn.execute(
            f"SELECT ({policy.folder_visible_sql('f')}) AS allowed "
            "FROM ws_systems s LEFT JOIN ws_folders f ON f.id = s.folder_id WHERE s.id = %(id)s",
            {"id": ref_system_id, **params},
        ).fetchone()
        if row is not None and not row["allowed"]:
            raise errors.NotFound("Referenced system is not accessible", code="source_not_accessible")


def _engine_call(fn: Callable[..., Any], *args: Any, role: Role, **kwargs: Any) -> Any:
    """Pass ``role`` to ``Engine`` methods while staying compatible with test doubles that omit it."""
    try:
        return fn(*args, role=role, **kwargs)
    except TypeError:
        return fn(*args, **kwargs)


class SystemStore:
    def __init__(self, connect: Callable[[], ContextManager[Any]] = workspace_connection,
                 run_engine: Callable[[dict[str, Any]], dict[str, Any]] = run_cli) -> None:
        self._connect = connect
        self._run_engine = run_engine

    def _visible(self, conn: Any, role: Role, system_id: str, *, lock: bool = False) -> Any:
        row = conn.execute(
            f"""
            SELECT {_COLUMNS} FROM ws_systems s LEFT JOIN ws_folders f ON f.id = s.folder_id
            WHERE s.id = %(id)s AND s.deleted_at IS NULL AND {policy.folder_visible_sql("f")}
            {"FOR UPDATE OF s" if lock else ""}
            """,
            {"id": system_id, **policy.folder_visibility_params(role)},
        ).fetchone()
        if row is None:
            raise SystemNotFound()
        return row

    def list(self, role: Role) -> list[dict[str, Any]]:
        with self._connect() as conn:
            rows = conn.execute(
                f"""
                SELECT {_COLUMNS}, s.counts, s.counts_revision, r.number AS release_number,
                       r.label AS release_label, r.released_at
                FROM ws_systems s LEFT JOIN ws_folders f ON f.id = s.folder_id
                LEFT JOIN LATERAL (
                    SELECT number, label, released_at FROM ws_system_releases
                    WHERE system_id = s.id ORDER BY number DESC LIMIT 1
                ) r ON true
                WHERE s.deleted_at IS NULL AND {policy.folder_visible_sql("f")}
                ORDER BY lower(s.name), s.id
                """,
                policy.folder_visibility_params(role),
            ).fetchall()
        return [_listed(row) for row in rows]

    def remember_counts(self, system_id: str, revision: int, counts: dict[str, int]) -> None:
        """Keep an unfiltered, ready view's finding counts for the list, unless the system has moved on."""

        with self._connect() as conn:
            conn.execute(
                "UPDATE ws_systems SET counts = %s, counts_revision = %s WHERE id = %s AND revision = %s",
                (Jsonb(dict(counts)), revision, system_id, revision),
            )
            conn.commit()

    def read(self, role: Role, system_id: str) -> dict[str, Any]:
        with self._connect() as conn:
            return _public(self._visible(conn, role, system_id))

    def create(self, role: Role, *, name: str, folder_id: Optional[str], actor: str, actor_type: str) -> dict[str, Any]:
        name = name.strip()
        if not name:
            raise errors.Invalid("A system needs a name")
        system_id = f"sys_{uuid.uuid4().hex[:16]}"
        with self._connect() as conn:
            if folder_id:
                folder = conn.execute(
                    f"SELECT f.id FROM ws_folders f WHERE f.id = %(id)s AND {policy.folder_visible_sql('f')}",
                    {"id": folder_id, **policy.folder_visibility_params(role)},
                ).fetchone()
                if folder is None:
                    raise errors.NotFound("Folder not found", code="folder_not_found")
            row = conn.execute(
                f"""
                INSERT INTO ws_systems AS s (id, name, folder_id, document, created_by, updated_by)
                VALUES (%s, %s, %s, %s, %s, %s)
                RETURNING {_COLUMNS}
                """,
                (system_id, name, folder_id or None, Jsonb(system_document.empty()), actor, actor),
            ).fetchone()
            self._audit(conn, system_id, 1, "created", [], actor, actor_type)
            conn.commit()
        return _public(row)

    def delete(self, role: Role, system_id: str, *, expected_revision: Optional[int], actor: str,
               actor_type: str) -> None:
        """Hide the system; its row and releases stay so nested releases keep resolving."""
        with self._connect() as conn:
            row = self._visible(conn, role, system_id, lock=True)
            if expected_revision is not None and expected_revision != int(row["revision"]):
                raise StaleSystem(system_id, int(row["revision"]))
            conn.execute("UPDATE ws_systems SET deleted_at = now(), updated_by = %s, updated_at = now() WHERE id = %s",
                         (actor, system_id))
            self._audit(conn, system_id, int(row["revision"]), "deleted", [], actor, actor_type)
            conn.commit()

    def apply(self, role: Role, system_id: str, ops: list[Any], *, expected_revision: Optional[int], dry_run: bool,
              actor: str, actor_type: str, now: str,
              read_sources: Optional[Callable[[dict[str, Any]], dict[str, Any]]] = None,
              on_before: Optional[Callable[[dict[str, Any]], None]] = None) -> dict[str, Any]:
        """Apply ``ops`` atomically using optimistic CAS; with ``dry_run``, return without storing.

        Reads the row and nesting in a short transaction, releases the DB connection before reading
        external sources or invoking the Rust CLI, then commits with ``WHERE id = %s AND revision = %s``.
        """
        if not isinstance(ops, list) or not ops:
            raise errors.Invalid("ops must be a non-empty list")
        if len(ops) > MAX_OPS:
            raise errors.Invalid(f"A batch holds at most {MAX_OPS} ops")
        with self._connect() as conn:
            row = dict(self._visible(conn, role, system_id, lock=False))
            revision = int(row["revision"])
            if expected_revision is not None and expected_revision != revision:
                raise StaleSystem(system_id, revision)
            _check_op_sources(conn, role, dict(row["document"] or {}), ops)
            nesting = _nesting(conn, system_id)
        if on_before is not None:
            on_before(dict(row["document"] or {}))
        occurrences = system_document.placed(row["document"], ops) if read_sources else None
        sources = _engine_call(read_sources, occurrences, role=role) if read_sources and occurrences else None
        try:
            updated = system_document.apply_ops(row["document"], ops, actor=actor, now=now,
                                                run=self._run_engine, nesting=nesting, sources=sources)
        except OpRefused as refused:
            raise errors.Invalid(str(refused), code="op_refused", refused=refused.as_dict()) from None
        changed = updated != row["document"]
        if dry_run or not changed:
            return {**_public(row), "document": updated, "dryRun": dry_run, "changed": changed}
        with self._connect() as conn:
            stored = conn.execute(
                f"""
                UPDATE ws_systems AS s SET document = %s, revision = revision + 1, updated_by = %s, updated_at = now()
                WHERE id = %s AND revision = %s AND deleted_at IS NULL RETURNING {_COLUMNS}
                """,
                (Jsonb(updated), actor, system_id, revision),
            ).fetchone()
            if stored is None:
                current = self._visible(conn, role, system_id, lock=False)
                raise StaleSystem(system_id, int(current["revision"]))
            self._audit(conn, system_id, int(stored["revision"]), "ops", ops, actor, actor_type)
            event_log.record(EVENT_REVISED, project_id=None, topic=topic(system_id),
                             payload={"systemId": system_id, "revision": int(stored["revision"])}, conn=conn)
            conn.commit()
        return {**_public(stored), "dryRun": False, "changed": True}

    def releases(self, role: Role, system_id: str) -> list[dict[str, Any]]:
        """The system's releases, newest first."""
        with self._connect() as conn:
            self._visible(conn, role, system_id)
            rows = conn.execute(
                f"SELECT {_RELEASE_COLUMNS} FROM ws_system_releases WHERE system_id = %s ORDER BY number DESC",
                (system_id,),
            ).fetchall()
        return [_release(row) for row in rows]

    def parents(self, role: Role, system_id: str) -> list[dict[str, Any]]:
        """Every visible system whose document places ``system_id`` as a package, by name: the package
        occurrence and the pin sides and order its sheet stores (S5), or None when Arrange never set them."""
        with self._connect() as conn:
            self._visible(conn, role, system_id)
            rows = conn.execute(
                f"""
                SELECT s.id, s.name, s.document FROM ws_systems s LEFT JOIN ws_folders f ON f.id = s.folder_id
                WHERE s.deleted_at IS NULL AND {policy.folder_visible_sql("f")}
                  AND s.document->'occurrences' @> %(placed)s
                ORDER BY s.name, s.id
                """,
                {"placed": Jsonb([{"kind": "package", "source": {"systemId": system_id}}]),
                 **policy.folder_visibility_params(role)},
            ).fetchall()
        out = []
        for row in rows:
            document = dict(row["document"] or {})
            layout = document.get("layout") or {}
            for occ in document.get("occurrences") or []:
                if occ.get("kind") == "package" and (occ.get("source") or {}).get("systemId") == system_id:
                    ports = (layout.get(occ["id"]) or {}).get("ports")
                    out.append({"systemId": row["id"], "name": row["name"], "occurrence": occ["id"],
                                "ports": ports if isinstance(ports, dict) else None})
        return out

    def release_view(self, role: Role, system_id: str, number: int) -> dict[str, Any] | None:
        """The view release ``number`` froze; None when there is no such release."""
        with self._connect() as conn:
            self._visible(conn, role, system_id)
            row = conn.execute("SELECT view FROM ws_system_releases WHERE system_id = %s AND number = %s",
                               (system_id, number)).fetchone()
        return None if row is None else dict(row["view"] or {})

    def release_record(self, role: Role, system_id: str, number: int) -> dict[str, Any] | None:
        """The complete frozen snapshot for release ``number``; None when there is no such release."""
        with self._connect() as conn:
            self._visible(conn, role, system_id)
            row = conn.execute(
                "SELECT system_id, number, label, system_revision, document, resolved, view, contains, scene, "
                "released_by, released_at FROM ws_system_releases WHERE system_id = %s AND number = %s",
                (system_id, number),
            ).fetchone()
        if row is None:
            return None
        return {
            **_release(row),
            "document": dict(row["document"] or {}),
            "resolved": list(row["resolved"] or []),
            "view": dict(row["view"] or {}),
            "scene": None if row["scene"] is None else dict(row["scene"]),
        }

    def release_scene(self, role: Role, system_id: str, number: int) -> dict[str, Any] | None:
        """Release ``number``'s frozen scene (P3-02b): ``{"systemId", "number", "scene"}``, where ``scene`` is
        None for a release made before scenes were frozen; None when there is no such release."""
        with self._connect() as conn:
            self._visible(conn, role, system_id)
            row = conn.execute("SELECT scene FROM ws_system_releases WHERE system_id = %s AND number = %s",
                               (system_id, number)).fetchone()
        if row is None:
            return None
        return {"systemId": system_id, "number": number, "scene": None if row["scene"] is None else dict(row["scene"])}

    def release(self, role: Role, system_id: str, *, label: str, expected_revision: Optional[int], engine: Engine,
                actor: str, actor_type: str,
                resolve_commit: Callable[[str, str], Optional[str]] = full_commit) -> dict[str, Any]:
        """Freeze the system at its current revision as the next release number.

        Reads the current revision in a short transaction, derives the view and resolves commits
        without holding any DB lock, then verifies the revision under a brief lock before inserting.
        """
        label = label.strip()
        if len(label) > MAX_LABEL:
            raise errors.Invalid(f"A release label holds at most {MAX_LABEL} characters")
        with self._connect() as conn:
            row = dict(self._visible(conn, role, system_id, lock=False))
            revision = int(row["revision"])
            if expected_revision is not None and expected_revision != revision:
                raise StaleSystem(system_id, revision)
        made = _engine_call(engine.release, _public(row), role=role)
        if made["blockers"]:
            reasons = "; ".join(b["detail"] for b in made["blockers"])
            raise ReleaseBlocked(f"The system cannot be released yet: {reasons}", blockers=made["blockers"])
        exact = resolved(row["document"], resolve_commit)
        scene = pinned_scene(made.get("scene"), exact)
        with self._connect() as conn:
            current = self._visible(conn, role, system_id, lock=True)
            if int(current["revision"]) != revision:
                raise StaleSystem(system_id, int(current["revision"]))
            number = int(conn.execute(
                "SELECT coalesce(max(number), 0) + 1 AS next FROM ws_system_releases WHERE system_id = %s",
                (system_id,),
            ).fetchone()["next"])
            stored = conn.execute(
                f"""
                INSERT INTO ws_system_releases
                    (system_id, number, label, document, resolved, view, contains, scene, system_revision,
                     released_by)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                RETURNING {_RELEASE_COLUMNS}
                """,
                (system_id, number, label, Jsonb(row["document"]), Jsonb(exact), Jsonb(made["view"]),
                 made["contains"], None if scene is None else Jsonb(scene), revision, actor),
            ).fetchone()
            self._audit(conn, system_id, revision, "released", [], actor, actor_type)
            event_log.record(EVENT_RELEASED, project_id=None, topic=topic(system_id),
                             payload={"systemId": system_id, "number": number, "revision": revision}, conn=conn)
            conn.commit()
        return _release(stored)

    @staticmethod
    def _audit(conn: Any, system_id: str, revision: int, kind: str, ops: list[Any], actor: str,
               actor_type: str) -> None:
        conn.execute(
            "INSERT INTO ws_system_events (system_id, revision, kind, ops, actor, actor_type) "
            "VALUES (%s, %s, %s, %s, %s, %s)",
            (system_id, revision, kind, Jsonb(ops), actor, actor_type),
        )


__all__ = ["ETAG_KIND", "EVENT_RELEASED", "EVENT_REVISED", "ReleaseBlocked", "StaleSystem", "SystemNotFound",
           "SystemStore", "topic"]
