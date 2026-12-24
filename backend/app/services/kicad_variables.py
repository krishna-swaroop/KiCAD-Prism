"""Which KiCad path variables a board and its project name.

A footprint's 3D model, and the project's drawing sheet, are files named
through variables such as `${KICAD10_3DMODEL_DIR}` or `${LSF_KICAD_LIB}`. The
bundle's placements member keeps each model path as written; this reads the
variables out of them. A project can define its own text variables
(`LIB = ${LSF_KICAD_LIB}/3d`), which KiCad expands first, so a path through
`${LIB}` names `LSF_KICAD_LIB` and is counted there.

Functions over parsed documents: no archive is opened here, and only
``missing_models`` looks at the files a model path names.
"""

from __future__ import annotations

import os
import re
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Callable, Iterable, Mapping

_REFERENCE = re.compile(r"\$\{([A-Za-z_][A-Za-z0-9_]*)\}|\$\(([A-Za-z_][A-Za-z0-9_]*)\)")
# `:KICAD10_3DMODEL_DIR:Package_SO/foo.step`, the alias form a path may start with.
_ALIAS = re.compile(r"^:([A-Za-z_][A-Za-z0-9_]*):")
#: KiCad binds this itself: the folder of the project.
BUILT_IN = frozenset({"KIPRJMOD"})
_MAX_DEPTH = 8


@dataclass(frozen=True)
class Referenced:
    """What a board and its project name: models and sheet references per variable."""

    models: Mapping[str, int] = field(default_factory=dict)
    sheets: Mapping[str, int] = field(default_factory=dict)

    @property
    def variables(self) -> list[str]:
        """Every variable named, for the models' fingerprint: a sheet does not change the models."""

        return sorted(self.models)

    @property
    def all_variables(self) -> list[str]:
        return sorted(set(self.models) | set(self.sheets))


def variables_in(path: str, text_variables: Mapping[str, str] | None = None) -> set[str]:
    """The variables a path needs defined from outside the project, expanding the project's own first."""

    found: set[str] = set()
    _collect(path, text_variables or {}, found, set(), 0)
    return found


def _collect(value: str, text_variables: Mapping[str, str], found: set[str], seen: set[str], depth: int) -> None:
    if depth > _MAX_DEPTH or "://" in value and not value.startswith(":"):
        return  # a URI (`kicad-embed://`) names no variable; a cycle or a runaway chain stops here
    names = [match.group(1) or match.group(2) for match in _REFERENCE.finditer(value)]
    alias = _ALIAS.match(value)
    if alias:
        names.append(alias.group(1))
    for name in names:
        if name in BUILT_IN:
            continue
        if name in text_variables:
            if name in seen:
                continue
            _collect(str(text_variables[name]), text_variables, found, seen | {name}, depth + 1)
        else:
            found.add(name)


def project_text_variables(project: Mapping[str, Any] | None) -> dict[str, str]:
    """The `text_variables` of a parsed `.kicad_pro`."""

    variables = project.get("text_variables") if isinstance(project, Mapping) else None
    if not isinstance(variables, Mapping):
        return {}
    return {str(name): str(value) for name, value in variables.items()}


def model_paths(
    placements: Mapping[str, Any] | None, text_variables: Mapping[str, str] | None = None
) -> dict[str, frozenset[str]]:
    """Each distinct 3D model path that names a variable, and the variables it names."""

    found: dict[str, frozenset[str]] = {}
    footprints = placements.get("footprints") if isinstance(placements, Mapping) else None
    for footprint in footprints or []:
        for model in (footprint.get("models") if isinstance(footprint, Mapping) else None) or []:
            path = model.get("path") if isinstance(model, Mapping) else None
            if isinstance(path, str) and path and path not in found:
                found[path] = frozenset(variables_in(path, text_variables))
    return {path: names for path, names in found.items() if names}


def model_variables(placements: Mapping[str, Any] | None, text_variables: Mapping[str, str] | None = None) -> dict[str, int]:
    """Per variable, how many 3D model references name it (a model naming two counts for each)."""

    counts: dict[str, int] = {}
    footprints = placements.get("footprints") if isinstance(placements, Mapping) else None
    for footprint in footprints or []:
        for model in (footprint.get("models") if isinstance(footprint, Mapping) else None) or []:
            path = model.get("path") if isinstance(model, Mapping) else None
            if not isinstance(path, str) or not path:
                continue
            for name in variables_in(path, text_variables):
                counts[name] = counts.get(name, 0) + 1
    return counts


