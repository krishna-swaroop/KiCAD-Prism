"""The System Builder engine, in Rust: ``prism-kicad system`` (cli-spec.md §5.11).

The engine applies op batches, derives views, reviews changes and says what a
revision would freeze. It reads nothing itself: this module gathers each source
a request needs (boards from their design bundles, catalog facts, exported
revisions, branch tips), as the caller may see it, and returns the engine's
answer. The engine's logic lives in ``native/src/rs/prism-systems``.
"""

from __future__ import annotations

import json
import logging
import threading
import time
from collections import OrderedDict
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Callable, ContextManager, Iterable, Mapping

from app.core import errors
from app.core.roles import Role
from app.services.design_bundle import cli as bundle_cli
from app.services.design_bundle.errors import RETRY_AFTER_SECONDS, DesignDataFailed, DesignDataPending
from app.services.workspace_connection import connect as workspace_connection
from app.systems.access import Reader
from app.systems.document import harness_parts
from app.systems.worker import RawView, SystemWorker, default_worker

log = logging.getLogger(__name__)

REQUEST_SCHEMA = "prism.system_engine.request.a0"
SYSTEM_INTERFACE = "projections/system-interface.json"
OCCURRENCES = "projections/occurrences.json"
#: Every part of a board as KiCad's 3D export has it.
PARTS_MODEL = "viewer/models/components.glb"
CONSUMER = "SYSTEMS"
#: Boards whose extracted projections are remembered; a full commit's never change.
BOARD_CACHE_SIZE = 128
#: Exported revisions kept read; the database lets nobody change one.
REVISION_CACHE_SIZE = 64
#: Short TTL for git branch tip lookups across repeated view/scene/change polls.
_TIP_TTL_SECONDS = 5.0
_TIP_CACHE_SIZE = 256
_FULL_COMMIT = 40
#: How long a board's tall parts are kept: a missing 3D model may be exported again for the same commit.
_TALL_TTL_SECONDS = 300.0
#: Shorter negative cache for non-retryable 3D-parts read errors.
_TALL_FAILURE_TTL_SECONDS = 30.0

BoardPaths = tuple[Path, Path]


class OpRefused(errors.Invalid):
    """The first op of a batch that cannot be applied; nothing of the batch was."""

    code = "op_refused"

    def __init__(self, refusal: Mapping[str, Any]) -> None:
        super().__init__(f"{refusal['op']}: {refusal['detail']}", refused=dict(refusal))
        self.refusal = dict(refusal)


class EngineUnavailable(errors.Unavailable):
    code = "system_engine_unavailable"
    default_detail = "The system engine is not available"


def _text(document: Any) -> str:
    return json.dumps(document, ensure_ascii=False, separators=(",", ":"))


def _present(values: Mapping[str, Any], keys: Iterable[str]) -> dict[str, Any]:
    return {k: values[k] for k in keys if values.get(k) is not None}


def _retry_after(status: str) -> int | None:
    return RETRY_AFTER_SECONDS if status == "pending" else None


# ---------------------------------------------------------------- catalog facts in the engine's shape


def _part(part: Mapping[str, Any]) -> dict[str, Any]:
    kept = ("componentId", "mpn", "name", "manufacturer", "mount", "datum", "datumError", "footprintDatums", "partSets", "pinout")
    slim = {**_present(part, kept), "connector": bool(part.get("connector"))}
    if part.get("harness"):
        slim["harness"] = _present(part["harness"], ("role", "contactFamily", "gaugeMinAwg", "gaugeMaxAwg", "areaMinMm2", "areaMaxMm2",
                                                     "odMm", "diameterMinMm", "diameterMaxMm", "shrinkRatio", "wallMm",
                                                     "stripMm", "insertionMm", "entryMm",
                                                     "voltageV", "bendRadiusMm"))
    return slim


def _device_connector(connector: Mapping[str, Any]) -> dict[str, Any]:
    slim = _present(connector, ("name", "datum"))
    if connector.get("part"):
        slim["part"] = connector["part"]
    if connector.get("matingParts"):
        slim["matingParts"] = [str(m) for m in connector["matingParts"]]
    if connector.get("contacts"):
        slim["contacts"] = [str(m) for m in connector["contacts"]]
    if connector.get("backshell"):
        slim["backshell"] = str(connector["backshell"])
    slim["pins"] = [{"pin": str(p["pin"]), **_present(p, ("name", "type", "joined"))} for p in connector.get("pins") or []]
    slim["pads"] = [{"pin": str(p["pin"]), "x": p["x"], "y": p["y"]} for p in connector.get("pads") or []]
    return slim


def _device(device: Mapping[str, Any]) -> dict[str, Any]:
    interface = device.get("interface") or {}
    is_device = bool(device.get("found") and device.get("isDevice") and interface)
    return {
        "found": bool(device.get("found")),
        "isDevice": is_device,
        "connectors": [_device_connector(c) for c in interface.get("connectors") or []] if is_device else [],
        "errors": [{"code": str(e.get("code") or ""), "message": str(e.get("message") or "")}
                   for e in device.get("errors") or []],
        **_present(device, ("latestReleased",)),
    }


def catalog_facts(facts: Mapping[str, Any]) -> dict[str, Any]:
    """``system_parts.gather``'s answer as the engine's ``SystemCatalog``."""
    pair_keys = ("matedGapMm", "matedGapTolMm", "keyRelation", "pinMap")
    return {
        "parts": {key: _part(part) for key, part in (facts.get("parts") or {}).items()},
        "devices": {key: _device(device) for key, device in (facts.get("devices") or {}).items()},
        "pairs": {key: _present(pair, pair_keys) for key, pair in (facts.get("pairs") or {}).items() if pair},
    }


# ---------------------------------------------------------------- boards

_board_paths: OrderedDict[tuple[str, str], BoardPaths] = OrderedDict()
_boards_lock = threading.Lock()


