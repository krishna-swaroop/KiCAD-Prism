"""What a system's 3D view draws: every board, part and package where the engine puts it.

The engine says where each thing sits in the frame that holds it. This module walks the
packages down to their boards, and names what draws each one: a board's 3D bundle, or a
model someone brought in. A board the caller cannot see keeps its name and place and
loses its size.
"""

from __future__ import annotations

import hashlib
import json
import logging
import tempfile
import threading
import time
from collections import OrderedDict
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Callable, Iterable, Mapping

from app.core import errors
from app.core.roles import Role
from app.services.design_bundle.errors import RETRY_AFTER_SECONDS
from app.systems.access import Reader
from app.systems.engine import PARTS_MODEL, Engine, _Gathering, load_board_paths
from app.systems.harness_outputs import own_part
from app.systems.models import SystemModels

log = logging.getLogger(__name__)

#: A board's 3D bundle at a commit: ``{"status", "bundleUrl"}``, building it when it is not there.
ReadBundle = Callable[[str, str], Mapping[str, Any]]
#: A catalog device's 3D model at a revision: ``{"status", "model"}``, converting it when it is not there.
ReadDevice = Callable[[str, str], Mapping[str, Any]]
#: Batched device model lookup over ``(component_id, revision_id)`` pairs.
ReadDevices = Callable[[list[tuple[str, str]]], Mapping[tuple[str, str], Mapping[str, Any]]]
#: The model of a part that mates a connector, by its number: ``{"status", "model", "matrixMm"}``.
ReadMate = Callable[[str], Mapping[str, Any]]
#: Batched mating model lookup over MPNs.
ReadMates = Callable[[list[str]], Mapping[str, Mapping[str, Any]]]

_FULL_COMMIT = 40
#: Short TTL for ready/failed board 3D bundle status across scene polls (never caches building).
_BUNDLE_TTL_SECONDS = 5.0
_BUNDLE_CACHE_SIZE = 256
_bundle_cache: OrderedDict[tuple[str, str], tuple[float, dict[str, Any]]] = OrderedDict()
_bundle_cache_lock = threading.Lock()


@dataclass(frozen=True)
class Placed:
    """One system's contents: its own, or a package's as it was exported."""

    system_id: str
    occurrences: list[dict[str, Any]]
    bodies: list[dict[str, Any]]
    patches: list[dict[str, Any]]
    #: What each thing is in the mechanical team's assembly; a device or patch connector is drawn by its model.
    parts: Mapping[str, Mapping[str, Any]]
    places: dict[str, dict[str, Any]]


def board_bundle(project_id: str, commit: str, *, requested_by: str) -> dict[str, Any]:
    from app.services import viewer_3d_bundle

    cache_key = (project_id, commit) if len(commit) == _FULL_COMMIT else None
    if cache_key is not None:
        now = time.monotonic()
        with _bundle_cache_lock:
            entry = _bundle_cache.get(cache_key)
            if entry is not None and entry[0] > now:
                _bundle_cache.move_to_end(cache_key)
                return dict(entry[1])
    try:
        found = viewer_3d_bundle.status(project_id, commit, requested_by=requested_by)
    except errors.DomainError as failure:
        answer: dict[str, Any] = {"status": "failed", "bundleUrl": None, "detail": str(failure)}
    except (LookupError, ValueError):  # no such project, or no such commit in it
        answer = {"status": "failed", "bundleUrl": None, "detail": "This board's revision cannot be found"}
    else:
        if found.get("available"):
            answer = {"status": "ready", "bundleUrl": found.get("bundle_url"), "detail": None}
        elif found.get("status") in ("failed", "invalid", "missing"):
            answer = {"status": "failed", "bundleUrl": None, "detail": found.get("error") or found.get("message")}
        else:
            answer = {"status": "building", "bundleUrl": None, "detail": None}
    if cache_key is not None and answer["status"] in ("ready", "failed"):
        with _bundle_cache_lock:
            _bundle_cache[cache_key] = (time.monotonic() + _BUNDLE_TTL_SECONDS, answer)
            while len(_bundle_cache) > _BUNDLE_CACHE_SIZE:
                _bundle_cache.popitem(last=False)
    return dict(answer)


