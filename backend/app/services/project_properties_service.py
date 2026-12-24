"""The project card's document metadata, mapped from the design bundle.

``card_from_project_member`` maps ``projections/project.json``
(``prism.project.a0``, field-maps/project.md) to the two dicts the properties
panel renders: the root schematic's and the board's header fields and expanded
title block, spelled exactly as the pre-bundle card spelled them.

The API never parses a KiCad file for this (ADR §9.6 C8, §9.7 R1). Board
geometry is not in the member and is not derived here: it comes from
``kicad-cli`` through ``kicad_board_stats_service`` at import or sync time and
is passed in.

``saved_with_from_project_member`` maps the same member's documents to the
KiCad versions that saved them, for the project Overview.
"""

from __future__ import annotations

import re
from typing import Any, Callable, Mapping, Optional

__all__ = ["card_from_project_member", "saved_with_from_project_member"]

#: The generators KiCad itself writes. Another tool's ``generator_version`` is
#: that tool's version, not KiCad's.
_KICAD_GENERATORS = frozenset({"eeschema", "pcbnew"})


def _strip_project_directory(project_dir: str, path: str) -> str:
    """The document's path relative to the project directory, the card's spelling.

    The bundle member's paths are repository-relative (conventions §8); the card
    has always shown them relative to the project directory, so the anchor's
    directory has to come off here. A document outside the project directory is
    shown by its file name.
    """
    if not project_dir:
        return path
    prefix = project_dir.rstrip("/") + "/"
    return path[len(prefix):] if path.startswith(prefix) else path.rsplit("/", 1)[-1]


def _expanded_title_block(document: Mapping[str, Any]) -> Optional[dict]:
    """The two title-block fields the panel shows, from ``expandedTitleBlock``.

    The member drops a field whose expansion is empty (conventions §10) while
    the card keeps it as ``""``; defaulting to ``""`` gives back that value.
    ``expandedTitleBlock`` is present exactly when the file has a
    ``(title_block)``.
    """
    block = document.get("expandedTitleBlock")
    if block is None:
        return None
    return {"title": block.get("title", ""), "date": block.get("date", "")}


def _document_card(
    member: Mapping[str, Any],
    kind: str,
    upgraded_from: Callable[[str], Optional[int]],
    board_facts: Optional[Mapping[str, Any]] = None,
) -> Optional[dict]:
    """One document of a ``prism.project.a0`` member as the card dict.

    A document Prism upgraded before the parse gives its committed format and no
    generator: the member's header fields are then Prism's own KiCad's.

    ``None`` when the member has no document of ``kind`` -- a project without
    that file.
    """
    project_file = str(member.get("projectFile") or "")
    project_dir = project_file.rsplit("/", 1)[0] if "/" in project_file else ""
    for document in member.get("documents") or []:
        if document.get("kind") != kind:
            continue
        path = str(document.get("path") or "")
        committed_format = upgraded_from(path)
        upgraded = committed_format is not None
        card = {
            "path": _strip_project_directory(project_dir, path),
            "filename": path.rsplit("/", 1)[-1],
            "version": committed_format if upgraded else document.get("formatVersion"),
            "generator": None if upgraded else document.get("generator"),
            "generator_version": None if upgraded else document.get("generatorVersion"),
            "title_block": _expanded_title_block(document),
        }
        if kind == "board":
            facts = board_facts or {}
            card["dimensions_mm"] = facts.get("dimensions_mm")
            card["thickness_mm"] = facts.get("thickness_mm")
        return card
    return None


def card_from_project_member(
    member: Mapping[str, Any],
    upgraded_from: Callable[[str], Optional[int]],
    board_facts: Optional[Mapping[str, Any]] = None,
) -> dict[str, Optional[dict]]:
    """The card's ``schematic`` and ``pcb`` dicts from a ``prism.project.a0`` member.

    The field map's "Card" rule: the root schematic's and board's header fields
    and expanded title block. Board size and thickness come from ``kicad-cli``
    (ADR §2.1) and are passed in, not read from the member. ``upgraded_from`` is
    ``BundleRead.upgraded_from``.
    """
    return {
        "schematic": _document_card(member, "root-schematic", upgraded_from),
        "pcb": _document_card(member, "board", upgraded_from, board_facts),
    }


def _version_order(version: str) -> tuple[tuple[int, ...], str]:
    """Numeric order, so ``9.0`` comes before ``10.0``."""
    return tuple(int(part) for part in re.findall(r"\d+", version)), version


def _saved_with(
    member: Mapping[str, Any], kinds: frozenset[str], upgraded_from: Callable[[str], Optional[int]]
) -> Optional[dict[str, list]]:
    versions: set[str] = set()
    formats: set[int] = set()
    found = False
    for document in member.get("documents") or []:
        if document.get("kind") not in kinds:
            continue
        found = True
        committed_format = upgraded_from(str(document.get("path") or ""))
        version = document.get("generatorVersion")
        if committed_format is not None:
            formats.add(committed_format)
        elif version and document.get("generator") in _KICAD_GENERATORS:
            versions.add(version)
        elif document.get("formatVersion") is not None:
            formats.add(document["formatVersion"])
    if not found:
        return None
    return {"versions": sorted(versions, key=_version_order), "formats": sorted(formats)}


def saved_with_from_project_member(
    member: Mapping[str, Any], upgraded_from: Callable[[str], Optional[int]]
) -> dict[str, Optional[dict[str, list]]]:
    """The KiCad versions that saved the board and the schematic's sheets.

    ``upgraded_from`` gives the committed format of a document Prism upgraded
    before the parse (``BundleRead.upgraded_from``); that document's
    ``generatorVersion`` is Prism's own KiCad, not the one that saved it.

    ``versions`` holds each distinct KiCad version. ``formats`` holds the
    committed file format of every document whose KiCad version is not known:
    an upgraded one, one KiCad 7 or older wrote, or another tool's. A format
    number is not a KiCad version. ``None`` when the revision has no such document.
    """
    return {
        "pcb": _saved_with(member, frozenset({"board"}), upgraded_from),
        "schematic": _saved_with(member, frozenset({"root-schematic", "schematic"}), upgraded_from),
    }
