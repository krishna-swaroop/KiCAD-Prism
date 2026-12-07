"""A system's 3D scene manifest (PHASE3-DESIGN §8, P3-04): every body's pose and the GLB that draws it.

``GET /systems/{id}/scene`` answers one document a viewer draws from:

- ``models``: one entry per distinct model, keyed so that two occurrences of the
  same board commit (or the same device revision) share it and can be instanced.
  ``url`` is the GLB; ``toBody`` is the column-major 4×4 matrix that maps the GLB's
  own coordinates (as the file stores them) into the occurrence's body frame: a
  vertex's position under the scene's node transforms, in the file's glTF axes and
  units, before any loader turn (such as the viewer's Y-up to Z-up swap).
- ``bodies``: one per drawn occurrence, from the view's ``placement`` (D49–D53):
  ``matrix`` maps the body frame into the root's body frame, mm.

**Body frame** (§8): right-handed, X right, Y up, Z out of the top copper, mm.

**Board GLB frame**, measured with ``kicad-cli pcb export glb --no-board-body`` (the
design bundle's models stage, KiCad 10.0.8) on a board with parts on both sides, a
default stackup and an authored one: glTF Y-up, metres, KiCad's own board
coordinates (no re-centring): GLB ``x`` = KiCad x, GLB ``z`` = KiCad y (down the
page), GLB ``y`` = height above the inner face of B.Cu. KiCad seats a top-side model
``BOARD_OFFSET`` = 0.05 mm above the F.Cu outer face and a bottom-side model 0.05 mm
below the B.Cu outer face (``STEP_PCB_MODEL::getModelLocation``). So ``toBody`` is
``(x, y, z)_body = 1000 · (x, −z, y)_glb − (0, 0, T)`` with ``T`` the top-side model
plane: the layers from F.Cu down to B.Cu (B.Cu excluded) plus 0.05 mm, from the
stackup projection; a board with no authored stackup has KiCad's default one
(copper 0.035 mm, mask 0.01 mm), so ``T = thickness − 0.005 mm``. A top-side part
lands at z = 0, its footprint frame (§8). The map is rigid, so bottom-side parts land
where KiCad put them: ``thickness − masks + 0.1 mm`` below the top (1.68 mm on a
default 1.6 mm board), not exactly at §8's ``−boardThicknessMm``.

The board body itself is not in that GLB (``--no-board-body``): the board 3D tab
draws it from the bundle's analytic pack, whose document ``bundleUrl`` names.

**Device GLB frame**, measured on Geometer's ``step_to_glb``: the STEP's own axes in
metres. ``toBody`` composes the footprint's model ``scale``, ``rotate`` and
``offset`` exactly as ``device_store.placed`` does, then turns the footprint library
frame (Y down) right-handed (§8, ``S = diag(1, −1, 1)``).
"""

from __future__ import annotations

from typing import Any, Callable, Iterable, Mapping, Sequence

#: KiCad's ``BOARD_OFFSET``: a model sits this far proud of the outer copper face, mm.
KICAD_MODEL_OFFSET_MM = 0.05
#: KiCad's default stackup (no authored one): every copper 35 µm, each mask 10 µm.
KICAD_DEFAULT_COPPER_MM = 0.035
KICAD_DEFAULT_MASK_MM = 0.01
#: Packages inside packages: deeper nesting than this is not drawn.
MAX_PACKAGE_DEPTH = 8

IDENTITY = [1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0]

#: ``(project_id, commit) -> {"status": "ready"|"pending"|"none", "url", "bundleUrl", "stackup"}``
BoardModelReader = Callable[[str, str], Mapping[str, Any]]
#: ``(component_id, revision_id) -> {"status": "ready"|"pending"|"none", "url", "model": {offset, rotate, scale}}``
DeviceModelReader = Callable[[str, str], Mapping[str, Any]]
#: ``(system_id, release) -> {"scene": {root, occurrences}, "occurrences": [{id, name, kind, source}]}`` or None:
#: the release's frozen scene and its occurrences at their exact sources.
ReleaseSceneReader = Callable[[str, int], Mapping[str, Any] | None]