NO_SIZE_MM = 1e6


def _device_model_answer(component_id: str, revision_id: str, found: Mapping[str, Any] | None, *,
                         requested_by: str) -> dict[str, Any]:
    from app.services.catalog import models as catalog_models
    from app.services.catalog_job_service import catalog_jobs

    if found is None:
        return {"status": "ready", "model": None}
    drawn = found["glb"]
    if drawn is None:
        job = catalog_jobs.enqueue("catalog_model_glb", {"componentId": component_id, "revisionId": revision_id},
                                   created_by=requested_by,
                                   idempotency_key=catalog_models.conversion_job_key(component_id, revision_id))
        return {"status": "failed" if job.get("status") in ("failed", "cancelled") else "building", "model": None}
    # A STEP file without a shape has no size.
    if any(low > high or abs(low) > NO_SIZE_MM for low, high in zip(drawn["bounds"]["minMm"], drawn["bounds"]["maxMm"])):
        return {"status": "ready", "model": None}
    return {"status": "ready", "model": _catalog_model(found)}


def device_model(component_id: str, revision_id: str, *, requested_by: str) -> dict[str, Any]:
    """What draws a bought-out device: the STEP file of its catalog entry."""
    from app.services.component_catalog_service import catalog_service

    found = catalog_service.part_relations.device_model(component_id, revision_id)
    return _device_model_answer(component_id, revision_id, found, requested_by=requested_by)


_default_device_model = device_model


def device_models(pairs: Iterable[tuple[str, str]], *, requested_by: str) -> dict[tuple[str, str], dict[str, Any]]:
    """Batched :func:`device_model` over many ``(component_id, revision_id)`` pairs."""
    unique = sorted(set(pairs))
    if not unique:
        return {}
    if device_model is not _default_device_model:
        return {pair: device_model(*pair, requested_by=requested_by) for pair in unique}
    from app.services.component_catalog_service import catalog_service

    found = catalog_service.part_relations.device_models(unique)
    return {
        pair: _device_model_answer(pair[0], pair[1], found.get(pair), requested_by=requested_by)
        for pair in unique
    }


def _mating_model_answer(found: Mapping[str, Any] | None, *, requested_by: str) -> dict[str, Any]:
    from app.services.catalog import models as catalog_models
    from app.services.catalog_job_service import catalog_jobs

    if found is None:
        return {"status": "ready", "model": None, "matrixMm": None}
    if found["glb"] is None:
        job = catalog_jobs.enqueue("catalog_model_glb", {"componentId": found["componentId"]}, created_by=requested_by,
                                   idempotency_key=catalog_models.conversion_job_key(found["componentId"]))
        return {"status": "failed" if job.get("status") in ("failed", "cancelled") else "building", "model": None, "matrixMm": None}
    return {"status": "ready", "matrixMm": catalog_models.alignment_matrix(found["alignment"]), "model": _catalog_model(found)}


def mating_model(mpn: str, *, requested_by: str) -> dict[str, Any]:
    """What draws a harness's connector: its catalog part's STEP file, and the matrix that takes that to the part's
    mating frame (:mod:`app.services.catalog.models`)."""
    from app.services.component_catalog_service import catalog_service

    found = catalog_service.part_relations.mating_model(mpn)
    return _mating_model_answer(found, requested_by=requested_by)


_default_mating_model = mating_model


def mating_models(mpns: Iterable[str], *, requested_by: str) -> dict[str, dict[str, Any]]:
    """Batched :func:`mating_model` over many MPNs."""
    unique = sorted(set(mpns))
    if not unique:
        return {}
    if mating_model is not _default_mating_model:
        return {mpn: mating_model(mpn, requested_by=requested_by) for mpn in unique}
    from app.services.component_catalog_service import catalog_service

    found = catalog_service.part_relations.mating_models(unique)
    return {mpn: _mating_model_answer(found.get(mpn), requested_by=requested_by) for mpn in unique}


