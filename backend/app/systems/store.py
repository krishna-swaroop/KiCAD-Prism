"""Stored systems: one working copy each, and the revisions exported from it.

Every applied batch saves the working copy. That is not a revision: ``edit``
only lets a write based on an older read be refused (``If-Match``, 412). An
export freezes the working copy as the next numbered revision, which never
changes and is what a parent system places. Exporting again with nothing
changed gives the same revision back.

A system is visible when its folder admits the caller's role, as a project is.
Each batch and export is recorded in ``ws_system_events`` and announced on the
event log in the same transaction.
"""

from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Any, Callable, ContextManager, Mapping, Optional

from psycopg.types.json import Jsonb

from app.core import errors, policy, preconditions
from app.core.roles import Role
from app.services import event_log
from app.services.workspace_connection import connect as workspace_connection
from app.systems import document as system_document, masking, pictures
from app.systems.access import Reader, project_visible, projects_visible, system_visible, systems_visible
from app.systems.engine import Engine, full_commit, resolved

ETAG_KIND = "system"
EVENT_CHANGED = "system.changed"
EVENT_EXPORTED = "system.exported"
MAX_OPS = 500
MAX_LABEL = 200


class SystemNotFound(errors.NotFound):
    code = "system_not_found"
    default_detail = "System not found"


class RevisionNotFound(errors.NotFound):
    code = "system_revision_not_found"
    default_detail = "This system has no such revision"


class StaleSystem(errors.StaleVersion):
    code = "system_stale"

    def __init__(self, system_id: str, edit: int) -> None:
        super().__init__("The system changed since you read it; reload it and make your change again.",
                         headers={"ETag": preconditions.etag(ETAG_KIND, system_id, edit)})


class SystemInUse(errors.Conflict):
    code = "system_in_use"


class ExportBlocked(errors.Invalid):
    code = "system_export_blocked"


def topic(system_id: str) -> str:
    return f"system:{system_id}"


def _occurrences_sql(col: str) -> str:
    return (
        f"CASE WHEN jsonb_typeof({col} -> 'occurrences') = 'array' THEN COALESCE(("
        "SELECT jsonb_agg(CASE WHEN t.o ->> 'kind' = 'board' AND jsonb_typeof(t.o -> 'source') = 'object'"
        " AND (t.o -> 'source') ? 'follow'"
        " THEN jsonb_set(t.o, '{source}', (t.o -> 'source') - 'follow') ELSE t.o END ORDER BY t.ord)"
        f" FROM jsonb_array_elements({col} -> 'occurrences') WITH ORDINALITY AS t(o, ord)), '[]'::jsonb)"
        f" ELSE {col} -> 'occurrences' END"
    )


#: ``document.design`` in SQL, split into non-occurrence keys and ``follow``-stripped occurrences so neither
#: ``s.document`` nor ``r.working`` has to be scanned twice or rebuilt with ``||`` for the comparison.
_DESIGN_BODY = "((s.document - ARRAY[" + ", ".join(f"'{key}'" for key in (*system_document.PRESENTATION, "occurrences")) + """]) || COALESCE((
        SELECT jsonb_build_object('formboard', jsonb_object_agg(
                   l.key, CASE WHEN l.value ? 'lx' THEN jsonb_build_object('lx', l.value -> 'lx', 'ly', l.value -> 'ly')
                               ELSE jsonb_build_object('turn', l.value -> 'turn') END))
        FROM jsonb_each(s.document -> 'layout') l WHERE l.value ? 'lx' OR l.value ? 'turn' HAVING count(*) > 0), '{}'::jsonb))"""
_UNEXPORTED = (
    f"(r.number IS NULL OR {_DESIGN_BODY} IS DISTINCT FROM (r.working - 'occurrences')"
    f" OR {_occurrences_sql('s.document')} IS DISTINCT FROM {_occurrences_sql('r.working')})"
)
_FROM = """
    FROM ws_systems s LEFT JOIN ws_folders f ON f.id = s.folder_id
    LEFT JOIN LATERAL (
        SELECT number, label, exported_at, working FROM ws_system_revisions
        WHERE system_id = s.id ORDER BY number DESC LIMIT 1
    ) r ON true
"""
_SUMMARY = f"""
    s.id, s.name, s.folder_id, s.edit, s.created_by, s.created_at, s.updated_by, s.updated_at,
    r.number, r.label, r.exported_at, {_UNEXPORTED} AS unexported
"""
_REVISION = "system_id, number, label, contains, exported_by, exported_at"


