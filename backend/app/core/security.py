import asyncio
from typing import Any

from fastapi import Depends, HTTPException
from starlette.requests import HTTPConnection
from pydantic import BaseModel

from app.core import internal_caller, policy, request_context
from app.core.config import settings
from app.core.roles import Role, normalize_role
from app.core.session import SESSION_COOKIE_NAME, decode_session_token
from app.services import (
    access_service,
    agent_auth_service,
    auth_service,
    mcp_auth_service,
    personal_tokens,
    provider_auth_service,
    service_client_service,
    session_store_service,
)
from app.services.postgres_database import database
from app.services.workspace_service import workspace


#: Where the resolved caller is left in the request's ASGI state. The token-activity
#: audit (``app.core.token_audit``) reads it after the response, so authentication is
#: resolved once, by the dependency that already had to do it.
AUTHENTICATED_USER_STATE = "authenticated_user"

#: The fixed address of the implicit identity used when AUTH_ENABLED is false.
GUEST_EMAIL = "guest@local"


class AuthenticatedUser(BaseModel):
    email: str
    name: str
    picture: str = ""
    role: Role
    auth_type: str = "session"
    client_id: str = ""
    token_id: str = ""
    scopes: list[str] = []
    session_id: str = ""
    user_id: str = ""
    password_change_required: bool = False


def guest_user() -> AuthenticatedUser:
    """The implicit identity used only when AUTH_ENABLED is explicitly false."""
    return AuthenticatedUser(
        email=GUEST_EMAIL,
        name="Guest User",
        picture="",
        role=normalize_role(settings.DEV_GUEST_ROLE) or "viewer",
    )


def is_guest(user: AuthenticatedUser) -> bool:
    """The implicit identity of an AUTH_ENABLED=false deployment.

    It shares ``auth_type="session"`` with real sign-ins; the absence of a
    session id together with the fixed local address is what marks it.
    """
    return user.auth_type == "session" and not user.session_id and user.email == GUEST_EMAIL


def _resolve_allowed_user_role(email: str) -> Role | None:
    role = access_service.resolve_user_role(email)
    if role is None:
        return None
    return normalize_role(role)


def _resolve_allowed_user_and_role(email: str) -> tuple[dict[str, str] | None, Role | None]:
    current, role = access_service.get_user_and_role_by_email(email)
    return current, (normalize_role(role) if role is not None else None)


PASSWORD_CHANGE_REQUIRED = "Password change required"


async def get_current_user(request: HTTPConnection) -> AuthenticatedUser:
    """The caller, refused while its account must still change a temporary password.

    Only the routes that let the caller finish that change (``/auth/me`` and
    ``/auth/password/change``) resolve it through
    :func:`get_current_user_allowing_password_change` instead.
    """
    user = await get_current_user_allowing_password_change(request)
    if user.password_change_required:
        raise HTTPException(status_code=403, detail=PASSWORD_CHANGE_REQUIRED)
    return user


async def get_current_user_allowing_password_change(request: HTTPConnection) -> AuthenticatedUser:
    """Resolve the caller from the session cookie or a bearer token.

    Every store this consults is synchronous (session rows, role rows, provider
    and service tokens, external JWKS fetches). They run on the worker thread
    pool so a slow database or identity provider stalls this request, not the
    event loop that every other request shares.
    """
    if not settings.AUTH_ENABLED:
        return _remember(request, guest_user())

    authorization = request.headers.get("authorization") or ""
    # ``/mcp`` authenticated this bearer already and is calling this route
    # in-process (``app.core.internal_caller``); an external request never is.
    trusted = internal_caller.trusted_user(getattr(request, "scope", None), authorization)
    if trusted is not None:
        return _remember(request, trusted)

    token = request.cookies.get(SESSION_COOKIE_NAME)
    payload = decode_session_token(token or "")
    if payload:
        context = request_context.current()
        project_id = _project_to_read_ahead(request) if context is not None else None
        user, row = await asyncio.to_thread(_resolve_session, payload["sid"], project_id)
        if context is not None and project_id is not None:
            context.prefetch_project(project_id, user.role, row)
        return _remember(request, user)

    scheme, _, bearer_token = authorization.partition(" ")
    if scheme.casefold() == "bearer" and bearer_token.strip():
        return _remember(request, await asyncio.to_thread(_resolve_bearer_user, bearer_token.strip()))

    raise HTTPException(status_code=401, detail="Authentication required")