# ---------------------------------------------------------------- matrices (column-major 4×4)


def multiply(a: Sequence[float], b: Sequence[float]) -> list[float]:
    """``a · b`` (b applied first), both column-major."""
    return [sum(a[k * 4 + r] * b[c * 4 + k] for k in range(4)) for c in range(4) for r in range(4)]


def apply(m: Sequence[float], point: Sequence[float]) -> list[float]:
    """A point through a column-major matrix."""
    return [m[r] * point[0] + m[4 + r] * point[1] + m[8 + r] * point[2] + m[12 + r] for r in range(3)]


def _clean(m: Iterable[float]) -> list[float]:
    """Round off float noise so equal matrices compare equal in JSON."""
    return [0.0 if abs(v) < 1e-12 else round(v, 9) for v in m]


# ---------------------------------------------------------------- GLB → body


def board_top_plane_mm(stackup: Mapping[str, Any]) -> float:
    """``T``: the height of KiCad's top-side model plane above the GLB's origin, mm."""
    layers = list(stackup.get("layers") or [])
    names = [str(layer.get("name")) for layer in layers]
    if stackup.get("present") and "F.Cu" in names and "B.Cu" in names:
        between = layers[names.index("F.Cu"):names.index("B.Cu")]
        return sum(float(layer.get("thicknessNm") or 0) for layer in between) / 1e6 + KICAD_MODEL_OFFSET_MM
    thickness = float(stackup.get("boardThicknessNm") or 0) / 1e6
    return thickness - KICAD_DEFAULT_COPPER_MM - 2 * KICAD_DEFAULT_MASK_MM + KICAD_MODEL_OFFSET_MM


def board_to_body(stackup: Mapping[str, Any]) -> list[float]:
    """KiCad's parts GLB (metres, Y up, KiCad x/y on GLB x/z) into the board's body frame (mm)."""
    top = board_top_plane_mm(stackup)
    return _clean([1000.0, 0.0, 0.0, 0.0,
                   0.0, 0.0, 1000.0, 0.0,
                   0.0, -1000.0, 0.0, 0.0,
                   0.0, 0.0, -top, 1.0])


def device_to_body(model: Mapping[str, Any]) -> list[float]:
    """A device's converted STEP (metres, STEP axes) into its body frame, through the footprint's model
    placement exactly as ``device_store.placed`` composes it."""
    from app.services.catalog.device_store import placed

    def body(point: tuple[float, float, float]) -> list[float]:
        x, y, z = placed(point, model)  # footprint library frame: Y down
        return [x, -y, z]  # §8: S = diag(1, −1, 1)

    origin = body((0.0, 0.0, 0.0))
    columns = [[a - o for a, o in zip(body(axis), origin)]
               for axis in ((1000.0, 0.0, 0.0), (0.0, 1000.0, 0.0), (0.0, 0.0, 1000.0))]
    return _clean([*columns[0], 0.0, *columns[1], 0.0, *columns[2], 0.0, *origin, 1.0])


# ---------------------------------------------------------------- the manifest