def load_board_paths(project_id: str, commit: str) -> BoardPaths:
    """A board's two projections at ``commit``, on disk; raises ``DesignDataPending`` or ``DesignDataFailed``."""
    from app.services.design_bundle import consumer

    key = (project_id, commit)
    with _boards_lock:
        cached = _board_paths.get(key)
        if cached is not None and all(path.is_file() for path in cached):
            _board_paths.move_to_end(key)
            return cached
    answer = consumer.bundle_read(CONSUMER, project_id, commit, (SYSTEM_INTERFACE, OCCURRENCES))
    root = answer.extract((SYSTEM_INTERFACE, OCCURRENCES))
    paths = (root / SYSTEM_INTERFACE, root / OCCURRENCES)
    if len(commit) == _FULL_COMMIT:
        with _boards_lock:
            _board_paths[key] = paths
            while len(_board_paths) > BOARD_CACHE_SIZE:
                _board_paths.popitem(last=False)
    return paths


def load_parts_model(project_id: str, commit: str) -> Path | None:
    """A board's parts in 3D at ``commit``, on disk, or None when it will have none. Raises ``DesignDataPending``
    while they may still come; asking builds nothing, since only a harness's estimated way depends on them."""
    from app.services.design_bundle import reader

    opened = reader.open_revision(project_id, commit)
    if opened.absent:
        return None
    state = opened.readiness([PARTS_MODEL])[PARTS_MODEL].state
    if state == "ready":
        return opened.extract([PARTS_MODEL]) / PARTS_MODEL
    if state == "pending" and not opened.failure:
        raise DesignDataPending([PARTS_MODEL])
    return None


# ---------------------------------------------------------------- the engine