def _catalog_model(found: Mapping[str, Any]) -> dict[str, Any]:
    drawn = found["glb"]
    return {"key": drawn["key"], "name": found["name"], "kind": "step", "up": "z", "boundsMm": drawn["bounds"],
            "url": f"/api/catalog/models/{drawn['key']}.glb"}


def scene(document: Mapping[str, Any], system_id: str, *, engine: Engine, models: SystemModels, role: Role,
          read_bundle: ReadBundle, read_device: ReadDevice, read_mate: ReadMate,
          etag: str | None = None, reader: Reader | None = None,
          read_devices: ReadDevices | None = None, read_mates: ReadMates | None = None) -> dict[str, Any]:
    shared = reader if reader is not None else engine.reader(role)
    view = engine.view(document, role=role, system_id=system_id, etag=etag, reader=shared)
    gathering = _Gathering(engine, role, reader=shared)
    top_occurrences = document.get("occurrences") or []
    gathering.preload_tree(top_occurrences)
    items: list[dict[str, Any]] = []
    harnesses: list[dict[str, Any]] = []
    assets: dict[str, dict[str, Any]] = {}
    levels: list[tuple[str, Placed]] = []
    model_pairs: set[tuple[str, str]] = set()
    waiting = [("", Placed(system_id, top_occurrences, document.get("bodies") or [], document.get("patches") or [],
                           document.get("assemblyParts") or {}, _by_id(view)))]
    contents: dict[str, list[dict[str, Any]]] = {}
    while waiting:
        parent, held = waiting.pop(0)
        levels.append((parent, held))
        contents[parent] = held.occurrences
        for body in held.bodies:
            model_pairs.add((held.system_id, body["model"]))
        for part in held.parts.values():
            if part.get("model"):
                model_pairs.add((held.system_id, part["model"]))
        for occ in held.occurrences:
            if occ["kind"] != "package" or held.places.get(occ["id"]) is None:
                continue
            source = occ["source"]
            if not shared.system(source["systemId"]):
                continue
            inner = gathering.stored(source["systemId"], int(source["revision"]))
            if inner is not None and inner["view"].get("places"):
                path = f"{parent}/{occ['id']}" if parent else occ["id"]
                waiting.append((path, Placed(source["systemId"], inner["view"].get("occurrences") or [], inner["bodies"],
                                             inner["view"].get("patches") or [], inner["parts"], _by_id(inner["view"]))))
    known_models = models.read_many(model_pairs) if model_pairs else {}
    pending_devices: list[tuple[dict[str, Any], tuple[str, str]]] = []
    for parent, held in levels:
        for kind, thing in [*((o["kind"], o) for o in held.occurrences), *(("body", b) for b in held.bodies),
                            *(("patch", p) for p in held.patches)]:
            place = held.places.get(thing["id"])
            if place is None:
                continue
            path = f"{parent}/{thing['id']}" if parent else thing["id"]
            item = {"path": path, "parent": parent or None, "kind": kind, "name": thing["name"], "source": place["source"],
                    "translationMm": place["translationMm"], "rotation": place["rotation"], "boundsMm": place.get("boundsMm"),
                    "measured": place.get("measured"), "restricted": False, "asset": None, "model": None, "opened": False}
            items.append(item)
            if kind == "body":
                item["model"] = known_models.get((held.system_id, thing["model"]))
                item["boundsMm"] = (item["model"] or {}).get("boundsMm")
                continue
            if kind in ("device", "patch"):
                part_model = (held.parts.get(thing["id"]) or {}).get("model")
                item["model"] = known_models.get((held.system_id, part_model)) if part_model else None
                listed = thing.get("source") or {}
                if item["model"] is None and listed.get("componentId"):
                    pending_devices.append((item, (listed["componentId"], listed["revisionId"])))
                else:
                    item["boundsMm"] = (item["model"] or item).get("boundsMm")
                continue
            source = thing["source"]
            if kind == "board":
                item["restricted"] = not shared.board(source["projectId"])
                if not item["restricted"]:
                    item["asset"] = f"{source['projectId']}@{source['commit']}"
                    if item["asset"] not in assets:
                        assets[item["asset"]] = {"id": item["asset"], "detail": None, **read_bundle(source["projectId"], source["commit"])}
            elif kind == "package":
                item["restricted"] = not shared.system(source["systemId"])
                inner = None if item["restricted"] else gathering.stored(source["systemId"], int(source["revision"]))
                # A revision exported before there was a 3D view has no places, and stays a box.
                if inner is not None and inner["view"].get("places"):
                    item["opened"] = True
                    harnesses.extend((path, h) for h in inner["view"].get("harnesses") or [])
                item["boundsMm"] = item["boundsMm"] if inner is not None else None
            if item["restricted"]:
                item["boundsMm"] = None
    device_keys = sorted({which for _item, which in pending_devices})
    devices: Mapping[tuple[str, str], Mapping[str, Any]] = (
        read_devices(device_keys) if read_devices is not None
        else {which: read_device(*which) for which in device_keys}
    ) if device_keys else {}
    for item, which in pending_devices:
        item["model"] = devices[which]["model"]
        item["boundsMm"] = (item["model"] or item).get("boundsMm")
    closed = {i["path"] for i in items if i["restricted"]}
    unseen: dict[str, Any] = {}

    def shut(at: str, end: Mapping[str, Any]) -> bool:
        """Whether an end of a harness of ``at`` is on a connector the caller may not see, however deep its board is."""
        if end.get("occ") is None:
            return False
        if at not in unseen:
            unseen[at] = gathering.unseen(contents[at])
        path = f"{at}/{end['occ']}" if at else end["occ"]
        return path in closed or (unseen[at] is not None and unseen[at][0](end["occ"], str(end.get("conn"))))

    # The connectors of every harness here whose part has a shape of its own.
    ends = [(f"{at}/{h['id']}" if at else h["id"], end) for at, h in [*(("", h) for h in view.get("harnesses") or []), *harnesses]
            for end in h["ends"] if own_part(end) and not shut(at, end)]
    mate_mpns = sorted({end["part"] for _harness, end in ends})
    mates: Mapping[str, Mapping[str, Any]] = (
        read_mates(mate_mpns) if read_mates is not None
        else {mpn: read_mate(mpn) for mpn in mate_mpns}
    ) if mate_mpns else {}
    building = view["status"] == "pending" or any(a["status"] == "building" for a in (*assets.values(), *devices.values(), *mates.values()))
    return {"status": "pending" if building else "ready", "retryAfterSeconds": RETRY_AFTER_SECONDS if building else None,
            "items": items, "assets": list(assets.values()), "harnesses": [{"at": at, **_drawn(h, lambda end, at=at: shut(at, end))} for at, h in harnesses],
            "mates": [{"harness": harness, "end": end["id"], "model": mates[end["part"]]["model"], "matrixMm": mates[end["part"]]["matrixMm"]}
                      for harness, end in ends if mates[end["part"]]["model"]]}


