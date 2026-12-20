from __future__ import annotations

import hashlib
import hmac
import json
import secrets
import time
from typing import Any
from urllib.parse import urlparse

from fastapi import HTTPException

from app.core.config import settings
from app.core.b64url import pkce_challenge as _pkce_challenge
from app.core.b64url import b64_decode as _b64_decode, b64_encode as _b64_encode
from app.core.roles import Role, normalize_role
from app.core.session import create_oidc_transaction_token, decode_oidc_transaction_token
from app.services import access_service
from app.services.auth_service import ResolvedSessionUser, authenticate_oidc_auth_code, build_oidc_authorization_url
from app.services.catalog.provider_tokens import CatalogProviderTokens

REMOTE_SYMBOL_SCOPE = "remote_symbols.read"


def _db():
    """Lazy import to avoid circular imports at module load time."""
    from app.services.component_catalog_service import catalog_service  # noqa: PLC0415
    return catalog_service


def _now() -> int:
    return int(time.time())


def _sign(message: str) -> str:
    if not settings.SESSION_SECRET:
        raise HTTPException(status_code=500, detail="SESSION_SECRET is required")
    secret = settings.SESSION_SECRET.encode("utf-8")
    digest = hmac.new(secret, message.encode("utf-8"), hashlib.sha256).digest()
    return _b64_encode(digest)


def _encode_payload(payload: dict[str, Any]) -> str:
    raw = json.dumps(payload, separators=(",", ":"), sort_keys=True).encode("utf-8")
    encoded = _b64_encode(raw)
    return f"v1.{encoded}.{_sign(encoded)}"


def decode_verified_payload(token: str) -> dict[str, Any]:
    """Verify a ``v1.`` token's HMAC signature and expiry without hitting the DB."""
    parts = token.split(".")
    if len(parts) != 3 or parts[0] != "v1":
        raise HTTPException(status_code=401, detail="Invalid token")

    encoded = parts[1]
    signature = parts[2]
    expected = _sign(encoded)

    if not hmac.compare_digest(signature, expected):
        raise HTTPException(status_code=401, detail="Invalid token signature")

    try:
        payload = json.loads(_b64_decode(encoded).decode("utf-8"))
    except (ValueError, json.JSONDecodeError) as exc:
        raise HTTPException(status_code=401, detail="Invalid token payload") from exc

    if not isinstance(payload, dict):
        raise HTTPException(status_code=401, detail="Invalid token payload")

    if int(payload.get("exp", 0)) <= _now():
        raise HTTPException(status_code=401, detail="Token expired")

    return payload


def _is_token_revoked(token_id: str) -> bool:
    """Read-only revocation check without opening a write/commit transaction."""
    db = _db()
    if callable(getattr(db, "connection", None)) and hasattr(db, "_postgres_runtime"):
        db.initialize()
        with db.connection() as conn:
            return CatalogProviderTokens.is_token_revoked(conn, token_id)
    return bool(db.is_token_revoked(token_id))


def check_token_revocation(payload: dict[str, Any]) -> None:
    token_id = str(payload.get("jti") or "")
    if token_id and _is_token_revoked(token_id):
        raise HTTPException(status_code=401, detail="Token revoked")


def _decode_payload(
    token: str,
    *,
    expected_type: str | None = None,
    verified_payload: dict[str, Any] | None = None,
    invalid_type_detail: str = "Invalid token",
) -> dict[str, Any]:
    payload = verified_payload if verified_payload is not None else decode_verified_payload(token)
    if expected_type is not None and payload.get("type") != expected_type:
        raise HTTPException(status_code=401, detail=invalid_type_detail)
    check_token_revocation(payload)
    return payload


def provider_auth_enabled() -> bool:
    return settings.AUTH_ENABLED and bool(settings.SESSION_SECRET)


def provider_client_id() -> str:
    return settings.REMOTE_PROVIDER_OAUTH_CLIENT_ID


def build_oauth_metadata(base_url: str) -> dict[str, str]:
    root = base_url.rstrip("/")
    return {
        "issuer": root,
        "authorization_endpoint": f"{root}/oauth/authorize",
        "token_endpoint": f"{root}/oauth/token",
        "revocation_endpoint": f"{root}/oauth/revoke",
    }


def build_oidc_login_url(base_url: str, return_to: str) -> tuple[str, str]:
    """Return the IdP redirect plus a transaction token the caller must set as a cookie.

    The PKCE verifier deliberately never travels in the `state` parameter. State is
    visible to anyone who can observe the redirect URL, and a verifier disclosed
    alongside its own authorization code would make PKCE pointless.
    """
    redirect_uri = f"{base_url.rstrip('/')}/oauth/oidc/callback"
    nonce = secrets.token_urlsafe(32)
    code_verifier = secrets.token_urlsafe(64)
    state = _encode_payload(
        {
            "type": "provider_oidc_state",
            "return_to": return_to,
            "jti": secrets.token_urlsafe(8),
            "exp": _now() + 600,
        }
    )
    authorization_url = build_oidc_authorization_url(
        redirect_uri=redirect_uri,
        state=state,
        nonce=nonce,
        code_verifier=code_verifier,
    )
    transaction_token = create_oidc_transaction_token(
        state=state,
        nonce=nonce,
        code_verifier=code_verifier,
        redirect_uri=redirect_uri,
    )
    return authorization_url, transaction_token


