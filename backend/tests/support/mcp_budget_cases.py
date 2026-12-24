"""The measured calls: every MCP tool, a typical and a worst case each.

Design reads (``find_in_design``, ``get_component``, ``get_net``, the batch reads,
``get_neighborhood``, ``get_bom``) run the real routes on the committed golden
boards: ``rs-usb-pd`` is the typical board and ``rs-cynthion`` (348 parts, a
256-pin FPGA, a 241-pin ground net) the worst. Every other tool's routes answer
from their OpenAPI schema (``mcp_budget.RouteFake``); the worst case fills every
field and asks for the tool's largest page. A tool that needs a route to answer a
particular way (a finished job, an approved part) says so in ``overrides``.
"""

from __future__ import annotations

import contextlib
import json
from pathlib import Path
from types import SimpleNamespace
from typing import Any, Iterator
from unittest import mock

from support import layout_answers
from support.mcp_budget import BodyFaker, Case, FakeRequest, RouteAnswer

REPO = Path(__file__).resolve().parents[3]
GOLDENS = REPO / "native" / "parity" / "goldens"
PROJECT = "board-fixture"
COMMIT = "0123456789abcdef0123456789abcdef01234567"
OTHER_COMMIT = "fedcba9876543210fedcba9876543210fedcba98"
JOB = "job-compare-0001"
COMPONENT = "cmp-resistor-0001"
REPRESENTATION = "rep-default-0001"
RUN = "run-2c4e6a8b"
SETUP = "setup-main"
SETUP_ROUTE = "/api/v1/projects/{project_id}/sim/a0/setups/{setup_id}"
WORST_FILL = 1.0
TYPICAL_FILL = 0.6


# ------------------------------------------------------------------ the boards


def _index(board: str) -> dict[str, Any]:
    return json.loads((GOLDENS / board / "semantic-index.json").read_text(encoding="utf-8"))


def _pin_counts(index: dict[str, Any], key: str) -> list[tuple[str, int]]:
    counts: dict[str, int] = {}
    for terminal in index["terminals"]:
        if terminal.get(key):
            counts[terminal[key]] = counts.get(terminal[key], 0) + 1
    return sorted(counts.items(), key=lambda item: (-item[1], item[0]))


def _board_members(board: str) -> dict[str, Any]:
    """The four bundle members the board summary reads, from the golden board."""

    from app.services.design_query import board_summary

    return {
        path: json.loads((GOLDENS / board / path.rsplit("/", 1)[1]).read_text(encoding="utf-8"))
        for path in board_summary.MEMBERS
    }


@contextlib.contextmanager
def golden_board(board: str, *, preset: dict[str, Any] | None = None) -> Iterator[None]:
    """The real design and BOM routes reading ``board``'s semantic index.

    ``preset`` is the organization BOM preset the project's BOM follows (none by default).
    """

    from app.api import project_bom as bom_api
    from app.api import project_design_query as design_api
    from app.services import semantic_index_bundle
    from app.services.design_query import index as design_index

    artifact = semantic_index_bundle.ArtifactFile(GOLDENS / board / "semantic-index.json", "e" * 64, "f" * 64)
    ready = mock.MagicMock()
    ready.ready.return_value = True
    ready.opened = SimpleNamespace(revision_key="e" * 64, generator_digest="f" * 64)
    ready.response_headers.return_value = {}
    project = SimpleNamespace(id=PROJECT, path="/repo/project")
    design_index.clear_cache()
    bom_api.clear_bom_cache()
    with contextlib.ExitStack() as stack:
        stack.callback(design_index.clear_cache)
        stack.callback(bom_api.clear_bom_cache)
        for target, name, value in (
            (design_index.semantic_index_service, "artifact_file", mock.Mock(return_value=artifact)),
            (design_api, "get_project_for_role_or_404", mock.Mock(return_value=project)),
            (bom_api, "get_project_for_role_or_404", mock.Mock(return_value=project)),
            (design_api.design_revision, "resolve", mock.Mock(return_value=COMMIT)),
            (design_api.design_board_summary, "load", mock.Mock(return_value=(_board_members(board), {}))),
            (bom_api.semantic_index_bundle, "ready", mock.Mock(return_value=ready)),
            (bom_api.semantic_index_bundle, "artifact", mock.Mock(return_value=artifact)),
            (bom_api.bom_default_preset, "for_project", mock.Mock(return_value=preset)),
        ):
            stack.enter_context(mock.patch.object(target, name, value))
        yield


def _live(board: str) -> Any:
    return lambda: golden_board(board)