def _drawn(harness: Mapping[str, Any], shut: Callable[[Mapping[str, Any]], bool]) -> dict[str, Any]:
    """What draws a package's harness: no pin or net by name, and nothing of the connectors that are ``shut``."""
    def some(thing: Mapping[str, Any], *names: str) -> dict[str, Any]:
        return {name: thing.get(name) for name in names}

    # Where each wire's contact is, in place of the contact's name.
    closed = {end["id"] for end in harness["ends"] if shut(end)}
    pins = {end["id"]: (end.get("at") or {}).get("pins") or {} for end in harness["ends"] if end["id"] not in closed}
    return {
        "id": harness["id"], "name": harness["name"],
        "ends": [{**some(end, "id", "occ"), "at": None if end["id"] in closed or not end.get("at")
                  else some(end["at"], "pointMm", "normal", "housing")} for end in harness["ends"]],
        "bundles": [some(b, "id", "a", "b", "lengthMm", "coverings", "run") for b in harness["bundles"]],
        "nodes": [some(n, "id", "kind", "coverings") for n in harness["nodes"]],
        "cables": [some(c, "id", "kind", "shielded") for c in harness["cables"]],
        "wires": [{**some(w, "id", "color", "stripe", "cable", "core", "twist"),
                   "ends": [{"at": side["at"], "pointMm": pins.get(side["at"], {}).get(side.get("cavity"))} for side in (w["a"], w["b"])]}
                  for w in harness["wires"]],
    }