def _remember(request: HTTPConnection, user: AuthenticatedUser) -> AuthenticatedUser:
    """Leave the resolved caller where the activity audit can read it afterwards."""

    scope = getattr(request, "scope", None)
    if isinstance(scope, dict):
        scope.setdefault("state", {})[AUTHENTICATED_USER_STATE] = user
    return user


def _project_to_read_ahead(request: HTTPConnection) -> str | None:
    """The project a safe request is about, whose row its session lookup can fetch too.

    A ``GET`` or ``HEAD`` under ``/projects/{project_id}`` will look that project
    up as soon as the caller is known. Reading it on the connection that just
    read the session takes one checkout where there were two.
    """

    scope = getattr(request, "scope", None)
    if not isinstance(scope, dict) or scope.get("type") != "http" or scope.get("method") not in ("GET", "HEAD"):
        return None
    project_id = (scope.get("path_params") or {}).get("project_id")
    return project_id if isinstance(project_id, str) and project_id else None


def _resolve_session(session_id: str, project_id: str | None = None) -> tuple[AuthenticatedUser, Any]:
    """The session's caller and, when asked, the workspace row they may see for ``project_id``.

    With a ``project_id`` one read checkout does both, and the visibility rule
    is the one a later ``get_project_for_role`` applies, for the role this very
    lookup resolved. The row is :data:`request_context.MISSING` otherwise.
    """

    # The cookie only proves authenticity. The session store decides whether this
    # session is still live, so logout and administrative revocation take effect
    # immediately instead of at token expiry.
    if project_id is None:
        return _session_user(session_store_service.load_session(session_id)), request_context.MISSING
    upkeep = None
    try:
        with database.read_connection() as connection:
            session, upkeep = session_store_service.read_session(connection, session_id)
            user = _session_user(session)
            row = workspace.project_for_role_on(connection, project_id, user.role)
    finally:
        session_store_service.record_upkeep(upkeep)
    return user, row


def _resolve_session_user(session_id: str) -> AuthenticatedUser:
    return _resolve_session(session_id)[0]


def _session_user(session: session_store_service.SessionRecord | None) -> AuthenticatedUser:
    if not session:
        raise HTTPException(status_code=401, detail="Session expired or revoked")

    if session.role_loaded:
        role = access_service.resolve_user_role_from_explicit(session.email, session.explicit_role)
    else:
        role = _resolve_allowed_user_role(session.email)
    if not role:
        raise HTTPException(status_code=403, detail="Access denied. No role assignment found for your account.")

    return AuthenticatedUser(
        email=session.email,
        name=session.name,
        picture=session.picture,
        role=role,
        auth_type="session",
        session_id=session.session_id,
        user_id=session.user_id,
        password_change_required=session.password_change_required,
    )


def _resolve_pat_user(row: dict) -> AuthenticatedUser:
    """Build the caller from a personal access token's row.

    The token carries scopes, not identity: the owner is re-read on every request
    so a role change (or a removed account) takes effect immediately.
    """
    current, role = _resolve_allowed_user_and_role(str(row["user_email"]))
    if current is None or role is None:
        raise HTTPException(status_code=401, detail="Invalid bearer token")
    personal_tokens.touch(row)
    return AuthenticatedUser(
        email=current["email"],
        name=current["name"],
        picture=current["picture"],
        role=role,
        auth_type="pat",
        client_id=f"pat:{row['id']}",
        token_id=str(row["id"]),
        scopes=[str(scope) for scope in (row.get("scopes") or [])],
        user_id=current["user_id"],
    )


