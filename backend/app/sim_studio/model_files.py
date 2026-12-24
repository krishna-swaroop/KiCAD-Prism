"""Model files of a project's simulation setups: Touchstone and SPICE files a
part's model reads (``TouchstoneAcModel.file``, ``SpiceAcModel.file``,
``MeasuredRegulatorModel`` points).

A file is stored once per project under its SHA-256 and never changes; a
setup names it and pins its hash (``DeviceModelSnapshot.file_sha256``), so a
run always reads the bytes the setup was made with. At run time the pinned
files are copied into the job's ``model_dir`` under their names, where the
engine reads and checks them.
"""

from __future__ import annotations

import hashlib
import os
import re
import shutil
import tempfile
from pathlib import Path
from typing import Any, Iterable, Mapping

from app.core import errors
from app.core.config import settings

#: The largest model file accepted (a dense multi-bias Touchstone set stays far below).
MAX_BYTES = 16 * 1024 * 1024
#: A plain file name, as the engine requires (no path, no leading dot).
NAME = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._+-]{0,127}$")
#: Touchstone (``.s1p`` .. ``.s9p``, ``.ts``) and SPICE netlists.
SUFFIX = re.compile(r"\.(s\dp|ts|cir|ckt|sp|spi|spice|lib|mod|sub|net|txt)$", re.IGNORECASE)
SHA256 = re.compile(r"^[0-9a-f]{64}$")


class ModelFileMissing(errors.Invalid):
    code = "sim_model_file_missing"


def store_dir(project_id: str) -> Path:
    """A project's model files (beside its runs and meshes under the sim root)."""

    return Path(settings.KICAD_PROJECTS_ROOT) / ".kicad-prism" / "sim" / "models" / project_id


def _checked_name(name: str) -> str:
    base = os.path.basename(name.replace("\\", "/")).strip()
    if not NAME.fullmatch(base):
        raise ValueError("A model file needs a plain name: letters, digits, '.', '_', '-' or '+'.")
    if not SUFFIX.search(base):
        raise ValueError("A model file is a Touchstone file (.s1p, .s2p, ...) or a SPICE netlist (.cir, .sp, .lib, .mod, ...).")
    return base


def save(project_id: str, name: str, data: bytes) -> dict[str, Any]:
    """Store ``data`` under its hash (once); its name, hash and size."""

    base = _checked_name(name)
    if not data:
        raise ValueError("The model file is empty.")
    if len(data) > MAX_BYTES:
        raise ValueError(f"The model file is larger than {MAX_BYTES // (1024 * 1024)} MiB.")
    try:
        data.decode("utf-8")
    except UnicodeDecodeError as exc:
        raise ValueError("A model file is text (Touchstone or SPICE); this one is not UTF-8.") from exc
    sha = hashlib.sha256(data).hexdigest()
    folder = store_dir(project_id)
    target = folder / sha
    if not target.is_file():
        folder.mkdir(parents=True, exist_ok=True)
        with tempfile.NamedTemporaryFile(dir=folder, delete=False) as part:
            part.write(data)
        os.replace(part.name, target)
    return {"name": base, "sha256": sha, "size": len(data)}


def path(project_id: str, sha256: str) -> Path:
    """The stored file of ``sha256``."""

    if not SHA256.fullmatch(sha256):
        raise ModelFileMissing(f"{sha256!r} is not a model file's hash.")
    target = store_dir(project_id) / sha256
    if not target.is_file():
        raise ModelFileMissing(f"No model file with hash {sha256[:12]}… is stored for this project.")
    return target


def _models(setup: Mapping[str, Any]) -> Iterable[tuple[str, Mapping[str, Any]]]:
    """Every model of the setup with the path to its owner."""

    for ref, item in (setup.get("components") or {}).items():
        model = (item or {}).get("model") or {}
        yield f"/components/{ref}", model
    for position, part in enumerate(setup.get("library") or []):
        yield f"/library/{position}", part.get("model") or {}


def pins(setup: Mapping[str, Any]) -> dict[str, str]:
    """Every pinned file of the setup's models, name -> hash.

    Raises ``ValueError`` when one name is pinned to two different files.
    """

    out: dict[str, str] = {}
    for owner, model in _models(setup):
        for name, sha in ((model.get("file_sha256") or {}).items()):
            if out.get(name, sha) != sha:
                raise ValueError(f"{owner.rpartition('/')[2]}: model file {name!r} is pinned to two different files in this setup.")
            out[name] = sha
    return out


def unpinned(setup: Mapping[str, Any]) -> list[tuple[str, str]]:
    """(path to the model's owner, file) a model reads without a pinned hash."""

    out = []
    for owner, model in _models(setup):
        ac = model.get("ac") or {}
        named = [ac.get("file")] + [p.get("file") for p in ac.get("points") or []]
        pinned = model.get("file_sha256") or {}
        out += [(owner, name) for name in named if name and name not in pinned]
    return out


def stage(project_id: str, setup: Mapping[str, Any], folder: Path) -> bool:
    """Copy the setup's pinned files into ``folder`` under their names; whether there were any."""

    pinned = pins(setup)
    for name, sha in pinned.items():
        source = path(project_id, sha)
        folder.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source, folder / _checked_name(name))
    return bool(pinned)