class _Gathering:
    """The sources of one request, read once each and as one caller may see them."""

    def __init__(self, engine: "Engine", role: Role, *, tall: bool = False, reader: Reader | None = None) -> None:
        self._engine = engine
        #: Whether the boards come with their tall parts, and whether those of every board are known.
        self._tall = tall
        self.settled = True
        self.reader: Reader = reader if reader is not None else engine.reader(role)
        self.boards: dict[str, dict[str, Any]] = {}
        self.paths: dict[str, BoardPaths] = {}
        self.mpns: set[str] = set()
        self._revisions: dict[tuple[str, int], dict[str, Any] | None] = {}
        self._tree_preloaded: set[tuple[str, int]] = set()
        self._tall_results: dict[tuple[str, str], list[dict[str, Any]] | None] = {}

    def board(self, project_id: str, commit: str) -> dict[str, Any]:
        key = f"{project_id}@{commit}"
        if key not in self.boards:
            self.preload_boards([(project_id, commit)])
        return self.boards[key]

    def preload_boards(self, items: Iterable[tuple[str, str]]) -> None:
        """Resolve board paths one by one, then upload all missing boards to the worker in parallel."""
        resolved: dict[str, tuple[str, str, BoardPaths]] = {}
        for project_id, commit in items:
            key = f"{project_id}@{commit}"
            if key in self.boards or key in resolved:
                continue
            if not self.reader.board(project_id):
                self.boards[key] = {"status": "restricted", "detail": "you do not have access to this board"}
                continue
            try:
                paths = self._engine.read_board_paths(project_id, commit)
            except DesignDataPending:
                self.boards[key] = {"status": "pending"}
            except DesignDataFailed as failure:
                self.boards[key] = {"status": "failed", "detail": str(failure.detail)}
            except errors.DomainError as failure:
                self.boards[key] = {"status": "failed", "detail": str(failure)}
            except LookupError:
                self.boards[key] = {"status": "failed", "detail": "its project no longer exists"}
            else:
                resolved[key] = (project_id, commit, paths)
        if not resolved:
            return
        to_load = {key: paths for key, (_pid, _commit, paths) in resolved.items()}
        try:
            ensure_many = getattr(self._engine.worker, "ensure_boards", None)
            if ensure_many is not None:
                loaded_map = ensure_many(to_load)
            else:
                loaded_map = {}
                for key, paths in to_load.items():
                    try:
                        loaded_map[key] = self._engine.worker.ensure_board_paths(key, *paths)
                    except bundle_cli.CliFailure as failure:
                        if failure.retryable:
                            raise
                        loaded_map[key] = failure
        except bundle_cli.CliUnavailable as failure:
            raise EngineUnavailable() from failure
        except bundle_cli.CliFailure as failure:
            if failure.retryable:
                raise EngineUnavailable("The system engine stopped; try again") from failure
            raise
        ready_boards: list[tuple[str, str, str]] = []
        for key, (project_id, commit, paths) in resolved.items():
            loaded = loaded_map[key]
            if isinstance(loaded, bundle_cli.CliFailure):
                if loaded.retryable:
                    raise EngineUnavailable("The system engine stopped; try again") from loaded
                self.boards[key] = {"status": "failed", "detail": "its design data cannot be read"}
            else:
                self.mpns.update(loaded)
                self.paths[key] = paths
                ready_boards.append((key, project_id, commit))
        if self._tall and ready_boards:
            self.preload_tall_parts((pid, commit) for _key, pid, commit in ready_boards)
        for key, project_id, commit in ready_boards:
            self.boards[key] = {"status": "ready", "cached": True, **self._tall_parts(project_id, commit)}

    def preload_tall_parts(self, items: Iterable[tuple[str, str]]) -> None:
        if not self._tall:
            return
        missing = [pair for pair in dict.fromkeys(items) if pair not in self._tall_results]
        if missing:
            self._tall_results.update(self._engine.tall_parts_many(missing))

    def _tall_parts(self, project_id: str, commit: str) -> dict[str, Any]:
        """``tallParts`` of a board the caller may see, when they are wanted and there are any."""
        if not self._tall:
            return {}
        key = (project_id, commit)
        if key not in self._tall_results:
            self._tall_results[key] = self._engine.tall_parts(project_id, commit)
        found = self._tall_results[key]
        self.settled = self.settled and found is not None
        return {"tallParts": found} if found else {}

    def stored(self, system_id: str, number: int) -> dict[str, Any] | None:
        key = (system_id, number)
        if key not in self._revisions:
            self._revisions[key] = self._engine.read_revision(system_id, number)
        return self._revisions[key]

    def preload_revisions(self, pairs: Iterable[tuple[str, int]]) -> None:
        missing = sorted({pair for pair in pairs if pair not in self._revisions})
        if missing:
            self._revisions.update(self._engine.read_revisions(missing))

    def revision(self, system_id: str, number: int) -> dict[str, Any] | None:
        """An exported revision as the engine's ``SystemRevision``; its ports from boards the caller cannot
        see keep their names and lose their pins, and the boards lose their size."""
        if not self.reader.system(system_id):
            return {"restricted": True, "exports": [], "contains": []}
        stored = self.stored(system_id, number)
        if stored is None:
            return None
        inner_occs = stored["view"].get("occurrences") or []
        if (system_id, number) not in self._tree_preloaded:
            self._tree_preloaded.add((system_id, number))
            self.preload_tree(inner_occs)
        exports = []
        for export in stored["view"].get("exports") or []:
            port = {k: export.get(k) for k in ("id", "name", "end", "pins", "connector", "path")}
            port["path"] = list(port["path"] or [])
            exports.append({**port, "pins": [], "connector": None}
                           if self._hidden(stored["view"], export.get("end") or {}) else port)
        shown = {o["id"] for o in inner_occs if self._sees_all_loaded([o])}
        shown |= {b["id"] for b in stored.get("bodies") or []}
        boards = {o["id"]: {"board": o["name"], **self._tall_parts(o["source"]["projectId"], o["source"]["commit"])}
                  for o in inner_occs if o["kind"] == "board" and o["id"] in shown}
        places = [{**_present(place, ("translationMm", "rotation")),
                   **({**_present(place, ("boundsMm",)), **boards.get(place["id"], {})} if place["id"] in shown else {})}
                  for place in stored["view"].get("places") or []]
        return {"exports": exports, "contains": sorted(set(stored["contains"])), "places": places}

    def _hidden(self, view: Mapping[str, Any], end: Mapping[str, Any]) -> bool:
        occ = next((o for o in view.get("occurrences") or [] if o["id"] == end.get("occ")), None)
        if occ is None:
            return True
        source = occ["source"]
        if occ["kind"] == "board":
            return not self.reader.board(source["projectId"])
        if occ["kind"] == "device":
            return False
        inner = self.stored(source["systemId"], int(source["revision"])) if self.reader.system(source["systemId"]) else None
        port = next((e for e in (inner or {"view": {}})["view"].get("exports") or [] if e["name"] == end.get("conn")), None)
        return inner is None or port is None or self._hidden(inner["view"], port.get("end") or {})

    def unseen(self, occurrences: Iterable[Mapping[str, Any]]) -> tuple[Callable[[str, str], bool], set[str]] | None:
        """Which connectors' pins the caller may not see, and the occurrences that hold them; None when they see all."""
        items = list(occurrences)
        self.preload_tree(items)
        held = [o for o in items if not self._sees_all_loaded([o])]
        if not held:
            return None
        ids, known = {o["id"] for o in held}, dict[tuple[str, str], bool]()

        def hidden(occ: str, conn: str) -> bool:
            if occ not in ids:
                return False
            if (occ, conn) not in known:
                known[occ, conn] = self._hidden({"occurrences": held}, {"occ": occ, "conn": conn})
            return known[occ, conn]

        return hidden, ids

    def preload(self, occurrences: Iterable[Mapping[str, Any]]) -> None:
        """Batch-fetch folder visibility for all boards and packages directly in ``occurrences``."""
        boards: set[str] = set()
        systems: set[str] = set()
        for occ in occurrences:
            source = occ.get("source") or {}
            if occ.get("kind") == "board" and source.get("projectId"):
                boards.add(str(source["projectId"]))
            elif occ.get("kind") == "package" and source.get("systemId"):
                systems.add(str(source["systemId"]))
        if boards or systems:
            self.reader.preload(boards, systems)

    def preload_tree(self, occurrences: Iterable[Mapping[str, Any]]) -> tuple[set[str], set[str]]:
        """Breadth-first batch preload of folder visibility and stored revisions across nested packages."""
        boards: set[str] = set()
        systems: set[str] = set()
        seen_revs: set[tuple[str, int]] = set()
        waiting = list(occurrences)
        while waiting:
            chunk = waiting
            waiting = []
            chunk_boards: set[str] = set()
            chunk_systems: set[str] = set()
            for occ in chunk:
                source = occ.get("source") or {}
                if occ.get("kind") == "board" and source.get("projectId"):
                    chunk_boards.add(str(source["projectId"]))
                elif occ.get("kind") == "package" and source.get("systemId"):
                    chunk_systems.add(str(source["systemId"]))
            boards |= chunk_boards
            systems |= chunk_systems
            if chunk_boards or chunk_systems:
                self.reader.preload(chunk_boards, chunk_systems)
            level_revs: list[tuple[str, int]] = []
            for occ in chunk:
                source = occ.get("source") or {}
                if occ.get("kind") == "package" and source.get("systemId"):
                    sid = str(source["systemId"])
                    rev = int(source.get("revision") or 0)
                    key = (sid, rev)
                    if self.reader.system(sid) and key not in seen_revs:
                        seen_revs.add(key)
                        level_revs.append(key)
            if level_revs:
                self.preload_revisions(level_revs)
                for key in level_revs:
                    self._tree_preloaded.add(key)
                    inner = self._revisions.get(key)
                    if inner is not None:
                        waiting.extend(inner["view"].get("occurrences") or [])
        return boards, systems

    def _sees_all_loaded(self, occurrences: Iterable[Mapping[str, Any]]) -> bool:
        for occ in occurrences:
            source = occ["source"]
            if occ["kind"] == "board" and not self.reader.board(source["projectId"]):
                return False
            if occ["kind"] == "package":
                if not self.reader.system(source["systemId"]):
                    return False
                inner = self.stored(source["systemId"], int(source["revision"]))
                if inner is not None and not self._sees_all_loaded(inner["view"].get("occurrences") or []):
                    return False
        return True

    def sees_all(self, occurrences: Iterable[Mapping[str, Any]]) -> bool:
        """Whether the caller may see every board under ``occurrences``, at any depth."""
        items = list(occurrences)
        self.preload_tree(items)
        return self._sees_all_loaded(items)


