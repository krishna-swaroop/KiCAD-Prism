"""Simulation Studio: the setup API (prism-sim-studio sim-adr-0017).

The TypeSpec in prism-sim-studio (``contracts/contracts/main.tsp``) describes
these routes. Everything 404s unless ``PRISM_SIM_STUDIO_ENABLED`` is set.
Reads, validation and preflight need a viewer; drafting and editing need a
designer. Writes are guarded with ``If-Match: "simsetup:<id>:<revision>"``.
"""

from __future__ import annotations

import asyncio
from typing import Annotated, Any, Callable, TypeVar

from fastapi import APIRouter, Body, Depends, File, HTTPException, Query, Request, Response, UploadFile
from fastapi.responses import FileResponse
from pydantic import Field

from app.api._helpers import get_project_for_role_or_404
from app.core import errors, preconditions
from app.core.config import settings
from app.core.security import AuthenticatedUser, require_designer, require_viewer
from app.sim_studio.models import DraftSetupRequest, FieldRunRequest, SubmitSetupRequest, WhatIfRequest
from app.sim_studio import fact_guide, model_files, runs
from app.sim_studio.fact_edit import FactEntry
from app.sim_studio.fact_guide import GuideTopic
from app.sim_studio.model_base import Strict
from app.sim_studio.readiness import SetupReadiness, TreeUpdate
from app.sim_studio.service import cached_engine_descriptors, sim_studio
from app.sim_studio.signoff_models import RunAllResult, SignoffComparison, SignoffReport, SignoffRevision
from app.sim_studio.store import ETAG_KIND
from app.sim_studio.tree_edit import TreeChange

T = TypeVar("T")


def _require_enabled() -> None:
    if not settings.PRISM_SIM_STUDIO_ENABLED:
        raise HTTPException(status_code=404, detail="Simulation Studio is not enabled")


router = APIRouter(dependencies=[Depends(_require_enabled)])

SETUPS = "/projects/{project_id}/sim/a0/setups"
SETUP = SETUPS + "/{setup_id}"
MODEL_FILES = "/projects/{project_id}/sim/a0/model-files"


async def _run(call: Callable[[], T]) -> T:
    return await asyncio.to_thread(call)


def _expected(request: Request, setup_id: str) -> int:
    return int(preconditions.int_version(preconditions.if_match(request, ETAG_KIND, setup_id)))


def _with_etag(record: dict[str, Any], response: Response, status_code: int = 200) -> dict[str, Any]:
    response.headers["ETag"] = record["etag"]
    response.status_code = status_code
    return record


def _project_path(project: Any) -> str:
    return str(getattr(project, "project_file", None) or f"{project.name}.kicad_pro")


@router.get("/sim/a0/catalog")
def read_catalog(user: AuthenticatedUser = Depends(require_viewer)) -> dict[str, Any]:
    return sim_studio.catalog()


@router.get("/sim/a0/engines")
async def list_engines(user: AuthenticatedUser = Depends(require_viewer)) -> list[dict[str, Any]]:
    return await _run(lambda: cached_engine_descriptors(runs.engine_descriptors))


@router.get("/sim/a0/facts", response_model=list[GuideTopic], summary="Every fact a power tree can hold, with its unit and form")
def read_fact_guide(user: AuthenticatedUser = Depends(require_viewer)) -> list[GuideTopic]:
    return list(fact_guide.GUIDE)


@router.get(SETUPS)
async def list_setups(project_id: str, user: AuthenticatedUser = Depends(require_viewer)) -> list[dict[str, Any]]:
    def _load() -> list[dict[str, Any]]:
        get_project_for_role_or_404(project_id, user.role)
        return sim_studio.list(project_id)

    return await _run(_load)


@router.post(SETUPS, status_code=201)
async def draft_setup(
    project_id: str, body: DraftSetupRequest, response: Response,
    user: AuthenticatedUser = Depends(require_designer),
) -> dict[str, Any]:
    def _draft() -> dict[str, Any]:
        project = get_project_for_role_or_404(project_id, user.role)
        return sim_studio.draft(project, _project_path(project), body, user.email)

    with errors.caller_errors((ValueError, 400), (RuntimeError, 503)):
        record = await _run(_draft)
    return _with_etag(record, response, 201)


