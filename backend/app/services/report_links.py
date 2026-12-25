"""Signed addresses for the files of an HTML report in a project's repository.

A repository page is served into a sandbox with an origin of its own
(``repository_file_headers``), so the browser asks for the page's styles,
scripts and images without the session cookie. The page is therefore opened
under an address that carries a signature in its path: relative links keep it.

The page's own scripts can read that address and send it anywhere, so it opens
little: for an hour, the web files (``is_web_file``) in the report's folder,
for the role that opened it. Anything else goes through the session.
"""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import mimetypes
import time
from dataclasses import dataclass
from pathlib import Path, PurePosixPath
from typing import Optional
from urllib.parse import quote

from app.core.config import settings

PUBLIC_PATH = "/api/public/project-reports"
TTL_SECONDS = 3600

_WEB_TYPES = {"text/html", "text/css", "text/javascript", "application/javascript", "application/json"}
#: What a page of another origin may load only with this header. A script can read
#: what carries it, so data and images do without.
_CROSS_ORIGIN_TYPES = {"text/css", "text/javascript", "application/javascript"}


def _media_type(path: str) -> str:
    return mimetypes.guess_type(path)[0] or ""


def is_page(path: str) -> bool:
    return _media_type(path) == "text/html"


def is_web_file(path: str) -> bool:
    kind = _media_type(path)
    return kind in _WEB_TYPES or kind.startswith(("image/", "font/"))


def cross_origin_headers(path: str) -> dict[str, str]:
    kind = _media_type(path)
    return {"Access-Control-Allow-Origin": "*"} if kind in _CROSS_ORIGIN_TYPES or kind.startswith("font/") else {}


@dataclass(frozen=True, slots=True)
class ReportAccess:
    folder: str
    commit: Optional[str]
    role: str
    expires: int

    def expired(self) -> bool:
        return self.expires < time.time()

    def covers(self, path: str) -> bool:
        asked = PurePosixPath(path)
        return ".." not in asked.parts and asked.is_relative_to(self.folder) and is_web_file(path)


def _signature(project_id: str, payload: str) -> str:
    key = hmac.new(settings.SESSION_SECRET.encode(), b"prism:project-report:v1", hashlib.sha256).digest()
    return hmac.new(key, f"{project_id}\n{payload}".encode(), hashlib.sha256).hexdigest()


def real_path(checkout: str, path: str) -> Optional[str]:
    """Where ``path`` is in the checkout once links are followed; None when that is nowhere in it."""
    try:
        root = Path(checkout).resolve()
        target = (root / path).resolve()
    except (OSError, RuntimeError):  # a link to itself
        return None
    return target.relative_to(root).as_posix() if target.is_relative_to(root) else None


def report_url(project_id: str, path: str, *, commit: Optional[str], role: str) -> Optional[str]:
    """Where a browser opens the page at ``path``; None without a session secret, when no session is needed."""
    if not settings.SESSION_SECRET:
        return None
    grant = [str(PurePosixPath(path).parent), commit, role, int(time.time()) + TTL_SECONDS]
    payload = base64.urlsafe_b64encode(json.dumps(grant, separators=(",", ":")).encode()).decode().rstrip("=")
    token = f"{payload}.{_signature(project_id, payload)}"
    return f"{PUBLIC_PATH}/{quote(project_id, safe='')}/{token}/{quote(path)}"


def read_token(project_id: str, token: str) -> Optional[ReportAccess]:
    """What a signed address opens, or None when Prism did not sign it for this project."""
    payload, _, signature = token.partition(".")
    if not settings.SESSION_SECRET or not hmac.compare_digest(
        signature.encode(), _signature(project_id, payload).encode()
    ):
        return None
    folder, commit, role, expires = json.loads(base64.urlsafe_b64decode(payload + "=" * (-len(payload) % 4)))
    return ReportAccess(folder, commit, role, expires)
