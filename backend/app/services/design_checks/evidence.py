"""A release build's DRC and ERC evidence, reused as the revision's design checks.

Release Studio runs the same ``kicad-cli`` ERC and DRC and keeps the canonical
reports in the dossier as ``evidence/erc.json`` and ``evidence/drc.json``. When
a succeeded build of the same commit, made with the same KiCad release, holds
them, a check of that revision is already answered: reading the stored members
costs nothing next to a board load. Anything unreadable is a miss, never an error.
"""

from __future__ import annotations

import json
import logging
import re
from typing import Any, Mapping, Sequence

logger = logging.getLogger(__name__)

MEMBERS = {"erc": "evidence/erc.json", "drc": "evidence/drc.json"}
_RELEASE = re.compile(r"(\d+)\.(\d+)\.(\d+)")


def release_of(version: Any) -> str:
    """``X.Y.Z`` out of a KiCad version string, or ``""``."""

    match = _RELEASE.search(str(version or ""))
    return match.group(0) if match else ""


def _archives() -> Any:
    from app.services.release_studio_publish_service import BuildArchives

    return BuildArchives()


def _store() -> Any:
    from app.services import release_studio_service

    return release_studio_service


def release_reports(
    project_id: str, commit: str, kinds: Sequence[str], kicad_release: str
) -> tuple[dict[str, dict[str, Any]], str] | None:
    """``({kind: canonical report}, build id)`` from the newest build holding every kind, else ``None``."""

    if not kicad_release or not all(kind in MEMBERS for kind in kinds):
        return None
    try:
        store = _store()
        for candidate in store.list_candidates(project_id):
            if str(candidate.get("commit_sha") or "").lower() != commit.lower():
                continue
            for build in store.list_builds(str(candidate["id"])):
                found = _from_build(store, build, kinds, kicad_release)
                if found is not None:
                    return found, str(build["id"])
    except Exception:  # noqa: BLE001 - a release store that cannot answer is a miss
        logger.warning("design checks: could not read release evidence of %s@%s", project_id, commit, exc_info=True)
    return None


def _from_build(
    store: Any, build: Mapping[str, Any], kinds: Sequence[str], kicad_release: str
) -> dict[str, dict[str, Any]] | None:
    if str(build.get("status") or "") != "succeeded" or not build.get("dossier_artifact_id"):
        return None
    toolchain = build.get("toolchain")
    if isinstance(toolchain, str):
        try:
            toolchain = json.loads(toolchain)
        except ValueError:
            toolchain = {}
    if release_of((toolchain or {}).get("kicad_version")) != kicad_release:
        return None
    members = {str(member["path"]): member for member in store.build_members(str(build["id"]))}
    wanted = [members[MEMBERS[kind]] for kind in kinds if MEMBERS[kind] in members]
    if len(wanted) != len(kinds):
        return None
    blobs = _archives().released_members(build, wanted)
    reports: dict[str, dict[str, Any]] = {}
    for kind in kinds:
        data = blobs.get(MEMBERS[kind])
        parsed = json.loads(data.decode("utf-8")) if data else None
        if not isinstance(parsed, dict):
            return None
        reports[kind] = parsed
    return reports
