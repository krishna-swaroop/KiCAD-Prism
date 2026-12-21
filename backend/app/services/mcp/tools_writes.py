"""The v5.2 design, release and catalog write tools (ADR scripting-and-mcp §10).

A write tool calls the same typed ``/api/v1`` route the browser calls, under the
same policy action, with the caller's own bearer token. ``sync_project`` and
``start_release_build`` queue Prism jobs and return a handle for ``get_job``;
they change no design themselves. Catalog writes create an unreviewed record the
way the library workspace does.

Two steps are never a tool: approving or publishing a release is a person's
decision (D15), so ``request_release_approval`` hands back the Release Studio
URL instead of calling a route, and catalog QA stays with a person in Prism. A
successful result carries the page a person opens to continue the work, built by
``app.core.links``.
"""

from __future__ import annotations

from typing import Any

from app.core.config import settings
from app.core.links import project_url
from app.services.mcp import invoke
from app.services.mcp.schema import object_schema as _object
from app.services.mcp.registry import Presenter, Tool, presenter, register, write_annotations

_FULL_SHA = r"^[0-9a-fA-F]{40}$"


_PROJECT_ID = {"type": "string", "minLength": 1}
_COMMIT = {
    "type": "string",
    "pattern": _FULL_SHA,
    "description": "Full 40-character sha, from list_revisions; branches are not resolved.",
}
_CHANGE_SUMMARY = {
    "type": "string",
    "minLength": 1,
    "description": "One-line history entry.",
}

#: ``CreateManualComponentRequest`` fields a model can fill; the route's
#: defaults cover the rest. ``manufacturer_part_number`` is the route's name for
#: the part identity.
_CATALOG_FIELDS = (
    "value",
    "description",
    "datasheet",
    "manufacturer",
    "manufacturer_part_number",
    "category",
    "package_name",
    "vendor",
    "vendor_part_number",
    "mass_g",
    "rqjc_c_w",
    "rqjc_top_c_w",
    "temp_max_c",
    "temp_min_c",
    "power_dissipation_w",
    "rate",
    "sap_code",
    "change_summary",
    "extra_fields",
    "source",
)


def _base_url() -> str:
    return settings.PUBLIC_BASE_URL.strip().rstrip("/")


def _project_link(project_id: Any, *, section: str) -> str | None:
    base = _base_url()
    if not base or not isinstance(project_id, str) or not project_id:
        return None
    return project_url(base, project_id, section=section)


def _sync_args(arguments: dict[str, Any]) -> tuple[dict[str, Any], dict[str, Any]]:
    return {"project_id": arguments["project_id"]}, {}


def _release_build_args(
    arguments: dict[str, Any],
) -> tuple[dict[str, Any], dict[str, Any], dict[str, Any]]:
    body: dict[str, Any] = {"commit_sha": arguments["commit"]}
    for key in ("config_key", "variant", "board", "schematic", "bom_preset"):
        if arguments.get(key) is not None:
            body[key] = arguments[key]
    return {"project_id": arguments["project_id"]}, {}, body


def _catalog_draft_args(
    arguments: dict[str, Any],
) -> tuple[dict[str, Any], dict[str, Any], dict[str, Any]]:
    return {}, {}, {key: arguments[key] for key in _CATALOG_FIELDS if key in arguments}


def _import_drafts_args(
    arguments: dict[str, Any],
) -> tuple[dict[str, Any], dict[str, Any], dict[str, Any]]:
    return {"session_id": arguments["session_id"]}, {}, {"drafts": arguments["drafts"]}


async def _approval_handoff(
    app: Any, arguments: dict[str, Any], authorization: str, request: Any
) -> dict[str, Any]:
    """Stop before any route: approval happens at this URL, by a person (D15)."""

    url = project_url(_base_url(), str(arguments["project_id"]), section="release-studio")
    invoke.handoff(url, "Approving a release needs a person in Prism.")


register(
    Tool(
        name="sync_project",
        title="Sync a project",
        description=(
            "Queue a sync with the project's remote; returns a job id to poll with get_job."
        ),
        input_schema=_object({"project_id": _PROJECT_ID}, ("project_id",)),
        route=("post", "/api/v1/projects/{project_id}/sync"),
        args=_sync_args,
        annotations=write_annotations(idempotent=True),
        action="design",
    )
)

