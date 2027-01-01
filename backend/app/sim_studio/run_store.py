"""``ws_sim_runs``: submitted analyses and their results."""

from __future__ import annotations

import uuid
from typing import Any, Callable, ContextManager, Optional

from psycopg.types.json import Jsonb

from app.core import errors
from app.sim_studio.store import workspace_connection


class RunNotFound(errors.NotFound):
    code = "sim_run_not_found"
    default_detail = "Run not found"


_COLUMNS = (
    "run_id, project_id, setup_id, setup_revision, setup_sha256, setup_document, analysis_id, "
    "source_commit, project_path, job_id, status, message, bundle_sha256, solved_commit, result, created_by, "
    "created_at, updated_at, parent_run_id, variant"
)
_SUMMARY_COLUMNS = (
    "run_id, project_id, setup_id, setup_revision, setup_sha256, analysis_id, "
    "source_commit, project_path, job_id, status, message, bundle_sha256, solved_commit, created_by, "
    "created_at, updated_at, parent_run_id, variant"
)

TERMINAL = frozenset({"succeeded", "failed", "cancelled"})


class RunStore:
    def __init__(self, connect: Callable[[], ContextManager[Any]] = workspace_connection) -> None:
        self._connect = connect

    @staticmethod
    def new_id() -> str:
        return f"run_{uuid.uuid4().hex[:16]}"

    def create(self, row: dict[str, Any]) -> dict[str, Any]:
        values = dict(row, setup_document=Jsonb(row["setup_document"]))
        if values.get("variant") is not None:
            values["variant"] = Jsonb(values["variant"])
        columns = ", ".join(values)
        placeholders = ", ".join(["%s"] * len(values))
        with self._connect() as conn:
            created = conn.execute(
                f"INSERT INTO ws_sim_runs ({columns}) VALUES ({placeholders}) RETURNING {_COLUMNS}",
                tuple(values.values()),
            ).fetchone()
            conn.commit()
        return dict(created)

    def read(self, run_id: str, project_id: Optional[str] = None) -> dict[str, Any]:
        query = f"SELECT {_COLUMNS} FROM ws_sim_runs WHERE run_id = %s"
        params: tuple[Any, ...] = (run_id,)
        if project_id is not None:
            query += " AND project_id = %s"
            params += (project_id,)
        with self._connect() as conn:
            row = conn.execute(query, params).fetchone()
        if row is None:
            raise RunNotFound()
        return dict(row)

    def list(self, project_id: str, limit: int = 50) -> list[dict[str, Any]]:
        """A project's runs, newest first; child runs are listed under their parent (``children``)."""

        with self._connect() as conn:
            rows = conn.execute(
                f"SELECT {_SUMMARY_COLUMNS} FROM ws_sim_runs WHERE project_id = %s AND parent_run_id IS NULL"
                " ORDER BY created_at DESC LIMIT %s",
                (project_id, limit),
            ).fetchall()
        return [dict(row) for row in rows]

    def for_signoff(self, project_id: str, setup_id: str, commit: Optional[str] = None) -> list[dict[str, Any]]:
        """Per analysis of a setup, its newest run that is going, that failed and that succeeded, newest first.

        With ``commit``, the newest succeeded runs that solved it. Results come
        without their curves and files, which sign-off does not read.
        """

        solved = "" if commit is None else "AND status = 'succeeded' AND COALESCE(solved_commit, source_commit) = %s"
        params = (project_id, setup_id) if commit is None else (project_id, setup_id, commit)
        with self._connect() as conn:
            rows = conn.execute(
                f"""
                SELECT DISTINCT ON (analysis_id, state) {_SUMMARY_COLUMNS}, setup_document,
                       result - 'fields' - 'artifacts' - 'realization' AS result
                  FROM (SELECT *, CASE WHEN status IN ('succeeded', 'failed') THEN status ELSE 'going' END AS state
                          FROM ws_sim_runs
                         WHERE project_id = %s AND setup_id = %s AND parent_run_id IS NULL AND status <> 'cancelled' {solved}) runs
                 ORDER BY analysis_id, state, created_at DESC
                """,
                params,
            ).fetchall()
        return sorted((dict(row) for row in rows), key=lambda row: row["created_at"], reverse=True)

    def solved_revisions(self, project_id: str) -> list[dict[str, Any]]:
        """Each setup and commit with results, how many analyses, and when the last ran; newest first."""

        with self._connect() as conn:
            rows = conn.execute(
                """
                SELECT run.setup_id, setup.name, COALESCE(run.solved_commit, run.source_commit) AS commit,
                       COUNT(DISTINCT run.analysis_id) AS analyses, MAX(run.updated_at) AS ran_at
                  FROM ws_sim_runs run JOIN ws_sim_setups setup ON setup.setup_id = run.setup_id AND setup.project_id = run.project_id
                 WHERE run.project_id = %s AND run.parent_run_id IS NULL AND run.status = 'succeeded'
                 GROUP BY run.setup_id, setup.name, COALESCE(run.solved_commit, run.source_commit)
                 ORDER BY MAX(run.updated_at) DESC
                """,
                (project_id,),
            ).fetchall()
        return [dict(row) for row in rows]

    def children(self, run_id: str, limit: int = 50) -> list[dict[str, Any]]:
        with self._connect() as conn:
            rows = conn.execute(
                f"SELECT {_SUMMARY_COLUMNS} FROM ws_sim_runs WHERE parent_run_id = %s ORDER BY created_at DESC LIMIT %s",
                (run_id, limit),
            ).fetchall()
        return [dict(row) for row in rows]

    def update(self, run_id: str, **fields: Any) -> None:
        if "result" in fields and fields["result"] is not None:
            fields["result"] = Jsonb(fields["result"])
        assignments = ", ".join(f"{name} = %s" for name in fields)
        with self._connect() as conn:
            conn.execute(
                f"UPDATE ws_sim_runs SET {assignments}, updated_at = now() WHERE run_id = %s",
                (*fields.values(), run_id),
            )
            conn.commit()

    def prune(self, *, keep_succeeded: int) -> list[str]:
        """Delete runs past retention; returns their ids.

        The newest ``keep_succeeded`` succeeded runs of each analysis of a setup (and of each
        run's children) are kept indefinitely; older succeeded runs go. Per analysis, because
        sign-off reads the latest run of every one. Failed and cancelled runs go,
        except an analysis's newest run, whose message the Studio shows until a
        newer run replaces it. Runs still queued or running are never touched.
        """

        with self._connect() as conn:
            rows = conn.execute(
                """
                WITH ranked AS (
                    SELECT run_id, status,
                           ROW_NUMBER() OVER (
                               PARTITION BY project_id, setup_id, analysis_id, parent_run_id ORDER BY created_at DESC
                           ) AS newest,
                           ROW_NUMBER() OVER (
                               PARTITION BY project_id, setup_id, analysis_id, parent_run_id, status = 'succeeded'
                               ORDER BY created_at DESC
                           ) AS newest_of_kind
                    FROM ws_sim_runs
                )
                DELETE FROM ws_sim_runs run USING ranked
                WHERE run.run_id = ranked.run_id
                  AND (
                      (ranked.status = 'succeeded' AND ranked.newest_of_kind > %s)
                      OR (ranked.status IN ('failed', 'cancelled') AND ranked.newest > 1)
                  )
                RETURNING run.run_id
                """,
                (max(1, int(keep_succeeded)),),
            ).fetchall()
            conn.commit()
        return [str(row["run_id"]) for row in rows]

    def ids(self) -> set[str]:
        with self._connect() as conn:
            return {str(row["run_id"]) for row in conn.execute("SELECT run_id FROM ws_sim_runs").fetchall()}

    def bundles(self) -> dict[str, str]:
        """``run_id -> bundle_sha256`` for every run that recorded one."""

        with self._connect() as conn:
            rows = conn.execute(
                "SELECT run_id, bundle_sha256 FROM ws_sim_runs WHERE bundle_sha256 IS NOT NULL"
            ).fetchall()
        return {str(row["run_id"]): str(row["bundle_sha256"]) for row in rows}

    def unsettled_job_ids(self) -> list[str]:
        with self._connect() as conn:
            rows = conn.execute(
                "SELECT job_id FROM ws_sim_runs WHERE status NOT IN ('succeeded', 'failed', 'cancelled')"
                " AND job_id <> ''"  # a run whose job is being queued
            ).fetchall()
        return [str(row["job_id"]) for row in rows]

    def settle_job(self, job_id: str, status: str, message: str) -> None:
        """End a run whose job ended without the handler recording it (crash, cancel)."""

        with self._connect() as conn:
            conn.execute(
                """
                UPDATE ws_sim_runs SET status = %s, message = %s, updated_at = now()
                 WHERE job_id = %s AND status NOT IN ('succeeded', 'failed', 'cancelled')
                """,
                (status, message, job_id),
            )
            conn.commit()


def public(row: dict[str, Any]) -> dict[str, Any]:
    """A run as ``prism.sim.run`` a0."""

    run = {
        "schema": "prism.sim.run",
        "version": "a0",
        "run_id": row["run_id"],
        "job_id": row["job_id"],
        "setup_id": row["setup_id"],
        "setup_revision": int(row["setup_revision"]),
        "setup_sha256": row["setup_sha256"],
        "analysis_id": row["analysis_id"],
        "status": row["status"],
        "created_at": row["created_at"].isoformat(),
    }
    # The commit whose design bundle the run solved: the result view draws that board.
    if row.get("solved_commit") or row.get("source_commit"):
        run["commit"] = row.get("solved_commit") or row["source_commit"]
    if row.get("message") and row["status"] in {"failed", "cancelled"}:
        run["message"] = row["message"]
    if row.get("parent_run_id"):
        run["parent_run_id"] = row["parent_run_id"]
        run["variant"] = row.get("variant")
    return run
