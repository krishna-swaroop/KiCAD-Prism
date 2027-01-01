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
from collections import OrderedDict
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Callable, Iterable, Mapping

from app.core import errors
from app.core.roles import Role
from app.services.design_bundle.errors import RETRY_AFTER_SECONDS
from app.systems.engine import PARTS_MODEL, Engine, load_board_paths
from app.systems.harness_outputs import own_part
from app.systems.models import SystemModels

log = logging.getLogger(__name__)

#: A board's 3D bundle at a commit: ``{"status", "bundleUrl"}``, building it when it is not there.
ReadBundle = Callable[[str, str], Mapping[str, Any]]
#: A catalog device's 3D model at a revision: ``{"status", "model"}``, converting it when it is not there.
ReadDevice = Callable[[str, str], Mapping[str, Any]]
#: The model of a part that mates a connector, by its number: ``{"status", "model", "matrixMm"}``.
ReadMate = Callable[[str], Mapping[str, Any]]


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

    try:
        found = viewer_3d_bundle.status(project_id, commit, requested_by=requested_by)
    except errors.DomainError as failure:
        return {"status": "failed", "bundleUrl": None, "detail": str(failure)}
    except (LookupError, ValueError):  # no such project, or no such commit in it
        return {"status": "failed", "bundleUrl": None, "detail": "This board's revision cannot be found"}
    if found.get("available"):
        return {"status": "ready", "bundleUrl": found.get("bundle_url")}
    return {"status": "failed" if found["status"] == "failed" else "building", "bundleUrl": None}


NO_SIZE_MM = 1e6


def device_model(component_id: str, revision_id: str, *, requested_by: str) -> dict[str, Any]:
    """What draws a bought-out device: the STEP file of its catalog entry."""
    from app.services.catalog import models as catalog_models
    from app.services.catalog_job_service import catalog_jobs
    from app.services.component_catalog_service import catalog_service

    found = catalog_service.part_relations.device_model(component_id, revision_id)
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


def mating_model(mpn: str, *, requested_by: str) -> dict[str, Any]:
    """What draws a harness's connector: its catalog part's STEP file, and the matrix that takes that to the part's
    mating frame (:mod:`app.services.catalog.models`)."""
    from app.services.catalog import models as catalog_models
    from app.services.catalog_job_service import catalog_jobs
    from app.services.component_catalog_service import catalog_service

    found = catalog_service.part_relations.mating_model(mpn)
    if found is None:
        return {"status": "ready", "model": None, "matrixMm": None}
    if found["glb"] is None:
        job = catalog_jobs.enqueue("catalog_model_glb", {"componentId": found["componentId"]}, created_by=requested_by,
                                   idempotency_key=catalog_models.conversion_job_key(found["componentId"]))
        return {"status": "failed" if job.get("status") in ("failed", "cancelled") else "building", "model": None, "matrixMm": None}
    return {"status": "ready", "matrixMm": catalog_models.alignment_matrix(found["alignment"]), "model": _catalog_model(found)}


def _catalog_model(found: Mapping[str, Any]) -> dict[str, Any]:
    drawn = found["glb"]
    return {"key": drawn["key"], "name": found["name"], "kind": "step", "up": "z", "boundsMm": drawn["bounds"],
            "url": f"/api/catalog/models/{drawn['key']}.glb"}