class SceneBuilder:
    """Reads each occurrence's model once and lays out the bodies of a derived view."""

    def __init__(self, *, read_board: BoardModelReader, read_device: DeviceModelReader,
                 read_release_scene: ReleaseSceneReader = lambda system_id, number: None) -> None:
        self._read_board = read_board
        self._read_device = read_device
        self._read_release_scene = read_release_scene
        self.models: dict[str, dict[str, Any]] = {}
        self._answers: dict[str, str | None] = {}
        self.pending = False

    def _model(self, kind: str, source: Mapping[str, Any]) -> str | None:
        """The model key for an occurrence's source, reading it the first time; None when it has none."""
        if kind == "board":
            key = f"board:{source['projectId']}@{source['commit']}"
        elif kind == "device":
            key = f"device:{source['componentId']}@{source['revisionId']}"
        else:
            return None
        if key in self._answers:
            return self._answers[key]
        try:
            answer = (self._read_board(str(source["projectId"]), str(source["commit"])) if kind == "board"
                      else self._read_device(str(source["componentId"]), str(source["revisionId"])))
        except Exception:  # noqa: BLE001 - an unreadable model draws the body without it, never fails the scene
            answer = {"status": "none"}
        found: str | None = None
        if answer.get("status") == "pending":
            self.pending = True
        elif answer.get("status") == "ready" and (answer.get("url") or (kind == "board" and answer.get("bundleUrl"))):
            entry: dict[str, Any] = {"url": str(answer.get("url") or "")}
            if kind == "board":
                entry["toBody"] = board_to_body(answer.get("stackup") or {})
                if answer.get("bundleUrl"):
                    entry["bundleUrl"] = str(answer["bundleUrl"])
            else:
                entry["toBody"] = device_to_body(answer["model"])
            self.models[key] = entry
            found = key
        self._answers[key] = found
        return found

    def bodies(self, occurrences: Sequence[Mapping[str, Any]], placement: Mapping[str, Any] | None,
               *, prefix: Sequence[str] = (), frame: Sequence[float] = IDENTITY,
               depth: int = 0) -> list[dict[str, Any]]:
        """The bodies of one document's ``occurrences`` placed by ``placement`` (a view's, or a release's frozen
        scene), under ``frame`` (the enclosing package's matrix) with ids under ``prefix``."""
        by_id = {str(o["id"]): o for o in occurrences}
        found: list[dict[str, Any]] = []
        for placed in (placement or {}).get("occurrences") or []:
            occ = by_id.get(str(placed.get("occ")))
            if occ is None:
                continue
            path = [*prefix, str(occ["id"])]
            matrix = multiply(frame, (placed.get("pose") or {}).get("matrix") or IDENTITY)
            parent = "/".join(prefix) or None
            model = None if occ["kind"] == "package" else self._model(occ["kind"], occ.get("source") or {})
            # A package is listed too, with no model: it moves its contents as one (V2's group entry).
            found.append({"id": "/".join(path), "path": path, "name": str(occ.get("name") or occ["id"]),
                          "kind": occ["kind"], "source": _placed_by(placed), "parent": parent,
                          "model": model, "matrix": _clean(matrix)})
            if occ["kind"] == "package":
                found.extend(self._package(occ, path, matrix, depth))
        return found

    def _package(self, occ: Mapping[str, Any], path: list[str], matrix: list[float],
                 depth: int) -> list[dict[str, Any]]:
        """A package's bodies: its release's frozen scene (D53), each inner pose under the package's.
        A release without one (released before P3-02b) draws nothing."""
        if depth >= MAX_PACKAGE_DEPTH:
            return []
        source = occ.get("source") or {}
        release = self._read_release_scene(str(source.get("systemId")), int(source.get("release") or 0))
        scene = (release or {}).get("scene")
        if not scene:
            return []
        return self.bodies((release or {}).get("occurrences") or [], scene, prefix=path, frame=matrix,
                           depth=depth + 1)


def _placed_by(placed: Mapping[str, Any]) -> str:
    """How an occurrence was placed: a view's ``source``, or a frozen scene's ``placedBy`` (whose ``source`` is
    the occurrence's exact source)."""
    how = placed.get("placedBy") or placed.get("source")
    return how if isinstance(how, str) and how else "unplaced"


def build(system: Mapping[str, Any], view: Mapping[str, Any], builder: SceneBuilder) -> dict[str, Any]:
    """The scene of ``system`` (``store`` shape) from its derived ``view``."""
    placement = view.get("placement") or None
    bodies = builder.bodies(system["document"].get("occurrences") or [], placement)
    pending = builder.pending or view.get("status") == "pending"
    return {"systemId": system["id"], "revision": system["revision"], "status": "pending" if pending else "ready",
            "root": (placement or {}).get("root"), "models": builder.models, "bodies": bodies}


# ---------------------------------------------------------------- default readers


def _v1(url: str) -> str:
    return url.replace("/api/", "/api/v1/", 1) if url.startswith("/api/") and not url.startswith("/api/v1/") else url


