"""The reads an automated design review makes over MCP.

Simulation Studio discovery (``pi_list_setups``, ``pi_list_runs``), a comparison that
answers before its fabrication plots (and ``semantic_only``), the board summary, and
connectivity: pin types, ``follow_passives`` and the board-wide ``list_pins``.

Route tests go through FastAPI so the response models shape what is checked; bundle
reads and job state are stubbed at their seams.
"""

from __future__ import annotations

import asyncio
import copy
import json
from pathlib import Path
from types import SimpleNamespace
from typing import Any
from unittest import mock

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.api import design_compare as compare_api
from app.api import design_compare_review as review_api
from app.api import project_design_query as design_api
from app.core.errors import install_error_handlers
from app.core.security import require_viewer
from app.services import design_compare_bundle_path as bundle_path
from app.services import design_compare_service, semantic_index_bundle
from app.services.design_compare_benchmark import DesignCompareBenchmark
from app.services.design_query import board_summary, net_text, pins, through
from app.services.design_query import index as design_index
from app.services.mcp import invoke, registry, tools_pi
from app.services.mcp import tools as _tools  # noqa: F401 - registers the tools
from test_design_compare_bundle_path import (
    BASE,
    HEAD,
    FakeStages,
    RecordingPublisher,
    bundle_side,
    _enqueue_capture,
)

REPO = Path(__file__).resolve().parents[2]
EXAMPLES = REPO / "native" / "contracts" / "prism" / "examples"
GOLDENS = REPO / "native" / "parity" / "goldens"
COMMIT = "1234567890abcdef1234567890abcdef12345678"
KEY = "a" * 64


# ------------------------------------------------------------------ a board


def _terminal(ref: str, pin: str, net: str | None, kind: str = "PASSIVE", name: str = "") -> dict[str, Any]:
    return {
        "reference": ref,
        "componentUid": f"cmp:{ref}",
        "pin": pin,
        "pinName": name,
        "pinType": kind,
        "netUid": f"net:{net}" if net else None,
        "netName": net,
    }


def _index() -> dict[str, Any]:
    """U1.TX -> R1 -> TX_R -> FB1 -> TX_F -> J1, with a shunt C1, a pull-up R2 and floating pins."""

    terminals = [
        _terminal("U1", "1", "TX", "OUTPUT", "TXD"),
        _terminal("U1", "2", "unconnected-(U1-Pad2)", "INPUT", "EN"),
        _terminal("U1", "3", "unconnected-(U1-Pad3)", "NO_CONNECT", "NC"),
        _terminal("U1", "4", None, "POWER_IN", "VDDIO"),
        _terminal("U1", "5", "+3V3", "POWER_IN", "VDD"),
        _terminal("U1", "6", "GND", "POWER_IN", "VSS"),
        _terminal("R1", "1", "TX"),
        _terminal("R1", "2", "TX_R"),
        _terminal("C1", "1", "TX_R"),
        _terminal("C1", "2", "GND"),
        _terminal("R2", "1", "TX_R"),
        _terminal("R2", "2", "+3V3"),
        _terminal("FB1", "1", "TX_R"),
        _terminal("FB1", "2", "TX_F"),
        _terminal("J1", "1", "TX_F", "PASSIVE", "Pin_1"),
    ]
    refs = sorted({t["reference"] for t in terminals})
    values = {"R1": "33R", "R2": "4k7", "FB1": "600R", "C1": "100nF", "U1": "MCU", "J1": "Conn"}
    nets = sorted({t["netName"] for t in terminals if t["netName"]})
    return {
        "designKey": KEY,
        "components": [
            {
                "reference": ref,
                "componentUid": f"cmp:{ref}",
                "value": values[ref],
                "schematicRefs": [{"sheetInstancePath": "/Power/" if ref in {"C1", "J1"} else "/"}],
            }
            for ref in refs
        ],
        "nets": [{"name": name, "netUid": f"net:{name}", "aliases": []} for name in nets],
        "terminals": terminals,
        "indexes": {},
        "assembly": {},
    }