@router.get("/projects/{project_id}/sim/a0/power-tree")
async def infer_power_tree(
    project_id: str, commit: str | None = Query(default=None, pattern=r"^[0-9a-f]{40}$"),
    user: AuthenticatedUser = Depends(require_viewer),
) -> dict[str, Any]:
    """Rails, sources, converters and loads proposed from the netlist, for the setup canvas."""

    def _infer() -> dict[str, Any]:
        project = get_project_for_role_or_404(project_id, user.role)
        return sim_studio.power_tree(project, commit)

    with errors.caller_errors((ValueError, 400), (RuntimeError, 503)):
        return await _run(_infer)


@router.get(SETUP + "/layout")
async def read_layout(
    project_id: str, setup_id: str, user: AuthenticatedUser = Depends(require_viewer),
) -> dict[str, Any]:
    def _read() -> dict[str, Any]:
        get_project_for_role_or_404(project_id, user.role)
        return sim_studio.read_layout(project_id, setup_id)

    return await _run(_read)


@router.put(SETUP + "/layout")
async def write_layout(
    project_id: str, setup_id: str, layout: dict[str, Any] = Body(...),
    user: AuthenticatedUser = Depends(require_designer),
) -> dict[str, Any]:
    def _write() -> dict[str, Any]:
        get_project_for_role_or_404(project_id, user.role)
        if len(str(layout)) > 1_000_000:
            raise errors.Invalid("The layout is too large.", code="sim_layout_too_large")
        return sim_studio.write_layout(project_id, setup_id, layout)

    return await _run(_write)


@router.get(SETUP)
async def read_setup(
    project_id: str, setup_id: str, response: Response, user: AuthenticatedUser = Depends(require_viewer),
) -> dict[str, Any]:
    def _read() -> dict[str, Any]:
        get_project_for_role_or_404(project_id, user.role)
        return sim_studio.read(project_id, setup_id)

    return _with_etag(await _run(_read), response)


@router.put(SETUP)
async def replace_setup(
    project_id: str, setup_id: str, request: Request, response: Response,
    document: Any = Body(...), user: AuthenticatedUser = Depends(require_designer),
) -> dict[str, Any]:
    def _replace() -> dict[str, Any]:
        project = get_project_for_role_or_404(project_id, user.role)
        expected = _expected(request, setup_id)
        return sim_studio.replace(project, setup_id, expected, document)

    return _with_etag(await _run(_replace), response)


@router.patch(SETUP)
async def patch_setup(
    project_id: str, setup_id: str, request: Request, response: Response,
    operations: Any = Body(...), user: AuthenticatedUser = Depends(require_designer),
) -> dict[str, Any]:
    """RFC 6902 JSON Patch on the setup document (``application/json-patch+json`` or JSON)."""

    def _patch() -> dict[str, Any]:
        project = get_project_for_role_or_404(project_id, user.role)
        expected = _expected(request, setup_id)
        return sim_studio.patch(project, setup_id, expected, operations)

    return _with_etag(await _run(_patch), response)


class TreeEdits(Strict):
    changes: Annotated[list[TreeChange], Field(min_length=1, max_length=500)]


class FactEntries(Strict):
    facts: Annotated[list[FactEntry], Field(min_length=1, max_length=500)]


class WhatIfFacts(WhatIfRequest):
    facts: Annotated[list[FactEntry], Field(max_length=500)] = Field(default_factory=list)


def _expected_if_given(request: Request, setup_id: str) -> int | None:
    """These edits name what they change, so they may go without If-Match."""

    return _expected(request, setup_id) if request.headers.get("if-match") else None


@router.post(SETUP + "/elements", response_model=TreeUpdate, summary="Add, change and remove elements of the power tree")
async def edit_elements(
    project_id: str, setup_id: str, body: TreeEdits, request: Request, user: AuthenticatedUser = Depends(require_designer),
) -> TreeUpdate:
    """By part and net: Prism finds the pads. The changes apply in order, all or none."""

    def _edit() -> TreeUpdate:
        project = get_project_for_role_or_404(project_id, user.role)
        return sim_studio.edit_tree(project, setup_id, _expected_if_given(request, setup_id), body.changes)

    with errors.caller_errors((ValueError, 400), (RuntimeError, 503)):
        return await _run(_edit)


@router.post(SETUP + "/facts", response_model=TreeUpdate, summary="Enter facts of the power tree by key")
async def enter_facts(
    project_id: str, setup_id: str, body: FactEntries, request: Request, user: AuthenticatedUser = Depends(require_designer),
) -> TreeUpdate:
    """Each with where it came from; all of them or none. ``/sim/a0/facts`` says what every key takes."""

    def _enter() -> TreeUpdate:
        project = get_project_for_role_or_404(project_id, user.role)
        return sim_studio.enter_facts(project, setup_id, _expected_if_given(request, setup_id), body.facts)

    with errors.caller_errors((ValueError, 400), (RuntimeError, 503)):
        return await _run(_enter)


