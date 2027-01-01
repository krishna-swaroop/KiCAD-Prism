"""The files of an HTML report, opened through a signed address (``services/report_links.py``)."""

from __future__ import annotations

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


@router.get(report_links.PUBLIC_PATH + "/{project_id}/{token}/{path:path}", include_in_schema=False)
async def get_report_file(project_id: str, token: str, path: str, request: Request):
    access = report_links.read_token(project_id, token)
    if access is None:
        raise HTTPException(status_code=404, detail="Not found")
    if access.expired() or not access.covers(path):
        return _session_address(project_id, path, access.commit)

    def _load():
        project = get_project_for_role_or_404(project_id, access.role)
        if not access.commit:
            # Anyone who can push can commit a link; it must not lead out of the report.
            real = report_links.real_path(project.path, path)
            if real is None or not access.covers(real):
                return _session_address(project_id, path, None)
        return asset_response(project, path, access.commit, request)

    response = await run_large_read(_load)
    response.headers.update({"Referrer-Policy": "no-referrer", **report_links.cross_origin_headers(path)})
    return response