def resolve_oidc_callback(
    code: str,
    state_token: str,
    transaction_token: str,
    base_url: str,
    callback_path: str = "/oauth/oidc/callback",
) -> tuple[ResolvedSessionUser, str]:
    state = _decode_payload(
        state_token,
        expected_type="provider_oidc_state",
        invalid_type_detail="Invalid OAuth state",
    )

    transaction = decode_oidc_transaction_token(transaction_token)
    if not transaction:
        raise HTTPException(status_code=400, detail="Login session expired. Please sign in again.")
    if not hmac.compare_digest(transaction["state"], state_token):
        raise HTTPException(status_code=400, detail="Invalid login state. Please sign in again.")

    redirect_uri = f"{base_url.rstrip('/')}{callback_path}"
    if transaction["redirect_uri"] != redirect_uri:
        raise HTTPException(status_code=400, detail="Login redirect mismatch. Please sign in again.")

    session_user = authenticate_oidc_auth_code(
        code=code,
        redirect_uri=redirect_uri,
        expected_nonce=transaction["nonce"],
        code_verifier=transaction["code_verifier"],
    )
    return session_user, str(state["return_to"])


def normalize_provider_scope(scope: str) -> str:
    requested = {value for value in scope.split() if value}
    if not requested:
        return REMOTE_SYMBOL_SCOPE
    if requested != {REMOTE_SYMBOL_SCOPE}:
        raise HTTPException(status_code=400, detail="Unsupported remote-provider OAuth scope")
    return REMOTE_SYMBOL_SCOPE


def validate_authorization_request(
    *,
    client_id: str,
    redirect_uri: str,
    response_type: str,
    state: str,
    scope: str,
    code_challenge: str,
    code_challenge_method: str,
) -> None:
    parsed_redirect = urlparse(redirect_uri)
    redirect_host = (parsed_redirect.hostname or "").lower()

    if not provider_auth_enabled():
        raise HTTPException(status_code=400, detail="Provider auth is disabled")
    if client_id != provider_client_id():
        raise HTTPException(status_code=400, detail="Unknown client_id")
    if response_type != "code":
        raise HTTPException(status_code=400, detail="Unsupported response_type")
    if parsed_redirect.scheme != "http" or redirect_host not in {"127.0.0.1", "localhost", "::1"}:
        raise HTTPException(status_code=400, detail="redirect_uri must be a loopback URL")
    if not state.strip():
        raise HTTPException(status_code=400, detail="Missing state")
    normalize_provider_scope(scope)
    if not code_challenge.strip():
        raise HTTPException(status_code=400, detail="Missing code_challenge")
    if code_challenge_method != "S256":
        raise HTTPException(status_code=400, detail="Only S256 PKCE is supported")


def issue_authorization_code(
    user: ResolvedSessionUser,
    *,
    client_id: str,
    redirect_uri: str,
    scope: str,
    nonce: str,
    code_challenge: str,
) -> str:
    code = secrets.token_urlsafe(24)
    exp = _now() + 300
    grant = {
        "email": user.email,
        "name": user.name,
        "picture": user.picture,
        "role": user.role,
        "client_id": client_id,
        "redirect_uri": redirect_uri,
        "scope": normalize_provider_scope(scope),
        "nonce": nonce,
        "code_challenge": code_challenge,
    }
    _db().store_auth_code(code, grant, exp)
    return code


def exchange_authorization_code(
    *,
    code: str,
    client_id: str,
    redirect_uri: str,
    code_verifier: str,
) -> dict[str, Any]:
    grant = _db().consume_auth_code(code)
    if not grant:
        raise HTTPException(status_code=401, detail="Invalid or expired authorization code")
    if grant["client_id"] != client_id:
        raise HTTPException(status_code=401, detail="client_id mismatch")
    if grant["redirect_uri"] != redirect_uri:
        raise HTTPException(status_code=401, detail="redirect_uri mismatch")
    if _pkce_challenge(code_verifier) != grant["code_challenge"]:
        raise HTTPException(status_code=401, detail="PKCE verification failed")

    access_token = issue_token(
        token_type="access",
        email=grant["email"],
        name=grant["name"],
        picture=grant["picture"],
        role=grant["role"],
        scope=grant["scope"],
        ttl_seconds=settings.REMOTE_PROVIDER_ACCESS_TOKEN_TTL_SECONDS,
    )
    refresh_token = issue_token(
        token_type="refresh",
        email=grant["email"],
        name=grant["name"],
        picture=grant["picture"],
        role=grant["role"],
        scope=grant["scope"],
        ttl_seconds=settings.REMOTE_PROVIDER_REFRESH_TOKEN_TTL_SECONDS,
    )
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "Bearer",
        "scope": grant["scope"],
        "expires_in": settings.REMOTE_PROVIDER_ACCESS_TOKEN_TTL_SECONDS,
    }