@pytest.fixture
def index_file(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    path = tmp_path / "semantic-index.json"
    path.write_text(json.dumps(_index()), encoding="utf-8")
    design_index.clear_cache()
    artifact = semantic_index_bundle.ArtifactFile(path, KEY, "g" * 64)
    monkeypatch.setattr(design_index.semantic_index_service, "artifact_file", lambda *args: artifact)
    monkeypatch.setattr(design_api, "get_project_for_role_or_404", lambda pid, role: SimpleNamespace(id=pid))
    monkeypatch.setattr(design_api.design_revision, "resolve", lambda project, revision: COMMIT)
    yield path
    design_index.clear_cache()


class _User:
    email = "viewer@example.com"
    name = "Viewer"
    role = "viewer"


def _client(*routers: Any) -> TestClient:
    app = FastAPI()
    install_error_handlers(app)
    for router in routers:
        app.include_router(router, prefix="/api/projects")
    app.dependency_overrides[require_viewer] = _User
    return TestClient(app, raise_server_exceptions=False)


def _present(tool: str, arguments: dict[str, Any], structured: dict[str, Any]) -> str:
    """The text ``/mcp`` would answer: the route body through the tool's presenter."""

    result = registry.present(registry.tool_named(tool), arguments, invoke.success_result(structured))
    return result["content"][0]["text"]


# ------------------------------------------------------------- pin filters


def _labels(rows: list[dict[str, Any]]) -> list[str]:
    return [f"{row['reference']}.{row['pin']}" for row in rows]


def test_floating_inputs_and_power_pins_come_back_in_one_read() -> None:
    rows = pins.find(_index(), floating_only=True, pin_type="input,power_in")
    assert _labels(rows) == ["U1.2", "U1.4"]
    assert all(row["floating"] for row in rows)


def test_floating_only_leaves_no_connect_pins_out_unless_asked() -> None:
    assert "U1.3" not in _labels(pins.find(_index(), floating_only=True))
    assert _labels(pins.find(_index(), floating_only=True, pin_type="no connect")) == ["U1.3"]


def test_pin_filters_combine() -> None:
    index = _index()
    assert _labels(pins.find(index, reference="u*", pin_name="^v")) == ["U1.4", "U1.5", "U1.6"]
    assert _labels(pins.find(index, net="TX_R")) == ["C1.1", "FB1.1", "R1.2", "R2.1"]
    assert _labels(pins.find(index, sheet="power", pin_type="passive")) == ["C1.1", "C1.2", "J1.1"]
    assert pins.find(index, net="NOT_A_NET") == []


def test_a_pin_name_filter_takes_alternatives_wildcards_and_anchors_but_no_regex() -> None:
    def matches(pattern: str, *names: str) -> list[str]:
        found = pins._name_matcher(pattern)
        assert found is not None
        return [name for name in names if found(name)]

    assert matches("en|reset", "EN", "~{RESET}", "OUT") == ["EN", "~{RESET}"]
    assert matches("^en$|v*n", "EN", "ENA", "VIN", "VOUT") == ["EN", "VIN"]
    assert matches("D[0]", "D[0]", "D0") == ["D[0]"]
    # As a regular expression this would backtrack without end on the name.
    assert matches("(.+)+!", "A" * 200) == []


def test_a_pin_name_with_regex_syntax_is_plain_text_and_a_long_one_is_refused() -> None:
    assert pins.find(_index(), pin_name="Pin_(") == []
    with pytest.raises(pins.InvalidFilter):
        pins.find(_index(), pin_name="a" * (pins.MAX_PATTERN + 1))


def test_floating_pins_of_a_golden_board() -> None:
    index = json.loads((GOLDENS / "rs-cynthion" / "semantic-index.json").read_text(encoding="utf-8"))
    rows = pins.find(index, floating_only=True, pin_type="input,power_in")
    assert all(row["floating"] and row["pinType"] in {"INPUT", "POWER_IN"} for row in rows)
    for row in rows:
        net = row["net"]
        assert net is None or len([t for t in index["terminals"] if t.get("netName") == net]) == 1


def test_the_pins_route_pages_with_a_cursor_bound_to_its_filters(index_file: Path) -> None:
    client = _client(design_api.router)
    first = client.get("/api/projects/p1/design/pins", params={"reference": "U1", "limit": 4}).json()
    assert first["total"] == 6 and [row["pin"] for row in first["pins"]] == ["1", "2", "3", "4"]
    second = client.get("/api/projects/p1/design/pins", params={"reference": "U1", "limit": 4, "cursor": first["nextCursor"]}).json()
    assert [row["pin"] for row in second["pins"]] == ["5", "6"] and second["nextCursor"] is None
    other = client.get("/api/projects/p1/design/pins", params={"reference": "J1", "cursor": first["nextCursor"]})
    assert other.status_code == 400 and other.json()["code"] == "invalid-cursor"


def test_list_pins_text_names_the_filters_and_the_next_page() -> None:
    rows = pins.find(_index(), floating_only=True)
    text = _present(
        "list_pins",
        {"project_id": "p1", "floating_only": True},
        {"revision": {"commit": COMMIT}, "pins": rows, "total": 9, "nextCursor": "abc"},
    )
    assert "matching: 9" in text and "floating_only: 1" in text
    assert "pin|name|type|net|sheet" in text
    assert "U1.2|EN|input|unconnected-(U1-Pad2)|/" in text
    assert "more: list_pins(cursor=abc, floating_only=true)" in text


def test_a_page_the_text_cuts_continues_after_the_last_row_printed(index_file: Path) -> None:
    index = _index()
    base = index["terminals"][0]
    index["terminals"] = [{**base, "reference": f"R{n}", "componentUid": f"cmp:{n}", "netName": "N" * 80} for n in range(1, 401)]
    index_file.write_text(json.dumps(index), encoding="utf-8")
    design_index.clear_cache()
    client = _client(design_api.router)
    body = client.get("/api/projects/p1/design/pins", params={"limit": 300}).json()
    text = _present("list_pins", {"project_id": "p1", "limit": 300}, body)
    shown = int(text.split("\npins ")[1].split("/")[0])
    assert 0 < shown < 300
    cursor = text.split("more: list_pins(cursor=")[1].split(")")[0].split(",")[0]
    following = client.get("/api/projects/p1/design/pins", params={"limit": 300, "cursor": cursor}).json()
    assert following["pins"][0]["reference"] == f"R{shown + 1}"


# ----------------------------------------------------- pin types and tracing


def test_component_and_net_carry_pin_types_and_the_text_omits_passive() -> None:
    index = _index()
    component = design_index.component(index, "U1")
    assert [pin["pinType"] for pin in component["pins"]][:2] == ["OUTPUT", "INPUT"]
    net = design_index.net(index, "TX")
    assert {pin["pinType"] for pin in net["pins"]} == {"OUTPUT", "PASSIVE"}
    text = net_text.render({"net": net})
    assert "pins|value|type" in text and "U1.1|MCU|output" in text and "R1.1|33R" in text
    assert "passive" not in text

    shown = _present("get_component", {"project_id": "p1", "reference": "U1"}, {"component": component})
    assert "pin|name|net|type" in shown and "U1.2|EN|unconnected-(U1-Pad2)|input" in shown


def test_an_all_passive_net_has_no_type_column() -> None:
    index = _index()
    text = net_text.render({"net": design_index.net(index, "TX_F")})
    assert "pins|value\n" in text


def test_trace_follows_series_passives_and_stops_at_parts_and_rails() -> None:
    index = _index()
    paths = through.trace(index, design_index.net_record(index, "TX"))
    found = {path["net"]: path for path in paths}
    assert [part["reference"] for part in found["TX_R"]["via"]] == ["R1"]
    assert found["TX_R"]["stop"] == "end" and found["TX_R"]["pins"] == []  # only passives and the shunt
    assert [part["reference"] for part in found["TX_F"]["via"]] == ["R1", "FB1"]
    assert found["TX_F"]["stop"] == "ic" and [pin["reference"] for pin in found["TX_F"]["pins"]] == ["J1"]
    assert found["+3V3"]["power"] is True and found["+3V3"]["stop"] == "power" and found["+3V3"]["pins"] == []
    assert "GND" not in found  # a capacitor is a shunt, not a path


def test_trace_is_bounded_by_depth_and_does_not_start_on_a_rail() -> None:
    index = _index()
    one = through.trace(index, design_index.net_record(index, "TX"), depth=1)
    assert [path["net"] for path in one] == ["TX_R"] and one[0]["stop"] == "depth"
    assert through.trace(index, design_index.net_record(index, "GND")) == []
    assert through.trace(index, design_index.net_record(index, "+3V3")) == []


def test_the_default_net_answer_is_unchanged_by_follow_passives(index_file: Path) -> None:
    client = _client(design_api.router)
    plain = client.get("/api/projects/p1/design/nets/TX").json()
    assert "through" not in plain["net"]
    batch = client.get("/api/projects/p1/design/nets", params={"names": ["TX"]}).json()
    assert batch["nets"][0] == plain["net"]
    traced = client.get("/api/projects/p1/design/nets/TX", params={"follow_passives": True}).json()
    assert {key: value for key, value in traced["net"].items() if key != "through"} == plain["net"]
    assert [path["net"] for path in traced["net"]["through"]] == ["TX_R", "+3V3", "TX_F"]

    default_text = net_text.render(plain)
    traced_text = net_text.render(traced)
    assert "through" not in default_text
    assert traced_text.startswith(default_text)
    assert "via|net|stop|pins" in traced_text and "R1=33R>FB1=600R|TX_F|ic|J1.1" in traced_text


def test_get_net_passes_follow_passives_to_the_route() -> None:
    tool = registry.tool_named("get_net")
    _path, query = tool.args({"project_id": "p1", "net": "TX", "follow_passives": True, "follow_depth": 1})
    assert query == {"revision": None, "follow_passives": True, "follow_depth": 1}


# ------------------------------------------------------------ board summary


def _members() -> dict[str, Any]:
    def example(name: str) -> dict[str, Any]:
        return json.loads((EXAMPLES / f"{name}.example.json").read_text(encoding="utf-8"))

    return {
        board_summary.STACKUP: example("StackupA0"),
        board_summary.ROUTE_METRICS: example("RouteMetricsA0"),
        board_summary.PLACEMENTS: example("PlacementsA1"),
        board_summary.PROJECT: example("ProjectA0"),
    }


def test_the_summary_reads_outline_stackup_counts_and_the_longest_routes() -> None:
    summary = board_summary.summarize(_members(), _index(), top_nets=2)
    bounds = _members()[board_summary.PLACEMENTS]["outlineBounds"]
    assert summary["board"]["outline"]["widthMm"] == round((bounds["maxNm"]["xNm"] - bounds["minNm"]["xNm"]) / 1e6, 3)
    assert summary["stackup"]["copperLayerCount"] == 6
    assert summary["stackup"]["boardThicknessMm"] == 1.558
    assert {layer["kind"] for layer in summary["stackup"]["layers"]} == {"copper", "dielectric", "soldermask"}
    assert summary["counts"]["components"] == 6 and summary["counts"]["placements"] == 4
    assert [row["net"] for row in summary["routing"]] == ["GND", "/Power Distribution and Monitoring/~{POWER_GOOD}"]
    assert summary["routing"][0]["lengthMm"] == 193.87
    assert summary["routingTotal"] == 5 and summary["netClasses"][0]["trackWidthMm"] == 0.2


def test_asked_nets_are_found_in_either_spelling_and_the_rest_reported() -> None:
    summary = board_summary.summarize(_members(), _index(), nets=["/aux port/aux phy/clk", "NOPE"])
    assert [row["net"] for row in summary["routing"]] == ["/AUX Port/AUX PHY/CLK"]
    assert summary["missingNets"] == ["NOPE"]


def test_a_project_without_a_board_has_an_empty_summary() -> None:
    summary = board_summary.summarize({}, {"components": [], "nets": []})
    assert summary["board"] == {"present": False, "outline": None}
    assert summary["stackup"]["layers"] == [] and summary["routing"] == []


def test_the_board_summary_route_caches_like_the_other_design_reads(index_file: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(design_api.design_board_summary, "load", lambda project, commit: (_members(), {}))
    client = _client(design_api.router)
    first = client.get("/api/projects/p1/design/board-summary", params={"top_nets": 1})
    assert first.status_code == 200, first.text
    assert first.headers["cache-control"] == "private, no-cache"
    assert first.json()["revision"] == {"commit": COMMIT, "designKey": KEY}
    again = client.get("/api/projects/p1/design/board-summary", params={"top_nets": 1}, headers={"If-None-Match": first.headers["etag"]})
    assert again.status_code == 304
    pinned = client.get("/api/projects/p1/design/board-summary", params={"revision": COMMIT})
    assert "immutable" in pinned.headers["cache-control"]
    assert pinned.headers["etag"] != first.headers["etag"]  # another top_nets, another answer
    rebuilt = _members()
    rebuilt[board_summary.ROUTE_METRICS]["nets"][0]["routeLengthNm"] += 10**9
    monkeypatch.setattr(design_api.design_board_summary, "load", lambda project, commit: (rebuilt, {}))
    changed = client.get("/api/projects/p1/design/board-summary", params={"top_nets": 1}, headers={"If-None-Match": first.headers["etag"]})
    assert changed.status_code == 200 and changed.headers["etag"] != first.headers["etag"]

    text = _present("get_board_summary", {"project_id": "p1", "top_nets": 1}, first.json())
    assert "copper_layers: 6" in text and "layer|type|material|thickness_mm|er" in text
    assert "dielectric 1|prepreg|3313|0.099|4.05" in text
    assert "routing 1/5" in text and "net|length_mm|vias|layers" in text
    assert "more: get_board_summary(nets=[...])" in text


# ------------------------------------------------------- Sim Studio discovery


def _setup_row(setup_id: str, name: str) -> dict[str, Any]:
    return {
        "setup_id": setup_id, "name": name, "kind": "dc-drop", "revision": 3, "etag": '"x"',
        "updated_at": "2026-12-01T10:00:00+00:00", "source": {"commit": COMMIT, "project_path": "p.kicad_pro"},
    }


def _run_row(run_id: str, setup_id: str, status: str, created: str) -> dict[str, Any]:
    return {
        "run_id": run_id, "setup_id": setup_id, "setup_revision": 3, "analysis_id": "pi-ac-3v3", "status": status,
        "created_at": created, "commit": COMMIT, "job_id": "j", "setup_sha256": "0" * 64,
    }


def _list_setups(setups: list[dict[str, Any]], runs: Any) -> str:
    async def request(app, method, path, query, authorization, body, **kwargs):
        answer = setups if path.endswith("/setups") else runs
        if isinstance(answer, int):
            return answer, b'{"detail":"nope","code":"nope"}'
        return 200, json.dumps(answer).encode("utf-8")

    result = asyncio.run(tools_pi.pi_list_setups(None, {"project_id": "p1"}, "Bearer t", request))
    return registry.present(registry.tool_named("pi_list_setups"), {"project_id": "p1"}, result)["content"][0]["text"]


def test_pi_list_setups_shows_each_setup_with_its_newest_run() -> None:
    runs = [
        _run_row("run-2", "s1", "failed", "2026-12-02T10:00:00+00:00"),
        _run_row("run-1", "s1", "succeeded", "2026-12-01T10:00:00+00:00"),
    ]
    text = _list_setups([_setup_row("s1", "Core rails"), _setup_row("s2", "IO")], runs)
    assert "setup_id|name|kind|revision|updated|latest_run|status|run_at|runs" in text
    assert "s1|Core rails|dc-drop|3|2026-12-01T10:00:00Z|run-2|failed|2026-12-02T10:00:00Z|2" in text
    assert "s2|IO|dc-drop|3|2026-12-01T10:00:00Z||||0" in text


def test_pi_list_setups_answers_without_run_status_and_passes_a_refusal_on() -> None:
    assert "s1|Core rails" in _list_setups([_setup_row("s1", "Core rails")], 503)
    refused = _list_setups(404, [])
    assert "nope" in refused


def test_pi_list_runs_filters_and_pages() -> None:
    runs = [_run_row(f"run-{n}", "s1" if n % 2 else "s2", "succeeded", "2026-12-01T10:00:00+00:00") for n in range(9, 0, -1)]
    args = {"project_id": "p1", "setup_id": "s1", "limit": 2}
    first = _present("pi_list_runs", args, {"result": runs})
    assert "runs 2/5" in first and "run-9|s1" in first and "run-7|s1" in first and "|s2|" not in first
    cursor = first.split("cursor=")[1].split(",")[0].rstrip(")")
    second = _present("pi_list_runs", {**args, "cursor": cursor}, {"result": runs})
    assert "run-5|s1" in second and "run-3|s1" in second and "run-9|" not in second
    other = _present("pi_list_runs", {"project_id": "p1", "cursor": cursor}, {"result": runs})
    assert "error: invalid-cursor" in other


# ------------------------------------------------------ comparison readiness


def _partial(readiness: dict[str, str] | None = None) -> dict[str, Any]:
    fixture = json.loads((REPO / "fixtures" / "review-groups" / "input.json").read_text(encoding="utf-8"))
    domains = readiness or {"schematic": "ready", "bom": "ready", "pcb": "ready", "stackup": "ready", "fabrication": "building"}
    return {**fixture, "schema": review_api.RESULT_SCHEMA, "readiness": {"stage": "background-fabrication", "domains": domains}}


def _review(monkeypatch: pytest.MonkeyPatch, status: str, published: dict[str, Any] | None, domain: str = "sch"):
    monkeypatch.setattr(review_api, "get_project_for_role_or_404", lambda pid, role: SimpleNamespace(id=pid))
    monkeypatch.setattr(
        review_api.design_compare_service, "get_job_status",
        lambda jid: {"job_id": jid, "project_id": "p1", "status": status},
    )
    monkeypatch.setattr(review_api.design_compare_service, "get_job_result", lambda jid: copy.deepcopy(published))
    return _client(review_api.router).get("/api/projects/p1/design-compare/job-1/review", params={"domain": domain})


@pytest.mark.parametrize("domain", ["sch", "pcb"])
def test_a_running_comparison_serves_a_ready_domain(monkeypatch: pytest.MonkeyPatch, domain: str) -> None:
    response = _review(monkeypatch, "running", _partial(), domain)
    assert response.status_code == 200, response.text
    assert response.headers["cache-control"] == "private, no-cache"
    expected = json.loads((REPO / "fixtures" / "review-groups" / "expected.json").read_text(encoding="utf-8"))[domain]
    assert [group["id"] for group in response.json()["groups"]] == [group["id"] for group in expected]


@pytest.mark.parametrize(
    ("status", "published"),
    [
        ("running", None),
        ("running", _partial({"schematic": "building", "pcb": "building"})),
        ("queued", _partial()),
        ("retry_wait", _partial()),
        ("cancel_requested", _partial()),
        ("failed", _partial()),
        ("cancelled", _partial()),
    ],
)
def test_a_comparison_that_is_not_ready_still_answers_409(
    monkeypatch: pytest.MonkeyPatch, status: str, published: dict[str, Any] | None
) -> None:
    response = _review(monkeypatch, status, published)
    assert response.status_code == 409
    assert "comparison-not-ready" in response.text


# ------------------------------------------------------------- semantic_only


def _compare(tmp_path: Path, *, semantic_only: bool) -> tuple[Any, RecordingPublisher, FakeStages]:
    class Stages(FakeStages):
        plotted = 0

        def fabrication(self, side, work, logs):  # type: ignore[override]
            type(self).plotted += 1
            return super().fabrication(side, work, logs)

    stages = Stages({"base": bundle_side("base", BASE, tmp_path / "a"), "head": bundle_side("head", HEAD, tmp_path / "b")})
    publisher = RecordingPublisher()
    outcome = bundle_path.run_comparison(
        bundle_path.ComparisonInputs("p1", Path("/repo"), BASE, HEAD, False, semantic_only=semantic_only),
        publisher, work=tmp_path, benchmark=DesignCompareBenchmark(job_id="j"), stages=stages,
    )
    return outcome, publisher, stages


def test_semantic_only_plots_nothing_and_reports_fabrication_skipped(tmp_path: Path) -> None:
    outcome, publisher, stages = _compare(tmp_path, semantic_only=True)
    assert type(stages).plotted == 0 and publisher.partials == []
    assert outcome.result["readiness"]["stage"] == "complete"
    assert outcome.result["readiness"]["domains"]["fabrication"] == "skipped"
    assert outcome.result["readiness"]["domains"]["schematic"] == "ready"
    assert "fabrication" not in outcome.result


def test_a_full_comparison_still_plots(tmp_path: Path) -> None:
    outcome, publisher, stages = _compare(tmp_path, semantic_only=False)
    # One plot: the two sides share a bundle key here.
    assert type(stages).plotted == 1 and len(publisher.partials) == 1
    assert outcome.result["readiness"]["domains"]["fabrication"] == "ready"


def test_semantic_only_is_its_own_cached_result(monkeypatch: pytest.MonkeyPatch) -> None:
    queued = _enqueue_capture(monkeypatch)
    monkeypatch.setattr(design_compare_service.design_bundle_cli, "generator", lambda: SimpleNamespace(digest="d" * 64))
    monkeypatch.setattr(design_compare_service.design_bundle_cli, "binary_digest", lambda: "b" * 64)
    design_compare_service.start_design_compare_job("p1", BASE, HEAD)
    design_compare_service.start_design_compare_job("p1", BASE, HEAD, semantic_only=False)
    design_compare_service.start_design_compare_job("p1", BASE, HEAD, semantic_only=True)
    plain, explicit, semantic = (entry["artifact_key"] for entry in queued)
    assert plain == explicit != semantic


def test_the_route_and_the_tool_pass_semantic_only(monkeypatch: pytest.MonkeyPatch) -> None:
    started = mock.Mock(return_value="job-9")
    monkeypatch.setattr(compare_api, "get_project_for_role_or_404", lambda pid, role: SimpleNamespace(id=pid))
    monkeypatch.setattr(compare_api.design_compare_service, "start_design_compare_job", started)
    client = _client(compare_api.router)
    client.post("/api/projects/p1/design-compare", json={"base": BASE, "head": HEAD})
    assert started.call_args.kwargs["semantic_only"] is False
    client.post("/api/projects/p1/design-compare", json={"base": BASE, "head": HEAD, "semantic_only": True})
    assert started.call_args.kwargs["semantic_only"] is True

    tool = registry.tool_named("compare_revisions")
    assert tool.args({"project_id": "p1", "base": BASE, "head": HEAD})[2]["semantic_only"] is False
    assert tool.args({"project_id": "p1", "base": BASE, "head": HEAD, "semantic_only": True})[2]["semantic_only"] is True


@pytest.mark.parametrize("tool", ["list_pins", "get_board_summary"])
def test_a_revision_still_being_built_says_so_instead_of_an_empty_result(tool: str) -> None:
    from app.services.mcp import text_design

    render = {"list_pins": text_design._pins, "get_board_summary": text_design._board_summary}[tool]
    out = render({"project_id": "p1"}, {"status": "pending", "retryAfterSeconds": 5})
    assert "being prepared" in str(vars(out))