@router.delete(SETUP, status_code=204)
async def delete_setup(
    project_id: str, setup_id: str, request: Request, user: AuthenticatedUser = Depends(require_designer),
) -> Response:
    def _delete() -> None:
        get_project_for_role_or_404(project_id, user.role)
        expected = _expected(request, setup_id)
        sim_studio.delete(project_id, setup_id, expected)

    await _run(_delete)
    return Response(status_code=204)


async def _check(project_id: str, setup_id: str, stage: str, user: AuthenticatedUser) -> dict[str, Any]:
    def _run_check() -> dict[str, Any]:
        project = get_project_for_role_or_404(project_id, user.role)
        return sim_studio.check(project, setup_id, stage)

    with errors.caller_errors((ValueError, 400), (RuntimeError, 503)):
        return await _run(_run_check)


@router.post(SETUP + "/validate")
async def validate_setup(
    project_id: str, setup_id: str, user: AuthenticatedUser = Depends(require_viewer),
) -> dict[str, Any]:
    return await _check(project_id, setup_id, "validate", user)


@router.post(SETUP + "/preflight")
async def preflight_setup(
    project_id: str, setup_id: str, user: AuthenticatedUser = Depends(require_viewer),
) -> dict[str, Any]:
    return await _check(project_id, setup_id, "preflight", user)


@router.get(SETUP + "/readiness", response_model=SetupReadiness, summary="What the power tree can answer, and what it lacks")
async def read_readiness(
    project_id: str, setup_id: str, user: AuthenticatedUser = Depends(require_viewer),
) -> SetupReadiness:
    """Per question, rail and part: whether it can be answered, and each missing fact with the patch that enters it."""

    def _read() -> SetupReadiness:
        project = get_project_for_role_or_404(project_id, user.role)
        return sim_studio.readiness(project, setup_id)

    with errors.caller_errors((ValueError, 400), (RuntimeError, 503)):
        return await _run(_read)


@router.get(SETUP + "/signoff", response_model=SignoffReport, summary="Whether every rail and part passes every check")
async def read_signoff(
    project_id: str, setup_id: str, user: AuthenticatedUser = Depends(require_viewer),
) -> SignoffReport:
    """The verdict of each question per rail and part from the latest runs, all findings ranked, and the assumptions."""

    def _read() -> SignoffReport:
        project = get_project_for_role_or_404(project_id, user.role)
        return sim_studio.signoff.report(project, setup_id)

    with errors.caller_errors((ValueError, 400), (RuntimeError, 503)):
        return await _run(_read)


@router.get(SETUP + "/signoff/revisions", response_model=list[SignoffRevision], summary="Results the sign-off can be compared with")
async def list_signoff_revisions(
    project_id: str, setup_id: str, user: AuthenticatedUser = Depends(require_viewer),
) -> list[SignoffRevision]:
    """The project's setups and the commits they have results for, newest first."""

    def _read() -> list[SignoffRevision]:
        get_project_for_role_or_404(project_id, user.role)
        return sim_studio.signoff.revisions(project_id, setup_id)

    return await _run(_read)


@router.get(SETUP + "/signoff/compare", response_model=SignoffComparison, summary="Margins and findings against another revision")
async def compare_signoff(
    project_id: str, setup_id: str,
    base_setup: str | None = Query(default=None, description="Another setup of the same board; its latest results."),
    base_commit: str | None = Query(default=None, pattern=r"^[0-9a-f]{40}$", description="The base's results at this commit."),
    base_run: str | None = Query(default=None, description="One run as the base."),
    head_run: str | None = Query(default=None, description="One run instead of this setup's latest results."),
    user: AuthenticatedUser = Depends(require_viewer),
) -> SignoffComparison:
    """Margin changes per rail, part and question, and the findings that are new or resolved since the base."""

    def _compare() -> SignoffComparison:
        project = get_project_for_role_or_404(project_id, user.role)
        return sim_studio.signoff.compare(project, setup_id, base_setup=base_setup, base_commit=base_commit, base_run=base_run, head_run=head_run)

    with errors.caller_errors((ValueError, 400), (RuntimeError, 503)):
        return await _run(_compare)


