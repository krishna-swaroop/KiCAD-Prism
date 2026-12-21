"""Recorded answers of the layout engine, so the route and tool tests need no compiled binary.

``CASES`` are tool calls. The answer of each is what ``prism-kicad layout`` said
to the request the route made of it, on the bundle of a golden board;
``fixtures/layout_answers.json.gz`` holds request and answer together, so a test
that sends another request than the recorded one fails instead of reading a stale
answer. Record again after a deliberate change with::

    LAYOUT_ANSWERS_BUNDLES=<dir with rs-usb-pd.prism and rs-cynthion.prism> \
        PRISM_DESIGN_BUNDLE_CLI_PATH=<prism-kicad> python tests/support/layout_answers.py
"""

from __future__ import annotations

import contextlib
import gzip
import json
import os
import sys
from pathlib import Path
from types import SimpleNamespace
from typing import Any, Iterator, Mapping
from unittest import mock

FIXTURE = Path(__file__).resolve().parents[1] / "fixtures" / "layout_answers.json.gz"
GOLDENS = Path(__file__).resolve().parents[3] / "native" / "parity" / "goldens"
PROJECT = "board-fixture"
COMMIT = "0123456789abcdef0123456789abcdef01234567"
#: Stands for the picture: the text beside it is what the tests read.
PNG = b"\x89PNG\r\n\x1a\nrecorded"
SMALL, LARGE = "rs-usb-pd", "rs-cynthion"
_PAIR = ["/AUX Port/AUX_D*"]

#: name: (board, tool, arguments)
CASES: dict[str, tuple[str, str, dict[str, Any]]] = {
    "digest": (SMALL, "layout_digest", {}),
    "digest-large": (LARGE, "layout_digest", {}),
    "near": (LARGE, "measure_layout", {"op": "near", "target": "U11", "radius": 0.5, "limit": 5}),
    "near-large": (LARGE, "measure_layout", {"op": "near", "target": "IC1", "radius": 3, "limit": 200}),
    "distance": (LARGE, "measure_layout", {"op": "distance", "target": "net:/AUX Port/AUX_D+", "to": "net:GND"}),
    "nearest": (LARGE, "measure_layout", {"op": "nearest", "target": "U11", "to": "^C", "metric": "routed", "limit": 1}),
    "vias": (LARGE, "measure_layout", {"op": "vias", "target": "U11", "radius": 1}),
    "at": (LARGE, "measure_layout", {"op": "at", "target": "118.2,97"}),
    "area": (LARGE, "measure_layout", {"op": "area", "target": "net:GND"}),
    "coupling": (LARGE, "measure_layout", {"op": "coupling", "nets": _PAIR}),
    "trace": (LARGE, "trace_route", {"nets": _PAIR}),
    "trace-segments": (LARGE, "trace_route", {"nets": _PAIR, "from": "J1", "segments": True}),
    "trace-large": (LARGE, "trace_route", {"nets": ["/AUX Port/*"]}),
    "plane": (LARGE, "inspect_planes", {"nets": _PAIR, "reference": ["GND"]}),
    "plane-large": (LARGE, "inspect_planes", {"nets": ["*"], "reference": ["GND"], "limit": 60}),
    "under-parts": (LARGE, "inspect_planes", {"parts": ["U11"], "reference": ["GND"]}),
    "voids-box": (LARGE, "inspect_planes", {"box": [110, 95, 10, 10], "reference": ["GND"]}),
    "picture": (LARGE, "render_copper", {"around": "net:/AUX Port/AUX_D+", "nets": _PAIR, "margin_mm": 1}),
    "picture-connected": (LARGE, "render_copper", {"connected_to": "U11"}),
    "picture-large": (LARGE, "render_copper", {"connected_to": "IC1", "depth": 2}),
}


def recorded() -> dict[str, dict[str, Any]]:
    """name: ``{query, request, document}``."""

    return json.loads(gzip.decompress(FIXTURE.read_bytes()))


@contextlib.contextmanager
def layout_board(board: str, run: Any) -> Iterator[None]:
    """The real layout routes on ``board``'s semantic index, the engine answered by ``run``."""

    from app.api import project_layout as api
    from app.services import semantic_index_bundle
    from app.services.design_query import index as design_index
    from app.services.layout_review import engine

    artifact = semantic_index_bundle.ArtifactFile(GOLDENS / board / "semantic-index.json", "e" * 64, "f" * 64)
    bundle = engine.Bundle(Path(f"{board}.prism"), "e" * 64, {})
    design_index.clear_cache()
    with contextlib.ExitStack() as stack:
        stack.callback(design_index.clear_cache)
        for target, name, value in (
            (design_index.semantic_index_service, "artifact_file", mock.Mock(return_value=artifact)),
            (api, "get_project_for_role_or_404", mock.Mock(return_value=SimpleNamespace(id=PROJECT, path="/repo/project"))),
            (api.design_revision, "resolve", mock.Mock(return_value=COMMIT)),
            (engine, "open_bundle", mock.Mock(return_value=bundle)),
            (engine, "run", run),
        ):
            stack.enter_context(mock.patch.object(target, name, value))
        yield


def replay(name: str, answers: Mapping[str, Any] | None = None) -> Any:
    """``engine.run`` answering the recorded request of ``name`` and no other."""

    from app.services.layout_review import engine

    case = (answers or recorded())[name]

    def run(bundle: Any, query: str, request: Mapping[str, Any], *, png: bool = False) -> Any:
        sent = json.loads(json.dumps(request))
        if (query, sent) != (case["query"], case["request"]):
            raise AssertionError(f"{name}: another request than the recorded one: {query} {sent}")
        return engine.Answer(json.loads(json.dumps(case["document"])), PNG if png else None)

    return run


def live(name: str) -> Any:
    """The patches of ``name`` (``support.mcp_budget.Case.live``)."""

    return lambda: layout_board(CASES[name][0], replay(name))


async def _record(bundles: Path) -> dict[str, dict[str, Any]]:
    import app.main as main
    from app.services.layout_review import engine
    from app.services.mcp import invoke, registry
    from app.services.mcp import tools as _tools  # noqa: F401 - registers the tools

    real, answers = engine.run, {}
    for name, (board, tool, arguments) in CASES.items():
        def run(bundle: Any, query: str, request: Mapping[str, Any], *, png: bool = False) -> Any:
            stored = engine.Bundle(bundles / f"{board}.prism", None, {})
            answer = real(stored, query, request, png=png)
            answers[name] = {"query": query, "request": json.loads(json.dumps(request)), "document": answer.document}
            return engine.Answer(json.loads(json.dumps(answer.document)), PNG if png else None)

        with layout_board(board, run):
            result = await invoke.call_tool(main.app, registry.tool_named(tool), {"project_id": PROJECT, **arguments}, authorization="")
        if result.get("isError"):
            raise SystemExit(f"{name}: {result}")
    return answers


def _write() -> None:
    import asyncio

    answers = asyncio.run(_record(Path(os.environ["LAYOUT_ANSWERS_BUNDLES"])))
    text = json.dumps(answers, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    FIXTURE.write_bytes(gzip.compress(text.encode("utf-8"), mtime=0))


if __name__ == "__main__":
    sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
    _write()
