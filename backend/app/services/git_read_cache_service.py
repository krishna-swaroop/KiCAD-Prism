from __future__ import annotations

from datetime import datetime, timedelta, timezone
import hashlib
import json
import logging
import threading
import time
from typing import Any, Mapping

from app.services.ops import stats as ops_stats
from app.core.config import settings
from app.services.postgres_database import database
from app.services.workspace_service import workspace


logger = logging.getLogger(__name__)

_TOUCH_INTERVAL_SECONDS = 3600.0
_TOUCH_INTERVAL = timedelta(seconds=_TOUCH_INTERVAL_SECONDS)
_TOUCH_CACHE_MAX = 4096


def _canonical(value: Mapping[str, Any]) -> str:
    return json.dumps(value, sort_keys=True, separators=(",", ":"), default=str)


class GitReadCacheService:
    """Immutable-ref PostgreSQL cache for bounded Git read endpoints."""

    def __init__(self) -> None:
        self._touch_lock = threading.Lock()
        self._touched_at: dict[str, float] = {}

    def _should_touch(self, cache_key: str) -> bool:
        now = time.monotonic()
        with self._touch_lock:
            last = self._touched_at.get(cache_key)
            if last is not None and (now - last) < _TOUCH_INTERVAL_SECONDS:
                return False
            if len(self._touched_at) >= _TOUCH_CACHE_MAX:
                cutoff = now - _TOUCH_INTERVAL_SECONDS
                stale = [k for k, ts in self._touched_at.items() if ts < cutoff]
                for k in stale:
                    self._touched_at.pop(k, None)
                if len(self._touched_at) >= _TOUCH_CACHE_MAX:
                    self._touched_at.clear()
            self._touched_at[cache_key] = now
            return True

    @staticmethod
    def _is_stale_access(last_accessed_at: Any) -> bool:
        if last_accessed_at is None:
            return True
        if isinstance(last_accessed_at, str):
            try:
                last_accessed_at = datetime.fromisoformat(last_accessed_at.replace("Z", "+00:00"))
            except ValueError:
                return True
        if not isinstance(last_accessed_at, datetime):
            return True
        now = datetime.now(timezone.utc)
        if last_accessed_at.tzinfo is None:
            last_accessed_at = last_accessed_at.replace(tzinfo=timezone.utc)
        return (now - last_accessed_at) >= _TOUCH_INTERVAL

    @property
    def enabled(self) -> bool:
        return bool(settings.PRISM_DATABASE_URL.strip())

    @staticmethod
    def key(
        cache_kind: str,
        repository_key: str,
        resolved_ref_sha: str,
        parameters: Mapping[str, Any],
    ) -> str:
        material = _canonical(
            {
                "schema": "prism.git_read_cache.a0",
                "kind": cache_kind,
                "repository": repository_key,
                "resolved_ref_sha": resolved_ref_sha,
                "parameters": dict(parameters),
            }
        )
        return hashlib.sha256(material.encode("utf-8")).hexdigest()

    def get(
        self,
        cache_kind: str,
        repository_key: str,
        resolved_ref_sha: str,
        parameters: Mapping[str, Any],
    ) -> Any | None:
        if not self.enabled:
            return None
        cache_key = self.key(
            cache_kind,
            repository_key,
            resolved_ref_sha,
            parameters,
        )
        try:
            workspace.initialize()
            with database.connection() as conn:
                conn.execute("SET search_path TO workspace, public")
                row = conn.execute(
                    """
                    SELECT payload, last_accessed_at
                    FROM ws_git_read_cache
                    WHERE cache_key = %s
                    """,
                    (cache_key,),
                ).fetchone()
                if not row:
                    ops_stats.incr("git_read_cache.miss")
                    return None
                if self._is_stale_access(row.get("last_accessed_at")) and self._should_touch(cache_key):
                    conn.execute(
                        """
                        UPDATE ws_git_read_cache
                        SET last_accessed_at = NOW()
                        WHERE cache_key = %s
                          AND last_accessed_at < NOW() - INTERVAL '1 hour'
                        """,
                        (cache_key,),
                    )
                    conn.commit()
            ops_stats.incr("git_read_cache.hit")
            payload = row["payload"]
            return json.loads(payload) if isinstance(payload, str) else payload
        except Exception:
            logger.exception("Git read cache lookup failed; bypassing cache")
            return None

    def put(
        self,
        cache_kind: str,
        repository_key: str,
        resolved_ref_sha: str,
        parameters: Mapping[str, Any],
        payload: Any,
    ) -> None:
        if not self.enabled:
            return
        cache_key = self.key(
            cache_kind,
            repository_key,
            resolved_ref_sha,
            parameters,
        )
        try:
            workspace.initialize()
            with database.connection() as conn:
                conn.execute("SET search_path TO workspace, public")
                conn.execute(
                    """
                    INSERT INTO ws_git_read_cache(
                        cache_key, cache_kind, repository_key,
                        resolved_ref_sha, payload
                    ) VALUES (%s, %s, %s, %s, %s::jsonb)
                    ON CONFLICT(cache_key) DO UPDATE SET
                        payload = EXCLUDED.payload,
                        last_accessed_at = NOW()
                    """,
                    (
                        cache_key,
                        cache_kind,
                        repository_key,
                        resolved_ref_sha,
                        _canonical({"value": payload}),
                    ),
                )
                conn.commit()
        except Exception:
            logger.exception("Git read cache publication failed; continuing uncached")

    def prune(self, *, older_than_days: int = 30) -> int:
        if not self.enabled:
            return 0
        try:
            workspace.initialize()
            with database.connection() as conn:
                conn.execute("SET search_path TO workspace, public")
                cursor = conn.execute(
                    """
                    DELETE FROM ws_git_read_cache
                    WHERE last_accessed_at <
                          NOW() - (%s * INTERVAL '1 day')
                    """,
                    (max(1, int(older_than_days)),),
                )
                conn.commit()
                return int(cursor.rowcount or 0)
        except Exception:
            logger.exception("Git read cache retention failed")
            return 0

    @staticmethod
    def unwrap(payload: Any | None) -> Any | None:
        if isinstance(payload, dict) and set(payload) == {"value"}:
            return payload["value"]
        return payload


git_read_cache = GitReadCacheService()