@router.post(SETUP + "/run-all", response_model=RunAllResult, status_code=202, summary="Run every analysis that is ready and not up to date")
async def run_all_analyses(
    project_id: str, setup_id: str, request: Request, user: AuthenticatedUser = Depends(require_designer),
) -> RunAllResult:
    """Queue what has no current result (If-Match), impedance before what builds on it; what lacks a fact is skipped with its reason."""

    def _start() -> RunAllResult:
        project = get_project_for_role_or_404(project_id, user.role)
        expected = _expected(request, setup_id)
        return sim_studio.signoff.run_all(project, setup_id, expected, user.email)

    with errors.caller_errors((ValueError, 400), (RuntimeError, 503)):
        return await _run(_start)


@router.post(SETUP + "/submit", status_code=202)
async def submit_setup(
    project_id: str, setup_id: str, body: SubmitSetupRequest, request: Request,
    user: AuthenticatedUser = Depends(require_designer),
) -> dict[str, Any]:
    """Freeze the current revision (If-Match), preflight it, and queue one analysis."""

    def _submit() -> dict[str, Any]:
        project = get_project_for_role_or_404(project_id, user.role)
        expected = _expected(request, setup_id)
        return sim_studio.submit(project, setup_id, expected, body.analysis_id, user.email)

    with errors.caller_errors((ValueError, 400), (RuntimeError, 503)):
        return await _run(_submit)


@router.post(SETUP + "/pi-ac")
async def refresh_impedance(
    project_id: str, setup_id: str, request: Request, response: Response,
    user: AuthenticatedUser = Depends(require_designer),
) -> dict[str, Any]:
    """Rebuild the setup's derived analyses (impedance, decoupling, droop, thermal) from its power tree."""

    def _refresh() -> dict[str, Any]:
        project = get_project_for_role_or_404(project_id, user.role)
        expected = _expected(request, setup_id)
        return sim_studio.refresh_analyses(project, setup_id, expected)

    with errors.caller_errors((ValueError, 400), (RuntimeError, 503)):
        record = await _run(_refresh)
    return _with_etag(record, response)


@router.get(SETUP + "/pi-ac/sites")
async def read_impedance_sites(
    project_id: str, setup_id: str, user: AuthenticatedUser = Depends(require_viewer),
) -> list[dict[str, Any]]:
    """Each impedance check's decoupling sites: the part, its board value and the model the setup gives it."""

    def _sites() -> list[dict[str, Any]]:
        project = get_project_for_role_or_404(project_id, user.role)
        return sim_studio.pi_sites(project, setup_id)

    with errors.caller_errors((ValueError, 400), (RuntimeError, 503)):
        return await _run(_sites)


RUNS = "/projects/{project_id}/sim/a0/runs"
RUN = RUNS + "/{run_id}"


@router.get(RUNS)
async def list_runs(project_id: str, user: AuthenticatedUser = Depends(require_viewer)) -> list[dict[str, Any]]:
    def _load() -> list[dict[str, Any]]:
        get_project_for_role_or_404(project_id, user.role)
        return sim_studio.list_runs(project_id)

    return await _run(_load)


@router.get(RUN)
async def read_run(project_id: str, run_id: str, user: AuthenticatedUser = Depends(require_viewer)) -> dict[str, Any]:
    def _load() -> dict[str, Any]:
        get_project_for_role_or_404(project_id, user.role)
        return sim_studio.read_run(project_id, run_id)

    return await _run(_load)


@router.get(RUN + "/children")
async def list_run_children(
    project_id: str, run_id: str, user: AuthenticatedUser = Depends(require_viewer),
) -> list[dict[str, Any]]:
    """A run's field views and what-ifs, newest first."""

    def _load() -> list[dict[str, Any]]:
        get_project_for_role_or_404(project_id, user.role)
        return sim_studio.list_children(project_id, run_id)

    return await _run(_load)


@router.post(RUN + "/field", status_code=202)
async def submit_field(
    project_id: str, run_id: str, body: FieldRunRequest, user: AuthenticatedUser = Depends(require_designer),
) -> dict[str, Any]:
    """Queue the plane voltage of a pi-ac run at one frequency, 1 A into one part."""

    variant = {"field": body.model_dump(mode="json")}

    def _submit() -> dict[str, Any]:
        project = get_project_for_role_or_404(project_id, user.role)
        return sim_studio.submit_child(project, run_id, variant, user.email)

    with errors.caller_errors((ValueError, 400), (RuntimeError, 503)):
        return await _run(_submit)


