"""Keeps where a system's boards and parts sit in step with a design in SolidCraft.

Each board, package and model is a component of its own, whose frame is the thing's
frame in Prism, so a pose means the same on both sides. A component carries the id of
what it is (``prism.items``), which is how a saved design is recognised again. A move
made in Prism moves the component. A move made in SolidCraft is only reported, and
changes the system once someone accepts it in Prism. Components Prism did not make are
reported as parts, with their shape as a GLB, and are never changed. A board that is
no longer in the system stays in the design.
"""

from __future__ import annotations

import hashlib
import json
import math
import time
import uuid
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Any, Callable, Iterable, Mapping

from .solidcraft import SolidCraft, SolidCraftError

SYSTEM, ITEMS, SOURCE, INSIDE = "prism.system", "prism.items", "prism.source", "prism.inside"
#: How long a design must hold still before its own parts are read again.
QUIET_S = 1.0
MAX_CACHE_BYTES = 500 * 1024 * 1024
Pose = dict[str, Any]


class Placement:
    """One system in one open design.

    ``download`` answers a file of the system: ``("board", path, name)`` or ``("model", url, ending)``,
    or None when it has none. ``upload`` stores a GLB and answers its key.
    """

    def __init__(self, cad: SolidCraft, design: Mapping[str, Any], system: str, *, cache: Path,
                 download: Callable[[str, str, str], bytes | None], upload: Callable[[str, bytes], str], read_only: bool = False) -> None:
        self.cad, self.design, self.document, self.system = cad, design, design["document_id"], system
        self._cache, self._download, self._upload = cache, download, upload
        self._read_only = read_only
        #: Where Prism had each thing when last looked at, and where the design was last said to have it.
        self._prism: dict[str, Pose] = {}
        self._reported: dict[str, Pose] = {}
        #: What has been in the design since the link began: one deleted there is not put back.
        self._seen: set[str] = set()
        self._shapes: dict[int, tuple[str, str]] = {}
        #: Each component's tags. The open app answers one call a frame, so they are read again only when it is quiet.
        self._tags: dict[int, dict[str, str]] = {}
        self._changed_at = time.monotonic()
        self._unread = True

    def _run(self, name: str, /, **params: Any) -> dict[str, Any]:
        return self.cad.command(name, self.document, **params)

    def busy(self) -> bool:
        """Whether someone is in a sketch or another design, where a change would get in their way."""
        active = any(d["document_id"] == self.document and d.get("active") for d in self.cad.designs())
        return not active or self.cad.inspect(self.document, sketches=False).get("active_sketch") is not None

    # -- the design ------------------------------------------------------

    def _components(self) -> dict[int, dict[str, Any]]:
        return {c["id"]: c for c in self._run("component.list")["components"]}

    def _placed(self, components: Mapping[int, dict[str, Any]]) -> dict[str, dict[str, Any]]:
        """What sits at the top of the design, by item id. A part met for the first time is given one,
        unless the design may only be read."""
        found: dict[str, dict[str, Any]] = {}
        self._tags = {number: tags for number, tags in self._tags.items() if number in components}
        for number, component in components.items():
            here = [o for o in component["occurrences"] if o.get("parent") == 0]
            if not number or not here:
                continue
            if number not in self._tags:
                self._tags[number] = self._run("component.metadata", component=number).get("properties") or {}
            tags = self._tags[number]
            if tags.get(SYSTEM, self.system) != self.system:
                continue
            ids = json.loads(tags.get(ITEMS) or "{}")
            source = tags.get(SOURCE)
            bodies = _bodies(components, number) if source is None else []
            if source is None and not bodies:
                continue
            fresh = [o for o in here if str(o["id"]) not in ids] if source is None and not self._read_only else []
            if fresh:
                ids.update({str(o["id"]): f"p{uuid.uuid4().hex[:8]}" for o in fresh})
                self._tag(number, ids, None)
            for occurrence in here:
                item = ids.get(str(occurrence["id"]))
                if item:
                    found[item] = {"component": number, "occurrence": occurrence["id"], "source": source, "bodies": bodies,
                                   "inside": json.loads(tags.get(INSIDE) or "[]"), "ids": dict(ids),
                                   "name": component["name"] if len(here) == 1 else occurrence["name"],
                                   "pose": pose_of(occurrence["transform"])}
        return found

    def poses(self) -> dict[str, Pose]:
        """Where the design has each part Prism put there, by its id in the system."""
        return {item: placed["pose"] for item, placed in self._placed(self._components()).items()}

    def _tag(self, component: int, ids: Mapping[str, str], source: str | None, inside: Iterable[int] = ()) -> None:
        tags = {SYSTEM: self.system, ITEMS: json.dumps(ids),
                **({SOURCE: source, INSIDE: json.dumps([*inside])} if source is not None else {})}
        self._run("component.metadata.set", component=component, properties=tags)
        self._tags[component] = {**self._tags.get(component, {}), **tags}

    # -- Prism to the design ---------------------------------------------

    def apply(self, scene: Mapping[str, Any]) -> list[str]:
        """Bring the design up to the system. Says what was done and what was not."""
        placed = self._placed(self._components())
        items = {i["path"]: i for i in scene["items"]}
        by_source: dict[str, tuple[int, dict[str, str], list[int]]] = {}
        for there in placed.values():
            if there["source"] is not None and there["source"] not in by_source:
                by_source[there["source"]] = (there["component"], dict(there["ids"]), list(there["inside"]))
        self._prefetch_missing(items, placed)
        said, added, moved = [], [], []
        for path, item in items.items():
            if item["parent"] is not None or item["restricted"]:
                continue
            pose = {"translationMm": list(item["translationMm"]), "rotation": list(item["rotation"])}
            before, self._prism[path] = self._prism.get(path), pose
            there = placed.get(path)
            try:
                if there is None:
                    if path in self._seen:
                        continue
                    source = _source(item, items)
                    if source is None:
                        said.append(f"{item['name']} has no model")
                        continue
                    if self._try_instance(item, items, source, pose, by_source):
                        added.append(item["name"])
                        continue
                    made_comp, made_occ, inside = self._insert(item, items, source, pose)
                    by_source[source] = (made_comp, {str(made_occ): item["path"]}, inside)
                    added.append(item["name"])
                    continue
                if there["source"] is not None and there["source"] != (source := _source(item, items)) and source is not None:
                    shared = len(there["ids"]) > 1
                    if shared:
                        self._detach_and_reinsert(item, items, source, pose, there, by_source)
                    else:
                        self._replace(item, items, source, there)
                        by_source[source] = (there["component"], {str(there["occurrence"]): item["path"]}, list(there["inside"]))
                    added.append(item["name"])
                    continue
                # Where the two differed before the link began, the design is only reported.
                if before is None or same(before, pose) or same(pose, there["pose"]):
                    continue
                # Accepted from the design, which has moved on since.
                if same(pose, self._reported.get(path)):
                    continue
                self._move(there["occurrence"], pose)
                moved.append(item["name"])
            except SolidCraftError as failure:
                self._prism[path] = before or pose
                said.append(f"{item['name']}: {failure}")
        gone = [t["name"] for i, t in placed.items() if t["source"] is not None and i not in items]
        self._seen |= placed.keys()
        for what, names in (("added", added), ("moved", moved), ("no longer in Prism:", gone)):
            if names:
                said.append(f"{what} {', '.join(names)}")
        return said

    def _prefetch_missing(self, items: Mapping[str, Mapping[str, Any]], placed: Mapping[str, Any]) -> None:
        jobs: dict[Path, tuple[str, str, str]] = {}
        for item in items.values():
            if item["restricted"]:
                continue
            if item["parent"] is None and item["path"] in placed and placed[item["path"]]["source"] == _source(item, items):
                continue
            if item.get("model"):
                model = item["model"]
                path = self._cache_path("model", model["url"], model["kind"], model["key"])
                if not path.exists():
                    jobs[path] = ("model", model["url"], model["kind"])
            elif item.get("asset"):
                for name in ("board.kicad_pcb", "parts.glb"):
                    path = self._cache_path("board", item["path"], name, item["asset"])
                    if not path.exists():
                        jobs[path] = ("board", item["path"], name)
        if len(jobs) <= 1:
            return
        with ThreadPoolExecutor(max_workers=min(4, len(jobs))) as pool:
            futures = [(path, pool.submit(self._download, *spec)) for path, spec in jobs.items()]
            for path, fut in futures:
                try:
                    data = fut.result()
                except Exception:  # noqa: BLE001
                    continue
                if data is not None:
                    self._write_cache(path, data)

    def _try_instance(self, item: Mapping[str, Any], items: Mapping[str, Any], source: str, pose: Pose,
                      by_source: dict[str, tuple[int, dict[str, str], list[int]]]) -> bool:
        if source not in by_source or not (item.get("model") or item.get("asset")):
            return False
        if any(i["parent"] == item["path"] for i in items.values()):
            return False
        comp_id, ids, inside = by_source[source]
        try:
            copied = self._run("occurrence.copy", component=comp_id)
        except SolidCraftError:
            return False
        occ_id = copied.get("occurrence")
        if not isinstance(occ_id, int):
            return False
        self._move(occ_id, pose)
        ids[str(occ_id)] = item["path"]
        self._tag(comp_id, ids, source, inside)
        self._seen.add(item["path"])
        return True

    def _detach_and_reinsert(self, item: Mapping[str, Any], items: Mapping[str, Any], source: str, pose: Pose,
                             there: Mapping[str, Any],
                             by_source: dict[str, tuple[int, dict[str, str], list[int]]]) -> None:
        comp_id, occ_key = there["component"], str(there["occurrence"])
        remaining = {k: v for k, v in there["ids"].items() if k != occ_key}
        self._tag(comp_id, remaining, there["source"], there["inside"])
        if there["source"] in by_source and by_source[there["source"]][0] == comp_id:
            by_source[there["source"]] = (comp_id, remaining, there["inside"])
        try:
            self._run("occurrence.delete", occurrence=there["occurrence"])
        except SolidCraftError:
            pass
        if not self._try_instance(item, items, source, pose, by_source):
            made_comp, made_occ, inside = self._insert(item, items, source, pose)
            by_source[source] = (made_comp, {str(made_occ): item["path"]}, inside)

    def _move(self, occurrence: int, pose: Pose) -> None:
        axis, angle = axis_angle(pose["rotation"])
        self._run("occurrence.move", occurrence=occurrence, move_grounded=True,
                  to={"position": pose["translationMm"], **({"axis": axis, "angle": angle} if angle else {})})

    def _insert(self, item: Mapping[str, Any], items: Mapping[str, Any], source: str, pose: Pose) -> tuple[int, int, list[int]]:
        made = None
        try:
            made = self._run("component.create", name=item["name"], grounded=False, activate=True)
            inside = self._fill(item, items, made["component"])
            self._run("component.activate", component=0)
            self._move(made["occurrence"], pose)
            self._tag(made["component"], {str(made["occurrence"]): item["path"]}, source, inside)
        except Exception:
            # Half a board is worse than none, and this one is Prism's own.
            self._run("component.activate", component=0)
            if made is not None:
                self._run("component.delete", component=made["component"])
            raise
        self._seen.add(item["path"])
        return int(made["component"]), int(made["occurrence"]), inside

    def _replace(self, item: Mapping[str, Any], items: Mapping[str, Any], source: str, there: Mapping[str, Any]) -> None:
        """Put another version inside the same component, so that joints to its frame stay."""
        old = self._components().keys() & set(there["inside"])
        self._run("component.activate", component=there["component"])
        try:
            inside = self._fill(item, items, there["component"])
        finally:
            self._run("component.activate", component=0)
        for component in old:
            self._run("component.delete", component=component)
        self._tag(there["component"], {str(there["occurrence"]): item["path"]}, source, inside)

    def _fill(self, item: Mapping[str, Any], items: Mapping[str, Any], component: int) -> list[int]:
        """Bring the item's shape into its component, which is the active one. Answers the components that hold it."""
        inside = []
        if item["model"]:
            model = item["model"]
            path = self._file("model", model["url"], model["kind"], model["key"])
            if path is None:
                raise SolidCraftError("its model could not be read")
            if model["kind"] == "step":
                inside.append(self._run("file.insert_step", path=str(path))["component"])
            else:
                inside.append(self._run("file.insert_mesh", path=str(path), name=model["name"], up=model["up"])["component"])
        elif item["asset"]:
            slab = self._file("board", item["path"], "board.kicad_pcb", item["asset"])
            if slab is None:
                raise SolidCraftError("its board could not be read")
            board = self._run("file.insert_gerber", set=str(slab), name="Board", components=False, copper=False, silkscreen=False)
            inside.append(board["component"])
            # SolidCraft stands a board on its underside and shifts it to the origin.
            self._run("occurrence.move", occurrence=board["occurrence"], to={"position": [0, 0, item["boundsMm"]["minMm"][2]]}, move_grounded=True)
            parts = self._file("board", item["path"], "parts.glb", item["asset"])
            if parts is not None:
                inside.append(self._run("file.insert_mesh", path=str(parts), name="Parts", up="z")["component"])
        for child in (i for i in items.values() if i["parent"] == item["path"]):
            if child["restricted"] or _source(child, items) is None:
                continue
            made = self._run("component.create", name=child["name"], grounded=False, activate=True)
            self._fill(child, items, made["component"])
            self._run("component.activate", component=component)
            self._move(made["occurrence"], child)
            inside.append(made["component"])
        return inside

    def _cache_path(self, kind: str, what: str, name: str, version: str = "") -> Path:
        # A placed board's file is named by its version, never by where it is placed.
        key = hashlib.sha256(f"{kind}/{version or what}".encode()).hexdigest()[:24]
        # SolidCraft names a body after its file.
        return self._cache / key / {"board.kicad_pcb": "Board.kicad_pcb", "parts.glb": "Parts.glb"}.get(name, f"Model.{name}")

    def _write_cache(self, path: Path, data: bytes) -> None:
        path.parent.mkdir(parents=True, exist_ok=True)
        part = path.with_name(f".{uuid.uuid4().hex}")
        part.write_bytes(data)
        part.replace(path)
        self._prune_cache()

    def _prune_cache(self) -> None:
        if not self._cache.exists():
            return
        files = []
        total = 0
        for entry in self._cache.rglob("*"):
            if entry.is_file() and not entry.name.startswith("."):
                try:
                    stat = entry.stat()
                except OSError:
                    continue
                files.append((stat.st_mtime, stat.st_size, entry))
                total += stat.st_size
        if total <= MAX_CACHE_BYTES:
            return
        for _mtime, size, entry in sorted(files):
            if total <= MAX_CACHE_BYTES:
                break
            try:
                entry.unlink(missing_ok=True)
                total -= size
                parent = entry.parent
                if parent != self._cache and not any(parent.iterdir()):
                    parent.rmdir()
            except OSError:
                pass

    def _file(self, kind: str, what: str, name: str, version: str = "") -> Path | None:
        """A file of Prism's where SolidCraft can read it, kept for the next time."""
        path = self._cache_path(kind, what, name, version)
        if not path.exists():
            data = self._download(kind, what, name)
            if data is None:
                return None
            self._write_cache(path, data)
        return path

    # -- the design to Prism ---------------------------------------------

    def touched(self) -> None:
        """The design has changed."""
        self._changed_at, self._unread = time.monotonic(), True

    def settled(self) -> bool:
        """Whether its own parts are due to be read again."""
        return self._unread and time.monotonic() - self._changed_at >= QUIET_S

    def places(self, *, shapes: bool) -> list[dict[str, Any]]:
        """Where everything is, as Prism takes it. ``shapes`` also reads the design's own parts, which takes longer."""
        placed = self._placed(self._components())
        self._seen |= placed.keys()
        if shapes:
            self._shapes = {number: self._shape(number, bodies, self._shapes.get(number))
                            for number, bodies in {t["component"]: t["bodies"] for t in placed.values() if t["bodies"]}.items()}
            self._unread = False
        self._reported = {item: there["pose"] for item, there in placed.items()}
        return [{"id": item, "name": there["name"], **there["pose"],
                 **({"model": self._shapes[there["component"]][1]} if there["component"] in self._shapes else {})}
                for item, there in placed.items()]

    def _shape(self, component: int, bodies: list[str], before: tuple[str, str] | None) -> tuple[str, str]:
        self._cache.mkdir(parents=True, exist_ok=True)
        # The file's name is written into it, so it is the same each time.
        folder = self._cache / f"out-{uuid.uuid4().hex}"
        folder.mkdir()
        path = folder / "part.glb"
        try:
            self._run("file.export", path=str(path), format="glb", bodies=bodies)
            data = at_origin(path.read_bytes())
        finally:
            path.unlink(missing_ok=True)
            folder.rmdir()
        digest = hashlib.sha256(data).hexdigest()
        return before if before and before[0] == digest else (digest, self._upload("part.glb", data))