def _resolve_bearer_user(token: str) -> AuthenticatedUser:
    # Personal access tokens are recognisably prefixed rather than signed, so they
    # are checked before the ``v1.`` envelope and never fall through to it.
    if token.startswith(personal_tokens.TOKEN_PREFIX):
        row = personal_tokens.validate(token)
        if row is None:
            raise HTTPException(status_code=401, detail="Invalid bearer token")
        return _resolve_pat_user(row)

    if token.startswith("v1."):
        # Verify the HMAC signature and expiry once, then dispatch directly on
        # the signed ``type`` claim so each token hits only its own validator.
        verified = provider_auth_service.decode_verified_payload(token)
        token_type = verified.get("type")

        if token_type == "agent":
            payload = agent_auth_service.validate_agent_token(token, verified_payload=verified)
            # Best-effort, throttled: keep the registry's "last used" column honest
            # without a DB write on every request. Never fails the request.
            agent_auth_service.touch_agent_token(payload)
            # Like MCP and provider tokens: re-read the owner and their role now,
            # so a role change or removed account takes effect at once.
            current, role = _resolve_allowed_user_and_role(str(payload["email"]))
            if current is None or role is None:
                raise HTTPException(status_code=401, detail="Invalid bearer token")
            return AuthenticatedUser(
                email=str(current["email"]),
                name=str(current["name"]),
                picture=str(current.get("picture") or ""),
                role=role,
                auth_type="agent",
                client_id=str(payload.get("client_id") or ""),
                token_id=str(payload.get("jti") or ""),
                scopes=str(payload.get("scope") or "").split(),
            )

        if token_type == "mcp":
            payload = mcp_auth_service.validate_access_token(token, verified_payload=verified)
            # MCP tokens carry scopes, not identity: re-read the owner and their
            # role now, so a role change or removed account takes effect at once.
            current, role = _resolve_allowed_user_and_role(str(payload["email"]))
            if current is None or role is None:
                raise HTTPException(status_code=401, detail="Invalid bearer token")
            return AuthenticatedUser(
                email=str(current["email"]),
                name=str(current["name"]),
                picture=str(current.get("picture") or ""),
                role=role,
                auth_type=policy.MCP_AUTH_TYPE,
                client_id=str(payload.get("client_id") or ""),
                token_id=str(payload.get("jti") or ""),
                scopes=str(payload.get("scope") or "").split(),
                user_id=str(current.get("user_id") or ""),
            )

        if token_type == "access":
            payload = provider_auth_service.validate_access_token(token, verified_payload=verified)
            scopes = str(payload.get("scope") or "").split()
            # Provider tokens carry scopes, not identity: re-read the owner and
            # their role now, so a role change or removed account takes effect at once.
            current, role = _resolve_allowed_user_and_role(str(payload["email"]))
            if current is None or role is None:
                raise HTTPException(status_code=401, detail="Invalid bearer token")
            return AuthenticatedUser(
                email=str(current["email"]),
                name=str(current["name"]),
                picture=str(current.get("picture") or ""),
                role=role,
                auth_type="kicad_provider",
                client_id=str(payload.get("client_id") or ""),
                token_id=str(payload.get("jti") or ""),
                scopes=scopes,
            )

        if token_type == "service_access":
            payload = service_client_service.validate_service_access_token(token)
            return AuthenticatedUser(**payload)

        raise HTTPException(status_code=401, detail="Invalid bearer token")

    external_payload = auth_service.validate_external_api_jwt(token)
    if external_payload:
        return AuthenticatedUser(**external_payload)

    raise HTTPException(status_code=401, detail="Invalid bearer token")


def refuse_provider_token(user: AuthenticatedUser) -> None:
    """For routes that resolve the caller themselves: KiCad remote-provider
    tokens are for the remote-symbol routes only."""
    if user.auth_type == policy.PROVIDER_AUTH_TYPE:
        raise HTTPException(status_code=403, detail=policy.RULES["read"].provider_refusal)


