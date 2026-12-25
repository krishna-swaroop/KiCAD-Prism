"""Unit tests for JobService active-job deduplication without requiring PostgreSQL."""

from __future__ import annotations

from contextlib import contextmanager
from typing import Any
from unittest import mock

from app.services.job_service import JobService
from app.services.workspace_migrations import m150_active_artifact_dedup_excludes_cancelling
from tests.in_memory_jobs import InMemoryJobService


class _FakeCursor:
    def __init__(self, row: dict[str, Any] | None = None) -> None:
        self._row = row

    def fetchone(self) -> dict[str, Any] | None:
        return self._row


class _FakeConn:
    def __init__(self) -> None:
        self.queries: list[tuple[str, Any]] = []
        self.committed = False

    def execute(self, sql: str, params: Any = None) -> _FakeCursor:
        self.queries.append((sql, params))
        if "INSERT INTO ws_jobs" in sql:
            return _FakeCursor(
                {
                    "id": params[0],
                    "kind": params[1],
                    "worker_pool": params[2],
                    "status": "queued",
                    "message": "Queued",
                    "percent": 0.0,
                    "payload": {},
                    "priority": params[4],
                    "artifact_key": params[5],
                    "project_id": params[6],
                    "repository_id": params[7],
                    "requested_by": params[8],
                    "max_attempts": params[9],
                    "resource_requirements": {},
                    "lock_requirements": [],
                    "fence": 0,
                    "attempt": 0,
                    "lease_owner": "",
                    "stage": "",
                    "result_metadata": {},
                    "error_code": "",
                    "error_message": "",
                }
            )
        return _FakeCursor(None)

    def commit(self) -> None:
        self.committed = True


def test_job_service_enqueue_dedup_query_excludes_cancel_requested() -> None:
    conn = _FakeConn()

    @contextmanager
    def _fake_connect():
        yield conn

    service = JobService()
    with (
        mock.patch.object(service, "initialize"),
        mock.patch.object(service, "_connect", side_effect=_fake_connect),
        mock.patch("app.services.job_service.job_artifact_records.reuse_cached_completion", return_value=None),
    ):
        result = service.enqueue("design_compare", {"base": "a", "head": "b"}, artifact_key="cmp:a:b")

    assert result["deduplicated"] is False
    dedup_queries = [sql for sql, _ in conn.queries if "FROM ws_jobs" in sql and "artifact_key = %s" in sql]
    assert len(dedup_queries) == 1
    assert "cancel_requested" not in dedup_queries[0]
    assert "'queued', 'running', 'retry_wait'" in dedup_queries[0]


def test_m150_rebuilds_active_artifact_unique_index_without_cancel_requested() -> None:
    conn = _FakeConn()
    m150_active_artifact_dedup_excludes_cancelling.migrate(conn)
    sqls = [sql for sql, _ in conn.queries]
    assert any("DROP INDEX IF EXISTS uq_ws_jobs_active_artifact" in sql for sql in sqls)
    create_sql = [sql for sql in sqls if "CREATE UNIQUE INDEX" in sql]
    assert len(create_sql) == 1
    assert "cancel_requested" not in create_sql[0]
    assert "'queued', 'running', 'retry_wait'" in create_sql[0]


def test_in_memory_job_service_does_not_dedup_cancel_requested() -> None:
    queue = InMemoryJobService()
    first = queue.enqueue("design_compare", artifact_key="cmp:a:b")
    claimed = queue.claim("w1", worker_pool="prism")
    assert claimed is not None
    assert queue.request_cancel(first["job_id"], requested_by="user-a") == "cancel_requested"

    replacement = queue.enqueue("design_compare", artifact_key="cmp:a:b")
    assert replacement["deduplicated"] is False
    assert replacement["job_id"] != first["job_id"]