def _bodies(components: Mapping[int, dict[str, Any]], number: int, above: Iterable[int] = ()) -> list[str]:
    """A component's bodies, and those of everything inside it."""
    above = {*above, number}
    inside = {c["component"] for c in components[number]["children"]} - above
    return [*components[number]["bodies"], *(b for c in sorted(inside) for b in _bodies(components, c, above))]


def _source(item: Mapping[str, Any], items: Mapping[str, Any]) -> str | None:
    """What an item is a picture of, to tell when it has changed. None when there is nothing to show."""
    if item["restricted"]:
        return None
    if item["model"]:
        return f"model:{item['model']['key']}"
    if item["asset"]:
        return f"board:{item['asset']}"
    inside = [[i["path"], s, [round(v, 3) for v in (*i["translationMm"], *i["rotation"])]]
              for i in items.values() if i["parent"] == item["path"] and (s := _source(i, items))]
    return f"package:{hashlib.sha256(json.dumps(inside).encode()).hexdigest()[:24]}" if inside else None


def same(a: Mapping[str, Any] | None, b: Mapping[str, Any] | None) -> bool:
    """Whether two poses are the same, to a hundredth of a millimetre."""
    if a is None or b is None:
        return False
    near = all(abs(p - q) <= 0.01 for p, q in zip(a["translationMm"], b["translationMm"]))
    return near and 1 - abs(sum(p * q for p, q in zip(a["rotation"], b["rotation"]))) <= 1e-5