def design_cases() -> list[Case]:
    typical, worst = _index("rs-usb-pd"), _index("rs-cynthion")
    typical_part = _pin_counts(typical, "reference")[1][0]  # the regulator after the connector
    typical_net = _pin_counts(typical, "netName")[1][0]
    worst_part, worst_net = _pin_counts(worst, "reference")[0][0], _pin_counts(worst, "netName")[0][0]
    base = {"project_id": PROJECT, "revision": COMMIT}
    spread = [component["reference"] for component in worst["components"]]
    big_refs = [worst_part] + [ref for ref in spread if ref != worst_part][:99]
    big_nets = [worst_net] + [net["name"] for net in worst["nets"] if net["name"] != worst_net][:99]
    return [
        Case("find_in_design", "typical", {**base, "query": "C1"}, live=_live("rs-usb-pd")),
        Case("find_in_design", "worst", {**base, "query": "R", "limit": 200}, live=_live("rs-cynthion")),
        Case("get_component", "typical", {**base, "reference": typical_part}, live=_live("rs-usb-pd")),
        Case("get_component", "worst", {**base, "reference": worst_part}, live=_live("rs-cynthion")),
        Case("get_net", "typical", {**base, "net": typical_net}, live=_live("rs-usb-pd")),
        Case("get_net", "worst", {**base, "net": worst_net}, live=_live("rs-cynthion")),
        Case("get_net", "through", {**base, "net": "AUX_VBUS_IN", "follow_passives": True}, live=_live("rs-cynthion")),
        Case("list_pins", "typical", {**base, "floating_only": True, "pin_type": "input,power_in"}, live=_live("rs-cynthion")),
        Case("list_pins", "worst", {**base, "limit": 500}, live=_live("rs-cynthion")),
        Case("get_board_summary", "typical", {**base}, live=_live("rs-usb-pd")),
        Case("get_board_summary", "worst", {**base, "top_nets": 200}, live=_live("rs-cynthion")),
        Case("get_components", "typical", {**base, "references": [typical["components"][i]["reference"] for i in range(8)]}, live=_live("rs-usb-pd")),
        Case("get_components", "worst", {**base, "references": big_refs}, live=_live("rs-cynthion")),
        Case("get_nets", "typical", {**base, "nets": [typical["nets"][i]["name"] for i in range(8)]}, live=_live("rs-usb-pd")),
        Case("get_nets", "worst", {**base, "nets": big_nets}, live=_live("rs-cynthion")),
        Case("get_neighborhood", "typical", {**base, "reference": typical_part}, live=_live("rs-usb-pd")),
        Case("get_neighborhood", "worst", {**base, "reference": worst_part, "depth": 2}, live=_live("rs-cynthion")),
        Case("get_bom", "typical", {**base}, live=_live("rs-usb-pd")),
        Case("get_bom", "worst", {**base, "limit": 1000}, live=_live("rs-cynthion")),
    ]


#: The recorded answer behind each case of a layout tool; the rest of them are in ``test_mcp_layout``.
LAYOUT = {
    "layout_digest": ("digest", "digest-large"),
    "measure_layout": ("near", "near-large"),
    "trace_route": ("trace", "trace-large"),
    "inspect_planes": ("plane", "plane-large"),
    "render_copper": ("picture-connected", "picture-large"),
}


def layout_cases() -> list[Case]:
    return [
        Case(tool, label, {"project_id": PROJECT, "revision": COMMIT, **layout_answers.CASES[name][2]}, live=layout_answers.live(name))
        for tool, names in LAYOUT.items()
        for label, name in zip(("typical", "worst"), names)
    ]


# ----------------------------------------------------------- route overrides


def _body(request: FakeRequest, method: str | None = None, template: str | None = None) -> Any:
    return request.fake.generated(method or request.method, template or request.template)


def _component_with_representations(*ids: str) -> Any:
    """The catalog component the representation tools read first, holding those representations."""

    def answer(faker: BodyFaker, request: FakeRequest) -> Any:
        component = _body(request)
        component["current_revision_id"] = "rev-0007"
        component["representations"] = [
            {
                "id": rid,
                "symbol": {"id": f"sym-{index}"},
                "footprint": {"id": f"fp-{index}"},
                "is_default": index == 0,
                "label": f"Variant {index}",
            }
            for index, rid in enumerate(ids)
        ]
        return component

    return answer


def _remove_representation(faker: BodyFaker, request: FakeRequest) -> Any:
    component = _body(request)
    component["representations"] = []
    return component


def _approved_parts(count: int) -> Any:
    def answer(faker: BodyFaker, request: FakeRequest) -> Any:
        body = _body(request)
        body["parts"] = [
            {**(body["parts"][0] if body["parts"] else {}), "part_id": f"part-{index}", "role": "main" if index == 0 else "alternate",
             "approval": "approved", "manufacturer": f"Maker {index}", "mpn": f"MPN-{index:04d}"}
            for index in range(count)
        ]
        return body

    return answer