def sheet_variables(project: Mapping[str, Any] | None, text_variables: Mapping[str, str] | None = None) -> dict[str, int]:
    """Per variable, how many of the project's drawing sheets name it (the board's and the schematic's)."""

    counts: dict[str, int] = {}
    if not isinstance(project, Mapping):
        return counts
    for section in ("pcbnew", "schematic"):
        block = project.get(section)
        sheet = block.get("page_layout_descr_file") if isinstance(block, Mapping) else None
        if isinstance(sheet, str) and sheet:
            for name in variables_in(sheet, text_variables):
                counts[name] = counts.get(name, 0) + 1
    return counts


def referenced(placements: Mapping[str, Any] | None, project: Mapping[str, Any] | None) -> Referenced:
    """The variables a board's models and its project's drawing sheets name."""

    text = project_text_variables(project)
    return Referenced(models=model_variables(placements, text), sheets=sheet_variables(project, text))


def expand(path: str, text_variables: Mapping[str, str], folder_of: Callable[[str], Path | None]) -> str | None:
    """A model path with every variable replaced as KiCad would, or ``None`` if one of them is undefined.

    The project's own text variables are expanded first; ``KIPRJMOD`` is left
    alone (the project folder is not this server's to know here), and so is a
    path that names none.
    """

    def value(name: str, depth: int) -> str | None:
        if name in BUILT_IN:
            return "${" + name + "}"
        if name in text_variables:
            return substitute(str(text_variables[name]), depth + 1) if depth < _MAX_DEPTH else None
        folder = folder_of(name)
        return None if folder is None else str(folder)

    def substitute(text: str, depth: int) -> str | None:
        failed = False

        def replace(match: re.Match[str]) -> str:
            nonlocal failed
            found = value(match.group(1) or match.group(2), depth)
            if found is None:
                failed = True
                return ""
            return found

        out = _REFERENCE.sub(replace, text)
        return None if failed else out

    alias = _ALIAS.match(path)
    if alias:
        folder = value(alias.group(1), 0)
        if folder is None:
            return None
        return folder + "/" + path[alias.end():]
    return substitute(path, 0)


_LFS_POINTER_MAX = 1024


def _model_file(path: str) -> bool:
    """Whether ``path`` is a model KiCad can read: a file, and not a Git LFS pointer standing in for one.

    A path library checked out without git-lfs holds pointers, which KiCad
    skips without a word; they count as missing.
    """

    from app.services.design_bundle.materialize import lfs_pointer

    try:
        if not os.path.isfile(path):
            return False
        if os.path.getsize(path) > _LFS_POINTER_MAX:
            return True
        with open(path, "rb") as handle:
            return lfs_pointer(handle.read(_LFS_POINTER_MAX + 1)) is None
    except OSError:
        return False


def inside(path: str, roots: Iterable[Path | None]) -> bool:
    """Whether ``path`` stays under one of ``roots``, read as written and then with links resolved."""

    target = os.path.abspath(path)
    for root in roots:
        if root is None:
            continue
        base = os.path.abspath(str(root))
        try:
            if os.path.commonpath([base, target]) != base:
                continue
            real_base = os.path.realpath(base)
            if os.path.commonpath([real_base, os.path.realpath(target)]) == real_base:
                return True
        except ValueError:  # another drive
            continue
    return False


def missing_models(
    placements: Mapping[str, Any] | None,
    text_variables: Mapping[str, str],
    folder_of: Callable[[str], Path | None],
) -> dict[str, int]:
    """Per variable, how many model references resolve under a defined variable to a file that is not there.

    A reference through an undefined variable is not counted here: the server
    does not define it (that is reported as unresolved). A path that does not
    name a variable is the repository's own. A path that leaves its variable's
    folder (``..``, a link) counts as missing without being looked at, so a
    board cannot learn which files the server has.
    """

    counts: dict[str, int] = {}
    footprints = placements.get("footprints") if isinstance(placements, Mapping) else None
    for footprint in footprints or []:
        for model in (footprint.get("models") if isinstance(footprint, Mapping) else None) or []:
            path = model.get("path") if isinstance(model, Mapping) else None
            if not isinstance(path, str) or not path:
                continue
            named = variables_in(path, text_variables)
            if not named:
                continue
            expanded = expand(path, text_variables, folder_of)
            if expanded is None or "${" in expanded:
                continue
            expanded = expanded.replace("\\", "/")
            if not inside(expanded, (folder_of(name) for name in named)) or not _model_file(expanded):
                for name in named:
                    counts[name] = counts.get(name, 0) + 1
    return counts