def with_poses(scene: Mapping[str, Any], poses: Mapping[str, Any]) -> dict[str, Any]:
    """A scene with the places people have since set."""
    def at(item: Mapping[str, Any]) -> dict[str, Any]:
        pose = poses.get(item["path"])
        return {**item, **({k: pose[k] for k in ("translationMm", "rotation")} if pose else {})}

    return {**scene, "items": [at(i) for i in scene["items"]]}


def pose_of(transform: list[list[float]]) -> Pose:
    """A column-major placement as a pose."""
    (a, b, c, _), (d, e, f, _), (g, h, i, _), (x, y, z, _) = transform
    # The largest of the four is the one that divides safely.
    squares = (a - e - i, e - a - i, i - a - e, a + e + i)
    big = max(range(4), key=lambda k: squares[k])
    s = 2 * math.sqrt(max(squares[big] + 1, 0.0))
    turn = {
        0: (s / 4, (b + d) / s, (c + g) / s, (f - h) / s),
        1: ((b + d) / s, s / 4, (f + h) / s, (g - c) / s),
        2: ((c + g) / s, (f + h) / s, s / 4, (b - d) / s),
        3: ((f - h) / s, (g - c) / s, (b - d) / s, s / 4),
    }[big]
    size = math.sqrt(sum(v * v for v in turn))
    return {"translationMm": [x, y, z], "rotation": [v / size for v in turn]}


def axis_angle(rotation: Iterable[float]) -> tuple[list[float], float]:
    """A quaternion as an axis and a turn in radians."""
    x, y, z, w = rotation
    size = math.sqrt(x * x + y * y + z * z)
    return ([x / size, y / size, z / size], 2 * math.atan2(size, w)) if size > 1e-9 else ([0.0, 0.0, 1.0], 0.0)


def at_origin(data: bytes) -> bytes:
    """An exported component's GLB in the component's own frame, wherever the design has it."""
    length = int.from_bytes(data[12:16], "little")
    tree = json.loads(data[20:20 + length])
    for root in tree["scenes"][tree.get("scene", 0)]["nodes"]:
        for child in tree["nodes"][root].get("children", []):
            for key in ("matrix", "translation", "rotation"):
                tree["nodes"][child].pop(key, None)
    text = json.dumps(tree, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    rest = data[20 + length:]
    return b"".join((data[:8], (20 + len(text) + len(rest)).to_bytes(4, "little"), len(text).to_bytes(4, "little"), data[16:20], text, rest))
