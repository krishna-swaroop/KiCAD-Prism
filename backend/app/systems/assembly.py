"""The mechanical team's CAD assembly: the STEP file, its parts, and the models cut from it.

``prism-kicad system --step`` reads the file. A large product's is hundreds of megabytes
and thousands of parts, so its list is kept, and a part gets a model only when
someone takes it. Parts that are alike are cut into the same bytes, so they share one.
"""

from __future__ import annotations

import hashlib
import json
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Any, Callable, Sequence

from psycopg.types.json import Jsonb

from app.core import errors
from app.services.design_bundle import cli as bundle_cli
from app.services.object_store import ReferenceOwner
from app.systems.models import SystemModels

MAX_BYTES = 1024 * 1024 * 1024
#: Reading or cutting a file of the largest size takes seconds.
_SECONDS = 180.0
_CONVERSIONS = 3
_KEPT_SECONDS = 24 * 3600


class AssemblyNotFound(errors.NotFound):
    code = "system_assembly_not_found"
    default_detail = "This system has no such CAD assembly"


def _step(*args: str) -> dict[str, Any]:
    try:
        return bundle_cli.run_plain(["system", "--step", *args], timeout_seconds=_SECONDS).document or {}
    except bundle_cli.CliUnavailable as failure:
        raise errors.Unavailable("The STEP reader is not available", code="system_engine_unavailable") from failure
    except bundle_cli.CliFailure as failure:
        if failure.retryable:
            raise errors.Unavailable("The STEP reader stopped; try again", code="system_engine_unavailable") from failure
        raise errors.Invalid("This is not a STEP assembly Prism can read", code="assembly_unreadable") from failure


class SystemAssemblies:
    def __init__(self, models: SystemModels, read_step: Callable[..., dict[str, Any]] = _step) -> None:
        self._models = models
        self._read_step = read_step

    def staging(self) -> Path:
        """Where an upload is written, on the store's own disk."""
        found = self._models.store().root / "staging"
        found.mkdir(parents=True, exist_ok=True)
        return found

    def add(self, system_id: str, filename: str, file: Path, *, actor: str) -> dict[str, Any]:
        with file.open("rb") as handle:
            key = hashlib.file_digest(handle, "sha256").hexdigest()
        with self._models.connect() as conn:
            # Brought in again, it is the newest once more.
            known = conn.execute("UPDATE ws_system_assemblies SET created_at = now() WHERE system_id = %s AND key = %s"
                                 " RETURNING key, name", (system_id, key)).fetchone()
            conn.commit()
        if known is not None:
            return dict(known)
        tree = self._read_step(str(file))
        with file.open("rb") as handle:
            self._models.store().put_stream(handle, staging_dir=self.staging(), expected_digest=key)
        with self._models.connect() as conn:
            row = conn.execute(
                "INSERT INTO ws_system_assemblies (system_id, key, name, placements, created_by) VALUES (%s, %s, %s, %s, %s)"
                " ON CONFLICT (system_id, key) DO UPDATE SET name = ws_system_assemblies.name RETURNING key, name",
                (system_id, key, Path(filename).name[:200], Jsonb(tree["placements"]), actor)).fetchone()
            conn.commit()
        self._drop_old(system_id)
        return dict(row)

    def _drop_old(self, system_id: str) -> None:
        """Forget the files of this system that newer ones replaced a day ago or more. A design followed from a CAD tool
        sends its whole file after every change; the ones the system or a revision names stay."""
        models = self._models
        with models.connect() as conn:
            conn.execute(
                """
                DELETE FROM ws_system_assemblies a USING ws_systems s
                WHERE a.system_id = %(id)s AND s.id = a.system_id AND a.created_at < now() - make_interval(secs => %(kept)s)
                  AND a.created_at < (SELECT max(created_at) FROM ws_system_assemblies WHERE system_id = %(id)s)
                  AND a.key IS DISTINCT FROM s.document -> 'assembly' ->> 'file'
                  AND NOT EXISTS (SELECT 1 FROM ws_system_revisions r
                                  WHERE r.system_id = a.system_id AND r.document -> 'assembly' ->> 'file' = a.key)
                """, {"id": system_id, "kept": _KEPT_SECONDS})
            conn.commit()
        store = models.store()
        store.collect_unreferenced(grace_seconds=_KEPT_SECONDS, owners=[ReferenceOwner("systems", self._named_files)])

    def _named_files(self) -> list[str]:
        with self._models.connect() as conn:
            rows = conn.execute("SELECT key FROM ws_system_assemblies UNION SELECT key FROM ws_system_models"
                                " UNION SELECT glb_sha256 FROM ws_system_models").fetchall()
        store = self._models.store()
        return [str(store.path_for(row["key"])) for row in rows]

    def newest(self, system_id: str) -> dict[str, Any] | None:
        with self._models.connect() as conn:
            row = conn.execute("SELECT key, name FROM ws_system_assemblies WHERE system_id = %s ORDER BY created_at DESC LIMIT 1",
                               (system_id,)).fetchone()
        return dict(row) if row else None

    def read(self, system_id: str, key: str) -> dict[str, Any]:
        with self._models.connect() as conn:
            row = conn.execute("SELECT key, name, placements FROM ws_system_assemblies WHERE system_id = %s AND key = %s",
                               (system_id, key)).fetchone()
        if row is None:
            raise AssemblyNotFound()
        return dict(row)

    def cut(self, system_id: str, key: str, paths: Sequence[str], *, actor: str) -> list[dict[str, Any]]:
        """A model of each part, or why there is none."""
        self.read(system_id, key)
        source = self._models.store().path_for(key)
        if not source.is_file():
            raise AssemblyNotFound("This assembly's file is missing from storage")
        with tempfile.TemporaryDirectory(prefix="prism-assembly-") as directory:
            wanted, output = Path(directory) / "paths.json", Path(directory) / "parts"
            wanted.write_text(json.dumps(list(paths)), encoding="utf-8")
            output.mkdir()
            written = self._read_step(str(source), "--request", str(wanted), "--output", str(output))["written"]
            alike: dict[str, tuple[str, Path]] = {}
            digests: list[str | None] = []
            for index, path in enumerate(paths):
                digest = None
                if written[index]:
                    file = output / f"{index}.step"
                    with file.open("rb") as handle:
                        digest = hashlib.file_digest(handle, "sha256").hexdigest()
                    alike.setdefault(digest, (path.rsplit("/", 1)[-1], file))
                digests.append(digest)
            with ThreadPoolExecutor(_CONVERSIONS) as pool:
                made = dict(zip(alike, pool.map(lambda part: self._model(system_id, *part, actor=actor), alike.values())))
        nothing = {"model": None, "reason": "It has no shape"}
        return [{"path": path, **(made[digest] if digest else nothing)} for path, digest in zip(paths, digests)]

    def _model(self, system_id: str, name: str, file: Path, *, actor: str) -> dict[str, Any]:
        try:
            self._models.check_size("step", file.stat().st_size)
            return {"model": self._models.add(system_id, f"{name[:190]}.step", file.read_bytes(), actor=actor), "reason": None}
        except errors.DomainError as failure:
            return {"model": None, "reason": str(failure)}


__all__ = ["MAX_BYTES", "AssemblyNotFound", "SystemAssemblies"]