def _summary(row: Mapping[str, Any]) -> dict[str, Any]:
    latest = None if row["number"] is None else {
        "number": int(row["number"]), "label": row["label"], "exportedAt": row["exported_at"].isoformat()}
    return {
        "etag": preconditions.etag(ETAG_KIND, row["id"], int(row["edit"])),
        "id": row["id"], "name": row["name"], "folderId": row["folder_id"],
        "latestRevision": latest, "unexportedChanges": bool(row["unexported"]),
        "createdBy": row["created_by"], "createdAt": row["created_at"].isoformat(),
        "updatedBy": row["updated_by"], "updatedAt": row["updated_at"].isoformat(),
    }


def _public(row: Mapping[str, Any]) -> dict[str, Any]:
    return {**_summary(row), "document": dict(row["document"])}


def _shown(document: Mapping[str, Any], system_id: str, role: Role, engine: Engine, *,
           reader: Reader | None = None) -> dict[str, Any]:
    """A stored document as ``role`` may read it. Everything derived for them is derived from this."""
    unseen = engine.unseen(document.get("occurrences") or [], role=role, reader=reader)
    return dict(document) if unseen is None else masking.mask(document, system_id, *unseen)


def _revision(row: Mapping[str, Any]) -> dict[str, Any]:
    return {"systemId": row["system_id"], "number": int(row["number"]), "label": row["label"],
            "contains": list(row["contains"]), "exportedBy": row["exported_by"],
            "exportedAt": row["exported_at"].isoformat()}


def _wired(view: Mapping[str, Any]) -> dict[str, Any]:
    """What a view says is connected and where it sits: the catalog can change this under an unchanged document."""
    return {key: view.get(key) or [] for key in ("connections", "nets", "exports", "harnesses", "patches", "bom", "places")}


def _nesting(conn: Any, system_id: str) -> dict[str, Any]:
    """The system, and every revision that contains it at any depth."""
    rows = conn.execute("SELECT system_id, number FROM ws_system_revisions WHERE contains @> ARRAY[%s]"
                        " ORDER BY system_id, number", (system_id,)).fetchall()
    return {"system": system_id, "containing": [f"{r['system_id']}@{int(r['number'])}" for r in rows]}


def _check_models(conn: Any, system_id: str, document: Mapping[str, Any], ops: list[Any]) -> None:
    """Refuse a model, CAD assembly or picture that was never brought into this system. A picture ``document`` has is not
    looked for, so that one lost from storage can be edited and taken out."""
    given = [op for op in ops if isinstance(op, dict)]
    wanted = {str(op["model"]) for op in given if op.get("op") in ("add-body", "set-body") and op.get("model")}
    wanted |= {str(part["model"]) for op in given if op.get("op") == "set-assembly-parts" and isinstance(op.get("items"), dict)
               for part in op["items"].values() if isinstance(part, dict) and part.get("model")}
    files = {str(op["assembly"].get("file")) for op in given if op.get("op") == "set-assembly" and isinstance(op.get("assembly"), dict)}
    if files:
        known = conn.execute("SELECT count(*) AS n FROM ws_system_assemblies WHERE system_id = %s AND key = ANY(%s)",
                             (system_id, sorted(files))).fetchone()
        if known["n"] != len(files):
            raise errors.NotFound("This system has no such CAD assembly", code="system_assembly_not_found")
    harnesses = [body for op in given for body in (op, op.get("content")) if op.get("op") in ("set-harness", "add-harness") and isinstance(body, dict)]
    held = {p["file"] for h in document.get("harnesses") or [] for p in h.get("pictures") or []}
    for shown in (p for body in harnesses if isinstance(body.get("pictures"), list) for p in body["pictures"] if isinstance(p, dict)):
        if str(shown.get("file")) not in held:
            pictures.SystemPictures().file(system_id, str(shown.get("file")))
    found = conn.execute("SELECT count(*) AS n FROM ws_system_models WHERE system_id = %s AND key = ANY(%s)",
                         (system_id, sorted(wanted))).fetchone() if wanted else {"n": 0}
    if found["n"] != len(wanted):
        raise errors.NotFound("This system has no such model", code="system_model_not_found")