register(
    Tool(
        name="start_release_build",
        title="Start a release build",
        description=(
            "Queue a Release Studio candidate build for one commit; returns a job id. Never approves "
            "or publishes."
        ),
        input_schema=_object(
            {
                "project_id": _PROJECT_ID,
                "commit": _COMMIT,
                "config_key": {
                    "type": "string",
                    "description": "Default release.",
                },
                "variant": {"type": "string"},
                "board": {"type": "string"},
                "schematic": {"type": "string"},
                "bom_preset": {"type": "string"},
            },
            ("project_id", "commit"),
        ),
        route=("post", "/api/v1/projects/{project_id}/release-studio/candidates"),
        args=_release_build_args,
        annotations=write_annotations(idempotent=True),
        action="design",
    )
)

register(
    Tool(
        name="request_release_approval",
        title="Request release approval",
        description=(
            "Ask a person to approve a release: opens the Release Studio page. A tool never approves "
            "or publishes."
        ),
        input_schema=_object({"project_id": _PROJECT_ID}, ("project_id",)),
        # No route runs; the declaration only names the page the person opens.
        route=("post", "/api/v1/projects/{project_id}/release-studio/candidates"),
        args=lambda arguments: ({"project_id": arguments["project_id"]}, {}),
        execute=_approval_handoff,
        annotations=write_annotations(),
        output_schema=_object({}),
        action="design",
    )
)

register(
    Tool(
        name="create_catalog_draft",
        title="Create a catalog draft",
        description=(
            "Create an unreviewed catalog component draft (review and release stay with people). With "
            "`source`, link the assets of a released component's revision (its released_revision_id "
            "from get_catalog_component); metadata is not copied."
        ),
        input_schema=_object(
            {
                "value": {"type": "string", "minLength": 1},
                "description": {"type": "string", "minLength": 1},
                "datasheet": {"type": "string", "description": "URL."},
                "manufacturer": {"type": "string", "minLength": 1},
                "manufacturer_part_number": {"type": "string", "minLength": 1},
                "category": {"type": "string"},
                "package_name": {"type": "string"},
                "vendor": {"type": "string"},
                "vendor_part_number": {"type": "string"},
                "mass_g": {"type": "string"},
                "rqjc_c_w": {"type": "string"},
                "rqjc_top_c_w": {"type": "string"},
                "temp_max_c": {"type": "string"},
                "temp_min_c": {"type": "string"},
                "power_dissipation_w": {"type": "string"},
                "rate": {"type": "string"},
                "sap_code": {"type": "string"},
                "change_summary": _CHANGE_SUMMARY,
                "extra_fields": {
                    "type": "object",
                    "additionalProperties": {"type": "string"},
                    "description": "Custom field values by key (list_catalog_fields).",
                },
                "source": {
                    "type": "object",
                    "additionalProperties": False,
                    "properties": {
                        "component_id": {
                            "type": "string",
                            "minLength": 1,
                        },
                        "expected_revision_id": {
                            "type": "string",
                            "minLength": 1,
                            "description": "Its released_revision_id.",
                        },
                    },
                    "required": ["component_id", "expected_revision_id"],
                },
            },
            (
                "value",
                "description",
                "datasheet",
                "manufacturer",
                "manufacturer_part_number",
                "change_summary",
            ),
        ),
        route=("post", "/api/v1/catalog/components"),
        args=_catalog_draft_args,
        annotations=write_annotations(),
        action="catalog_write",
    )
)

register(
    Tool(
        name="update_import_proposal",
        title="Save import proposal drafts",
        description=(
            "Save in-progress remediation of an import session's proposals (drafts by proposal id). "
            "Accepts, rejects and releases nothing."
        ),
        input_schema=_object(
            {
                "session_id": {
                    "type": "string",
                    "minLength": 1,
                },
                "drafts": {
                    "type": "object",
                    "additionalProperties": {
                        "type": "object",
                        "additionalProperties": True,
                    },
                    "description": "By proposal id.",
                },
            },
            ("session_id", "drafts"),
        ),
        route=("put", "/api/v1/catalog/import-sessions/{session_id}/proposals/drafts"),
        args=_import_drafts_args,
        annotations=write_annotations(),
        action="catalog_write",
    )
)


def _link_to(section: str) -> Presenter:
    """A presenter adding the project page, in ``section``, a person opens next."""

    def present(arguments: dict[str, Any], result: dict[str, Any]) -> dict[str, Any]:
        structured = result.get("structuredContent")
        if result.get("isError") or not isinstance(structured, dict):
            return result
        link = _project_link(arguments.get("project_id"), section=section)
        if link:
            structured["link"] = link
        return result

    return present


presenter("sync_project")(_link_to("history"))
presenter("start_release_build")(_link_to("release-studio"))


__all__: list[str] = []
