"""The one place a bundle's board becomes a project KiCad can open.

A bundle stores the zone-refilled board alone, as ``refilled/<name>``. KiCad
reads a board's text variables, design rules, net classes and
``${KIPRJMOD}`` models from the project beside it, and only from
``<board name>.kicad_pro``. Opened alone the board still plots, with
``${REVISION}`` printed as written (#1452), so nothing fails. Every
``kicad-cli`` run on a bundle's board goes through this module, and
``test_code_rules`` keeps the ``refilled/`` member out of other modules.
"""

from __future__ import annotations

import os
import shutil
from collections.abc import Callable, Iterable, Mapping
from pathlib import Path
from typing import Any

from app.services.tree_removal import remove_tree

#: KiCad may rewrite these beside a board it opens; a hard link would carry
#: that into the bundle's shared extraction.
_KICAD_WRITES = frozenset({".kicad_pro", ".kicad_prl"})
_PROJECT_FILES = (".kicad_pro", ".kicad_dru")


def board_member(manifest: Mapping[str, Any], board: str) -> str:
    """The member holding ``board``: the refilled copy, or the saved board when the bundle kept its fills."""

    record = (manifest.get("stages") or {}).get("board") or {}
    if str(record.get("fill_provenance") or "") == "saved":
        return f"sources/{board}"
    return f"refilled/{board.rsplit('/', 1)[-1]}"


def stage(
    extract: Callable[[Iterable[str]], Path], manifest: Mapping[str, Any], board: str | None, root: Path
) -> Path:
    """The revision's ``sources/`` under ``root``, with ``board`` as the bundle's board steps read it.

    ``board`` is relative to ``sources/``; it ends up at ``root / board``. A
    project file with another name is copied to the board's name, as KiCad would
    not find it otherwise. Files are hard-linked where the file system lets it.
    """

    remove_tree(root, ignore_errors=True)
    shutil.copytree(extract(["sources/"]) / "sources", root, copy_function=_link_or_copy)
    if not board:
        return root
    target = root / board
    member = board_member(manifest, board)
    if member != f"sources/{board}":
        # A hard link shares the extraction's bytes: unlink before writing.
        target.unlink(missing_ok=True)
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(extract([member]) / member, target)
    project_file = str((manifest.get("config") or {}).get("project_file") or "")
    if project_file:
        _name_after_board(root / project_file, target)
    return root


def stage_saved_board(sources: Path, board: str, project_file: str, root: Path) -> Path:
    """The saved board with only its project and rules files, for a plot that opens nothing else.

    ``board`` and ``project_file`` are relative to ``sources``; answers the board under ``root``.
    """

    target = root / board
    target.parent.mkdir(parents=True, exist_ok=True)
    for source in (sources / board, *((sources / board).with_suffix(suffix) for suffix in _PROJECT_FILES)):
        if source.is_file():
            shutil.copyfile(source, target.with_suffix(source.suffix))
    _name_after_board(sources / project_file, target)
    return target


def _name_after_board(project: Path, board: Path) -> None:
    """Copy ``project`` and its rules to the name KiCad looks for, unless the board has its own project."""

    if board.with_suffix(".kicad_pro").exists():
        return
    for suffix in _PROJECT_FILES:
        source, named = project.with_suffix(suffix), board.with_suffix(suffix)
        if source.is_file() and not named.exists():
            shutil.copyfile(source, named)


def _link_or_copy(source: str, destination: str) -> None:
    if Path(source).suffix not in _KICAD_WRITES:
        try:
            os.link(source, destination)
            return
        except OSError:
            pass
    shutil.copy2(source, destination)