def read_board_model(project_id: str, commit: str, *, requested_by: str = "", role: Any = None) -> dict[str, Any]:
    """A board's parts GLB from its design bundle, as the board 3D tab reads it (queues the build if needed)."""
    import json

    from app.services import viewer_3d_bundle
    from app.systems.engine import _is_board_visible

    if role is not None and not _is_board_visible(role, project_id):
        return {"status": "none"}

    status = viewer_3d_bundle.status(project_id, commit, requested_by=requested_by)
    if status["status"] == "building" or status.get("readiness", {}).get("stage") == "board-ready":
        return {"status": "pending"}
    if status["status"] != "ready":
        return {"status": "none"}
    revision_key, generator = str(status["sourceRevisionKey"]), str(status["build_fingerprint"])
    stackup = viewer_3d_bundle.member(project_id, revision_key, generator, viewer_3d_bundle.STACKUP)
    available = status["readiness"]["available_assets"]
    bundle_url = _v1(str(status.get("bundle_url") or "")) or None
    has_components = "components_glb" in available
    if stackup is None or (not has_components and not bundle_url):
        return {"status": "none"}
    return {
        "status": "ready",
        "url": (
            f"/api/v1/projects/{project_id}/webgpu-3d/assets/{revision_key}/{generator}/"
            f"{viewer_3d_bundle.ASSET_PREFIX}{viewer_3d_bundle.COMPONENTS}"
            if has_components else ""
        ),
        "bundleUrl": bundle_url,
        "stackup": json.loads(stackup[0]),
    }


def read_device_model(component_id: str, revision_id: str, *, requested_by: str = "") -> dict[str, Any]:
    """A device revision's first STEP that its footprint places, as converted to GLB; queues the conversion
    when it is not converted yet."""
    from app.services.catalog import device_store, models as catalog_models
    from app.services.catalog_job_service import catalog_jobs
    from app.services.component_catalog_service import catalog_service

    relations = catalog_service.part_relations
    interface = relations.device_interface(component_id, revision_id).get("interface") or {}
    placements = interface.get("models") or []
    unconverted = False
    for model in relations.list_models(component_id, revision_id):
        placement = device_store.footprint_model(placements, str(model["name"]))
        if placement is None:
            continue
        if model.get("glb") is None:
            unconverted = True
            continue
        return {"status": "ready", "url": f"/api/v1/catalog/models/{model['glb']['key']}.glb", "model": placement}
    if unconverted:
        catalog_jobs.enqueue("catalog_model_glb", {"componentId": component_id, "revisionId": revision_id},
                             created_by=requested_by,
                             idempotency_key=catalog_models.conversion_job_key(component_id, revision_id))
        return {"status": "pending"}
    return {"status": "none"}


def read_release_scene(system_id: str, number: int, *, role: Any = None) -> dict[str, Any] | None:
    """A release's frozen scene and its exact sources; None when there is no such release."""
    from app.services.workspace_connection import connect
    from app.systems.engine import _is_system_visible

    if role is not None and not _is_system_visible(role, system_id):
        return None
    with connect() as conn:
        row = conn.execute("SELECT document, scene, resolved FROM ws_system_releases "
                           "WHERE system_id = %s AND number = %s", (system_id, number)).fetchone()
    if row is None:
        return None
    names = {str(o["id"]): o.get("name") for o in (dict(row["document"] or {}).get("occurrences") or [])}
    return {"scene": None if row["scene"] is None else dict(row["scene"]),
            "occurrences": [{**o, "name": names.get(str(o["id"])) or o["id"]} for o in row["resolved"] or []]}


def default_builder(requested_by: str = "", *, role: Any = None) -> SceneBuilder:
    return SceneBuilder(read_board=lambda p, c: read_board_model(p, c, requested_by=requested_by, role=role),
                        read_device=lambda c, r: read_device_model(c, r, requested_by=requested_by),
                        read_release_scene=lambda s, n: read_release_scene(s, n, role=role))


__all__ = ["SceneBuilder", "apply", "board_to_body", "board_top_plane_mm", "build", "default_builder",
           "device_to_body", "multiply"]