def refresh_access_token(*, refresh_token: str, client_id: str) -> dict[str, Any]:
    payload = _decode_payload(
        refresh_token,
        expected_type="refresh",
        invalid_type_detail="Invalid refresh token",
    )
    if payload.get("client_id") != client_id:
        raise HTTPException(status_code=401, detail="client_id mismatch")

    email = str(payload["email"])
    current = access_service.get_user_by_email(email)
    role = access_service.resolve_user_role(email)
    if current is None or role is None:
        raise HTTPException(status_code=401, detail="Invalid refresh token")

    access_token = issue_token(
        token_type="access",
        email=str(current["email"]),
        name=str(current["name"]),
        picture=str(current.get("picture") or ""),
        role=role,
        scope=str(payload.get("scope") or ""),
        ttl_seconds=settings.REMOTE_PROVIDER_ACCESS_TOKEN_TTL_SECONDS,
    )
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "Bearer",
        "scope": str(payload.get("scope") or ""),
        "expires_in": settings.REMOTE_PROVIDER_ACCESS_TOKEN_TTL_SECONDS,
    }


def revoke_token(token: str) -> None:
    payload = _decode_payload(token)
    token_id = str(payload.get("jti") or "")
    exp = int(payload.get("exp", 0))
    if token_id and exp > _now():
        _db().add_revoked_token(token_id, exp)


def issue_token(
    *,
    token_type: str,
    email: str,
    name: str,
    picture: str,
    role: Role | str,
    scope: str,
    ttl_seconds: int,
) -> str:
    normalized_role = normalize_role(str(role))
    if not normalized_role:
        raise HTTPException(status_code=500, detail="Unable to resolve user role")

    now = _now()
    payload = {
        "type": token_type,
        "email": email.strip().lower(),
        "name": name,
        "picture": picture,
        "role": normalized_role,
        "scope": scope,
        "client_id": provider_client_id(),
        "jti": secrets.token_urlsafe(12),
        "iat": now,
        "exp": now + ttl_seconds,
    }
    return _encode_payload(payload)


def validate_access_token(
    token: str,
    *,
    verified_payload: dict[str, Any] | None = None,
) -> dict[str, Any]:
    return _decode_payload(
        token,
        expected_type="access",
        verified_payload=verified_payload,
        invalid_type_detail="Invalid access token",
    )


def _bootstrap_url_for(base_url: str, identity: dict[str, Any], next_url: str) -> str:
    """A one-shot URL that turns a proven identity into a browser session.

    Short-lived and single-use by construction: it expires in two minutes and its jti
    is revoked the moment it is consumed, so the URL is worthless the instant after it
    has been followed, and worthless anyway two minutes later.
    """
    token = _encode_payload(
        {
            "type": "bootstrap",
            "email": identity["email"],
            "name": identity["name"],
            "picture": identity.get("picture", ""),
            "role": identity["role"],
            "next_url": next_url,
            "jti": secrets.token_urlsafe(12),
            "exp": _now() + 120,
        }
    )
    return f"{base_url.rstrip('/')}/oauth/bootstrap?token={token}"


def build_bootstrap_nonce_url(base_url: str, access_token: str, next_url: str) -> str:
    return _bootstrap_url_for(base_url, validate_access_token(access_token), next_url)


def build_bootstrap_nonce_url_for_agent(
    base_url: str, agent_token: str, next_url: str
) -> tuple[str, str]:
    """The same handoff, for a user the KiCad agent has already signed in.

    THE security boundary of this path. The agent cannot vouch for itself: a
    compromised one would simply claim to be signed in. So the backend, which issues
    and revokes these tokens, is the only thing that decides whether one is good, and
    a revoked, expired, forged or unknown token raises here.

    The session this leads to is a NORMAL user session carrying the user's own role
    and no agent scopes: this is the user signing in, by proving their identity with a
    credential they already hold, not the agent acting on their behalf.

    Returns the URL together with the email it was minted for, so the caller can name
    the account before anyone commits to it. That email is the validated one, not a
    claim the agent made about itself.
    """
    from app.services import agent_auth_service

    payload = agent_auth_service.validate_agent_token(agent_token)
    # D-P2-32: the browser session can do everything the user's role allows, so only an
    # agent the user trusted to write may open one. A read-only agent signs in normally.
    if not {"api:write", "*"} & set(str(payload.get("scope") or "").split()):
        raise HTTPException(status_code=403, detail="A read-only agent cannot open a signed-in session")
    return _bootstrap_url_for(base_url, payload, next_url), str(payload["email"])


def consume_bootstrap_token(token: str) -> dict[str, Any]:
    payload = _decode_payload(
        token,
        expected_type="bootstrap",
        invalid_type_detail="Invalid bootstrap token",
    )
    token_id = str(payload.get("jti") or "")
    exp = int(payload.get("exp", 0))
    if not token_id or exp <= _now() or not _db().claim_revocation(token_id, exp):
        raise HTTPException(status_code=401, detail="Invalid bootstrap token")
    return payload
