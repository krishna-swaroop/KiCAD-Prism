"""A finished comparison's review queue (ADR scripting-and-mcp §3.8).

The Design Comparison workspace groups parser events into the review rows a
person accepts. An agent reading the same comparison must see those same rows,
so this route serves the precomputed Rust review sidecars (``reviewSch`` /
``reviewPcb``) when published by ``prism-kicad compare --review-out``, falling
back to the server's Python port (`app/services/design_query/review_groups.py`)
for historical jobs, inline results and sidecars whose recorded
``groupsVersion`` is not the port's ``REVIEW_GROUPS_VERSION``.

Auth and job-readiness validation run strictly before any conditional ETag/304
short-circuit. Sidecar reads and fallback grouping run off the event loop via
``asyncio.to_thread``.
"""

from __future__ import annotations

import asyncio
import hashlib
import json
from pathlib import Path
from typing import Any, Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response
from pydantic import BaseModel, ValidationError

from app.api._helpers import etag_matches, get_project_for_role_or_404
from app.core.security import AuthenticatedUser, require_viewer
from app.services import design_compare_service
from app.services.design_query.index import natural_key
from app.services.design_query.review_groups import REVIEW_GROUPS_VERSION, review_groups
from app.services.job_artifact_service import job_artifacts

router = APIRouter(dependencies=[Depends(require_viewer)])

RESULT_SCHEMA = "prism.design_compare.result.a1"
V2_MANIFEST_SCHEMA = "prism.design_compare_bundle_v2"
V1_MANIFEST_SCHEMA = "prism.design_compare_bundle_v1"

#: The manifest tabs the legacy review queue reads. Other tabs are not its evidence.
REVIEW_SIDECARS = ("schematic", "pcb", "bom")
REVIEW_PRECOMPUTED_SIDECAR = {"sch": "reviewSch", "pcb": "reviewPcb"}
REVIEW_CACHE_CONTROL = "private, max-age=300"
#: A domain served while its job still runs: the finished job may group it by another route (a
#: precomputed sidecar), so it revalidates.
IN_PROGRESS_CACHE_CONTROL = "private, no-cache"
#: Only a job that is running has a published partial result worth serving (a queued job has none,
#: and a failed or cancelled one keeps answering ``comparison-not-ready``).
SERVES_PARTIAL = frozenset({"running"})


class ReviewGroupOut(BaseModel):
    id: str
    kind: str
    title: str
    summary: str
    impact: str
    section: str
    changeIds: list[str]
    #: Designators of the group's changes, read from each change's
    #: ``reference``. Net, track and rule groups name none.
    references: list[str] = []


class ComparisonReviewOut(BaseModel):
    jobId: str
    domain: Literal["sch", "pcb"]
    groups: list[ReviewGroupOut]


_DOMAIN_TABS = {"sch": "schematic", "pcb": "pcb"}


def with_references(groups: list[dict[str, Any]], result: dict[str, Any], domain: str) -> list[dict[str, Any]]:
    """Each group plus the designators its changes carry, in natural order."""

    changes = ((result.get(_DOMAIN_TABS[domain]) or {}).get("changes")) or []
    reference_of = {
        str(change.get("id")): str(change["reference"])
        for change in changes
        if isinstance(change, dict) and change.get("reference")
    }
    return [
        {
            **group,
            "references": sorted(
                {reference_of[change_id] for change_id in group.get("changeIds") or [] if change_id in reference_of},
                key=natural_key,
            ),
        }
        for group in groups
    ]


def _is_current_grouping(metadata: dict[str, Any]) -> bool:
    version = metadata.get("groupsVersion")
    return type(version) is int and version == REVIEW_GROUPS_VERSION


def _read_json(path: Path) -> Any:
    return json.loads(Path(path).read_text(encoding="utf-8"))


def _resolve_sidecar_path(job_id: str, metadata: dict[str, Any]) -> Optional[tuple[str, Path]]:
    """Verify a manifest sidecar exists in the job's artifact registry and on disk."""

    digest = str(metadata.get("digest") or "")
    if not digest:
        return None
    artifact = design_compare_service.get_job_sidecar(job_id, digest)
    if not artifact:
        return None
    path = job_artifacts.store.contains(str(artifact.get("object_path") or ""))
    if path is None or not path.is_file():
        return None
    return digest, path


def _read_sidecar(job_id: str, metadata: dict[str, Any]) -> Optional[Any]:
    """One manifest sidecar, resolved through the job's artifact registry."""

    resolved = _resolve_sidecar_path(job_id, metadata)
    if resolved is None:
        return None
    _digest, path = resolved
    try:
        return _read_json(path)
    except (OSError, ValueError):
        return None


def _assemble_comparison_result(job_id: str, result: dict[str, Any]) -> Optional[dict[str, Any]]:
    schema = result.get("schema")
    if schema == RESULT_SCHEMA:
        return result
    if schema not in (V2_MANIFEST_SCHEMA, V1_MANIFEST_SCHEMA):
        return None
    sidecars = result.get("sidecars") or {}
    assembled: dict[str, Any] = {}
    for name in REVIEW_SIDECARS:
        metadata = sidecars.get(name)
        if not metadata:
            return None
        payload = _read_sidecar(job_id, metadata)
        if payload is None:
            return None
        assembled[name] = payload
    return assembled


