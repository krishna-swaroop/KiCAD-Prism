"""The System Builder engine, in Rust: ``prism-kicad system`` (design note D21, cli-spec.md §5.11).

The engine applies op batches and derives views, traces and change reviews. It
reads nothing itself: this module gathers every source a request needs (board
projections from their bundles, catalog facts, package releases, follow tips),
writes one ``prism.system_engine.request.a0`` and returns the engine's result.
The engine's logic lives in ``native/src/rs/prism-systems``; this module only
reads, slims and wires.
"""

from __future__ import annotations

import json
import os
import re
import tempfile
import threading
import time
from collections import OrderedDict
from pathlib import Path
from typing import Any, Callable, Iterable, Mapping

from app.core import errors, policy
from app.core.roles import Role
from app.services.design_bundle.errors import RETRY_AFTER_SECONDS, DesignDataFailed, DesignDataPending
from app.systems.worker import SystemWorker, default_worker

REQUEST_SCHEMA = "prism.system_engine.request.a0"
RESULT_SCHEMA = "prism.system_engine.result.a0"
#: Bound on one engine call. It is CPU work over a handful of boards; never network.
TIMEOUT_SECONDS = 120.0
SYSTEM_INTERFACE = "projections/system-interface.json"
OCCURRENCES = "projections/occurrences.json"
CONSUMER = "SYSTEMS"

BoardReader = Callable[[str, str], tuple[dict[str, Any], dict[str, Any]]]
BoardPathReader = Callable[[str, str], tuple[Path, Path]]
CatalogReader = Callable[[list[str], list[tuple[str, str]]], dict[str, Any]]
ReleaseReader = Callable[[str, int], dict[str, Any] | None]
TipReader = Callable[[str], str | None]
LatestReleaseReader = Callable[[str], int | None]
Runner = Callable[[dict[str, Any]], dict[str, Any]]


class OpRefused(ValueError):
    """Op ``index`` of the batch cannot be applied, for ``reason``."""

    def __init__(self, index: int, op: str, reason: str, detail: str) -> None:
        super().__init__(f"{op}: {detail}")
        self.index, self.op, self.reason, self.detail = index, op, reason, detail

    def as_dict(self) -> dict[str, Any]:
        return {"index": self.index, "op": self.op, "reason": self.reason, "detail": self.detail}


def run_cli(request: dict[str, Any]) -> dict[str, Any]:
    """One ``prism-kicad system`` call; uses the persistent ``--serve`` worker by default."""
    if os.environ.get("PRISM_SYSTEMS_DISABLE_SERVE") != "1":
        return default_worker().run(request)
    from app.services.design_bundle import cli as bundle_cli

    with tempfile.NamedTemporaryFile("w", encoding="utf-8", suffix=".json", prefix="prism-system-",
                                     delete=False) as handle:
        # One write of the whole text: json.dump's many small writes take seconds on a large request.
        handle.write(json.dumps(request, ensure_ascii=False, separators=(",", ":")))
        path = handle.name
    try:
        document = bundle_cli.run(["system", "--request", path], timeout_seconds=TIMEOUT_SECONDS,
                                  expect=RESULT_SCHEMA, revalidate=False).document
    finally:
        try:
            os.unlink(path)
        except OSError:
            pass
    if document is None:  # pragma: no cover - the CLI contract guarantees one
        raise RuntimeError("prism-kicad system printed no document")
    return document["result"]


def _text(document: Mapping[str, Any]) -> str:
    return json.dumps(document, ensure_ascii=False, separators=(",", ":"))


def _present(values: Mapping[str, Any], keys: Iterable[str]) -> dict[str, Any]:
    return {k: values[k] for k in keys if values.get(k) is not None}


# ---------------------------------------------------------------- catalog facts in the engine's shape

#: The harness facts the engine reads (PHASE2-DESIGN §5); the rest of the block stays in the catalog.
HARNESS_FACTS = (
    "role", "cavities", "contactFamily", "gaugeMinAwg", "gaugeMaxAwg", "conductors", "odMm",
    "shielded", "diameterMinMm", "diameterMaxMm", "shrinkRatio",
    "currentRatingA", "voltageRatingV", "contactResistanceMohm", "dcResistanceOhmPerM", "tempRatingC",
)


