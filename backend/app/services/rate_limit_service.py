"""Shared sliding-window rate limiting for authentication endpoints.

Backed by PostgreSQL so the limit holds across every uvicorn worker rather than
being divided among them. Only low-traffic credential endpoints use this; it is
deliberately not on the hot read path.
"""

from __future__ import annotations

import logging
import threading
from typing import Any

from fastapi import HTTPException, Request

from app.core.config import settings
from app.services.auth_schema_migrations import AUTH_LEDGER
from app.services.postgres_database import database

logger = logging.getLogger(__name__)

_init_lock = threading.Lock()
_initialized = False


def initialize_rate_limit_store() -> None:
    global _initialized
    if _initialized:
        return
    with _init_lock:
        if _initialized:
            return
        AUTH_LEDGER.migrate(database.connection)
        _initialized = True


def client_fingerprint(request: Request) -> str:
    """Identify the caller for limiting purposes.

    Each proxy appends the address it was reached from to X-Forwarded-For, and
    everything to the left of the trusted proxies' entries is whatever the caller
    sent. So the address is counted from the right, one entry per trusted proxy;
    reading it from the left would let a caller pick a fresh limit per attempt.
    """
    entries = [entry.strip() for entry in request.headers.get("x-forwarded-for", "").split(",") if entry.strip()]
    if entries:
        return entries[-min(settings.TRUSTED_PROXY_COUNT, len(entries))][:128]
    return (request.client.host if request.client else "unknown")[:128]


def enforce(bucket: str, *, limit: int, window_seconds: int) -> None:
    """Record an attempt and raise 429 once the window's limit is exceeded."""
    try:
        initialize_rate_limit_store()
        with database.connection() as connection:
            connection.execute(
                "DELETE FROM auth_rate_limit WHERE occurred_at < NOW() - make_interval(secs => %s)",
                (window_seconds,),
            )
            row: dict[str, Any] = connection.execute(
                """
                INSERT INTO auth_rate_limit (bucket) VALUES (%s)
                RETURNING (
                    SELECT COUNT(*) FROM auth_rate_limit
                    WHERE bucket = %s AND occurred_at >= NOW() - make_interval(secs => %s)
                ) AS attempts
                """,
                (bucket, bucket, window_seconds),
            ).fetchone()
            connection.commit()
    except HTTPException:
        raise
    except Exception:
        # Fail closed. This used to allow the request so that a limiter outage
        # could not take authentication down with it, but the limiter's store is
        # the application database: if it is unreachable, sessions, users and
        # roles are unreachable too and the request was going to fail anyway.
        # Allowing it bought no availability and removed brute-force protection
        # for exactly as long as the database was unwell.
        logger.exception("Rate limit store unavailable for bucket %s; refusing the request", bucket)
        raise HTTPException(
            status_code=503,
            detail="Authentication is temporarily unavailable. Try again shortly.",
            headers={"Retry-After": "30"},
        ) from None

    if int(row["attempts"]) > limit:
        raise HTTPException(
            status_code=429,
            detail="Too many authentication attempts. Try again shortly.",
            headers={"Retry-After": str(window_seconds)},
        )


def clear(bucket: str) -> None:
    """Drop a bucket's history after a successful authentication."""
    try:
        initialize_rate_limit_store()
        with database.connection() as connection:
            connection.execute("DELETE FROM auth_rate_limit WHERE bucket = %s", (bucket,))
            connection.commit()
    except Exception:
        logger.exception("Failed to clear rate limit bucket %s", bucket)