def load_comparison_result(job_id: str) -> Optional[dict[str, Any]]:
    """The review document for a job, inline or assembled from its manifest.

    ``None`` means the job's published result is not readable yet. The route
    answers that as ``comparison-not-ready``; it is not an unknown job.
    """

    result = design_compare_service.get_job_result(job_id)
    if not result:
        return None
    return _assemble_comparison_result(job_id, result)


def _payload_etag(job_id: str, domain: str, groups: list[dict[str, Any]]) -> str:
    encoded = json.dumps(
        {"jobId": job_id, "domain": domain, "groups": groups},
        sort_keys=True,
        separators=(",", ":"),
        ensure_ascii=False,
    ).encode("utf-8")
    return f'"{hashlib.sha256(encoded).hexdigest()}"'


def _serve_partial(
    request: Request, job_id: str, domain: str, published: dict[str, Any]
) -> tuple[Optional[ComparisonReviewOut], str, str]:
    """One domain of a comparison that is still running, from its partial result.

    The partial result (``prism.design_compare.result.a1``, published before fabrication is
    plotted) carries the tabs inline, so the review groups come from the same port that serves
    historical jobs. A domain the partial result does not mark ``ready`` is not served: that is the
    same ``comparison-not-ready`` a caller got before.
    """

    ready = ((published.get("readiness") or {}).get("domains") or {}).get(_DOMAIN_TABS[domain]) == "ready"
    if not ready or published.get("schema") != RESULT_SCHEMA or not isinstance(published.get(_DOMAIN_TABS[domain]), dict):
        raise HTTPException(status_code=409, detail="comparison-not-ready")
    groups = with_references(review_groups(published, domain), published, domain)
    etag = _payload_etag(job_id, domain, groups)
    if etag_matches(request, etag):
        return None, etag, IN_PROGRESS_CACHE_CONTROL
    return ComparisonReviewOut(jobId=job_id, domain=domain, groups=groups), etag, IN_PROGRESS_CACHE_CONTROL


@router.get(
    "/{project_id}/design-compare/{job_id}/review",
    response_model=ComparisonReviewOut,
)
async def get_comparison_review(
    project_id: str,
    job_id: str,
    request: Request,
    response: Response,
    domain: Literal["sch", "pcb"] = Query(...),
    user: AuthenticatedUser = Depends(require_viewer),
) -> ComparisonReviewOut | Response:
    """The review groups for one domain of a comparison.

    A finished comparison serves either domain. One still running serves a domain as soon as its
    semantic result is published, without waiting for the fabrication plots; a domain not yet
    published, and a failed or cancelled comparison, answer ``409 comparison-not-ready``.
    """

    def _resolve() -> tuple[Optional[ComparisonReviewOut], str, str]:
        # Auth and readiness checks strictly precede ETag / 304 short-circuiting.
        get_project_for_role_or_404(project_id, user.role)
        status = design_compare_service.get_job_status(job_id)
        if not status or status.get("project_id") != project_id:
            raise HTTPException(status_code=404, detail="Job not found")
        running = status.get("status") != "completed"
        if running and status.get("status") not in SERVES_PARTIAL:
            raise HTTPException(status_code=409, detail="comparison-not-ready")

        published = design_compare_service.get_job_result(job_id)
        if not published:
            raise HTTPException(status_code=409, detail="comparison-not-ready")

        if running:
            # The job is still plotting fabrication, but the semantic tabs were published with the
            # partial result: serve a domain whose tab is ready now, instead of waiting for the plots.
            return _serve_partial(request, job_id, domain, published)

        if published.get("schema") in (V2_MANIFEST_SCHEMA, V1_MANIFEST_SCHEMA):
            metadata = (published.get("sidecars") or {}).get(REVIEW_PRECOMPUTED_SIDECAR[domain])
            # A sidecar freezes the grouping it was computed with: serve it only
            # when that is the grouping this server runs, else fall back so
            # fixes to the Python port reach jobs compared before them.
            if isinstance(metadata, dict) and _is_current_grouping(metadata):
                resolved = _resolve_sidecar_path(job_id, metadata)
                if resolved is not None:
                    digest, path = resolved
                    try:
                        payload = _read_json(path)
                    except (OSError, ValueError):
                        payload = None
                    if isinstance(payload, list):
                        try:
                            validated = ComparisonReviewOut(
                                jobId=job_id, domain=domain, groups=payload
                            )
                        except ValidationError:
                            validated = None
                        if validated is not None:
                            etag = f'"{digest}"'
                            if etag_matches(request, etag):
                                return None, etag, REVIEW_CACHE_CONTROL
                            return validated, etag, REVIEW_CACHE_CONTROL

        result = _assemble_comparison_result(job_id, published)
        if not result:
            raise HTTPException(status_code=409, detail="comparison-not-ready")
        groups = with_references(review_groups(result, domain), result, domain)
        validated = ComparisonReviewOut(jobId=job_id, domain=domain, groups=groups)
        etag = _payload_etag(job_id, domain, groups)
        if etag_matches(request, etag):
            return None, etag, REVIEW_CACHE_CONTROL
        return validated, etag, REVIEW_CACHE_CONTROL

    model, etag, cache_control = await asyncio.to_thread(_resolve)
    headers = {"ETag": etag, "Cache-Control": cache_control}
    if model is None:
        return Response(status_code=304, headers=headers)
    response.headers.update(headers)
    return model