#: Model formats KiCad's GLB/STEP export reads; anything else cannot be converted.
MODEL_SUFFIXES = frozenset({".step", ".stp", ".stpz", ".wrl", ".wrz", ".igs", ".iges"})
#: A path that names a place on one machine: POSIX or home-relative, a Windows drive, a UNC share or a file URI.
_ABSOLUTE = re.compile(r"^(?:[\\/~]|[A-Za-z]:|file:)", re.IGNORECASE)
_SEPARATOR = re.compile(r"[\\/]")


def _problem(status: str, reason: str, detail: str, variable: str | None = None) -> dict[str, Any]:
    return {"status": status, "reason": reason, "detail": detail, "variable": variable}


def _unsupported(path: str) -> dict[str, Any] | None:
    name = _SEPARATOR.split(path)[-1]
    suffix = ("." + name.rsplit(".", 1)[1].lower()) if "." in name else ""
    if suffix in MODEL_SUFFIXES:
        return None
    what = f"unsupported model format {suffix}" if suffix else "the file name has no model extension"
    return _problem("unresolved", "conversion_failed", what)


def _not_looked_up() -> dict[str, Any]:
    return _problem("not_checked", "absolute_path", "absolute path, not looked up")


def model_problem(
    path: str, text_variables: Mapping[str, str], folder_of: Callable[[str], Path | None]
) -> dict[str, Any] | None:
    """Why one footprint model path does not resolve, or ``None`` when nothing is wrong with it.

    An absolute path is never looked at, so a board cannot learn which files the
    server has: it is ``not_checked``, neither found nor missing. Only files
    under a variable's own folder are looked at, as ``missing_models`` does. A
    path relative to the project (``${KIPRJMOD}/...``, ``models/x.step``) is the
    repository's own and only its format is judged.
    """

    if path.startswith("kicad-embed://"):
        return None
    if _ABSOLUTE.match(path):
        return _not_looked_up()
    named = variables_in(path, text_variables)
    if not named:
        # Only the project's own text variables are left to expand.
        expanded = expand(path, text_variables, lambda _name: None)
        if expanded is None:
            return None
        if _ABSOLUTE.match(expanded):
            return _not_looked_up()
        if not _SEPARATOR.search(expanded) and not _ALIAS.match(path):
            return _problem("unresolved", "bare_filename", "a file name with no folder or path variable")
        return _unsupported(expanded)
    undefined = sorted(name for name in named if folder_of(name) is None)
    if undefined:
        return _problem(
            "unresolved",
            "undefined_variable",
            f"{', '.join(undefined)} is not defined on this server",
            ", ".join(undefined),
        )
    expanded = expand(path, text_variables, folder_of)
    if expanded is None or "${" in expanded:
        return None  # it also goes through ${KIPRJMOD}, which is not this server's to know
    expanded = expanded.replace("\\", "/")
    variable = ", ".join(sorted(named))
    if not inside(expanded, (folder_of(name) for name in named)) or not _model_file(expanded):
        return _problem("unresolved", "missing_in_library", f"not in the library behind {variable}", variable)
    unsupported = _unsupported(expanded)
    return {**unsupported, "variable": variable} if unsupported else None


def model_diagnostics(
    placements: Mapping[str, Any] | None,
    text_variables: Mapping[str, str],
    folder_of: Callable[[str], Path | None],
) -> dict[str, Any]:
    """``{"models": n, "entries": [...]}``: every model reference that needs attention, per footprint.

    An entry is ``reference``, ``raw_path`` (as the board writes it), ``status``
    (``unresolved`` or ``not_checked``), ``reason``, ``detail`` and ``variable``.
    ``models`` counts every model reference looked at, the healthy ones included.
    """

    total = 0
    entries: list[dict[str, Any]] = []
    footprints = placements.get("footprints") if isinstance(placements, Mapping) else None
    for footprint in footprints or []:
        if not isinstance(footprint, Mapping):
            continue
        for model in footprint.get("models") or []:
            path = model.get("path") if isinstance(model, Mapping) else None
            if not isinstance(path, str) or not path:
                continue
            total += 1
            problem = model_problem(path, text_variables, folder_of)
            if problem is not None:
                entries.append({"reference": str(footprint.get("reference") or ""), "raw_path": path, **problem})
    entries.sort(key=lambda entry: (_natural(entry["reference"]), entry["raw_path"]))
    return {"models": total, "entries": entries}


def _natural(text: str) -> list[Any]:
    return [int(part) if part.isdigit() else part.casefold() for part in re.split(r"(\d+)", text)]


def merge(counts: Iterable[Mapping[str, int]]) -> dict[str, int]:
    total: dict[str, int] = {}
    for part in counts:
        for name, count in part.items():
            total[name] = total.get(name, 0) + count
    return total