def _by_id(view: Mapping[str, Any]) -> dict[str, dict[str, Any]]:
    return {p["id"]: p for p in view.get("places") or []}


def find_board(document: Mapping[str, Any], at: str, *, engine: Engine, role: Role) -> dict[str, Any]:
    """The source of the board at ``at``, its occurrence ids from the system down joined by ``/``."""
    reader = engine.reader(role)
    occurrences: Iterable[Mapping[str, Any]] = document.get("occurrences") or []
    *outer, last = at.split("/")
    for name in outer:
        occ = next((o for o in occurrences if o["id"] == name and o["kind"] == "package"), None)
        inner = None
        if occ is not None and reader.system(occ["source"]["systemId"]):
            inner = engine.read_revision(occ["source"]["systemId"], int(occ["source"]["revision"]))
        occurrences = (inner or {"view": {}})["view"].get("occurrences") or []
    board = next((o for o in occurrences if o["id"] == last and o["kind"] == "board"), None)
    if board is None or not reader.board(board["source"]["projectId"]):
        raise errors.NotFound("This system has no such board that you can see", code="system_occurrence_not_found")
    return board["source"]


class BoardFilePending(errors.Conflict):
    code = "system_board_file_pending"
    default_detail = "This board's file is still being made"


def board_file(project_id: str, commit: str, file: str) -> bytes:
    """What a CAD tool builds the board from: its KiCad file, or its parts as one mesh in the board's own frame."""
    from app.services.design_bundle import reader as bundles

    try:
        opened = bundles.open_revision(project_id, commit, queue=False)
    except (LookupError, ValueError) as failure:
        raise errors.NotFound("This board's revision cannot be found", code="system_board_file_missing") from failure
    names = [] if opened.archive is None else list(opened.archive.entries)
    if file == "board.kicad_pcb":
        name = next((n for n in names if n.startswith("sources/") and n.endswith(".kicad_pcb")), None)
        if name is None:
            if opened.archive is None and opened.job_active:
                raise BoardFilePending()
            raise errors.NotFound("This board has no KiCad board file", code="system_board_file_missing")
        return _bare(opened.read(name))
    if PARTS_MODEL not in names:
        if not (opened.failure or opened.readiness([PARTS_MODEL])[PARTS_MODEL].final):
            raise BoardFilePending()
        raise errors.NotFound("This board has no 3D parts", code="system_board_file_missing")
    # KiCad's parts have the board's underside at zero; everything here has zero halfway through it.
    down = -thickness_mm(project_id, commit) / 2000
    return _merged_parts(opened.read(PARTS_MODEL), down)


_PARTS_CACHE_MAX_ENTRIES = 32
_PARTS_CACHE_MAX_BYTES = 64 * 1024 * 1024
_parts_cache: OrderedDict[tuple[bytes, float], bytes] = OrderedDict()
_parts_cache_bytes = 0
_parts_cache_lock = threading.Lock()