def _part(part: Mapping[str, Any]) -> dict[str, Any]:
    slim = {**_present(part, ("componentId", "mpn", "name", "manufacturer", "mount", "datum", "datumError", "footprintDatums")),
            "connector": bool(part.get("connector"))}
    if part.get("harness"):
        slim["harness"] = _present(part["harness"], HARNESS_FACTS)
    return slim


def _device_connector(connector: Mapping[str, Any]) -> dict[str, Any]:
    slim = _present(connector, ("name", "datum"))
    if connector.get("part"):
        slim["part"] = connector["part"]
    if connector.get("matingParts"):
        slim["matingParts"] = [str(m) for m in connector["matingParts"]]
    slim["pins"] = [{"pin": str(p["pin"]), **_present(p, ("name", "type"))} for p in connector.get("pins") or []]
    slim["pads"] = [{"pin": str(p["pin"]), "x": p["x"], "y": p["y"]} for p in connector.get("pads") or []]
    return slim


def _device(device: Mapping[str, Any]) -> dict[str, Any]:
    interface = device.get("interface") or None
    is_device = bool(device.get("found") and device.get("isDevice") and interface)
    return {
        "found": bool(device.get("found")),
        "isDevice": is_device,
        "connectors": [_device_connector(c) for c in (interface or {}).get("connectors") or []] if is_device else [],
        "errors": [{"code": str(e.get("code") or ""), "message": str(e.get("message") or "")}
                   for e in device.get("errors") or []],
        **_present(device, ("latestReleased", "modelBoxMm")),
    }


def _pair(pair: Mapping[str, Any]) -> dict[str, Any]:
    return _present(pair, ("matedGapMm", "matedGapTolMm", "keyRelation", "pinMap"))


def catalog_facts(facts: Mapping[str, Any]) -> dict[str, Any]:
    """``system_parts.gather``'s answer as the engine's ``SystemCatalog``."""
    return {
        "parts": {key: _part(part) for key, part in (facts.get("parts") or {}).items()},
        "devices": {key: _device(device) for key, device in (facts.get("devices") or {}).items()},
        "pairs": {key: _pair(pair) for key, pair in (facts.get("pairs") or {}).items() if pair},
        **({"contacts": {k: [str(m) for m in v] for k, v in facts["contacts"].items()}}
           if facts.get("contacts") else {}),
    }


def harness_mpns(document: Mapping[str, Any]) -> list[str]:
    """The part MPNs a document's harnesses name: end housings, contacts (the end's and each cavity's),
    accessories and backshells, patch plugs and receptacles, splices, bundle coverings, jacketed cables,
    and wire types (including harness defaults; their OD feeds the bend check, D56)."""
    found: set[str] = set()
    for harness in document.get("harnesses") or []:
        default_type = (harness.get("defaults") or {}).get("type")
        if default_type:
            found.add(str(default_type))
        for item in [*(harness.get("ends") or []), *(harness.get("nodes") or [])]:
            found.update(str(item[k]) for k in ("housing", "contact", "backshell", "plug", "receptacle", "mpn")
                         if item.get(k))
            found.update(str(m) for m in (item.get("contacts") or {}).values() if m)
            found.update(str(a["mpn"]) for a in item.get("accessories") or [] if a.get("mpn"))
        found.update(str(b["covering"]["mpn"]) for b in harness.get("bundles") or []
                     if (b.get("covering") or {}).get("mpn"))
        found.update(str(c["mpn"]) for c in harness.get("cables") or [] if c.get("mpn"))
        found.update(str(w["type"]) for w in harness.get("wires") or [] if w.get("type"))
    return sorted(found)


def release_exports(view: Mapping[str, Any], contains: Iterable[str] = (),
                    scene: Mapping[str, Any] | None = None) -> dict[str, Any]:
    """A stored release as the engine's ``SystemRelease``: its frozen exports, what it contains and the
    boxes of its bodies (its scene's ``bodyBoxesMm``, absent in releases made before they were frozen).

    A release made before F20 has no export ``path``; it gets its end's occurrence name from the
    stored view, one level deep."""
    names = {o.get("id"): o.get("name") for o in view.get("occurrences") or []}

    def path(export: Mapping[str, Any]) -> list[str]:
        if export.get("path") is not None:
            return list(export["path"])
        name = names.get((export.get("end") or {}).get("occ"))
        return [str(name)] if name else []

    made = {"exports": [{**{k: export.get(k) for k in ("id", "name", "end", "pins", "connector")}, "path": path(export)}
                        for export in view.get("exports") or []],
            "contains": sorted(set(contains))}
    if (scene or {}).get("bodyBoxesMm"):
        made["bodyBoxesMm"] = scene["bodyBoxesMm"]
    return made