def _check_sources(conn: Any, role: Role, document: Mapping[str, Any], ops: list[Any]) -> None:
    """Refuse an op that places or moves a board or package the caller cannot see. A missing one reads the
    same, so the answer does not say which boards exist."""
    if role == "admin":
        return
    placed = {o["id"]: o for o in document.get("occurrences") or []}
    checks: list[tuple[str, str]] = []
    boards: set[str] = set()
    systems: set[str] = set()
    for op in ops:
        if not isinstance(op, dict):
            continue
        occ = op if op.get("op") == "add-occurrence" else placed.get(str(op.get("id"))) if op.get("op") == "accept-change" else None
        source = (occ or {}).get("source")
        if occ is None or not isinstance(source, dict):
            continue
        if occ.get("kind") == "board":
            pid = str(source.get("projectId"))
            boards.add(pid)
            checks.append(("board", pid))
        elif occ.get("kind") == "package":
            sid = str(source.get("systemId"))
            systems.add(sid)
            checks.append(("package", sid))
    visible_boards = projects_visible(conn, role, boards) if boards else set()
    visible_systems = systems_visible(conn, role, systems) if systems else set()
    for kind, key in checks:
        if kind == "board" and key not in visible_boards:
            raise errors.NotFound("Board not found", code="source_not_found")
        if kind == "package" and key not in visible_systems:
            raise errors.NotFound("System not found", code="source_not_found")