def scene(document: Mapping[str, Any], system_id: str, *, engine: Engine, models: SystemModels, role: Role,
          read_bundle: ReadBundle, read_device: ReadDevice, read_mate: ReadMate,
          etag: str | None = None) -> dict[str, Any]:
    view = engine.view(document, role=role, system_id=system_id, etag=etag)
    reader = engine.reader(role)
    top_occurrences = document.get("occurrences") or []
    reader.preload(
        (str(o["source"]["projectId"]) for o in top_occurrences if o["kind"] == "board"),
        (str(o["source"]["systemId"]) for o in top_occurrences if o["kind"] == "package"),
    )
    items: list[dict[str, Any]] = []
    harnesses: list[dict[str, Any]] = []
    assets: dict[str, dict[str, Any]] = {}
    devices: dict[tuple[str, str], Mapping[str, Any]] = {}
    waiting = [("", Placed(system_id, document.get("occurrences") or [], document.get("bodies") or [], document.get("patches") or [],
                           document.get("assemblyParts") or {}, _by_id(view)))]
    contents: dict[str, list[dict[str, Any]]] = {}
    while waiting:
        parent, held = waiting.pop(0)
        contents[parent] = held.occurrences
        keys = {b["model"] for b in held.bodies} | {p["model"] for p in held.parts.values() if p.get("model")}
        known = models.read(held.system_id, sorted(keys)) if keys else {}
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
                item["model"] = known.get(thing["model"])
                item["boundsMm"] = (item["model"] or {}).get("boundsMm")
                continue
            if kind in ("device", "patch"):
                item["model"] = known.get((held.parts.get(thing["id"]) or {}).get("model"))
                listed = thing.get("source") or {}
                if item["model"] is None and listed.get("componentId"):
                    which = (listed["componentId"], listed["revisionId"])
                    if which not in devices:
                        devices[which] = read_device(*which)
                    item["model"] = devices[which]["model"]
                item["boundsMm"] = (item["model"] or item).get("boundsMm")
                continue
            source = thing["source"]
            if kind == "board":
                item["restricted"] = not reader.board(source["projectId"])
                if not item["restricted"]:
                    item["asset"] = f"{source['projectId']}@{source['commit']}"
                    if item["asset"] not in assets:
                        assets[item["asset"]] = {"id": item["asset"], "detail": None, **read_bundle(source["projectId"], source["commit"])}
            elif kind == "package":
                item["restricted"] = not reader.system(source["systemId"])
                inner = None if item["restricted"] else engine.read_revision(source["systemId"], int(source["revision"]))
                # A revision exported before there was a 3D view has no places, and stays a box.
                if inner is not None and inner["view"].get("places"):
                    item["opened"] = True
                    harnesses.extend((path, h) for h in inner["view"].get("harnesses") or [])
                    waiting.append((path, Placed(source["systemId"], inner["view"].get("occurrences") or [], inner["bodies"],
                                                 inner["view"].get("patches") or [], inner["parts"], _by_id(inner["view"]))))
                item["boundsMm"] = item["boundsMm"] if inner is not None else None
            if item["restricted"]:
                item["boundsMm"] = None
    closed = {i["path"] for i in items if i["restricted"]}
    unseen: dict[str, Any] = {}

    def shut(at: str, end: Mapping[str, Any]) -> bool:
        """Whether an end of a harness of ``at`` is on a connector the caller may not see, however deep its board is."""
        if end.get("occ") is None:
            return False
        if at not in unseen:
            unseen[at] = engine.unseen(contents[at], role=role)
        path = f"{at}/{end['occ']}" if at else end["occ"]
        return path in closed or (unseen[at] is not None and unseen[at][0](end["occ"], str(end.get("conn"))))

    # The connectors of every harness here whose part has a shape of its own.
    ends = [(f"{at}/{h['id']}" if at else h["id"], end) for at, h in [*(("", h) for h in view.get("harnesses") or []), *harnesses]
            for end in h["ends"] if own_part(end) and not shut(at, end)]
    mates = {mpn: read_mate(mpn) for mpn in sorted({end["part"] for _harness, end in ends})}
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
    from app.systems import glb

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
    return glb.merged(opened.read(PARTS_MODEL), (*glb.Y_UP[:14], down, 1.0))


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


def thickness_mm(project_id: str, commit: str) -> float:
    return float(json.loads(load_board_paths(project_id, commit)[0].read_text(encoding="utf-8")).get("boardThicknessMm") or 0)


__all__ = ["board_bundle", "board_file", "device_model", "find_board", "mating_model", "scene", "thickness_mm"]