def _pin(pin: Mapping[str, Any]) -> dict[str, Any]:
    return {"number": str(pin.get("number")), **{k: pin.get(k) for k in ("name", "type", "net")}}


def _end(end: Mapping[str, Any]) -> dict[str, Any]:
    out = {"occ": end["occ"], "conn": end["conn"]}
    return {**out, "subport": end["subport"]} if end.get("subport") else out


def frozen_view(view: Mapping[str, Any]) -> dict[str, Any]:
    """A stored release view cut to what the engine's trace reads (``SystemFrozenView``)."""
    def wire_end(e: Mapping[str, Any]) -> dict[str, Any]:
        return {"end": e["end"], "occ": e.get("occ") or "", "conn": e.get("conn") or "",
                "termination": e.get("termination"), "pin": _pin(e["pin"]) if e.get("pin") else None}

    return {
        "occurrences": [{"id": o["id"], "name": o["name"], "kind": o["kind"],
                         "source": {k: v for k, v in (o.get("source") or {}).items() if v is not None},
                         "connectors": [{"name": c["name"], "pins": [_pin(p) for p in c.get("pins") or []]}
                                        for c in o.get("connectors") or []]}
                        for o in view.get("occurrences") or []],
        "connections": [{"id": c["id"], "a": _end(c["a"]), "b": _end(c["b"]),
                         "pins": [{"a": _pin(r["a"]), "b": _pin(r["b"])} for r in c.get("pins") or []]}
                        for c in view.get("connections") or []],
        "harnesses": [{"id": h["id"], "name": h["name"], "designators": dict(h.get("designators") or {}),
                       "nodes": [{"id": n["id"], "kind": n["kind"]} for n in h.get("nodes") or []],
                       "wires": [{"id": w["id"], "a": wire_end(w["a"]), "b": wire_end(w["b"])}
                                 for w in h.get("wires") or []]}
                      for h in view.get("harnesses") or []],
        "exports": [{"name": x["name"], "end": _end(x["end"])} for x in view.get("exports") or []],
    }


def pinned_scene(scene: Mapping[str, Any] | None, exact: Iterable[Mapping[str, Any]]) -> dict[str, Any] | None:
    """The engine's release scene (P3-02b) with each occurrence's exact source from :func:`resolved`, so a
    stored scene names full commits, as the release's ``resolved`` column does."""
    if scene is None:
        return None
    sources = {occ["id"]: occ["source"] for occ in exact}
    return {**scene, "occurrences": [{**occ, "source": sources.get(occ["occ"], occ["source"])}
                                     for occ in scene.get("occurrences") or []]}


def resolved(document: Mapping[str, Any], resolve_commit: Callable[[str, str], str | None]) -> list[dict[str, Any]]:
    """Each occurrence's exact source for a release: a board's full commit, a device's revision, a package's
    release. ``resolve_commit`` gives the full id of a pinned commit, or None to keep it as pinned."""
    exact = []
    for occ in document.get("occurrences") or []:
        source = dict(occ["source"])
        if occ["kind"] == "board":
            source["commit"] = resolve_commit(source["projectId"], source["commit"]) or source["commit"]
            source.pop("follow", None)
        exact.append({"id": occ["id"], "kind": occ["kind"], "source": source})
    return exact


def mpns(system_interface: Mapping[str, Any]) -> list[str]:
    """Every component MPN on a board, for the catalog lookup."""
    return sorted({str(c["mpn"]) for c in system_interface.get("components", ()) if c.get("mpn")})


#: Boards read at a full commit id, newest last: a commit's projections never change, and a system view
#: reads every board of the system each time. Bounded, so memory stays flat however many boards are viewed.
BOARD_CACHE_SIZE = 128
VIEW_CACHE_SIZE = 64
VIEW_CACHE_TTL_SECONDS = 3.0
_FULL_COMMIT = re.compile(r"[0-9a-f]{40}")
_boards: OrderedDict[tuple[str, str], tuple[dict[str, Any], dict[str, Any]]] = OrderedDict()
_board_paths: OrderedDict[tuple[str, str], tuple[Path, Path]] = OrderedDict()
_boards_lock = threading.Lock()