class SystemStore:
    def __init__(self, connect: Callable[[], ContextManager[Any]] = workspace_connection) -> None:
        self._connect = connect

    def _visible(self, conn: Any, role: Role, system_id: str) -> dict[str, Any]:
        row = conn.execute(
            f"SELECT {_SUMMARY}, s.document {_FROM} WHERE s.id = %(id)s AND s.deleted_at IS NULL"
            f" AND {policy.folder_visible_sql('f')}",
            {"id": system_id, **policy.folder_visibility_params(role)},
        ).fetchone()
        if row is None:
            raise SystemNotFound()
        return dict(row)

    def _lock(self, conn: Any, system_id: str, expected: int) -> None:
        """Hold the system's row, still at ``expected``."""
        row = conn.execute("SELECT edit, deleted_at FROM ws_systems WHERE id = %s FOR UPDATE", (system_id,)).fetchone()
        if row is None or row["deleted_at"] is not None:
            raise SystemNotFound()
        if int(row["edit"]) != expected:
            raise StaleSystem(system_id, int(row["edit"]))

    @staticmethod
    def _current(row: Mapping[str, Any], expected: Optional[int]) -> int:
        edit = int(row["edit"])
        if expected is not None and expected != edit:
            raise StaleSystem(row["id"], edit)
        return edit

    # -- the working copy

    def list(self, role: Role) -> list[dict[str, Any]]:
        with self._connect() as conn:
            rows = conn.execute(
                f"SELECT {_SUMMARY} {_FROM} WHERE s.deleted_at IS NULL AND {policy.folder_visible_sql('f')}"
                " ORDER BY lower(s.name), s.id", policy.folder_visibility_params(role)).fetchall()
        return [_summary(row) for row in rows]

    def check(self, role: Role, system_id: str) -> None:
        """Raise unless ``role`` can open the system."""
        with self._connect() as conn:
            row = conn.execute(
                "SELECT 1 FROM ws_systems s LEFT JOIN ws_folders f ON f.id = s.folder_id"
                f" WHERE s.id = %(id)s AND s.deleted_at IS NULL AND {policy.folder_visible_sql('f')}",
                {"id": system_id, **policy.folder_visibility_params(role)},
            ).fetchone()
        if row is None:
            raise SystemNotFound()

    def etag(self, role: Role, system_id: str) -> str:
        """The system's etag, without reading its document."""
        with self._connect() as conn:
            row = conn.execute(
                "SELECT s.edit FROM ws_systems s LEFT JOIN ws_folders f ON f.id = s.folder_id"
                f" WHERE s.id = %(id)s AND s.deleted_at IS NULL AND {policy.folder_visible_sql('f')}",
                {"id": system_id, **policy.folder_visibility_params(role)},
            ).fetchone()
        if row is None:
            raise SystemNotFound()
        return preconditions.etag(ETAG_KIND, system_id, int(row["edit"]))

    def check_ever(self, role: Role, system_id: str) -> None:
        """Like ``check``, of a system that may be deleted: packages made from it still draw its models."""
        with self._connect() as conn:
            if not system_visible(conn, role, system_id):
                raise SystemNotFound()

    def read_document(self, role: Role, system_id: str, *, engine: Engine,
                      reader: Reader | None = None) -> dict[str, Any]:
        """Load the masked working copy without running the ``unexportedChanges`` lateral diff."""
        with self._connect() as conn:
            row = conn.execute(
                "SELECT s.id, s.edit, s.document FROM ws_systems s LEFT JOIN ws_folders f ON f.id = s.folder_id"
                f" WHERE s.id = %(id)s AND s.deleted_at IS NULL AND {policy.folder_visible_sql('f')}",
                {"id": system_id, **policy.folder_visibility_params(role)},
            ).fetchone()
        if row is None:
            raise SystemNotFound()
        etag = preconditions.etag(ETAG_KIND, row["id"], int(row["edit"]))
        return {"id": row["id"], "etag": etag,
                "document": _shown(dict(row["document"]), system_id, role, engine, reader=reader)}

    def read(self, role: Role, system_id: str, *, engine: Engine,
             reader: Reader | None = None) -> dict[str, Any]:
        with self._connect() as conn:
            found = _public(self._visible(conn, role, system_id))
        return {**found, "document": _shown(found["document"], system_id, role, engine, reader=reader)}

    def create(self, role: Role, *, name: str, folder_id: Optional[str], actor: str, actor_type: str) -> dict[str, Any]:
        name = name.strip()
        if not name:
            raise errors.Invalid("A system needs a name")
        system_id = f"sys_{uuid.uuid4().hex[:16]}"
        with self._connect() as conn:
            if folder_id and conn.execute(
                f"SELECT 1 FROM ws_folders f WHERE f.id = %(id)s AND {policy.folder_visible_sql('f')}",
                {"id": folder_id, **policy.folder_visibility_params(role)},
            ).fetchone() is None:
                raise errors.NotFound("Folder not found", code="folder_not_found")
            conn.execute(
                "INSERT INTO ws_systems (id, name, folder_id, document, created_by, updated_by)"
                " VALUES (%s, %s, %s, %s, %s, %s)",
                (system_id, name, folder_id or None, Jsonb(system_document.empty()), actor, actor))
            self._record(conn, system_id, 1, "created", [], actor, actor_type)
            made = _public(self._visible(conn, role, system_id))
            conn.commit()
        return made

    def delete(self, role: Role, system_id: str, *, expected: Optional[int], actor: str, actor_type: str) -> None:
        """Hide the system, unless another one places it. Its revisions stay for revisions that contain it."""
        with self._connect() as conn:
            edit = self._current(self._visible(conn, role, system_id), expected)
            self._lock(conn, system_id, edit)
            users = conn.execute(
                f"SELECT s.name, {policy.folder_visible_sql('f')} AS visible"
                " FROM ws_systems s LEFT JOIN ws_folders f ON f.id = s.folder_id"
                " WHERE s.deleted_at IS NULL AND s.document->'occurrences' @> %(placed)s ORDER BY lower(s.name)",
                {"placed": Jsonb([{"kind": "package", "source": {"systemId": system_id}}]),
                 **policy.folder_visibility_params(role)}).fetchall()
            if users:
                names = [row["name"] for row in users if row["visible"]]
                hidden = len(users) - len(names)
                if hidden:
                    names.append(f"{hidden} you do not have access to")
                raise SystemInUse(f"This system is placed in: {', '.join(names)}")
            conn.execute("UPDATE ws_systems SET deleted_at = now(), updated_by = %s, updated_at = now() WHERE id = %s",
                         (actor, system_id))
            self._record(conn, system_id, edit, "deleted", [], actor, actor_type)
            conn.commit()

    def apply(self, role: Role, system_id: str, ops: list[Any], *, expected: Optional[int], dry_run: bool,
              engine: Engine, actor: str, actor_type: str) -> dict[str, Any]:
        """Apply ``ops``, all or nothing, and save the working copy; ``dry_run`` saves nothing and adds the ``delta``.

        Someone who cannot see every board edits the document as they see it, so no edit shows them a pin or loses one.
        No connection is held while the engine reads boards; the save is refused if someone else saved meanwhile.
        """
        if not ops:
            raise errors.Invalid("ops must not be empty")
        if len(ops) > MAX_OPS:
            raise errors.Invalid(f"A batch holds at most {MAX_OPS} ops")
        with self._connect() as conn:
            row = self._visible(conn, role, system_id)
            edit = self._current(row, expected)
            stored_before = dict(row["document"])
            _check_sources(conn, role, stored_before, ops)
            _check_models(conn, system_id, stored_before, ops)
            nesting = _nesting(conn, system_id)
        now = datetime.now(timezone.utc).isoformat()
        reader = engine.reader(role)
        before_unseen = engine.unseen(stored_before.get("occurrences") or [], role=role, reader=reader)
        before = dict(stored_before) if before_unseen is None else masking.mask(stored_before, system_id, *before_unseen)
        after = engine.apply(before, ops, actor=actor, now=now, role=role, nesting=nesting,
                             connecting=system_document.placed(before, ops), reader=reader)
        kept = after
        after_unseen = engine.unseen(after.get("occurrences") or [], role=role, reader=reader)
        if after_unseen is not None or before_unseen is not None:
            unseen = after_unseen or (lambda occ, conn: False, set())
            kept = masking.unmask(after, stored_before, system_id, *unseen)
            after = dict(kept) if after_unseen is None else masking.mask(kept, system_id, *after_unseen)
        changed = kept != stored_before
        if dry_run:
            delta = engine.view(after, baseline=before, role=role, reader=reader)["delta"]
            return {**_public(row), "document": after, "dryRun": True, "changed": changed, "delta": delta}
        if not changed:
            return {**_public(row), "document": after, "dryRun": False, "changed": False}
        with self._connect() as conn:
            self._lock(conn, system_id, edit)
            conn.execute("UPDATE ws_systems SET document = %s, edit = edit + 1, updated_by = %s, updated_at = now()"
                         " WHERE id = %s", (Jsonb(kept), actor, system_id))
            self._record(conn, system_id, edit + 1, "ops", ops, actor, actor_type)
            event_log.record(EVENT_CHANGED, project_id=None, topic=topic(system_id),
                             payload={"systemId": system_id}, conn=conn)
            stored = _public(self._visible(conn, role, system_id))
            conn.commit()
        engine.invalidate_view_cache(system_id)
        return {**stored, "document": after, "dryRun": False, "changed": True}

    def placements(self, role: Role, project_id: str) -> list[dict[str, Any]]:
        """Each place a board has in a system the caller can see, inside packages they can see too."""
        with self._connect() as conn:
            if role != "admin" and not project_visible(conn, role, project_id):
                return []
            rows = conn.execute(f"SELECT s.id, s.name, s.document -> 'occurrences' AS occurrences {_FROM}"
                                f" WHERE s.deleted_at IS NULL AND {policy.folder_visible_sql('f')} ORDER BY lower(s.name), s.id",
                                policy.folder_visibility_params(role)).fetchall()
            inner: dict[tuple[str, int], list[dict[str, Any]]] = {}

            def inside(source: Mapping[str, Any]) -> list[dict[str, Any]]:
                key = (str(source["systemId"]), int(source["revision"]))
                if key not in inner:
                    row = None
                    if role == "admin" or system_visible(conn, role, key[0]):
                        row = conn.execute("SELECT document -> 'occurrences' AS occurrences FROM ws_system_revisions"
                                           " WHERE system_id = %s AND number = %s", key).fetchone()
                    inner[key] = list(row["occurrences"] or []) if row else []
                return inner[key]

            def boards(occurrences: list[dict[str, Any]], at: str, path: list[str]) -> list[dict[str, Any]]:
                found = []
                for occ in occurrences:
                    here, names = f"{at}/{occ['id']}" if at else occ["id"], [*path, occ["name"]]
                    if occ["kind"] == "board" and occ["source"]["projectId"] == project_id:
                        found.append({"at": here, "path": names, "commit": occ["source"]["commit"]})
                    elif occ["kind"] == "package":
                        found += boards(inside(occ["source"]), here, names)
                return found

            return [{"systemId": row["id"], "system": row["name"], **place}
                    for row in rows for place in boards(list(row["occurrences"] or []), "", [])]

    # -- revisions

    def revisions(self, role: Role, system_id: str) -> list[dict[str, Any]]:
        """Newest first."""
        with self._connect() as conn:
            self._visible(conn, role, system_id)
            rows = conn.execute(f"SELECT {_REVISION} FROM ws_system_revisions WHERE system_id = %s"
                                " ORDER BY number DESC", (system_id,)).fetchall()
        return [_revision(row) for row in rows]

    def revision(self, role: Role, system_id: str, number: int, *, engine: Engine) -> dict[str, Any]:
        """A revision with its document and view. The frozen view names the nets of every board in it, so
        someone who cannot see one of them gets the view derived again as they may see it (``partial``)."""
        with self._connect() as conn:
            self._visible(conn, role, system_id)
            row = conn.execute(f"SELECT {_REVISION}, document, view FROM ws_system_revisions"
                               " WHERE system_id = %s AND number = %s", (system_id, number)).fetchone()
        if row is None:
            raise RevisionNotFound()
        reader = engine.reader(role)
        unseen = engine.unseen(row["document"].get("occurrences") or [], role=role, reader=reader)
        whole = unseen is None
        document = dict(row["document"]) if whole else masking.mask(row["document"], system_id, *unseen)
        view = {**row["view"], "retryAfterSeconds": None} if whole else engine.view(document, role=role, reader=reader)
        return {**_revision(row), "document": document, "view": view, "partial": not whole}

    def export(self, role: Role, system_id: str, *, label: str, expected: Optional[int], engine: Engine, actor: str,
               actor_type: str, resolve_commit: Callable[[str, str], Optional[str]] = full_commit) -> dict[str, Any]:
        """Freeze the working copy as the next revision; ``created`` is false when the latest one already is it."""
        label = label.strip()
        if len(label) > MAX_LABEL:
            raise errors.Invalid(f"A revision label holds at most {MAX_LABEL} characters")
        with self._connect() as conn:
            row = self._visible(conn, role, system_id)
            edit = self._current(row, expected)
        working = system_document.design(row["document"])
        document = resolved(row["document"], resolve_commit)
        made = engine.revision(document, system_id, role=role)
        if made["blockers"]:
            reasons = "; ".join(b["detail"] for b in made["blockers"])
            raise ExportBlocked(f"The system cannot be exported yet: {reasons}", blockers=made["blockers"])
        with self._connect() as conn:
            self._lock(conn, system_id, edit)
            latest = conn.execute(f"SELECT {_REVISION}, working, document, view FROM ws_system_revisions"
                                  " WHERE system_id = %s ORDER BY number DESC LIMIT 1", (system_id,)).fetchone()
            if latest is not None and system_document.design(latest["working"]) == working and _wired(latest["view"]) == _wired(made["view"]) \
                    and system_document.design(latest["document"]) == system_document.design(document):
                return {**_revision(latest), "created": False}
            number = 1 if latest is None else int(latest["number"]) + 1
            stored = conn.execute(
                "INSERT INTO ws_system_revisions (system_id, number, label, working, document, view, contains, exported_by)"
                f" VALUES (%s, %s, %s, %s, %s, %s, %s, %s) RETURNING {_REVISION}",
                (system_id, number, label, Jsonb(working), Jsonb(document), Jsonb(made["view"]), made["contains"], actor),
            ).fetchone()
            self._record(conn, system_id, edit, "exported", [], actor, actor_type)
            event_log.record(EVENT_EXPORTED, project_id=None, topic=topic(system_id),
                             payload={"systemId": system_id, "number": number}, conn=conn)
            conn.commit()
        return {**_revision(stored), "created": True}

    @staticmethod
    def _record(conn: Any, system_id: str, edit: int, kind: str, ops: list[Any], actor: str, actor_type: str) -> None:
        conn.execute("INSERT INTO ws_system_events (system_id, edit, kind, ops, actor, actor_type)"
                     " VALUES (%s, %s, %s, %s, %s, %s)", (system_id, edit, kind, Jsonb(ops), actor, actor_type))


__all__ = ["ETAG_KIND", "EVENT_CHANGED", "EVENT_EXPORTED", "ExportBlocked", "RevisionNotFound", "StaleSystem",
           "SystemInUse", "SystemNotFound", "SystemStore", "topic"]
