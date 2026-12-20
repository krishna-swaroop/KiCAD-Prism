"""The caller ``/mcp`` already authenticated, handed to its in-process route calls.

``/mcp`` resolves the bearer token once. Every tool then calls a typed
``/api/v1`` route through the same application object, and that route's
``get_current_user`` used to resolve the same token again: the same signature
check, grant and revocation reads and owner/role read, once per route call.

This module is the one trusted path around that second resolution, and it is
closed on purpose:

* The caller travels in the in-process ASGI scope's ``state`` as a
  :class:`TrustedCaller`. That class is private to this module, so nothing
  decoded from a header, cookie, query or body can be one. An external request's
  scope is built by the server, never from the request, and carries no such key.
* Only :func:`trusting` mints one, and ``mcp_post`` is its only caller, after
  ``get_current_user`` accepted the request. It lives in a context variable, so
  it never outlives that request, and concurrent requests do not see each other's.
* The route call must carry the very ``Authorization`` header the caller was
  resolved from. A mismatch is ignored, so a route is never answered as someone
  other than the bearer it was sent.

Nothing else changes: ``policy.authorize``, scopes, grants, folder visibility and
the response model still run on the route, as the same ``AuthenticatedUser``.

The caller is the one ``/mcp`` resolved when the call began, so a grant revoked
while a tool that calls several routes is running is not seen until the next call.
"""

from __future__ import annotations

import contextvars
from contextlib import contextmanager
from typing import TYPE_CHECKING, Any, Iterator, MutableMapping

if TYPE_CHECKING:  # pragma: no cover - import cycle guard
    from app.core.security import AuthenticatedUser

#: The key in the ASGI scope's ``state`` that carries the trusted caller.
STATE_KEY = "prism.internal_caller"


class TrustedCaller:
    """An authenticated caller and the ``Authorization`` header it came from."""

    __slots__ = ("user", "authorization")

    def __init__(self, user: "AuthenticatedUser", authorization: str) -> None:
        self.user = user
        self.authorization = authorization


_current: contextvars.ContextVar[TrustedCaller | None] = contextvars.ContextVar(
    "prism_internal_caller", default=None
)


@contextmanager
def trusting(user: "AuthenticatedUser", authorization: str) -> Iterator[None]:
    """Within the block, in-process route calls bearing ``authorization`` are ``user``'s."""

    token = _current.set(TrustedCaller(user, authorization))
    try:
        yield
    finally:
        _current.reset(token)


def stamp(state: MutableMapping[str, Any], authorization: str) -> None:
    """Put the trusted caller in a new in-process request's ``state``, if it is for this bearer."""

    caller = _current.get()
    if caller is not None and caller.authorization == authorization:
        state[STATE_KEY] = caller


def trusted_user(scope: Any, authorization: str) -> "AuthenticatedUser | None":
    """The caller ``/mcp`` authenticated for this request, or ``None``.

    ``None`` for every external request: it has no :class:`TrustedCaller` in its
    ``state``, and the header must match the one the caller was resolved from.
    """

    state = scope.get("state") if isinstance(scope, dict) else None
    caller = state.get(STATE_KEY) if isinstance(state, dict) else None
    if not isinstance(caller, TrustedCaller) or caller.authorization != authorization:
        return None
    return caller.user


__all__ = ["STATE_KEY", "TrustedCaller", "stamp", "trusted_user", "trusting"]