@dataclass
class _CachedView:
    """A cached derived view: raw JSON bytes from the engine, parsed into a dict only when a caller needs one."""

    expires_at: float
    status: str
    raw: bytes | None = None
    parsed: dict[str, Any] | None = None

    def as_dict(self) -> dict[str, Any]:
        if self.parsed is None:
            assert self.raw is not None
            data = json.loads(self.raw.decode("utf-8"))
            data["retryAfterSeconds"] = _retry_after(self.status)
            self.parsed = data
        return self.parsed

    def as_raw(self) -> bytes:
        if self.raw is None:
            assert self.parsed is not None
            body = {k: v for k, v in self.parsed.items() if k != "retryAfterSeconds"}
            self.raw = _text(body).encode("utf-8")
        return self.raw


class Engine:
    """Gathers a system's sources and asks the engine. The readers are injected so tests can feed them."""

    def __init__(self, *, read_board_paths: Callable[[str, str], BoardPaths],
                 read_catalog: Callable[[list[str], list[tuple[str, str]], list[str] | None], dict[str, Any]],
                 read_board_tip: Callable[[str], str | None] = lambda project_id: None,
                 connect: Callable[[], ContextManager[Any]] = workspace_connection,
                 read_parts_model: Callable[[str, str], Path | None] = lambda project_id, commit: None,
                 worker: SystemWorker | None = None,
                 view_cache_ttl: float = 0.0,
                 view_cache_max: int = 32) -> None:
        self.read_board_paths = read_board_paths
        self.worker = worker or default_worker()
        self._read_catalog = read_catalog
        self._read_parts_model = read_parts_model
        self._tall_kept: OrderedDict[tuple[str, str], tuple[float, list[dict[str, Any]]]] = OrderedDict()
        self._tall_lock = threading.Lock()
        self._read_board_tip = read_board_tip
        self._connect = connect
        self._kept_revisions: OrderedDict[tuple[str, int], dict[str, Any]] = OrderedDict()
        self._revisions_lock = threading.Lock()
        self._view_cache_ttl = float(view_cache_ttl)
        self._view_cache_max = max(1, int(view_cache_max))
        self._view_cache: OrderedDict[tuple[Any, ...], _CachedView] = OrderedDict()
        self._view_cache_lock = threading.Lock()

    def _keep_tall(self, key: tuple[str, str], found: list[dict[str, Any]], ttl: float) -> None:
        with self._tall_lock:
            self._tall_kept[key] = (time.monotonic() + ttl, found)
            while len(self._tall_kept) > BOARD_CACHE_SIZE:
                self._tall_kept.popitem(last=False)

    def tall_parts_many(self, items: Iterable[tuple[str, str]]) -> dict[tuple[str, str], list[dict[str, Any]] | None]:
        """Read tall parts for several boards, running uncached GLB models through the worker together."""
        unique = list(dict.fromkeys(items))
        if not unique:
            return {}
        results: dict[tuple[str, str], list[dict[str, Any]] | None] = {}
        missing: list[tuple[str, str]] = []
        now = time.monotonic()
        with self._tall_lock:
            for key in unique:
                kept = self._tall_kept.get(key)
                if kept is not None and kept[0] > now:
                    self._tall_kept.move_to_end(key)
                    results[key] = kept[1]
                else:
                    missing.append(key)
        if not missing:
            return results
        to_run: dict[str, Path] = {}
        key_by_str: dict[str, tuple[str, str]] = {}
        for project_id, commit in missing:
            key = (project_id, commit)
            try:
                model = self._read_parts_model(project_id, commit)
            except DesignDataPending:
                results[key] = None
            except (LookupError, ValueError, OSError, errors.DomainError):
                log.warning("no 3D parts for %s@%s", project_id, commit, exc_info=True)
                if len(commit) == _FULL_COMMIT:
                    self._keep_tall(key, [], _TALL_FAILURE_TTL_SECONDS)
                results[key] = []
            else:
                if model is None:
                    if len(commit) == _FULL_COMMIT:
                        self._keep_tall(key, [], _TALL_TTL_SECONDS)
                    results[key] = []
                else:
                    skey = f"{project_id}@{commit}"
                    to_run[skey] = model
                    key_by_str[skey] = key
        if not to_run:
            return results
        try:
            many = getattr(self.worker, "tall_parts_many", None)
            if many is not None:
                outcomes = many(to_run)
            else:
                outcomes = {}
                for skey, path in to_run.items():
                    try:
                        outcomes[skey] = self.worker.tall_parts(path)
                    except (bundle_cli.CliUnavailable, bundle_cli.CliFailure) as failure:
                        outcomes[skey] = failure
        except (bundle_cli.CliUnavailable, bundle_cli.CliFailure):
            log.warning("no 3D parts for batch of %d boards", len(to_run), exc_info=True)
            for key in key_by_str.values():
                results[key] = []
            return results
        for skey, outcome in outcomes.items():
            key = key_by_str[skey]
            project_id, commit = key
            if isinstance(outcome, (bundle_cli.CliUnavailable, bundle_cli.CliFailure)):
                log.warning("no 3D parts for %s@%s: %s", project_id, commit, outcome)
                if isinstance(outcome, bundle_cli.CliFailure) and not outcome.retryable and len(commit) == _FULL_COMMIT:
                    self._keep_tall(key, [], _TALL_FAILURE_TTL_SECONDS)
                results[key] = []
            else:
                if len(commit) == _FULL_COMMIT:
                    self._keep_tall(key, outcome, _TALL_TTL_SECONDS)
                results[key] = outcome
        return results

    def tall_parts(self, project_id: str, commit: str) -> list[dict[str, Any]] | None:
        """The parts a harness has to go round on a board, or None while its 3D parts are not there yet."""
        return self.tall_parts_many([(project_id, commit)])[(project_id, commit)]

    def invalidate_view_cache(self, system_id: str | None = None) -> None:
        with self._view_cache_lock:
            if system_id is None:
                self._view_cache.clear()
                return
            for key in [k for k in self._view_cache if k[0] == system_id]:
                self._view_cache.pop(key, None)

    def _visibility_key(self, occurrences: Iterable[Mapping[str, Any]], role: Role, *,
                        reader: Reader | None = None) -> tuple[Any, ...]:
        """Compute the live visibility key for ``role`` across ``occurrences`` and nested packages."""
        if role == "admin":
            return ("admin",)
        gathering = _Gathering(self, role, reader=reader)
        boards, systems = gathering.preload_tree(occurrences)
        return (
            tuple(sorted((pid, gathering.reader.board(pid)) for pid in boards)),
            tuple(sorted((sid, gathering.reader.system(sid)) for sid in systems)),
        )

    def reader(self, role: Role) -> Reader:
        return Reader(role, self._connect)

    # -- stored revisions

    def read_revisions(self, pairs: Iterable[tuple[str, int]]) -> dict[tuple[str, int], dict[str, Any] | None]:
        """Batch-fetch exported revisions, shared between callers: read them, never change them."""
        wanted = sorted(set(pairs))
        if not wanted:
            return {}
        results: dict[tuple[str, int], dict[str, Any] | None] = {}
        missing: list[tuple[str, int]] = []
        with self._revisions_lock:
            for key in wanted:
                if key in self._kept_revisions:
                    self._kept_revisions.move_to_end(key)
                    results[key] = self._kept_revisions[key]
                else:
                    missing.append(key)
        if missing:
            loaded = self._load_revisions(missing)
            with self._revisions_lock:
                for key in missing:
                    found = loaded.get(key)
                    results[key] = found
                    if found is not None:
                        self._kept_revisions[key] = found
                        while len(self._kept_revisions) > REVISION_CACHE_SIZE:
                            self._kept_revisions.popitem(last=False)
        return results

    def read_revision(self, system_id: str, number: int) -> dict[str, Any] | None:
        """An exported revision, shared between callers: read it, never change it."""
        return self.read_revisions([(system_id, number)])[(system_id, number)]

    def _load_revisions(self, pairs: list[tuple[str, int]]) -> dict[tuple[str, int], dict[str, Any]]:
        system_ids = [sid for sid, _ in pairs]
        numbers = [num for _, num in pairs]
        with self._connect() as conn:
            rows = conn.execute(
                "SELECT r.system_id, r.number, r.view, r.contains, r.document -> 'bodies' AS bodies,"
                " r.document -> 'assemblyParts' AS parts FROM ws_system_revisions r"
                " JOIN unnest(%s::text[], %s::int[]) AS t(system_id, number)"
                " ON r.system_id = t.system_id AND r.number = t.number",
                (system_ids, numbers),
            ).fetchall()
        return {
            (str(row["system_id"]), int(row["number"])): {
                "view": dict(row["view"]), "contains": list(row["contains"]),
                "bodies": list(row["bodies"] or []), "parts": dict(row["parts"] or {}),
            }
            for row in rows
        }

    def _latest_revisions(self, system_ids: Iterable[str]) -> dict[str, int]:
        ids = sorted(set(system_ids))
        if not ids:
            return {}
        with self._connect() as conn:
            rows = conn.execute(
                "SELECT system_id, max(number) AS latest FROM ws_system_revisions"
                " WHERE system_id = ANY(%s) GROUP BY system_id",
                (ids,),
            ).fetchall()
        return {str(row["system_id"]): int(row["latest"]) for row in rows if row["latest"] is not None}

    # -- sources

    def _gather(self, occurrences: list[dict[str, Any]], role: Role, *,
                harness: set[str] | None = None, candidates: bool = False, newer: bool = False,
                tall: bool = False, latest_revisions: bool = False,
                reader: Reader | None = None) -> tuple[dict[str, Any], _Gathering]:
        """Everything the engine reads for ``occurrences``. With ``newer``, also which followed boards have a newer
        commit, and with ``candidates`` each newer source: a followed board's tip, a device's latest released
        revision, a package's latest revision. ``harness`` is ``harness_parts``, and ``tall`` asks for the parts a harness
        has to go round."""
        gathering = _Gathering(self, role, tall=tall, reader=reader)
        gathering.preload_tree(occurrences)
        tips: dict[str, str] = {}
        branch_tips: dict[str, str | None] = {}
        revisions: dict[str, dict[str, Any]] = {}
        latest: dict[str, int] = {}
        if latest_revisions or candidates:
            package_sids = sorted({
                str(occ["source"]["systemId"]) for occ in occurrences
                if occ["kind"] == "package" and gathering.reader.system(str(occ["source"]["systemId"]))
            })
            latest = self._latest_revisions(package_sids)
            if candidates and latest:
                candidate_pairs = [(sid, num) for sid, num in latest.items()]
                gathering.preload_revisions(candidate_pairs)
                candidate_occs = [
                    o for pair in candidate_pairs
                    for stored in [gathering.stored(*pair)] if stored is not None
                    for o in stored["view"].get("occurrences") or []
                ]
                if candidate_occs:
                    gathering.preload_tree(candidate_occs)
        board_pairs: list[tuple[str, str]] = []
        package_pairs: list[tuple[str, int]] = []
        for occ in occurrences:
            source = occ["source"]
            if occ["kind"] == "board":
                project_id = source["projectId"]
                board_pairs.append((project_id, source["commit"]))
                if (newer or candidates) and source.get("follow") and gathering.reader.board(project_id):
                    if project_id not in branch_tips:
                        branch_tips[project_id] = self._read_board_tip(project_id)
                    tip = branch_tips[project_id]
                    if tip:
                        tips[project_id] = tip
                        if candidates:
                            board_pairs.append((project_id, tip))
            elif occ["kind"] == "package":
                system_id, numbers = source["systemId"], [int(source["revision"])]
                newest = latest.get(system_id)
                if candidates and newest is not None and newest not in numbers:
                    numbers.append(newest)
                for number in numbers:
                    package_pairs.append((system_id, number))
        if board_pairs:
            gathering.preload_boards(board_pairs)
        if tall and package_pairs:
            inner_boards = [
                (o["source"]["projectId"], o["source"]["commit"])
                for sid, num in dict.fromkeys(package_pairs)
                if gathering.reader.system(sid)
                for stored in [gathering.stored(sid, num)] if stored is not None
                for o in stored["view"].get("occurrences") or []
                if o["kind"] == "board" and gathering.reader.board(o["source"]["projectId"])
            ]
            if inner_boards:
                gathering.preload_tall_parts(inner_boards)
        for system_id, number in package_pairs:
            rev_key = f"{system_id}@{number}"
            if rev_key not in revisions:
                found = gathering.revision(system_id, number)
                if found is not None:
                    revisions[rev_key] = found
        catalog = catalog_facts(self._catalog(occurrences, sorted(gathering.mpns), harness, candidates))
        return {"boards": gathering.boards, "revisions": revisions, "catalog": catalog, "tips": tips,
                "latestRevisions": latest}, gathering

    def _catalog(self, occurrences: Iterable[Mapping[str, Any]], mpns: list[str], harness: set[str] | None,
                 candidates: bool) -> dict[str, Any]:
        devices = sorted({(o["source"]["componentId"], o["source"]["revisionId"])
                          for o in occurrences if o["kind"] == "device" and o["source"]})
        wanted = None if harness is None else sorted(harness)
        facts = self._read_catalog(mpns, devices, wanted)
        if not candidates:
            return facts
        newer = {(c, str(found["latestReleased"])) for c, r in devices
                 for found in [(facts.get("devices") or {}).get(f"{c}|{r}") or {}]
                 if found.get("latestReleased") and found["latestReleased"] != r}
        return self._read_catalog(mpns, sorted({*devices, *newer}), wanted) if newer else facts

    def _packages(self, gathering: _Gathering, occurrences: Iterable[Mapping[str, Any]]) -> dict[str, str]:
        """The frozen view of each package revision under ``occurrences`` the caller may open, at any depth. Every
        board in them joins the gathered ones, so the engine knows which stay closed."""
        packages: dict[str, str] = {}
        nested_boards: list[tuple[str, str]] = []
        waiting = list(occurrences)
        while waiting:
            occ = waiting.pop()
            source = occ["source"]
            if occ["kind"] == "board":
                nested_boards.append((source["projectId"], source["commit"]))
            elif occ["kind"] == "package" and gathering.reader.system(source["systemId"]):
                key, stored = f"{source['systemId']}@{source['revision']}", None
                if key not in packages:
                    stored = gathering.stored(source["systemId"], int(source["revision"]))
                if stored is not None:
                    packages[key] = _text({k: stored["view"].get(k) or []
                                           for k in ("occurrences", "connections", "exports", "harnesses", "patches")})
                    waiting += stored["view"].get("occurrences") or []
        if nested_boards:
            gathering.preload_boards(nested_boards)
        return packages

    # -- operations

    def _reload_fn(self, paths: Mapping[str, BoardPaths] | None) -> Callable[[list[str]], None]:
        def reload(missing: list[str]) -> None:
            if not paths:
                return
            wanted = {key: paths[key] for key in missing if key in paths}
            if not wanted:
                return
            ensure_many = getattr(self.worker, "ensure_boards", None)
            if ensure_many is not None:
                ensure_many(wanted)
            else:
                for key, pair in wanted.items():
                    self.worker.ensure_board_paths(key, *pair)

        return reload

    def _ask(self, operation: dict[str, Any], paths: Mapping[str, BoardPaths] | None = None) -> dict[str, Any]:
        try:
            return self.worker.run({"schema": REQUEST_SCHEMA, "operation": operation}, reload_missing=self._reload_fn(paths))
        except bundle_cli.CliUnavailable as failure:
            raise EngineUnavailable() from failure
        except bundle_cli.CliFailure as failure:
            if not failure.retryable:
                raise
            raise EngineUnavailable("The system engine stopped; try again") from failure

    def _ask_raw_view(self, operation: dict[str, Any], paths: Mapping[str, BoardPaths] | None = None) -> RawView | dict[str, Any]:
        run_raw = getattr(self.worker, "run_raw_view", None)
        try:
            if run_raw is not None:
                return run_raw({"schema": REQUEST_SCHEMA, "operation": operation}, reload_missing=self._reload_fn(paths))
            return self.worker.run({"schema": REQUEST_SCHEMA, "operation": operation}, reload_missing=self._reload_fn(paths))
        except bundle_cli.CliUnavailable as failure:
            raise EngineUnavailable() from failure
        except bundle_cli.CliFailure as failure:
            if not failure.retryable:
                raise
            raise EngineUnavailable("The system engine stopped; try again") from failure

    def apply(self, document: Mapping[str, Any], ops: list[Any], *, actor: str, now: str, role: Role,
              nesting: Mapping[str, Any], connecting: Mapping[str, Any] | None,
              reader: Reader | None = None) -> dict[str, Any]:
        """The document after every op, in order; raises :class:`OpRefused` for the first that cannot be applied.

        ``nesting`` refuses a package that would make the system contain itself. ``connecting``
        (``document.placed``) names the occurrences to read when the batch joins connectors."""
        operation: dict[str, Any] = {"kind": "apply", "document": _text(document), "ops": _text(ops), "actor": actor,
                                     "now": now, "nesting": dict(nesting)}
        paths = None
        if connecting is not None:
            operation["sources"], gathering = self._gather(
                connecting["occurrences"], role, harness=connecting["harness"], newer=connecting["newer"],
                latest_revisions=connecting["newer"], reader=reader)
            paths = gathering.paths
        result = self._ask(operation, paths)
        if result["kind"] == "refused":
            raise OpRefused(result["refusal"])
        return json.loads(result["document"])

    def _derive_view(self, document: Mapping[str, Any], *, role: Role, filter: Mapping[str, Any] | None = None,
                     system_id: str | None = None, etag: str | None = None,
                     reader: Reader | None = None) -> tuple[str, int | None, _CachedView]:
        wanted = {k: v for k, v in (filter or {}).items() if v}
        occurrences = list(document.get("occurrences") or [])
        shared = reader if reader is not None else self.reader(role)
        cache_key: tuple[Any, ...] | None = None
        if self._view_cache_ttl > 0 and system_id and etag:
            vis_key = self._visibility_key(occurrences, role, reader=shared)
            filter_key = tuple(sorted(wanted.items()))
            cache_key = (system_id, etag, vis_key, filter_key)
            now = time.monotonic()
            with self._view_cache_lock:
                cached = self._view_cache.get(cache_key)
                if cached is not None and cached.expires_at > now:
                    self._view_cache.move_to_end(cache_key)
                    return cached.status, _retry_after(cached.status), cached
        sources, gathering = self._gather(occurrences, role, harness=harness_parts(document), newer=True,
                                          tall=bool(document.get("harnesses")), latest_revisions=True, reader=shared)
        operation: dict[str, Any] = {"kind": "view", "document": _text(document), "sources": sources}
        if wanted:
            operation["filter"] = wanted
        result = self._ask_raw_view(operation, gathering.paths)
        if isinstance(result, RawView):
            status = result.status
            retry_after = RETRY_AFTER_SECONDS if (status == "pending" or not gathering.settled) else None
            entry = _CachedView(expires_at=0.0, status=status, raw=result.body, parsed=None)
        else:
            view = dict(result["view"])
            status = str(view["status"])
            retry_after = RETRY_AFTER_SECONDS if (status == "pending" or not gathering.settled) else None
            view["retryAfterSeconds"] = retry_after
            entry = _CachedView(expires_at=0.0, status=status, raw=None, parsed=view)
        if cache_key is not None and status == "ready" and gathering.settled:
            entry.expires_at = time.monotonic() + self._view_cache_ttl
            with self._view_cache_lock:
                self._view_cache[cache_key] = entry
                while len(self._view_cache) > self._view_cache_max:
                    self._view_cache.popitem(last=False)
        return status, retry_after, entry

    def view_raw(self, document: Mapping[str, Any], *, role: Role, filter: Mapping[str, Any] | None = None,
                 system_id: str | None = None, etag: str | None = None,
                 reader: Reader | None = None) -> tuple[str, int | None, bytes]:
        """The derived view as raw JSON bytes from the engine, without parsing or re-serializing it."""
        status, retry_after, entry = self._derive_view(
            document, role=role, filter=filter, system_id=system_id, etag=etag, reader=reader
        )
        return status, retry_after, entry.as_raw()

    def view(self, document: Mapping[str, Any], *, role: Role, filter: Mapping[str, Any] | None = None,
             baseline: Mapping[str, Any] | None = None, system_id: str | None = None,
             etag: str | None = None, reader: Reader | None = None) -> dict[str, Any]:
        """The derived view. With ``baseline``, its ``delta`` says what changed from that document."""
        if baseline is None:
            _status, retry_after, entry = self._derive_view(
                document, role=role, filter=filter, system_id=system_id, etag=etag, reader=reader
            )
            parsed = entry.as_dict()
            if parsed.get("retryAfterSeconds") != retry_after:
                return {**parsed, "retryAfterSeconds": retry_after}
            return parsed
        wanted = {k: v for k, v in (filter or {}).items() if v}
        occurrences = [*(document.get("occurrences") or []), *(baseline.get("occurrences") or [])]
        shared = reader if reader is not None else self.reader(role)
        named = [parts for parts in (harness_parts(document), harness_parts(baseline)) if parts is not None]
        sources, gathering = self._gather(occurrences, role, harness=set().union(*named) if named else None, newer=True,
                                          tall=bool(document.get("harnesses")), latest_revisions=True, reader=shared)
        operation: dict[str, Any] = {"kind": "view", "document": _text(document), "sources": sources,
                                     "baseline": _text(baseline)}
        if wanted:
            operation["filter"] = wanted
        result = self._ask(operation, gathering.paths)
        view = dict(result["view"])
        view["retryAfterSeconds"] = RETRY_AFTER_SECONDS if (view["status"] == "pending" or not gathering.settled) else None
        if "delta" in result:
            view["delta"] = result["delta"]
        return view

    def changes(self, document: Mapping[str, Any], *, role: Role, occurrence: str | None = None,
                reader: Reader | None = None) -> list[dict[str, Any]]:
        """The available change of each occurrence, or of one."""
        sources, gathering = self._gather(document.get("occurrences") or [], role, harness=harness_parts(document),
                                          candidates=True, latest_revisions=True, reader=reader)
        operation: dict[str, Any] = {"kind": "changes", "document": _text(document), "sources": sources}
        if occurrence:
            operation["occurrence"] = occurrence
        return self._ask(operation, gathering.paths)["changes"]

    def _follow(self, document: Mapping[str, Any], role: Role, operation: dict[str, Any], *,
                reader: Reader | None = None) -> dict[str, Any]:
        occurrences = document.get("occurrences") or []
        sources, gathering = self._gather(occurrences, role, reader=reader)
        packages = self._packages(gathering, occurrences)
        return self._ask({**operation, "document": _text(document), "sources": sources, "packages": packages},
                         gathering.paths)

    def trace(self, document: Mapping[str, Any], start: Mapping[str, Any], *, role: Role,
              through: Iterable[str] = (), reader: Reader | None = None) -> dict[str, Any] | None:
        """Everything a net or pin reaches, packages included, or None when the caller sees no such net."""
        found = self._follow(document, role, {"kind": "trace", "start": _present(start, ("at", "net", "conn", "pin", "item")),
                                              "through": list(through)}, reader=reader)["trace"]
        return None if found is None else {**found, "retryAfterSeconds": _retry_after(found["status"])}

    def nets(self, document: Mapping[str, Any], query: str, *, role: Role, limit: int,
             reader: Reader | None = None) -> dict[str, Any]:
        """The nets with a name, or a pin, that matches ``query``."""
        found = self._follow(document, role, {"kind": "nets", "query": query, "limit": limit}, reader=reader)
        return {"status": found["status"], "retryAfterSeconds": _retry_after(found["status"]), "nets": found["nets"],
                "total": found["total"]}

    def cad(self, document: Mapping[str, Any], harness_id: str, link: Mapping[str, Any]) -> dict[str, Any]:
        """Each bundle of the harness against the CAD route named after it."""
        found = self._ask({"kind": "cad", "document": _text(document), "harness": harness_id, "link": _text(link)})
        return {"bundles": found["bundles"], "unmatched": found["unmatched"], "shape": found["shape"]}

    def assembly(self, document: Mapping[str, Any], placements: list[Any]) -> dict[str, Any]:
        """What the parts of a CAD assembly's file do to the things taken from an earlier one."""
        found = self._ask({"kind": "assembly", "document": _text(document), "placements": _text(placements)})
        return {"parts": found["parts"], "added": found["added"]}

    def revision(self, document: Mapping[str, Any], system_id: str, *, role: Role,
                 reader: Reader | None = None) -> dict[str, Any]:
        """What exporting ``document`` would freeze: its whole ``view``, the systems it ``contains`` at any depth,
        and the ``blockers``. Someone who cannot see a board cannot export: the revision would lack it."""
        occurrences = document.get("occurrences") or []
        sources, gathering = self._gather(occurrences, role, harness=harness_parts(document),
                                          tall=bool(document.get("harnesses")), latest_revisions=True, reader=reader)
        result = self._ask({"kind": "revision", "document": _text(document), "sources": sources,
                            "systemId": system_id}, gathering.paths)
        blockers = list(result["blockers"])
        if not gathering.settled:
            # The estimated ways freeze with the revision, and are not the same without the parts they go round.
            blockers.append({"reason": "pending", "detail": "a board's 3D parts are still being made"})
        if not gathering.sees_all(occurrences):
            blockers.append({"reason": "restricted", "detail": "it holds a board you do not have access to"})
        return {"view": result["view"], "contains": result["contains"], "blockers": blockers}

    def sees_all(self, occurrences: Iterable[Mapping[str, Any]], *, role: Role,
                 reader: Reader | None = None) -> bool:
        return _Gathering(self, role, reader=reader).sees_all(occurrences)

    def unseen(self, occurrences: Iterable[Mapping[str, Any]], *, role: Role,
               reader: Reader | None = None) -> tuple[Callable[[str, str], bool], set[str]] | None:
        return _Gathering(self, role, reader=reader).unseen(occurrences)

    def parts(self, document: Mapping[str, Any], occurrence_id: str, *, role: Role) -> dict[str, Any]:
        """Every component with pins on a placed board, in the board's order. Naming one in a mate, link,
        sub-port or export makes it a connector of the system, whatever detection says."""
        occ = next((o for o in document.get("occurrences") or [] if o["id"] == occurrence_id), None)
        if occ is None or occ["kind"] != "board":
            raise errors.NotFound(f"No board {occurrence_id} in this system", code="system_occurrence_not_found")
        gathering = _Gathering(self, role)
        key = f"{occ['source']['projectId']}@{occ['source']['commit']}"
        status = gathering.board(occ["source"]["projectId"], occ["source"]["commit"])["status"]
        components: list[dict[str, Any]] = []
        if status == "ready":
            components = json.loads(gathering.paths[key][0].read_text(encoding="utf-8")).get("components") or []
        items = [{"reference": c["reference"], "value": c.get("value") or "", "mpn": c.get("mpn"),
                  "libId": c.get("libId") or "", "footprint": c.get("footprint"), "pins": len(c["pins"])}
                 for c in components if c.get("reference") and not c["reference"].startswith("#") and c.get("pins")]
        return {"occurrence": occurrence_id, "status": status, "items": items}