def _setup_document(loads: int) -> dict[str, Any]:
    rails = [{"id": f"rail{index}", "net": f"+{index + 1}V{index}", "voltage_v": 0.8 + index * 0.5} for index in range(max(2, loads // 3))]
    comps = {
        f"C{number}": {
            "source": "catalog",
            "model": {
                "ac": {"capacitance_f": 1e-7, "esr_ohm": 0.012, "esl_h": 5e-10},
                "derating": {"dc_bias_v": rails[number % len(rails)]["voltage_v"]},
            },
        }
        for number in range(1, 3 * loads)
    }
    return {
        "rails": rails,
        "sources": [{"id": f"src{index}", "rail": rail["id"], "component": f"U{index + 1}"} for index, rail in enumerate(rails)],
        "loads": [
            {"id": f"load{index}", "rail": rails[index % len(rails)]["id"], "component": f"U{index + 10}", "current_a": 0.25 + index * 0.1}
            for index in range(loads)
        ],
        "converters": [{"id": "conv0", "component": "U1", "input_rail": rails[0]["id"], "output_source": "src1"}],
        "components": comps,
        "targets": [{"load": f"load{index}", "z_ohm": [[1e3, 0.05], [1e8, 0.4]]} for index in range(loads)],
        "analyses": [
            {"id": f"pi-ac-{rail['id']}", "kind": "pi-ac", "rails": [rail["id"]], "settings": {"fstart": 1e3, "fstop": 1e9}}
            for rail in rails
        ],
    }


def _pi_setup(loads: int) -> Any:
    return lambda faker, request: {"setup_id": SETUP, "revision": 7, "setup": _setup_document(loads)}


def _pi_summary(loads: int, parts: int) -> Any:
    def answer(faker: BodyFaker, request: FakeRequest) -> Any:
        return {
            "summary": {
                "kind": "pi-ac",
                "band": [1e3, 1e9],
                "validity_limit_hz": 5e8,
                "extraction": {"reused": True, "ports": 24},
                "loads": [
                    {"id": f"load{index}", "worst_margin_db": 6.5 - index * 2.1, "at_hz": 3.2e6 + index, "verdict": "pass" if index % 3 else "fail"}
                    for index in range(loads)
                ],
                "parts": [
                    {
                        "part": f"C{number}",
                        "derates": bool(number % 2),
                        "if_removed": [{"load": f"load{index}", "worst_margin_db": 2.0 - number * 0.1 - index} for index in range(loads)],
                    }
                    for number in range(parts)
                ],
                "modes": [{"hz": 1.4e7 + index * 1e6, "q": 12.5, "plane": "L2"} for index in range(6)],
                "couplings": [{"a": f"load{index}", "b": f"load{index + 1}", "db": -24.5} for index in range(max(0, loads - 1))],
                "findings": [
                    {
                        "load": f"load{index % loads}",
                        "severity": ("fail", "warn", "info")[index % 3],
                        "kind": "anti-resonance",
                        "hz": 2.2e6 + index * 1e5,
                        "margin_db": -3.2 + index,
                        "parts": [f"C{index + 1}", f"C{index + 2}"],
                        "message": "Anti-resonance between C%d and C%d exceeds the target." % (index + 1, index + 2),
                    }
                    for index in range(loads * 3)
                ],
            }
        }

    return answer


def _import_chain(count: int, *, imported: int = 0) -> dict[tuple[str, str], Any]:
    """An analysis of ``count`` projects, the first ``imported`` already registered, then an import of the rest."""

    projects = [
        {"project_key": f"hw/board{index}::board{index}.kicad_pro", "relative_path": f"hw/board{index}"}
        for index in range(count)
    ]
    registered = [project["project_key"] for project in projects[:imported]]

    def job(faker: BodyFaker, request: FakeRequest) -> Any:
        job_id = request.params["job_id"]
        if job_id == "job-analyze":
            result = {"repo_name": "org/hardware", "ref": "main", "import_type": "monorepo",
                      "projects": projects, "imported_paths": registered}
            return {"job_id": job_id, "status": "completed", "result_metadata": {"result": result}}
        ids = [f"proj-{index:03d}" for index in range(count - imported)]
        return {"job_id": job_id, "status": "completed", "result_metadata": {"project_ids": ids}}

    return {
        ("POST", "/api/v1/projects/analyze"): lambda faker, request: {"job_id": "job-analyze"},
        ("POST", "/api/v1/projects/import"): lambda faker, request: {"job_id": "job-import"},
        ("GET", "/api/v1/jobs/{job_id}"): job,
    }


def _pi_check_chain(loads: int) -> dict[tuple[str, str], Any]:
    document = _setup_document(loads)
    return {
        ("GET", SETUP_ROUTE): lambda faker, request: {"setup_id": SETUP, "revision": 7, "setup": document},
        ("POST", SETUP_ROUTE + "/pi-ac"): lambda faker, request: {"setup_id": SETUP, "revision": 8, "setup": document},
        ("POST", SETUP_ROUTE + "/submit"): lambda faker, request: {"run_id": f"run-{request.body.get('analysis_id', 'x')}", "status": "queued"},
    }


def _pi_listing(setups: int, runs: int) -> dict[tuple[str, str], Any]:
    """A project's setups and its newest runs, spread over them."""

    def listed_setups(faker: BodyFaker, request: FakeRequest) -> Any:
        return [
            {
                "setup_id": f"setup-{index:02d}-9f2c1a7b", "name": f"Core rails impedance {index}", "kind": "pi-ac",
                "revision": 3 + index, "etag": '"x"', "updated_at": "2026-12-01T10:00:00+00:00",
                "source": {"project_path": "board.kicad_pro", "commit": COMMIT},
            }
            for index in range(setups)
        ]

    def listed_runs(faker: BodyFaker, request: FakeRequest) -> Any:
        return [
            {
                "run_id": f"run-{index:02d}-2c4e6a8b", "job_id": f"job-{index}", "setup_id": f"setup-{index % setups:02d}-9f2c1a7b",
                "setup_revision": 3, "setup_sha256": "0" * 64, "analysis_id": "pi-ac-rail0", "commit": COMMIT,
                "status": "failed" if index % 7 == 0 else "succeeded", "created_at": "2026-12-01T10:00:00+00:00",
                **({"message": "The mesher ran out of memory on plane L2."} if index % 7 == 0 else {}),
            }
            for index in range(runs)
        ]

    return {
        ("GET", "/api/v1/projects/{project_id}/sim/a0/setups"): listed_setups,
        ("GET", "/api/v1/projects/{project_id}/sim/a0/runs"): listed_runs,
    }


# ---------------------------------------------------------------- the table


def _pair(
    tool: str,
    arguments: dict[str, Any],
    worst: dict[str, Any] | None = None,
    *,
    sizes: dict[str, int] | None = None,
    worst_sizes: dict[str, int] | None = None,
    overrides: dict[tuple[str, str], Any] | None = None,
    list_size: int = 3,
    worst_list_size: int = 10,
    handoff: bool = False,
) -> list[Case]:
    return [
        Case(tool, "typical", arguments, fill=TYPICAL_FILL, list_size=list_size, sizes=sizes or {}, overrides=overrides or {}, handoff=handoff),
        Case(
            tool, "worst", {**arguments, **(worst or {})}, fill=WORST_FILL, list_size=worst_list_size,
            sizes=worst_sizes if worst_sizes is not None else sizes or {}, overrides=overrides or {}, handoff=handoff,
        ),
    ]


def _write_args(**extra: Any) -> dict[str, Any]:
    return {"component_id": COMPONENT, "revision_id": "rev-0007", **extra}


def other_cases() -> list[Case]:
    project = {"project_id": PROJECT}
    review_groups = {"groups": 40, "references": 4, "changeIds": 3}
    cases: list[Case] = []
    add = cases.extend
    add(_pair("render_view", {**project, "view": "pcb", "revision": COMMIT, "highlight": {"components": ["U1", "C3"], "nets": ["GND"]}}))
    add(_pair("search_projects", {"query": "board"}, {"limit": 500}, sizes={"results": 20}, worst_sizes={"results": 150}))
    add(_pair("get_project", project))
    add(_pair("list_revisions", project, {"limit": 200}, sizes={"commits": 30}, worst_sizes={"commits": 200}))
    add(_pair("get_comparison_review", {**project, "job_id": JOB, "domain": "pcb"}, sizes=review_groups, worst_sizes={**review_groups, "groups": 200}))
    add(_pair("get_job", {"job_id": JOB}))
    add(_pair("list_comments", project, {"limit": 100}, sizes={"comments": 10, "replies": 2}, worst_sizes={"comments": 100, "replies": 3}))
    add(_pair("search_catalog", {"query": "resistor"}, {"limit": 50}, sizes={"items": 5, "assets": 3, "previews": 2}, worst_sizes={"items": 50, "assets": 4, "previews": 3}))
    add(_pair("get_catalog_component", {"component_id": COMPONENT}, sizes={"assets": 3, "previews": 2, "representations": 1}, worst_sizes={"assets": 6, "previews": 6, "representations": 4}))
    add(_pair("get_release_status", project, sizes={"candidates": 3, "builds": 2}, worst_sizes={"candidates": 10, "builds": 4}))
    add(_pair("compare_revisions", {**project, "base": COMMIT, "head": OTHER_COMMIT}))
    checks = {"violations": 10, "byRule": 6, "references": 2, "nets": 2, "items": 3, "kinds": 2}
    add(_pair("run_design_checks", project, sizes=checks, worst_sizes={**checks, "byRule": 40, "references": 12, "nets": 12}))
    add(_pair("get_design_checks", project, {"limit": 500}, sizes={**checks, "violations": 25}, worst_sizes={**checks, "violations": 500, "byRule": 40, "references": 12, "nets": 12, "items": 6}))
    add(_pair("get_3d_model_diagnostics", project, {"limit": 1000}, sizes={"entries": 30}, worst_sizes={"entries": 1000}))
    add(_pair("get_changes", {**project, "job_id": JOB, "domain": "pcb"}, {"limit": 200}, sizes=review_groups, worst_sizes={**review_groups, "groups": 200}))
    add(_pair("list_catalog_fields", {}, sizes={"items": 24, "enum_values": 3}, worst_sizes={"items": 60, "enum_values": 12}))
    add(_pair("search_catalog_assets", {"query": "LQFP"}, {"limit": 100}, sizes={"items": 20}, worst_sizes={"items": 100}))
    add(_pair("check_catalog_asset", {"asset_type": "symbol", "content": "(kicad_symbol_lib)"}, sizes={"findings": 3, "previews": 1, "names": 2}, worst_sizes={"findings": 40, "previews": 4, "names": 20}))
    add(_pair("get_project_supply", project, {"build_quantity": 100}, sizes={"parts": 40, "variants": 2, "attention": 10}, worst_sizes={"parts": 300, "variants": 4, "attention": 50}))
    supply_parts = {("GET", "/api/v1/supply/components/{component_id}/parts"): _approved_parts(3)}
    big_parts = {("GET", "/api/v1/supply/components/{component_id}/parts"): _approved_parts(15)}
    for tool in ("get_component_supply", "find_part_alternatives", "refresh_component_supply"):
        cases += [
            Case(tool, "typical", {"component_id": COMPONENT}, fill=TYPICAL_FILL, list_size=3, overrides=supply_parts),
            Case(tool, "worst", {"component_id": COMPONENT}, fill=WORST_FILL, list_size=10, overrides=big_parts),
        ]
    for label, loads, parts, fill in (("typical", 4, 8, TYPICAL_FILL), ("worst", 12, 15, WORST_FILL)):
        cases += [
            Case("pi_power_tree", label, {**project, "setup_id": SETUP}, fill=fill, overrides={("GET", SETUP_ROUTE): _pi_setup(loads)}),
            Case("pi_results", label, {**project, "run_id": RUN}, fill=fill,
                 overrides={("GET", "/api/v1/projects/{project_id}/sim/a0/runs/{run_id}/result"): _pi_summary(loads, parts)}),
            Case("pi_findings", label, {**project, "run_id": RUN}, fill=fill,
                 overrides={("GET", "/api/v1/projects/{project_id}/sim/a0/runs/{run_id}/result"): _pi_summary(loads, parts)}),
            Case("pi_run", label, {**project, "setup_id": SETUP}, fill=fill, overrides=_pi_check_chain(loads)),
            Case("pi_update_power_tree", label, {**project, "setup_id": SETUP, "revision": 7, "operations": [{"op": "replace", "path": "/components/main:C12/model/ac/capacitance_f", "value": 2.2e-6}]},
                 fill=fill, overrides={("PATCH", SETUP_ROUTE): lambda faker, request: {"setup_id": SETUP, "revision": 8}}),
            Case("pi_what_if", label, {**project, "run_id": RUN, "operations": [{"op": "remove", "path": "/components/main:C12"}]}, fill=fill,
                 overrides={("POST", "/api/v1/projects/{project_id}/sim/a0/runs/{run_id}/what-if"): lambda faker, request: {"run_id": "run-9d8c7b6a", "parent_run_id": RUN, "status": "queued", "setup": {"ignored": "x"}}}),
        ]
    for label, setups, runs in (("typical", 3, 8), ("worst", 20, 50)):
        overrides = _pi_listing(setups, runs)
        cases += [
            Case("pi_list_setups", label, dict(project), overrides=overrides),
            Case("pi_list_runs", label, {**project, **({"limit": 50} if label == "worst" else {})}, overrides=overrides),
        ]
    cases += [
        Case("import_repository", "typical", {"url": "https://git.example.test/org/hardware.git"}, overrides=_import_chain(4, imported=1)),
        Case("import_repository", "worst", {"url": "https://git.example.test/org/hardware.git"}, fill=WORST_FILL, overrides=_import_chain(120, imported=20)),
    ]
    cases += _system_cases()
    add(_pair("sync_project", project))
    add(_pair("start_release_build", {**project, "commit": COMMIT}, sizes={"payload": 1}))
    add(_pair("request_release_approval", project, handoff=True))
    add(_pair("create_catalog_draft", {
        "value": "10k", "description": "Thick film resistor 0603", "datasheet": "https://example.test/ds.pdf",
        "manufacturer": "Yageo", "manufacturer_part_number": "RC0603FR-0710KL", "change_summary": "Create draft",
    }, sizes={"assets": 2, "previews": 1}, worst_sizes={"assets": 6, "previews": 6}))
    add(_pair("update_import_proposal", {"session_id": "imp-5c2e", "drafts": {"0": {"name": "R1"}}}))
    add(_pair("add_comment", {**project, "content": "Check the courtyard clearance around U1.", "component": "U1"}, sizes={"replies": 1}, worst_sizes={"replies": 5}))
    add(_pair("reply_to_comment", {**project, "comment_id": "c-44a1", "content": "Fixed in the next commit."}, sizes={"replies": 2}, worst_sizes={"replies": 8}))
    add(_pair("resolve_comment", {**project, "comment_id": "c-44a1"}, handoff=True))
    add(_pair("update_catalog_component", _write_args(change_summary="Correct the value", value="4k7"), sizes={"assets": 3, "previews": 2}, worst_sizes={"assets": 6, "previews": 6}))
    add(_pair("create_asset_upload", {"file_name": "part.kicad_sym"}))
    add(_pair("attach_catalog_asset", _write_args(asset_type="symbol", content="(kicad_symbol_lib)"), sizes={"assets": 3, "previews": 2}, worst_sizes={"assets": 6, "previews": 6}))
    add(_pair("reuse_catalog_asset", _write_args(asset_type="footprint", asset_id="ast-91f2"), sizes={"assets": 3, "previews": 2}, worst_sizes={"assets": 6, "previews": 6}))
    add(_pair("validate_catalog_component", {"component_id": COMPONENT}, sizes={"runs": 2, "findings": 3, "assets": 2}, worst_sizes={"runs": 6, "findings": 25, "assets": 6}))
    add(_pair("update_catalog_representation", _write_args(representation_id=REPRESENTATION, label="Default"), sizes={"assets": 3, "previews": 2}, worst_sizes={"assets": 6, "previews": 6}))
    add(_pair(
        "remove_catalog_representation",
        _write_args(representation_id=REPRESENTATION),
        sizes={"assets": 3, "previews": 2}, worst_sizes={"assets": 6, "previews": 6},
        overrides={
            ("GET", "/api/v1/catalog/components/{component_id}"): _component_with_representations(REPRESENTATION),
            ("DELETE", "/api/v1/catalog/components/{component_id}/representations/{representation_id}"): _remove_representation,
        },
    ))
    add(_pair("move_catalog_component", _write_args(stage="qa_review", note="Ready for review"), sizes={"assets": 3, "previews": 2}, worst_sizes={"assets": 6, "previews": 6}))
    add(_pair("request_catalog_approval", {"component_id": COMPONENT}, handoff=True))
    add(_pair("watch_component", {"component_id": COMPONENT, "packaging": "cut_tape"}))
    add(_pair("get_job_timeline", {"job_id": JOB, "log_lines": 50}, {"log_lines": 200}, sizes={"claims": 3, "stages": 5, "log_tail": 50, "locks": 2, "slots": 2}, worst_sizes={"claims": 6, "stages": 10, "log_tail": 200, "locks": 4, "slots": 4}))
    add(_pair("get_bundle_build_profile", project, sizes={"invocations": 12, "stages": 8}, worst_sizes={"invocations": 60, "stages": 12}))
    add(_pair("get_pool_and_workers", {}, sizes={"workers": 4, "resources": 4, "queue": 8}, worst_sizes={"workers": 20, "resources": 8, "queue": 40}))
    add(_pair("get_cache_stats", {}, sizes={"caches": 12}, worst_sizes={"caches": 30}))
    add(_pair("get_event_and_webhook_health", {}, sizes={"events_last_hour": 8, "webhooks": 3}, worst_sizes={"events_last_hour": 25, "webhooks": 12}))
    add(_pair("capture_profile", {"target": "api", "seconds": 5}, sizes={"stacks": 40}, worst_sizes={"stacks": 200}))
    add(_pair("get_route_latency", {}, {"limit": 100}, sizes={"routes": 15}, worst_sizes={"routes": 100}))
    add(_pair("list_recent_requests", {}, {"limit": 200}, list_size=20, worst_list_size=200))
    add(_pair("trace_request", {"request_id": "req-7d1a"}, sizes={"requests": 3, "jobs": 2, "events": 6}, worst_sizes={"requests": 12, "jobs": 6, "events": 40}))
    add(_pair("get_slow_queries", {}, {"limit": 50}, sizes={"queries": 10}, worst_sizes={"queries": 50}))
    add(_pair("cancel_job", {"job_id": JOB}))
    add(_pair("requeue_job", {"job_id": JOB}))
    add(_pair("rebuild_bundle", project))
    add(_pair("set_debug_logging", {"minutes": 10, "loggers": ["app.services"]}))
    return cases


def _system_file_tools(system_id: str, boards: int) -> list[tuple]:
    """The tools for what an op takes, and for the files that go in and out of a system of ``boards`` boards."""
    from app.systems import harness_outputs, ops_reference

    base, one, here = "/api/v1/systems", "/api/v1/systems/{system_id}", {"system_id": system_id}
    place = {"translationMm": [123.45, -98.76, 11.6], "rotation": [0.0, 0.7071, 0.0, 0.7071]}
    link = {"tool": "solidcraft", "design": "Chassis", "live": True, "seenAt": "2026-12-04T00:00:00Z", "linkedBy": "a"}
    key = "0" * 64
    model = {"key": key, "name": "bracket.step", "kind": "step", "up": "z", "boundsMm": {"minMm": [0, 0, 0], "maxMm": [1, 2, 3]}, "url": "u"}
    wires = [{c: f"{c[:6]} {n}" for c in harness_outputs.WIRE_COLUMNS} for n in range(boards * 8)]
    about = {"system": "Avionics", "harness": "Fan", "revision": 3, "date": "2026-12-04", "hidden_boards": ""}
    table = harness_outputs.csv_text(harness_outputs.WIRE_COLUMNS, wires, about).encode("utf-8-sig")
    bundles = [{"bundle": f"b{n}", "state": "changed", "lengthMm": 123.4, "odMm": 4.5, "path": [[0, 0, n]] * 40, "reason": None} for n in range(boards)]
    placements = [{"path": f"CHASSIS/DECK/BOX[{n}]", "name": "BOX", "parent": 0, **place, "anchor": place, "children": 0, "shape": True}
                  for n in range(boards * 6)]
    taken = [{"id": f"u{n}", "state": "moved", "path": f"CHASSIS/DECK/BOX[{n}]", "at": place, "pose": place, "candidates": []} for n in range(boards)]
    whole = ops_reference.read()
    return [
        ("describe_system_ops", {}, ("GET", base + "/ops"), whole),
        ("describe_system_ops", {"op": ["add-harness-items"]}, ("GET", base + "/ops"), ops_reference.read(["add-harness-items"])),
        ("list_system_placements", {"project": "prj_1"}, ("GET", base + "/placements"), {"items": [
            {"systemId": system_id, "system": "Avionics", "at": f"pkg/u{n}", "path": ["Package", f"BOARD{n}"], "commit": "5ad024e" * 5} for n in range(boards)]}),
        ("get_system_output", {**here, "harness": "h1", "file": "wires.csv"}, ("GET", one + "/harnesses/{harness_id}/{output}"), RouteAnswer(raw=table)),
        ("get_system_output", {**here, "harness": "h1", "file": "drawing.pdf"}, ("GET", one + "/harnesses/{harness_id}/{output}"), RouteAnswer(raw=b"%PDF-1.7")),
        ("get_system_cad", here, ("GET", one + "/cad"), {"link": link, "caughtUp": None, "harnesses": {"h1": "k"}, "items": [
            {"id": f"u{n}", "name": f"BOARD{n}", **place, "model": None} for n in range(boards)]}),
        ("get_system_cad", {**here, "harness": "h1", "bundle": "b0"}, ("GET", one + "/harnesses/{harness_id}/cad"),
         {"link": link, "bundles": bundles, "unmatched": [], "shape": None}),
        ("get_system_assembly", {**here, "key": key}, ("GET", one + "/assemblies/{key}"),
         {"key": key, "name": "Chassis.step", "placements": placements, "parts": taken, "added": ["CHASSIS/DECK/FAN"]}),
        ("create_system_upload", {**here, "file_name": "bracket.step"}, ("POST", one + "/uploads"),
         {"uploadId": "upl_" + "0" * 32, "uploadPath": "/api/v1/systems/uploads/upl_" + "0" * 32 + "?exp=1&sig=" + "0" * 64,
          "uploadUrl": None, "expiresAt": 1, "maxBytes": 1}),
        ("add_system_file", {**here, "upload_id": "upl_" + "0" * 32, "as": "model"}, ("POST", one + "/uploads/{upload_id}/model"), model),
        ("add_assembly_models", {**here, "key": key, "paths": ["CHASSIS/DECK/BOX"]}, ("POST", one + "/assemblies/{key}/models"),
         {"items": [{"path": f"CHASSIS/DECK/BOX[{n}]", "model": model, "reason": None} for n in range(min(boards, 50))]}),
    ]


def _system_cases() -> list[Case]:
    """Every System Builder tool on a small system and on a large one (30 boards, 60 connections)."""

    system_id, etag = "sys_0123456789abcdef", '"system:sys_0123456789abcdef:42"'
    base, one = "/api/v1/systems", "/api/v1/systems/{system_id}"
    cases: list[Case] = []
    for label, boards in (("typical", 4), ("worst", 30)):
        def pin(n: int) -> dict[str, Any]:
            return {"number": str(n), "name": f"CAN{n}_P", "type": "passive", "net": f"/Interfaces/CAN{n}_P"}

        occurrences = [{"id": f"u{i}", "name": f"BOARD{i}", "kind": "board",
                        "source": {"projectId": f"prj_{i:012x}", "commit": COMMIT, "follow": True}} for i in range(boards)]
        ends = [({"occ": f"u{i}", "conn": f"J{j}"}, {"occ": f"u{(i + 1) % boards}", "conn": f"J{j + 2}"})
                for i in range(boards) for j in (1, 2)]
        connections = [{"id": f"c{n}", "kind": "mate", "a": a, "b": b} for n, (a, b) in enumerate(ends)]
        findings = [{"key": f"mate.unpaired-pins:c{n}", "code": "mate.unpaired-pins", "severity": "warning",
                     "message": f"BOARD{n} J1 to BOARD{n + 1} J3: 4 pins have no partner", "items": [f"c{n}"],
                     "action": None, "accepted": None} for n in range(boards)]
        summary = {"etag": etag, "id": system_id, "name": "Avionics", "folderId": None, "unexportedChanges": True,
                   "latestRevision": {"number": 3, "label": "CDR", "exportedAt": "2026-12-22T00:00:00+00:00"},
                   "createdBy": "a", "createdAt": "t", "updatedBy": "a", "updatedAt": "t"}
        document = {"schema": "prism.system.v5", "version": 1, "occurrences": occurrences, "connections": connections,
                    "subports": [], "exports": [{"id": "e1", "name": "PWR", "end": ends[0][0]}], "acceptedFindings": [],
                    "layout": {}}
        harness = {"id": "h1", "name": "Umbilical", "links": [{"link": "l1"}, {"link": "l2", "to": "pc1"}],
                   "ends": [{"id": f"c{n}", "kind": "connector", "occ": f"u{n}", "conn": "J1", "part": "DF13-40S"} for n in (1, 2)],
                   "nodes": [{"id": "s1", "kind": "splice"}],
                   "bundles": [{"id": "b1", "a": "c1", "b": "c2", "lengthMm": 420.0, "diameterMm": 6.1, "minBendMm": 61.0,
                                "wires": [f"w{n}" for n in range(boards * 6)]}],
                   "wires": [{"id": f"w{n}", "a": {"at": "c1", "cavity": str(n)}, "b": {"at": "c2", "cavity": str(n)},
                              "signal": f"CAN{n}_P", "gauge": 26, "color": "white", "stripe": "blue", "cutMm": 470.0,
                              "twist": f"tw{n // 2}"} for n in range(boards * 6)],
                   "cables": [{"id": f"tw{n}", "kind": "twist", "cutMm": 470.0, "wires": [f"w{2 * n}", f"w{2 * n + 1}"]}
                              for n in range(boards * 3)],
                   "proposed": [{"a": {"at": "c1", "cavity": "39"}, "b": {"at": "c2", "cavity": "39"}, "link": "l1",
                                 "basis": "name", "signal": "GND"}],
                   "bom": [{"kind": "contact", "mpn": "DF13-2630SCF", "description": None, "quantity": boards * 12,
                            "lengthMm": None, "unknownLengths": 0, "items": ["C1", "C2"]}]}
        view = {"systemId": system_id, "etag": etag, "status": "ready", "retryAfterSeconds": None,
                "occurrences": [{**o, "status": "ready", "change": None, "connectors": [
                    {"name": f"J{j}", "pins": [pin(n) for n in range(40)]} for j in range(1, 5)]} for o in occurrences],
                "connections": [{**c, "status": "mapped", "basis": "catalog", "unpaired": [],
                                 "pins": [{"a": pin(n), "b": pin(n), "net": f"net:u0#CAN{n}"} for n in range(40)]}
                                for c in connections],
                "nets": [{"id": f"net:u0#CAN{n}", "label": f"CAN{n}_P", "pins": [],
                          "nets": [{"occ": o["id"], "net": f"/Interfaces/CAN{n}_P"} for o in occurrences[:4]]}
                         for n in range(boards * 10)],
                "exports": [], "harnesses": [harness], "subportSuggestions": [], "suggestions": [], "findings": findings,
                "counts": {"error": 0, "warning": boards, "info": 0}}
        changes = [{"occurrence": o["id"], "status": "ready", "from": o["source"],
                    "to": {**o["source"], "commit": OTHER_COMMIT}, "accept": {"op": "accept-change", "to": OTHER_COMMIT},
                    "interface": {"connectorsAdded": ["J9"], "connectorsRemoved": [], "connectorsChanged": [{"name": "J1"}]},
                    "connections": ["c1", "c2"], "delta": {"findings": {"raised": findings[:1], "cleared": []}}}
                   for o in occurrences]
        delta = {"findings": {"raised": findings, "cleared": []}, "nets": {"before": 1, "after": 2},
                 "connections": [{"id": c["id"], "before": None, "after": "mapped"} for c in connections]}
        revisions = [{"systemId": system_id, "number": n, "label": f"Build {n}", "contains": [system_id], "exportedBy": "a",
                      "exportedAt": "2026-12-22T00:00:00+00:00"} for n in range(boards, 0, -1)]
        addables = [{"kind": "board", "name": f"Board {n}", "detail": "main", "source": occurrences[0]["source"]}
                    for n in range(boards * 2)]
        parts = [{"reference": f"J{n}", "value": "DF40", "mpn": "DF40C-40DP", "libId": "Conn:DF40", "footprint": "Conn:DF40",
                  "pins": 40} for n in range(boards * 10)]
        hits = [{"start": {"at": f"u{n}", "net": f"/Interfaces/CAN{n}_P", "conn": None, "pin": None}, "label": f"CAN{n}_P",
                 "board": [f"BOARD{n}"], "names": [f"OBC{n}_CAN_P"], "boards": 3, "pins": 6} for n in range(boards)]
        crossed = {"id": "m1", "kind": "mate", "path": ""}
        segments = [{"at": f"u{n}", "name": f"BOARD{n}", "kind": "board", "source": occurrences[0]["source"], "within": [],
                     "net": f"/Interfaces/CAN{n}_P",
                     "from": {"segment": n - 1, "connection": crossed, "part": None, "a": {"conn": "J1", "number": "4"},
                              "b": {"conn": "J2", "number": "4"}, "pins": 1} if n else None,
                     "pins": [{"conn": f"J{j}", "number": "4", "name": "4", "type": "passive", "schematicNet": None, "to": [],
                               "stop": {"reason": "unconnected", "at": None}} for j in range(1, 5)],
                     "parts": [{"ref": "U4", "value": "TCAN1042", "mpn": "TCAN1042", "dnp": False,
                                "pins": [{"number": "7", "name": "CANH", "type": "bidirectional"}]}],
                     "series": [{"id": f"u{n}/R{r}", "ref": f"R{r}", "value": "0", "dnp": False, "net": f"/CAN{n}_P_R",
                                 "segment": None} for r in range(2)]} for n in range(boards)]
        scene = {"systemId": system_id, "etag": etag, "status": "ready", "retryAfterSeconds": None, "assets": [], "items": [
            {"path": f"u{n}", "parent": None, "name": f"BOARD{n}", "kind": "board", "source": "mate", "restricted": False, "asset": None,
             "translationMm": [123.4567, -98.7654, 11.6], "rotation": [0.0, 0.707106781, 0.0, 0.707106781], "opened": False,
             "boundsMm": {"minMm": [0, 0, -0.8], "maxMm": [160, 100, 0.8]}, "model": None} for n in range(boards)]}
        guarded = {"system_id": system_id, "etag": etag}
        part, component = {"component_id": COMPONENT}, "/api/v1/catalog/components/{component_id}"
        mates = [{"componentId": f"cmp-{n}", "name": "DF40C-40DS", "mpn": "DF40C-40DS-0.4V", "manufacturer": "Hirose",
                  "matedGapMm": 1.5, "matedGapTolMm": 0.1, "keyRelation": "aligned", "pinMap": None, "updatedBy": "a",
                  "updatedAt": "t"} for n in range(boards // 4 or 1)]
        datums = [{"footprint": f"Conn:DF40-{n}", "origin": "0 0 1.2", "normal": "+Z", "key": "+X", "updatedBy": "a",
                   "updatedAt": "t"} for n in range(boards // 4 or 1)]
        sockets = [{"name": f"J{n}", "part": "SOCKET-37", "matingParts": ["PLUG-37", "PLUG-37-B"], "contacts": ["C-22", "C-24"],
                    "backshell": "SHELL-37", "datum": {"origin": [12.5, -40.25, 8], "normal": [0, -1, 0], "key": [1, 0, 0]}, "pads": [],
                    "pins": [{"number": f"J{n}-{p}", "pin": str(p), "name": f"HEATER_{p}_P", "type": ""} for p in range(1, 38)]}
                   for n in range(boards // 8 or 1)]
        device = {"componentId": COMPONENT, "revisionId": "r-1", "isDevice": True, "interface": {"connectors": sockets, "models": []},
                  "findings": [{"code": "device.not-placed", "severity": "warning", "connector": s["name"], "message": "Not placed"}
                               for s in sockets], "errorCount": 0, "warningCount": len(sockets), "parsedAt": "t"}
        saved_device = {"id": COMPONENT, "revision_id": "r-1", "revision": 1, "workflow_stage": "open", "interface": {"connectors": sockets}}
        for tool, arguments, route, body in (
            *_system_file_tools(system_id, boards),
            ("list_systems", {}, ("GET", base), {"items": [summary] * boards}),
            ("get_system", {"system_id": system_id}, ("GET", one), {**summary, "document": document}),
            ("get_system_view", {"system_id": system_id}, ("GET", one + "/view"), view),
            ("get_system_view", {"system_id": system_id, "harness": "h1"}, ("GET", one + "/view"),
             {**view, "occurrences": view["occurrences"][:2], "connections": [], "nets": [], "findings": []}),
            ("search_system_nets", {"system_id": system_id, "q": "CAN"}, ("GET", one + "/nets"),
             {"systemId": system_id, "status": "ready", "retryAfterSeconds": None, "nets": hits, "total": len(hits)}),
            ("trace_system_net", {"system_id": system_id, "at": "u0", "net": "/CAN1_P"}, ("GET", one + "/trace"),
             {"systemId": system_id, "status": "ready", "retryAfterSeconds": None, "names": ["CAN1_P"], "segments": segments}),
            ("get_system_scene", {"system_id": system_id}, ("GET", one + "/scene"), scene),
            ("get_system_changes", {"system_id": system_id}, ("GET", one + "/changes"),
             {"systemId": system_id, "etag": etag, "changes": changes}),
            ("list_system_parts", {"system_id": system_id, "occurrence_id": "u0"},
             ("GET", one + "/occurrences/{occurrence_id}/parts"),
             {"systemId": system_id, "occurrence": "u0", "status": "ready", "items": parts}),
            ("list_system_revisions", {"system_id": system_id}, ("GET", one + "/revisions"), {"items": revisions}),
            ("search_system_addables", {"q": "board"}, ("GET", base + "/addables"), {"items": addables}),
            ("create_system", {"name": "Avionics"}, ("POST", base), {**summary, "document": document}),
            ("apply_system_ops", {**guarded, "dry_run": True, "ops": [{"op": "rename-occurrence", "id": "u0", "name": "A"}]},
             ("POST", one + "/ops"), {**summary, "document": document, "dryRun": True, "changed": True, "delta": delta}),
            ("export_system", guarded, ("POST", one + "/revisions"), {**revisions[0], "created": True}),
            ("delete_system", guarded, ("DELETE", one), None),
            ("get_catalog_device", part, ("GET", component + "/device-interface"), device),
            ("create_catalog_device", {"manufacturer": "Maker", "mpn": "WHEEL-100", "description": "Reaction wheel"},
             ("POST", "/api/v1/catalog/devices"), saved_device),
            ("write_catalog_device", {**part, "revision_id": "r-1", "connectors": [{"name": "J1"}]},
             ("PUT", "/api/v1/catalog/devices/{component_id}"), saved_device),
            ("list_catalog_mates", part, ("GET", component + "/mates-with"), {"items": mates}),
            ("set_catalog_pair", {**part, "other_id": "c-2", "matedGapMm": 1.5}, ("PATCH", component + "/mates-with/{other_id}"),
             {"items": mates}),
            ("list_catalog_footprint_datums", part, ("GET", component + "/footprint-datums"), {"items": datums}),
            ("set_catalog_footprint_datums", {**part, "datums": {"Conn:DF40": None}}, ("PATCH", component + "/footprint-datums"),
             {"items": datums}),
        ):
            again = sum(case.tool == tool and case.label.startswith(label) for case in cases)
            cases.append(Case(tool, f"{label}-{again + 1}" if again else label, arguments,
                              overrides={route: lambda faker, request, body=body: body}))
    return cases


def all_cases() -> list[Case]:
    return design_cases() + layout_cases() + other_cases()