def _merged_parts(raw_glb: bytes, down: float) -> bytes:
    """Merge a board's 3D parts GLB once per content digest and vertical offset."""
    from app.systems import glb

    global _parts_cache_bytes
    key = (hashlib.sha256(raw_glb).digest(), down)
    with _parts_cache_lock:
        cached = _parts_cache.get(key)
        if cached is not None:
            _parts_cache.move_to_end(key)
            return cached
    merged = glb.merged(raw_glb, (*glb.Y_UP[:14], down, 1.0))
    if len(merged) <= _PARTS_CACHE_MAX_BYTES:
        with _parts_cache_lock:
            old = _parts_cache.pop(key, None)
            if old is not None:
                _parts_cache_bytes -= len(old)
            _parts_cache[key] = merged
            _parts_cache_bytes += len(merged)
            while len(_parts_cache) > _PARTS_CACHE_MAX_ENTRIES or _parts_cache_bytes > _PARTS_CACHE_MAX_BYTES:
                _k, evicted = _parts_cache.popitem(last=False)
                _parts_cache_bytes -= len(evicted)
    return merged


_BARE_CACHE_MAX_ENTRIES = 32
_BARE_CACHE_MAX_BYTES = 64 * 1024 * 1024
_bare_cache: OrderedDict[bytes, bytes] = OrderedDict()
_bare_cache_bytes = 0
_bare_cache_lock = threading.Lock()


def _bare(board: bytes) -> bytes:
    """The board with only its outline and holes: the same solid, from a file hundreds of times smaller."""
    from app.services.design_bundle import cli

    global _bare_cache_bytes
    cacheable = len(board) > 1024
    digest = hashlib.sha256(board).digest() if cacheable else b""
    if cacheable:
        with _bare_cache_lock:
            cached = _bare_cache.get(digest)
            if cached is not None:
                _bare_cache.move_to_end(digest)
                return cached
    with tempfile.TemporaryDirectory(prefix="prism-board-") as folder:
        file = Path(folder) / "board.kicad_pcb"
        file.write_bytes(board)
        try:
            bare = (cli.run_plain(["system", "--board", str(file)], timeout_seconds=60).document or {})["board"].encode()
        except (cli.CliUnavailable, cli.CliFailure, KeyError) as failure:
            log.warning("a board could not be cut down for a CAD tool: %s", failure)
            return board
    if cacheable and len(bare) <= _BARE_CACHE_MAX_BYTES:
        with _bare_cache_lock:
            old = _bare_cache.pop(digest, None)
            if old is not None:
                _bare_cache_bytes -= len(old)
            _bare_cache[digest] = bare
            _bare_cache_bytes += len(bare)
            while len(_bare_cache) > _BARE_CACHE_MAX_ENTRIES or _bare_cache_bytes > _BARE_CACHE_MAX_BYTES:
                _key, evicted = _bare_cache.popitem(last=False)
                _bare_cache_bytes -= len(evicted)
    return bare


_THICKNESS_CACHE_SIZE = 256
_thickness_cache: OrderedDict[tuple[str, str], float] = OrderedDict()
_thickness_cache_lock = threading.Lock()


def thickness_mm(project_id: str, commit: str) -> float:
    key = (project_id, commit) if len(commit) == _FULL_COMMIT else None
    if key is not None:
        with _thickness_cache_lock:
            cached = _thickness_cache.get(key)
            if cached is not None:
                _thickness_cache.move_to_end(key)
                return cached
    value = float(json.loads(load_board_paths(project_id, commit)[0].read_text(encoding="utf-8")).get("boardThicknessMm") or 0)
    if key is not None:
        with _thickness_cache_lock:
            _thickness_cache[key] = value
            while len(_thickness_cache) > _THICKNESS_CACHE_SIZE:
                _thickness_cache.popitem(last=False)
    return value


__all__ = ["board_bundle", "board_file", "device_model", "device_models", "find_board", "mating_model", "mating_models", "scene", "thickness_mm"]
