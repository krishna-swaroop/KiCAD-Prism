"""The files of an HTML report, opened through a signed address (``services/report_links.py``)."""

from __future__ import annotations

from pathlib import Path
from typing import Optional
from urllib.parse import quote, urlencode

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import RedirectResponse

from app.api._blocking import run_large_read
from app.api._helpers import get_project_for_role_or_404
from app.api.projects import asset_response
from app.services import report_links

router = APIRouter()


def _session_address(project_id: str, path: str, commit: Optional[str]) -> RedirectResponse:
    query = f"?{urlencode({'commit': commit})}" if commit else ""
    return RedirectResponse(f"/api/projects/{quote(project_id, safe='')}/asset/{quote(path)}{query}", status_code=307)


def _stays_in_report(checkout: Path, path: str, access: report_links.ReportAccess) -> bool:
    """Whether ``path`` still is a web file of the report once links are followed: anyone who can push can commit one."""
    try:
        root = checkout.resolve()
        folder = (root / access.folder).resolve()
        target = (root / path).resolve()
    except (OSError, RuntimeError):  # a link to itself
        return False
    return (
        folder == root / access.folder
        and target.is_relative_to(folder)
        and access.covers(target.relative_to(root).as_posix())
    )


@router.get(report_links.PUBLIC_PATH + "/{project_id}/{token}/{path:path}", include_in_schema=False)
async def get_report_file(project_id: str, token: str, path: str, request: Request):
    access = report_links.read_token(project_id, token)
    if access is None:
        raise HTTPException(status_code=404, detail="Not found")
    if access.expired() or not access.covers(path):
        return _session_address(project_id, path, access.commit)

    def _load():
        project = get_project_for_role_or_404(project_id, access.role)
        if not access.commit and not _stays_in_report(Path(project.path), path, access):
            return _session_address(project_id, path, None)
        return asset_response(project, path, access.commit, request)

    response = await run_large_read(_load)
    response.headers.update({"Referrer-Policy": "no-referrer", **report_links.cross_origin_headers(path)})
    return response
