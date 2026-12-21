"""The organization BOM preset a project's BOM follows: the one Release Studio would default to.

Release Studio's Source stage lists the organization's presets first and makes the first one the
default, unless the project saved another pick that still exists at the commit. When that default is
an organization preset, the BOM that reaches agents (``get_bom``, ``prism bom --compact``) prints its
columns, order and labels. A project whose default is a KiCad or project-saved preset has none, and
its BOM keeps the plain layout.
"""

from __future__ import annotations

import copy
import logging
import threading
from collections import OrderedDict
from pathlib import Path
from typing import Any

from app.release_studio import source as release_source
from app.services import bom_preset_store

logger = logging.getLogger(__name__)

#: ``discover_source`` at one commit never changes, and the BOM route asks on every request:
#: keep the last answers, keyed by repository, commit and project subdirectory.
_DISCOVERED: "OrderedDict[tuple[str, str, str], dict[str, Any]]" = OrderedDict()
_DISCOVERED_MAX = 256
_DISCOVERED_LOCK = threading.Lock()


def _discover(root: Path, commit: str, sub_path: str) -> dict[str, Any]:
    key = (str(root), commit, sub_path)
    with _DISCOVERED_LOCK:
        found = _DISCOVERED.get(key)
        if found is not None:
            _DISCOVERED.move_to_end(key)
            return copy.deepcopy(found)
    found = release_source.discover_source(root, commit, sub_path)
    with _DISCOVERED_LOCK:
        _DISCOVERED[key] = found
        while len(_DISCOVERED) > _DISCOVERED_MAX:
            _DISCOVERED.popitem(last=False)
    return copy.deepcopy(found)


def _repo_root(path: str) -> Path:
    root = Path(path)
    for _ in range(6):
        if (root / ".git").exists():
            return root
        root = root.parent
    return Path(path)


def clear_cache() -> None:
    with _DISCOVERED_LOCK:
        _DISCOVERED.clear()


def default_name(project: Any, commit: str, organization: list[str]) -> str:
    """The preset name Release Studio's Source stage selects at ``commit`` ('' when it selects none of ours)."""

    from app.services import release_studio_service

    try:
        discovered = _discover(_repo_root(str(project.path)), commit, str(getattr(project, "sub_path", "") or ""))
    except Exception:  # noqa: BLE001 - a commit git cannot read still has the organization's presets
        discovered = {
            "bom_presets": [release_source.CURRENT_SETTINGS, *release_source.BUILTIN_BOM_PRESETS],
            "default_bom_preset": release_source.CURRENT_SETTINGS,
        }
    shown = release_source.with_organization_presets(discovered, organization)
    shown = release_source.apply_source_defaults(shown, release_studio_service.get_source_defaults(str(project.id)))
    chosen = str(shown.get("default_bom_preset") or "")
    return chosen if chosen in organization else ""


def for_project(project: Any, commit: str) -> dict[str, Any] | None:
    """``{name, columns: [{field, label}]}`` of the project's default organization preset, or None."""

    try:
        organization = bom_preset_store.names()
        if not organization:
            return None
        name = default_name(project, commit, organization)
        if not name:
            return None
        found = bom_preset_store.get(name)
    except Exception:  # noqa: BLE001 - the BOM is still served, in its plain layout
        logger.exception("Could not resolve the BOM preset for project %s", getattr(project, "id", ""))
        return None
    return {"name": found["name"], "columns": [dict(column) for column in found["columns"]]}


__all__ = ["clear_cache", "default_name", "for_project"]