def load_board_paths(project_id: str, commit: str) -> tuple[Path, Path]:
    """Verified on-disk paths of a board's two projections at ``commit`` so the Rust worker reads them directly."""
    from app.services.design_bundle import consumer

    key = (project_id, commit)
    with _boards_lock:
        cached = _board_paths.get(key)
        if cached is not None and cached[0].is_file() and cached[1].is_file():
            _board_paths.move_to_end(key)
            return cached
    answer = consumer.bundle_read(CONSUMER, project_id, commit, (SYSTEM_INTERFACE, OCCURRENCES))
    root = answer.extract((SYSTEM_INTERFACE, OCCURRENCES))
    paths = (root / SYSTEM_INTERFACE, root / OCCURRENCES)
    if _FULL_COMMIT.fullmatch(commit):
        with _boards_lock:
            _board_paths[key] = paths
            while len(_board_paths) > BOARD_CACHE_SIZE:
                _board_paths.popitem(last=False)
    return paths


def load_board(project_id: str, commit: str) -> tuple[dict[str, Any], dict[str, Any]]:
    """A board's two projections at ``commit``; raises ``DesignDataPending`` / ``DesignDataFailed``. The
    caller must not change them: a board read at a full commit id is shared with later reads."""
    from app.services.design_bundle import consumer

    key = (project_id, commit)
    with _boards_lock:
        if key in _boards:
            _boards.move_to_end(key)
            return _boards[key]
    answer = consumer.bundle_read(CONSUMER, project_id, commit, (SYSTEM_INTERFACE, OCCURRENCES))
    board = (answer.json(SYSTEM_INTERFACE), answer.json(OCCURRENCES))
    if _FULL_COMMIT.fullmatch(commit):
        with _boards_lock:
            _boards[key] = board
            while len(_boards) > BOARD_CACHE_SIZE:
                _boards.popitem(last=False)
    return board


# ---------------------------------------------------------------- the engine


def _is_board_visible(role: Role, project_id: str) -> bool:
    """True unless ``project_id`` exists in a folder hidden from ``role``."""
    from app.services.workspace_connection import connect

    with connect() as conn:
        row = conn.execute(
            f"SELECT (f.id IS NULL OR {policy.folder_visible_sql('f')}) AS allowed "
            "FROM ws_projects p LEFT JOIN ws_folders f ON f.id = p.folder_id WHERE p.id = %(id)s",
            {"id": project_id, **policy.folder_visibility_params(role)},
        ).fetchone()
    return True if row is None else bool(row["allowed"])


def _is_system_visible(role: Role, system_id: str) -> bool:
    """True unless ``system_id`` exists in a folder hidden from ``role``."""
    from app.services.workspace_connection import connect

    with connect() as conn:
        row = conn.execute(
            f"SELECT ({policy.folder_visible_sql('f')}) AS allowed "
            "FROM ws_systems s LEFT JOIN ws_folders f ON f.id = s.folder_id WHERE s.id = %(id)s",
            {"id": system_id, **policy.folder_visibility_params(role)},
        ).fetchone()
    return True if row is None else bool(row["allowed"])


