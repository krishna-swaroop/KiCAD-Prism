"""The registry of job kinds, and what happens when a job ends.

Every kind is declared once, next to its handler, as a ``JobKind``
(``job_kinds.py``) in its module's ``JOB_KINDS``. ``load_builtin_job_handlers``
imports those modules and registers the declarations (``load_job_kind`` only one); the runner looks the
handler up here, and the runner, the supervisor and the worker's sweep call
``settle_job_end`` so a kind can settle its own rows from the job's end state.
"""

from __future__ import annotations

import importlib
import logging
from typing import Any

from app.services.job_kinds import JobKind
from app.services.job_runtime import JobHandler

logger = logging.getLogger(__name__)

#: The modules that declare ``JOB_KINDS``, and the kinds each declares, so a job
#: process imports only the module its job needs.
KIND_MODULES: dict[str, tuple[str, ...]] = {
    "app.services.design_compare_service": ("design_compare",),
    "app.services.design_bundle.jobs": ("design_bundle",),
    "app.services.design_render.service": ("render_view",),
    "app.services.design_checks.service": ("design_checks",),
    "app.services.release_studio_build_service": ("release_studio_build",),
    "app.services.release_studio_config_service": ("release_studio_configuration_publish",),
    "app.services.project_import_service": (
        "project_analyze",
        "project_import",
        "project_sync",
        "project_fetch",
        "project_thumbnail",
        "project_metadata",
    ),
    "app.services.project_service": ("kicad_workflow",),
    "app.services.catalog_worker_tasks": (
        "catalog_validation",
        "catalog_preview_generation",
        "project_component_import",
        "folder_library_import",
        "artifact_maintenance",
        "catalog_metadata_batch",
        "catalog_model_glb",
        "project_catalog_usage",
    ),
    "app.services.kicad_library_fetch": (
        "kicad_library_fetch",
        "kicad_library_remove",
        "kicad_library_sweep",
    ),
    "app.services.trackers.jobs": ("tracker_dispatch", "tracker_poll", "tracker_sweep"),
    "app.services.supply.jobs": ("supply_poll", "supply_tasks"),
    "app.services.supply.release_snapshot": ("supply_release_snapshot",),
    "app.sim_studio.runs": ("sim_run",),
}

TRACKER_KINDS = KIND_MODULES["app.services.trackers.jobs"]

_KINDS: dict[str, JobKind] = {}


def register_job_kind(kind: JobKind) -> None:
    existing = _KINDS.get(kind.name)
    if existing is not None and existing is not kind:
        raise RuntimeError(f"Job kind already registered: {kind.name}")
    _KINDS[kind.name] = kind


def _load_module(module_name: str) -> None:
    for kind in importlib.import_module(module_name).JOB_KINDS:
        register_job_kind(kind)


def load_builtin_job_handlers() -> None:
    for module_name in KIND_MODULES:
        _load_module(module_name)


def load_job_kind(name: str) -> None:
    """Register the kind ``name`` without importing the other kinds' modules."""

    if name in _KINDS:
        return
    for module_name, names in KIND_MODULES.items():
        if name in names:
            _load_module(module_name)
            return


def get_job_kind(name: str) -> JobKind | None:
    return _KINDS.get(name)


def get_job_handler(name: str) -> JobHandler | None:
    kind = _KINDS.get(name)
    return kind.handler if kind else None


def registered_job_kinds() -> tuple[str, ...]:
    return tuple(sorted(_KINDS))


def settle_job_end(job_id: str, service: Any) -> None:
    """Run the kind's end hook for ``job_id``; failures are logged, never raised."""

    try:
        job = service.get(job_id)
        name = str((job or {}).get("kind") or "")
        load_job_kind(name)
        kind = _KINDS.get(name)
        if job is not None and kind is not None and kind.settle is not None:
            kind.settle(job)
    except Exception:
        logger.exception("Could not settle the end of job %s", job_id)


def sweep_job_ends(service: Any) -> None:
    """Settle rows whose job ended without its process settling them."""

    load_builtin_job_handlers()
    for name, kind in sorted(_KINDS.items()):
        if kind.orphans is None:
            continue
        try:
            job_ids = list(kind.orphans())
        except Exception:
            logger.exception("Could not list unsettled %s jobs", name)
            continue
        for job_id in job_ids:
            settle_job_end(job_id, service)
