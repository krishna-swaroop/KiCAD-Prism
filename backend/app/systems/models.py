"""The GLB and STEP files people bring into a system, and what draws them.

A model is named by its file's digest, so bringing the same file in twice keeps one.
The file is kept as it came, for a CAD tool, beside the GLB the 3D tab shows.
"""

from __future__ import annotations

import hashlib
import io
from pathlib import Path
from typing import Any, Callable, ContextManager, Iterable

from psycopg.types.json import Jsonb

from app.core import errors
from app.core.config import settings
from app.services.object_store import ObjectStore
from app.services.step_preview import MAX_GLB_BYTES, convert_step
from app.services.workspace_connection import connect as workspace_connection
from app.systems import glb

MAX_BYTES = {"step": 32 * 1024 * 1024, "glb": MAX_GLB_BYTES}
_KINDS = {".step": "step", ".stp": "step", ".glb": "glb"}
_FIELDS = "system_id, key, name, kind, up, bounds"


class ModelNotFound(errors.NotFound):
    code = "system_model_not_found"
    default_detail = "This system has no such model"


def kind_of(filename: str) -> str:
    kind = _KINDS.get(Path(filename).suffix.lower())
    if kind is None:
        raise errors.Invalid("Bring in a STEP, STP or GLB file", code="model_unsupported")
    return kind


class SystemModels:
    def __init__(self, connect: Callable[[], ContextManager[Any]] = workspace_connection, root: Path | None = None) -> None:
        self.connect = connect
        self._root = root

    def store(self) -> ObjectStore:
        return ObjectStore(self._root or Path(settings.KICAD_PROJECTS_ROOT) / ".kicad-prism" / "system-models", owners=())

    def _put(self, data: bytes) -> str:
        store = self.store()
        return store.put_stream(io.BytesIO(data), staging_dir=store.root / "staging").digest

    @staticmethod
    def check_size(kind: str, size: int) -> None:
        if size > MAX_BYTES[kind]:
            raise errors.BadRequest(f"The file is over {MAX_BYTES[kind] // 2**20} MiB", status_code=413)

    def add(self, system_id: str, filename: str, data: bytes, *, actor: str) -> dict[str, Any]:
        kind = kind_of(filename)
        self.check_size(kind, len(data))
        key = hashlib.sha256(data).hexdigest()
        known = self.read(system_id, [key]).get(key)
        if known is not None:
            return known
        # Geometer's conversion keeps STEP's Z up; a GLB file has Y up.
        drawn, up = (convert_step(data), "z") if kind == "step" else (data, "y")
        bounds = glb.bounds_mm(drawn, glb.Y_UP if up == "y" else glb.IDENTITY)
        self._put(data)
        drawn_sha = self._put(drawn)
        with self.connect() as conn:
            row = conn.execute(
                f"INSERT INTO ws_system_models (system_id, key, name, kind, glb_sha256, up, bounds, created_by)"
                f" VALUES (%s, %s, %s, %s, %s, %s, %s, %s)"
                f" ON CONFLICT (system_id, key) DO UPDATE SET name = ws_system_models.name RETURNING {_FIELDS}",
                (system_id, key, Path(filename).name[:200], kind, drawn_sha, up, Jsonb(bounds), actor)).fetchone()
            conn.commit()
        return self._public(row)

    @staticmethod
    def _public(row: Any) -> dict[str, Any]:
        return {"key": row["key"], "name": row["name"], "kind": row["kind"], "up": row["up"], "boundsMm": dict(row["bounds"]),
                "url": f"/api/systems/{row['system_id']}/models/{row['key']}.glb"}

    def read(self, system_id: str, keys: list[str]) -> dict[str, dict[str, Any]]:
        if not keys:
            return {}
        with self.connect() as conn:
            rows = conn.execute(f"SELECT {_FIELDS} FROM ws_system_models WHERE system_id = %s AND key = ANY(%s)",
                                (system_id, keys)).fetchall()
        return {row["key"]: self._public(row) for row in rows}

    def read_many(self, pairs: Iterable[tuple[str, str]]) -> dict[tuple[str, str], dict[str, Any]]:
        wanted = sorted(set(pairs))
        if not wanted:
            return {}
        system_ids = [sid for sid, _ in wanted]
        keys = [key for _, key in wanted]
        with self.connect() as conn:
            rows = conn.execute(
                "SELECT m.system_id, m.key, m.name, m.kind, m.up, m.bounds FROM ws_system_models m"
                " JOIN unnest(%s::text[], %s::text[]) AS t(system_id, key)"
                " ON m.system_id = t.system_id AND m.key = t.key",
                (system_ids, keys),
            ).fetchall()
        return {(str(row["system_id"]), str(row["key"])): self._public(row) for row in rows}

    def file(self, system_id: str, key: str, kind: str) -> Path:
        """The model as a GLB, or as the STEP file it came from."""
        with self.connect() as conn:
            row = conn.execute("SELECT kind, glb_sha256 FROM ws_system_models WHERE system_id = %s AND key = %s",
                               (system_id, key)).fetchone()
        if row is None or (kind == "step" and row["kind"] != "step"):
            raise ModelNotFound()
        path = self.store().path_for(key if kind == "step" else row["glb_sha256"])
        if not path.is_file():
            raise ModelNotFound("This model's file is missing from storage")
        return path


__all__ = ["MAX_BYTES", "ModelNotFound", "SystemModels", "kind_of"]