_tip_cache: OrderedDict[str, tuple[float, str | None]] = OrderedDict()
_tip_cache_lock = threading.Lock()


def _cached_board_tip(project_id: str) -> str | None:
    now = time.monotonic()
    with _tip_cache_lock:
        entry = _tip_cache.get(project_id)
        if entry is not None and entry[0] > now:
            _tip_cache.move_to_end(project_id)
            return entry[1]
    tip = board_tip(project_id)
    with _tip_cache_lock:
        _tip_cache[project_id] = (time.monotonic() + _TIP_TTL_SECONDS, tip)
        while len(_tip_cache) > _TIP_CACHE_SIZE:
            _tip_cache.popitem(last=False)
    return tip


def default_engine() -> Engine:
    """The engine wired to the bundle store, the catalog and the workspace."""
    from app.services.component_catalog_service import catalog_service

    return Engine(read_board_paths=load_board_paths, read_parts_model=load_parts_model, read_board_tip=_cached_board_tip,
                  read_catalog=lambda mpns, devices, harness: catalog_service.part_relations.system_parts(
                      mpns, devices, harness),
                  view_cache_ttl=5.0, view_cache_max=32)


def resolved(document: Mapping[str, Any], resolve_commit: Callable[[str, str], str | None]) -> dict[str, Any]:
    """``document`` with every board pinned to its full commit id, following nothing: what a revision stores."""
    occurrences = []
    for occ in document.get("occurrences") or []:
        source = dict(occ["source"])
        if occ["kind"] == "board":
            source["commit"] = resolve_commit(source["projectId"], source["commit"]) or source["commit"]
            source.pop("follow", None)
        occurrences.append({**occ, "source": source})
    return {**document, "occurrences": occurrences}


def full_commit(project_id: str, commit: str) -> str | None:
    """The full id of ``commit`` in the project's repository, or None when it cannot be read."""
    from app.services import project_revision

    if len(commit) == _FULL_COMMIT:
        return commit
    try:
        return project_revision.resolve_commit(project_revision.locate_id(project_id), commit)
    except Exception:  # noqa: BLE001 - an unreadable checkout keeps the commit as pinned
        return None


def board_tip(project_id: str) -> str | None:
    """The tip of the branch a project imports, or None when it cannot be read. The caller checks access first."""
    from app.services import project_revision
    from app.services.workspace_service import workspace

    row = workspace.get_project_by_id(project_id)
    if not row:
        return None
    try:
        return project_revision.resolve_commit(project_revision.locate(row), project_revision.default_ref(row))
    except Exception:  # noqa: BLE001 - an unreadable checkout offers no change; the pinned board still reads
        return None


__all__ = ["Engine", "EngineUnavailable", "OpRefused", "board_tip", "catalog_facts", "default_engine", "full_commit",
           "load_board_paths", "resolved"]