@router.post(RUN + "/what-if", status_code=202)
async def submit_what_if(
    project_id: str, run_id: str, body: WhatIfFacts, user: AuthenticatedUser = Depends(require_designer),
) -> dict[str, Any]:
    """Queue a pi-ac or decoupling run's frozen setup with a JSON Patch, then facts by key, applied; the saved setup is not changed."""

    operations = [op.model_dump(mode="json", by_alias=True, exclude_none=True) for op in body.operations]
    if not operations and not body.facts:
        raise errors.Invalid("Give the facts or operations to try.", code="sim_what_if_empty")

    def _submit() -> dict[str, Any]:
        project = get_project_for_role_or_404(project_id, user.role)
        return sim_studio.submit_what_if(project, run_id, operations, body.facts, user.email)

    with errors.caller_errors((ValueError, 400), (RuntimeError, 503)):
        return await _run(_submit)


@router.get(RUN + "/setup")
async def read_run_setup(project_id: str, run_id: str, user: AuthenticatedUser = Depends(require_viewer)) -> dict[str, Any]:
    """The setup exactly as the run froze it."""

    def _load() -> dict[str, Any]:
        get_project_for_role_or_404(project_id, user.role)
        return sim_studio.run_row(project_id, run_id)["setup_document"]

    return await _run(_load)


@router.get(RUN + "/result")
async def read_result(project_id: str, run_id: str, user: AuthenticatedUser = Depends(require_viewer)) -> dict[str, Any]:
    def _load() -> dict[str, Any]:
        get_project_for_role_or_404(project_id, user.role)
        row = sim_studio.run_row(project_id, run_id)
        if not row.get("result"):
            raise errors.NotFound("The run has no result yet", code="sim_result_pending")
        return row["result"]

    return await _run(_load)


@router.get(
    RUN + "/files/{path:path}",
    response_class=FileResponse,
    summary="Download one file a run produced",
    responses={
        200: {
            "content": {"application/json": {"schema": {"description": "The result document."}}},
            "description": "The result file.",
        }
    },
)
async def read_result_file(
    project_id: str, run_id: str, path: str, user: AuthenticatedUser = Depends(require_viewer),
) -> FileResponse:
    def _resolve():
        get_project_for_role_or_404(project_id, user.role)
        row = sim_studio.run_row(project_id, run_id)
        return runs.result_file(row, path)

    media = "application/json" if path.endswith(".json") else "application/octet-stream"
    return FileResponse(await _run(_resolve), media_type=media)


@router.get(
    RUN + "/materialization",
    response_class=Response,
    summary="The bundle's analytic pack the engine solved against",
    responses={200: {"content": {"application/octet-stream": {}}, "description": "The analytic pack."}},
)
async def read_run_materialization(
    project_id: str, run_id: str, user: AuthenticatedUser = Depends(require_viewer),
) -> Response:
    """The bundle's analytic pack, so overlays index the geometry the engine solved."""

    def _load() -> bytes:
        get_project_for_role_or_404(project_id, user.role)
        row = sim_studio.run_row(project_id, run_id)
        return runs.materialization(row)

    data = await _run(_load)
    return Response(content=data, media_type="application/octet-stream",
                    headers={"Cache-Control": "private, max-age=86400, immutable"})


@router.post(MODEL_FILES, status_code=201)
async def upload_model_file(
    project_id: str, file: UploadFile = File(...), user: AuthenticatedUser = Depends(require_designer),
) -> dict[str, Any]:
    """Store a part's Touchstone or SPICE file; a setup then names it and pins the returned hash."""

    await _run(lambda: get_project_for_role_or_404(project_id, user.role))
    data = await file.read(model_files.MAX_BYTES + 1)
    with errors.caller_errors((ValueError, 400)):
        return await _run(lambda: model_files.save(project_id, file.filename or "", data))


@router.get(
    MODEL_FILES + "/{sha256}",
    response_class=FileResponse,
    summary="Download a stored model file",
    responses={200: {"content": {"text/plain": {}}, "description": "The model file."}},
)
async def read_model_file(
    project_id: str, sha256: str, user: AuthenticatedUser = Depends(require_viewer),
) -> FileResponse:
    def _resolve():
        get_project_for_role_or_404(project_id, user.role)
        return model_files.path(project_id, sha256)

    return FileResponse(await _run(_resolve), media_type="text/plain")


__all__ = ["router"]