class Engine:
    """Gathers a system's sources and asks the engine; the readers are injected so tests feed sources directly."""

    def __init__(self, *, read_board: BoardReader, read_catalog: CatalogReader, read_release: ReleaseReader,
                 read_board_tip: TipReader = lambda project_id: None,
                 read_latest_release: LatestReleaseReader = lambda system_id: None,
                 can_read_board: Callable[[Role, str], bool] | None = None,
                 can_read_system: Callable[[Role, str], bool] | None = None,
                 run: Runner = run_cli,
                 read_board_paths: BoardPathReader | None = None,
                 serve_worker: SystemWorker | None = None,
                 cache_views: bool = False) -> None:
        self._read_board = read_board
        self._read_board_paths = read_board_paths
        self._read_catalog = read_catalog
        self._read_release = read_release
        self._read_board_tip = read_board_tip
        self._read_latest_release = read_latest_release
        self._can_read_board = can_read_board
        self._can_read_system = can_read_system
        self._run = run
        self._serve_worker = serve_worker
        self._cache_views = cache_views
        self._view_lock = threading.Lock()
        self._view_cache: OrderedDict[tuple[Any, ...], tuple[float, dict[str, Any]]] = OrderedDict()
        self._inflight: dict[tuple[Any, ...], threading.Event] = {}
        self._inflight_results: dict[tuple[Any, ...], tuple[dict[str, Any] | None, BaseException | None]] = {}

    def clear_view_cache(self) -> None:
        with self._view_lock:
            self._view_cache.clear()

    def _use_cached_boards(self) -> bool:
        return (
            self._serve_worker is not None
            and self._read_board_paths is not None
            and os.environ.get("PRISM_SYSTEMS_DISABLE_SERVE") != "1"
        )

    def _execute(self, request: dict[str, Any], board_paths: Mapping[str, tuple[Path, Path]] | None = None) -> dict[str, Any]:
        if self._use_cached_boards():
            assert self._serve_worker is not None
            def reload_missing(missing: list[str]) -> None:
                assert self._serve_worker is not None
                for key in missing:
                    paths = (board_paths or {}).get(key)
                    if paths is not None:
                        self._serve_worker.ensure_board_paths(key, paths[0], paths[1])
            return self._serve_worker.run(request, reload_missing=reload_missing if board_paths else None)
        return self._run(request)

    # -- sources

    def _board_allowed(self, role: Role | None, project_id: str) -> bool:
        return role is None or self._can_read_board is None or self._can_read_board(role, project_id)

    def _system_allowed(self, role: Role | None, system_id: str) -> bool:
        return role is None or self._can_read_system is None or self._can_read_system(role, system_id)

    def _board(self, project_id: str, commit: str, *, role: Role | None = None) -> dict[str, Any]:
        if not self._board_allowed(role, project_id):
            return {"status": "restricted", "detail": "access to this board is restricted"}
        try:
            si, occ = self._read_board(project_id, commit)
        except DesignDataPending:
            return {"status": "pending"}
        except DesignDataFailed as failure:
            return {"status": "failed", "detail": str(failure.detail)}
        except errors.DomainError as failure:
            return {"status": "failed", "detail": str(failure)}
        return {"status": "ready", "systemInterface": si, "occurrences": occ}

    def _board_cached(self, project_id: str, commit: str, *, role: Role | None = None) -> tuple[dict[str, Any], list[str], tuple[Path, Path] | None]:
        if not self._board_allowed(role, project_id):
            return {"status": "restricted", "detail": "access to this board is restricted"}, [], None
        assert self._read_board_paths is not None and self._serve_worker is not None
        try:
            si_path, occ_path = self._read_board_paths(project_id, commit)
        except DesignDataPending:
            return {"status": "pending"}, [], None
        except DesignDataFailed as failure:
            return {"status": "failed", "detail": str(failure.detail)}, [], None
        except errors.DomainError as failure:
            return {"status": "failed", "detail": str(failure)}, [], None
        key = f"{project_id}@{commit}"
        board_mpns = self._serve_worker.ensure_board_paths(key, si_path, occ_path)
        return {"status": "ready", "cached": True}, board_mpns, (si_path, occ_path)

    def _sources_with_paths(self, document: Mapping[str, Any], *, candidates: bool = False,
                            role: Role | None = None) -> tuple[dict[str, Any], dict[str, tuple[Path, Path]]]:
        """Everything the engine reads for ``document``, plus on-disk paths for worker cache-miss recovery."""
        occurrences = document.get("occurrences") or []
        boards: dict[str, dict[str, Any]] = {}
        board_mpns: dict[str, list[str]] = {}
        board_paths: dict[str, tuple[Path, Path]] = {}
        tips: dict[str, str] = {}
        cached_mode = self._use_cached_boards()
        for occ in (o for o in occurrences if o["kind"] == "board"):
            source = occ["source"]
            project_id = source["projectId"]
            commits = [source["commit"]]
            if source.get("follow") and self._board_allowed(role, project_id):
                tip = self._read_board_tip(project_id)
                if tip:
                    tips[project_id] = tip
                    if candidates:
                        commits.append(tip)
            for commit in commits:
                key = f"{project_id}@{commit}"
                if key not in boards:
                    if cached_mode:
                        entry, found_mpns, paths = self._board_cached(project_id, commit, role=role)
                        boards[key] = entry
                        if found_mpns:
                            board_mpns[key] = found_mpns
                        if paths is not None:
                            board_paths[key] = paths
                    else:
                        boards[key] = self._board(project_id, commit, role=role)
        releases: dict[str, dict[str, Any]] = {}
        latest_releases: dict[str, int] = {}
        for occ in (o for o in occurrences if o["kind"] == "package"):
            system_id, pinned = occ["source"]["systemId"], int(occ["source"]["release"])
            if not self._system_allowed(role, system_id):
                releases[f"{system_id}@{pinned}"] = {"restricted": True, "exports": [], "contains": []}
                continue
            numbers = [pinned]
            latest = self._read_latest_release(system_id)
            if latest is not None:
                latest_releases[system_id] = int(latest)
                if candidates:
                    numbers.append(int(latest))
            for number in dict.fromkeys(numbers):
                key = f"{system_id}@{number}"
                if key in releases:
                    continue
                release = self._read_release(system_id, number)
                if release is not None:
                    releases[key] = release_exports(release["view"], release.get("contains") or (),
                                                    release.get("scene"))
        return {"boards": boards, "releases": releases,
                "catalog": catalog_facts(self._catalog(occurrences, boards, candidates, harness_mpns(document), board_mpns)),
                "tips": tips, "latestReleases": latest_releases}, board_paths

    def sources(self, document: Mapping[str, Any], *, candidates: bool = False,
                role: Role | None = None) -> dict[str, Any]:
        """Everything the engine reads for ``document``. With ``candidates``, also each newer source
        (a followed board's tip, a device's latest released revision, a package's latest release)."""
        gathered, _ = self._sources_with_paths(document, candidates=candidates, role=role)
        return gathered

    def _catalog(self, occurrences: list[dict[str, Any]], boards: Mapping[str, Mapping[str, Any]],
                 candidates: bool, extra_mpns: Iterable[str] = (),
                 cached_board_mpns: Mapping[str, list[str]] | None = None) -> dict[str, Any]:
        board_side_mpns: set[str] = set()
        for key, b in boards.items():
            if b["status"] != "ready":
                continue
            if cached_board_mpns is not None and key in cached_board_mpns:
                board_side_mpns.update(cached_board_mpns[key])
            elif "systemInterface" in b:
                board_side_mpns.update(mpns(b["systemInterface"]))
        wanted_mpns = sorted({*board_side_mpns, *extra_mpns})
        devices = sorted({(o["source"]["componentId"], o["source"]["revisionId"])
                          for o in occurrences if o["kind"] == "device"})
        facts = self._read_catalog(wanted_mpns, devices)
        if not candidates:
            return facts
        newer = sorted({(c, str(d.get("latestReleased"))) for c, r in devices
                        for d in [(facts.get("devices") or {}).get(f"{c}|{r}") or {}]
                        if d.get("latestReleased") and d["latestReleased"] != r})
        return self._read_catalog(wanted_mpns, sorted({*devices, *newer})) if newer else facts

    # -- operations

    def _compute_view(self, system: Mapping[str, Any], *, wanted: Mapping[str, Any],
                      baseline: Mapping[str, Any] | None, role: Role | None) -> dict[str, Any]:
        both = [*(system["document"].get("occurrences") or []), *((baseline or {}).get("occurrences") or [])]
        harnesses = [*(system["document"].get("harnesses") or []), *((baseline or {}).get("harnesses") or [])]
        gathered, board_paths = self._sources_with_paths({"occurrences": both, "harnesses": harnesses}, role=role)
        operation: dict[str, Any] = {"kind": "view", "document": _text(system["document"]),
                                     "sources": gathered}
        if baseline is not None:
            operation["baseline"] = _text(baseline)
        if wanted:
            operation["filter"] = dict(wanted)
        result = self._execute({"schema": REQUEST_SCHEMA, "operation": operation}, board_paths=board_paths)
        view = result["view"]
        pending = view["status"] == "pending"
        answer = {"systemId": system["id"], "revision": system["revision"], "etag": system["etag"],
                  "retryAfterSeconds": RETRY_AFTER_SECONDS if pending else None, **view}
        if "delta" in result:
            answer["delta"] = result["delta"]
        return answer

    def view(self, system: Mapping[str, Any], *, filter: Mapping[str, Any] | None = None,
             baseline: Mapping[str, Any] | None = None, role: Role | None = None) -> dict[str, Any]:
        """The derived view of a stored system (``store`` shape), with its id, revision and status; with
        ``baseline``, also ``delta``, what changed from the baseline document (D25)."""
        wanted = {k: v for k, v in (filter or {}).items() if v}
        if not self._cache_views or baseline is not None:
            return self._compute_view(system, wanted=wanted, baseline=baseline, role=role)
        cache_key = (system["id"], system["revision"], tuple(sorted(wanted.items())), str(role))
        now = time.monotonic()
        leader = False
        event: threading.Event | None = None
        with self._view_lock:
            cached = self._view_cache.get(cache_key)
            if cached is not None and (now - cached[0]) <= VIEW_CACHE_TTL_SECONDS:
                self._view_cache.move_to_end(cache_key)
                return cached[1]
            event = self._inflight.get(cache_key)
            if event is None:
                event = threading.Event()
                self._inflight[cache_key] = event
                leader = True
        if not leader:
            event.wait(timeout=TIMEOUT_SECONDS)
            with self._view_lock:
                res, exc = self._inflight_results.get(cache_key, (None, None))
            if exc is not None:
                raise exc
            if res is not None:
                return res
            return self._compute_view(system, wanted=wanted, baseline=None, role=role)
        try:
            answer = self._compute_view(system, wanted=wanted, baseline=None, role=role)
        except BaseException as exc:
            with self._view_lock:
                self._inflight_results[cache_key] = (None, exc)
                self._inflight.pop(cache_key, None)
            event.set()
            raise
        with self._view_lock:
            if answer["status"] == "ready":
                self._view_cache[cache_key] = (time.monotonic(), answer)
                while len(self._view_cache) > VIEW_CACHE_SIZE:
                    self._view_cache.popitem(last=False)
            self._inflight_results[cache_key] = (answer, None)
            self._inflight.pop(cache_key, None)
        event.set()
        return answer

    def trace(
        self,
        system: Mapping[str, Any],
        pin: str,
        *,
        depth: str = "connector",
        bridge_passives: bool = False,
        role: Role | None = None,
    ) -> dict[str, Any]:
        """Trace ``pin`` (``occ/ref/pin`` or ``net:<id>``) through local nets, mates, harness wires,
        and nested packages, optionally expanding to silicon ICs, test points, and series passives."""
        gathered, board_paths = self._sources_with_paths(system["document"], role=role)
        operation: dict[str, Any] = {
            "kind": "trace",
            "document": _text(system["document"]),
            "sources": gathered,
            "pin": pin,
            "frozen": self._frozen(system["document"].get("occurrences") or [], role=role),
        }
        if depth != "connector":
            operation["depth"] = depth
        if bridge_passives:
            operation["bridgePassives"] = True
        result = self._execute({"schema": REQUEST_SCHEMA, "operation": operation}, board_paths=board_paths)
        trace = result.get("trace")
        if trace is None:
            raise errors.NotFound(f"No pin or net {pin} in this system", code="system_pin_not_found")
        return {"systemId": system["id"], "revision": system["revision"], "pin": pin, **trace}

    def _frozen(self, occurrences: Iterable[Mapping[str, Any]], *, role: Role | None = None) -> dict[str, dict[str, Any]]:
        """The stored view of every release the packages pin, at any depth, as a trace reads it."""
        found: dict[str, dict[str, Any]] = {}
        queue = [o["source"] for o in occurrences if o.get("kind") == "package"]
        while queue:
            source = queue.pop()
            if not self._system_allowed(role, source["systemId"]):
                continue
            key = f"{source['systemId']}@{int(source['release'])}"
            if key in found:
                continue
            release = self._read_release(source["systemId"], int(source["release"]))
            if release is None:
                continue
            found[key] = frozen_view(release["view"])
            queue.extend(o["source"] for o in found[key]["occurrences"] if o["kind"] == "package")
        return found

    def parts(self, system: Mapping[str, Any], occ_id: str, *, role: Role | None = None) -> dict[str, Any]:
        """Every component with pins on a board occurrence's pinned commit, in the board's order. Naming one
        in a connection, sub-port or export makes it a connector of the system (D35), whatever detection says."""
        occ = next((o for o in system["document"].get("occurrences") or [] if o["id"] == occ_id), None)
        if occ is None or occ["kind"] != "board":
            raise errors.NotFound(f"No board occurrence {occ_id} in this system", code="system_occurrence_not_found")
        board = self._board(occ["source"]["projectId"], occ["source"]["commit"], role=role)
        items = []
        for component in (board.get("systemInterface") or {}).get("components") or []:
            reference, pins = component.get("reference"), component.get("pins") or []
            if not isinstance(reference, str) or not reference or reference.startswith("#") or not pins:
                continue
            items.append({"reference": reference, "value": component.get("value") or "", "mpn": component.get("mpn"),
                          "libId": component.get("libId") or "", "footprint": component.get("footprint"),
                          "pins": len(pins)})
        return {"systemId": system["id"], "revision": system["revision"], "occurrence": occ_id,
                "status": board["status"], "items": items}

    def release(self, system: Mapping[str, Any], *, role: Role | None = None) -> dict[str, Any]:
        """What a release of ``system`` would freeze now: the whole view, every system its packages contain
        at any depth, and the blockers (``pending``, ``errors``, ``cycle``); none means it can be made."""
        gathered, board_paths = self._sources_with_paths(system["document"], role=role)
        result = self._execute({"schema": REQUEST_SCHEMA, "operation": {
            "kind": "release", "document": _text(system["document"]),
            "sources": gathered,
            "systemId": system["id"]}}, board_paths=board_paths)
        return {"view": result["view"], "contains": result["contains"], "scene": result.get("scene"),
                "blockers": result["blockers"]}

    def changes(self, system: Mapping[str, Any], *, occurrence: str | None = None,
                role: Role | None = None) -> dict[str, Any]:
        """Every available change of ``system``, or only ``occurrence``'s (design note §7, D19)."""
        occs = system["document"].get("occurrences") or []
        scoped = [o for o in occs if occurrence is None or o.get("id") == occurrence]
        # Only followed boards, devices, and packages can ever report an available change (sources.rs:candidates).
        has_updatable = any(
            o.get("kind") in ("device", "package")
            or (o.get("kind") == "board" and bool((o.get("source") or {}).get("follow")))
            for o in scoped
        )
        if not has_updatable:
            return {"systemId": system["id"], "revision": system["revision"], "etag": system["etag"],
                    "changes": []}
        gathered, board_paths = self._sources_with_paths(system["document"], candidates=True, role=role)
        operation: dict[str, Any] = {"kind": "changes", "document": _text(system["document"]),
                                     "sources": gathered}
        if occurrence:
            operation["occurrence"] = occurrence
        result = self._execute({"schema": REQUEST_SCHEMA, "operation": operation}, board_paths=board_paths)
        return {"systemId": system["id"], "revision": system["revision"], "etag": system["etag"],
                "changes": result["changes"]}


