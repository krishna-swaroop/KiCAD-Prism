"""Who may see the boards and systems a system names.

A system may place a board, or a package holding a board, that lives in a folder
its reader cannot open. The reader then sees the block and its connectors' names,
never its pins or nets: ``masking`` keeps them out of the document itself. A
project or system that no longer exists has no folder to check, so only an admin
may read what was stored of it.
"""

from __future__ import annotations

from typing import Any, Callable, ContextManager, Iterable

from app.core import policy
from app.core.roles import Role
from app.services.workspace_connection import connect as workspace_connection

_PROJECT = "SELECT p.id FROM ws_projects p LEFT JOIN ws_folders f ON f.id = p.folder_id WHERE p.id = %(id)s"
_SYSTEM = "SELECT s.id FROM ws_systems s LEFT JOIN ws_folders f ON f.id = s.folder_id WHERE s.id = %(id)s"
_PROJECTS = "SELECT p.id FROM ws_projects p LEFT JOIN ws_folders f ON f.id = p.folder_id WHERE p.id = ANY(%(ids)s)"
_SYSTEMS = "SELECT s.id FROM ws_systems s LEFT JOIN ws_folders f ON f.id = s.folder_id WHERE s.id = ANY(%(ids)s)"


def _found(conn: Any, base: str, role: Role, key: str) -> bool:
    row = conn.execute(f"{base} AND {policy.folder_visible_sql('f')}",
                       {"id": key, **policy.folder_visibility_params(role)}).fetchone()
    return row is not None


def _found_many(conn: Any, base: str, role: Role, keys: list[str]) -> set[str]:
    rows = conn.execute(f"{base} AND {policy.folder_visible_sql('f')}",
                        {"ids": keys, **policy.folder_visibility_params(role)}).fetchall()
    return {str(row["id"]) for row in rows}


def project_visible(conn: Any, role: Role, project_id: str) -> bool:
    return _found(conn, _PROJECT, role, project_id)


def system_visible(conn: Any, role: Role, system_id: str) -> bool:
    """Deleted systems count: a package keeps resolving after its system is deleted."""
    return _found(conn, _SYSTEM, role, system_id)


def projects_visible(conn: Any, role: Role, project_ids: Iterable[str]) -> set[str]:
    keys = sorted(set(project_ids))
    return _found_many(conn, _PROJECTS, role, keys) if keys else set()


def systems_visible(conn: Any, role: Role, system_ids: Iterable[str]) -> set[str]:
    keys = sorted(set(system_ids))
    return _found_many(conn, _SYSTEMS, role, keys) if keys else set()


class Reader:
    """One caller's answers, each asked of the database once (batched when preloaded)."""

    def __init__(self, role: Role, connect: Callable[[], ContextManager[Any]] = workspace_connection) -> None:
        self._role = role
        self._connect = connect
        self._known: dict[tuple[str, str], bool] = {}

    def preload(self, board_ids: Iterable[str] = (), system_ids: Iterable[str] = ()) -> None:
        if self._role == "admin":
            for key in board_ids:
                self._known[("board", key)] = True
            for key in system_ids:
                self._known[("system", key)] = True
            return
        boards = sorted({key for key in board_ids if ("board", key) not in self._known})
        systems = sorted({key for key in system_ids if ("system", key) not in self._known})
        if not boards and not systems:
            return
        with self._connect() as conn:
            if boards:
                visible_boards = _found_many(conn, _PROJECTS, self._role, boards)
                for key in boards:
                    self._known[("board", key)] = key in visible_boards
            if systems:
                visible_systems = _found_many(conn, _SYSTEMS, self._role, systems)
                for key in systems:
                    self._known[("system", key)] = key in visible_systems

    def _ask(self, kind: str, key: str, check: Callable[[Any, Role, str], bool]) -> bool:
        if self._role == "admin":
            return True
        if (kind, key) not in self._known:
            with self._connect() as conn:
                self._known[(kind, key)] = check(conn, self._role, key)
        return self._known[(kind, key)]

    def board(self, project_id: str) -> bool:
        return self._ask("board", project_id, project_visible)

    def system(self, system_id: str) -> bool:
        return self._ask("system", system_id, system_visible)


__all__ = ["Reader", "project_visible", "projects_visible", "system_visible", "systems_visible"]
