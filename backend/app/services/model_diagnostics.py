"""Which footprints' 3D models do not resolve, and why (#1404).

The 3D status counts unresolved variables and missing files per variable. A person
fixing a board needs the footprint and the path as written, including the paths
those counts leave out: absolute ones and bare file names.

The models stage records this list beside its counts
(``store.write_models_record``). That record answers when it has the list and the
libraries it was made with are still bound; otherwise the list is computed from
the bundle's placements, which are ready from stage ``parse``, with the libraries
bound now. No path outside a bound library folder is ever looked at.
"""

from __future__ import annotations

from typing import Any

from app.services import kicad_libraries
from app.services.design_bundle import consumer, reader, stage_models, store
from app.services.design_bundle.errors import DesignDataFailed

PLACEMENTS = "projections/placements.json"
REASONS = ("undefined_variable", "missing_in_library", "absolute_path", "bare_filename", "conversion_failed")
STATUSES = ("unresolved", "not_checked")


def _recorded(opened: reader.OpenedRevision) -> dict[str, Any] | None:
    stored_as = opened.archive_revision_key or opened.revision_key
    if not stored_as:
        return None
    record = store.read_models_record(opened.project_id, stored_as, opened.generator_digest)
    found = (record or {}).get("diagnostics")
    if not isinstance(found, dict) or reader.models_outdated(opened):
        return None
    return found


def diagnostics(project_id: str, commit: str, *, requested_by: str = "") -> dict[str, Any]:
    """``commit``, ``models``, ``source`` (``recorded``/``computed``), ``counts`` per reason and ``entries``.

    A bundle still building raises ``DesignDataPending``. A revision without a
    board has no footprints and answers an empty list.
    """

    read = consumer.bundle_read("MODEL_DIAGNOSTICS", project_id, commit, [PLACEMENTS], requested_by=requested_by)
    opened = read.opened
    found = _recorded(opened) if read.ready(PLACEMENTS) else None
    source = "recorded"
    if found is None:
        source = "computed"
        if not read.ready(PLACEMENTS):
            found = {"models": 0, "entries": []}
        elif opened.archive is None:
            raise DesignDataFailed([PLACEMENTS], "the design bundle is not stored")
        else:
            found = stage_models.model_diagnostics(opened.archive, kicad_libraries.current())
    entries = list(found.get("entries") or [])
    counts = {reason: sum(1 for entry in entries if entry.get("reason") == reason) for reason in REASONS}
    return {
        "commit": opened.commit or commit,
        "models": int(found.get("models") or 0),
        "source": source,
        "boardAvailable": read.ready(PLACEMENTS),
        "counts": {reason: count for reason, count in counts.items() if count},
        "entries": entries,
    }