# Each dependency below is the policy rule of the same name; see app.core.policy.


async def require_viewer(user: AuthenticatedUser = Depends(get_current_user)) -> AuthenticatedUser:
    return policy.authorize(user, "read")


async def require_viewer_allowing_password_change(
    user: AuthenticatedUser = Depends(get_current_user_allowing_password_change),
) -> AuthenticatedUser:
    return policy.authorize(user, "read")


async def require_designer(user: AuthenticatedUser = Depends(get_current_user)) -> AuthenticatedUser:
    return policy.authorize(user, "design")


async def require_comment_writer(user: AuthenticatedUser = Depends(get_current_user)) -> AuthenticatedUser:
    """Permit project participants to comment, but refuse read-only tokens."""
    return policy.authorize(user, "comment")


async def require_admin(user: AuthenticatedUser = Depends(get_current_user)) -> AuthenticatedUser:
    return policy.authorize(user, "admin")


def _require_ops_enabled() -> None:
    # While ops is off its routes don't exist (ADR scripting-and-mcp D20).
    if not settings.PRISM_MCP_OPS_ENABLED:
        raise HTTPException(status_code=404, detail="Not Found")


async def require_ops_reader(user: AuthenticatedUser = Depends(get_current_user)) -> AuthenticatedUser:
    _require_ops_enabled()
    return policy.authorize(user, "ops_read")


async def require_ops_actor(user: AuthenticatedUser = Depends(get_current_user)) -> AuthenticatedUser:
    _require_ops_enabled()
    return policy.authorize(user, "ops_act")


async def require_project_release_actor(
    user: AuthenticatedUser = Depends(get_current_user),
) -> AuthenticatedUser:
    """Designer, QA, or Admin: approve or publish a project release.

    Starting a build still uses ``require_designer``.
    """
    return policy.authorize(user, "release")


async def require_catalog_reader(user: AuthenticatedUser = Depends(get_current_user)) -> AuthenticatedUser:
    return policy.authorize(user, "catalog_read")


async def require_supply_reader(user: AuthenticatedUser = Depends(get_current_user)) -> AuthenticatedUser:
    return policy.authorize(user, "supply_read")


async def require_supply_writer(user: AuthenticatedUser = Depends(get_current_user)) -> AuthenticatedUser:
    return policy.authorize(user, "supply_write")


async def require_supply_commenter(user: AuthenticatedUser = Depends(get_current_user)) -> AuthenticatedUser:
    """Anyone who reads supply data may leave a note, with a token that may write."""
    return policy.authorize(user, "supply_follow")


async def require_supply_tracker(user: AuthenticatedUser = Depends(get_current_user)) -> AuthenticatedUser:
    """Admin, designer and QA decide what Prism follows: a project, a part's tier, a packaging pick."""
    return policy.authorize(user, "supply_follow")


async def require_supply_approver(user: AuthenticatedUser = Depends(get_current_user)) -> AuthenticatedUser:
    return policy.authorize(user, "supply_approve")


async def require_catalog_browser(user: AuthenticatedUser = Depends(get_current_user)) -> AuthenticatedUser:
    """Read-only browsing of the component database; viewers included (D-P2-24)."""
    return policy.authorize(user, "catalog_browse")


async def require_catalog_writer(user: AuthenticatedUser = Depends(get_current_user)) -> AuthenticatedUser:
    return policy.authorize(user, "catalog_write")


async def require_catalog_admin(user: AuthenticatedUser = Depends(get_current_user)) -> AuthenticatedUser:
    """Metadata field definitions and artifact maintenance."""
    return policy.authorize(user, "catalog_admin")


async def require_remote_symbol_reader(user: AuthenticatedUser = Depends(get_current_user)) -> AuthenticatedUser:
    return policy.authorize(user, "remote_symbols")