def default_engine() -> Engine:
    """The engine wired to the bundle store, the catalog and the workspace release table."""
    from app.services.component_catalog_service import catalog_service
    from app.services.workspace_connection import connect

    def read_release(system_id: str, number: int) -> dict[str, Any] | None:
        with connect() as conn:
            row = conn.execute("SELECT view, contains, scene FROM ws_system_releases "
                               "WHERE system_id = %s AND number = %s", (system_id, number)).fetchone()
        return None if row is None else {"view": dict(row["view"] or {}), "contains": list(row["contains"] or []),
                                         "scene": row["scene"]}

    def read_latest_release(system_id: str) -> int | None:
        with connect() as conn:
            row = conn.execute("SELECT max(number) AS latest FROM ws_system_releases WHERE system_id = %s",
                               (system_id,)).fetchone()
        return None if row is None or row["latest"] is None else int(row["latest"])

    return Engine(
        read_board=load_board,
        read_board_paths=load_board_paths,
        read_catalog=lambda wanted, devices: catalog_service.part_relations.system_parts(wanted, devices),
        read_release=read_release,
        read_board_tip=board_tip,
        read_latest_release=read_latest_release,
        can_read_board=_is_board_visible,
        can_read_system=_is_system_visible,
        serve_worker=default_worker(),
        cache_views=True,
    )


def full_commit(project_id: str, commit: str) -> str | None:
    """The full id of ``commit`` in the project's repository, or None when it cannot be read."""
    from app.services import project_revision

    try:
        return project_revision.resolve_commit(project_revision.locate_id(project_id), commit)
    except Exception:  # noqa: BLE001 - an unreadable checkout keeps the commit as pinned
        return None


def board_tip(project_id: str) -> str | None:
    """The tip of the branch a project imports, or None when it cannot be read (the board is not offered)."""
    from app.services import project_revision
    from app.services.workspace_service import workspace

    row = workspace.get_project_by_id(project_id)
    if not row:
        return None
    try:
        return project_revision.resolve_commit(project_revision.locate(row), project_revision.default_ref(row))
    except Exception:  # noqa: BLE001 - an unreadable checkout offers no change; the board itself still reads
        return None


__all__ = ["Engine", "HARNESS_FACTS", "OpRefused", "catalog_facts", "default_engine", "full_commit", "harness_mpns",
           "pinned_scene", "release_exports", "resolved", "run_cli"]
