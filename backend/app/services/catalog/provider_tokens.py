"""OAuth authorization codes and revoked tokens for the remote provider.

Both tables live in the catalog database. Expired authorization codes are swept
on consumption, and expired revoked tokens are pruned when new revocations are
written so hot-path revocation lookups stay strictly read-only. Nothing here
commits.
"""

from __future__ import annotations

import json
import time
from typing import Any

from app.services.catalog.normalization import json_loads


class CatalogProviderTokens:
    """Single-use authorization codes and the token revocation list."""

    @staticmethod
    def store_auth_code(conn: Any, code: str, grant: dict[str, Any], exp: int) -> None:
        conn.execute(
            """
            INSERT INTO oauth_auth_codes (code, grant_json, exp)
            VALUES (%s, %s, %s)
            ON CONFLICT (code) DO UPDATE SET grant_json = excluded.grant_json, exp = excluded.exp
            """,
            (code, json.dumps(grant, separators=(",", ":")), exp),
        )

    @staticmethod
    def consume_auth_code(conn: Any, code: str, *, now: int) -> dict[str, Any] | None:
        """Delete the code on read so it can only ever be exchanged once.

        The delete and the read are one statement: two concurrent exchanges
        cannot both see the grant.
        """
        row = conn.execute(
            "DELETE FROM oauth_auth_codes WHERE code = %s RETURNING grant_json, exp", (code,)
        ).fetchone()
        conn.execute("DELETE FROM oauth_auth_codes WHERE exp <= %s", (now,))
        if not row or int(row["exp"]) <= now:
            return None
        return dict(json_loads(row["grant_json"], {}))

    @staticmethod
    def claim_revocation(conn: Any, jti: str, exp: int) -> bool:
        """Claim a jti for the revocation list; True when this call inserted it.

        ``ON CONFLICT DO NOTHING`` makes the claim atomic, so of two concurrent
        consumers at most one inserts a row and only that one may proceed.
        """
        row = conn.execute(
            """
            INSERT INTO oauth_revoked_tokens (jti, exp)
            VALUES (%s, %s)
            ON CONFLICT (jti) DO NOTHING
            RETURNING 1
            """,
            (jti, exp),
        ).fetchone()
        return row is not None

    @staticmethod
    def prune_expired_revoked_tokens(conn: Any, *, now: int | None = None) -> int:
        cutoff = int(time.time()) if now is None else now
        cursor = conn.execute("DELETE FROM oauth_revoked_tokens WHERE exp <= %s", (cutoff,))
        return int(cursor.rowcount or 0)

    @staticmethod
    def add_revoked_token(conn: Any, jti: str, exp: int, *, now: int | None = None) -> None:
        CatalogProviderTokens.prune_expired_revoked_tokens(conn, now=now)
        conn.execute(
            """
            INSERT INTO oauth_revoked_tokens (jti, exp)
            VALUES (%s, %s)
            ON CONFLICT (jti) DO UPDATE SET exp = excluded.exp
            """,
            (jti, exp),
        )

    @staticmethod
    def is_token_revoked(conn: Any, jti: str, *, now: int | None = None) -> bool:
        _ = now
        row = conn.execute("SELECT 1 FROM oauth_revoked_tokens WHERE jti = %s", (jti,)).fetchone()
        return bool(row)


__all__ = ["CatalogProviderTokens"]
