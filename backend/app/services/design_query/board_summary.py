"""A revision's board at a glance: outline, stackup, counts and per-net routing.

Four members of the design bundle answer it, all produced at the parse stage
(``native/contracts/prism/field-maps``): ``projections/stackup.json``
(``prism.stackup.a0``), ``projections/route-metrics.json`` (``prism.route_metrics.a0``),
``projections/placements.json`` (``prism.placements.a1``) and
``projections/project.json`` (``prism.project.a0``). The semantic index adds the
component and net counts. Lengths in the members are nanometres; the summary is
millimetres, rounded to the micrometre.

A member that is final but absent (a project with no board has no stackup, no
routing and no placements) leaves its part of the summary empty rather than failing.
Bundle reads and JSON parsing block, so callers run ``load`` and ``summarize`` in a
worker thread.
"""

from __future__ import annotations

import threading
from collections import OrderedDict
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Iterable

from app.services.design_query import index as design_index
from app.services.design_query import revision as design_revision

STACKUP = "projections/stackup.json"
ROUTE_METRICS = "projections/route-metrics.json"
PLACEMENTS = "projections/placements.json"
PROJECT = "projections/project.json"
MEMBERS = (STACKUP, ROUTE_METRICS, PLACEMENTS, PROJECT)

#: Bounded LRU of parsed board-summary members (by entry count and approximate
#: raw member JSON byte budget) so repeated board-summary calls avoid
#: re-inflating, SHA-256 verifying, and parsing four bundle members per read.
CACHE_SIZE = 64
CACHE_MAX_BYTES = 64 * 1024 * 1024
_COMMIT_CACHE_SIZE = 256


@dataclass(frozen=True)
class _CommitSummaryEntry:
    members_key: tuple[str, str, str]
    headers: dict[str, str]
    archive_path: Path
    archive_stamp: tuple[int, int, int]


#: (revision_key, generator_digest, manifest_sha256) -> (members, raw_bytes)
_MEMBERS_CACHE: "OrderedDict[tuple[str, str, str], tuple[dict[str, Any], int]]" = OrderedDict()
#: (project_id, commit_lower, project_sig, generator_digest) -> _CommitSummaryEntry
_COMMIT_SUMMARY_CACHE: "OrderedDict[tuple[str, str, str, str], _CommitSummaryEntry]" = OrderedDict()
_MEMBERS_CACHE_BYTES = 0
_CACHE_LOCK = threading.Lock()

#: The stackup layers a reviewer reads: copper, the dielectrics between, and the mask.
LAYER_KINDS = frozenset({"copper", "dielectric", "soldermask"})
#: Nets listed with their routing when none are asked for.
DEFAULT_TOP_NETS = 20
MAX_TOP_NETS = 200
MAX_NETS = 100
_NM = 1_000_000.0


def clear_cache() -> None:
    """Drop cached board-summary members and commit mappings (tests and operators)."""

    global _MEMBERS_CACHE_BYTES
    with _CACHE_LOCK:
        _MEMBERS_CACHE.clear()
        _COMMIT_SUMMARY_CACHE.clear()
        _MEMBERS_CACHE_BYTES = 0


def invalidate_bundle(
    project_id: str,
    revision_key: str,
    generator_digest: str,
    *,
    archive_path: Path | None = None,
) -> None:
    """Drop cached board-summary entries referencing a deleted or rebuilt bundle."""

    global _MEMBERS_CACHE_BYTES
    with _CACHE_LOCK:
        stale_commit_keys: list[tuple[str, str, str, str]] = []
        stale_member_keys: set[tuple[str, str, str]] = {
            mkey
            for mkey in _MEMBERS_CACHE
            if mkey[0] == revision_key and mkey[1] == generator_digest
        }
        for ckey, entry in _COMMIT_SUMMARY_CACHE.items():
            if (
                entry.members_key in stale_member_keys
                or (archive_path is not None and entry.archive_path == archive_path)
                or (ckey[0] == project_id and entry.members_key[0] == revision_key and entry.members_key[1] == generator_digest)
            ):
                stale_commit_keys.append(ckey)
                stale_member_keys.add(entry.members_key)
        for ckey in stale_commit_keys:
            _COMMIT_SUMMARY_CACHE.pop(ckey, None)
        for mkey in stale_member_keys:
            existing = _MEMBERS_CACHE.pop(mkey, None)
            if existing is not None:
                _MEMBERS_CACHE_BYTES -= existing[1]


def invalidate_project(project_id: str) -> None:
    """Drop commit-summary mappings for ``project_id`` (e.g. after project settings change)."""

    with _CACHE_LOCK:
        stale = [ckey for ckey in _COMMIT_SUMMARY_CACHE if ckey[0] == project_id]
        for ckey in stale:
            _COMMIT_SUMMARY_CACHE.pop(ckey, None)


def cache_stats() -> dict[str, int]:
    """The board-summary LRU's entry count, byte usage, and bounds (tests and operators)."""

    with _CACHE_LOCK:
        return {
            "entries": len(_MEMBERS_CACHE),
            "maxEntries": CACHE_SIZE,
            "commitEntries": len(_COMMIT_SUMMARY_CACHE),
            "maxCommitEntries": _COMMIT_CACHE_SIZE,
            "bytes": _MEMBERS_CACHE_BYTES,
            "maxBytes": CACHE_MAX_BYTES,
        }


def _cached_members(key: tuple[str, str, str]) -> dict[str, Any] | None:
    with _CACHE_LOCK:
        entry = _MEMBERS_CACHE.get(key)
        if entry is None:
            return None
        _MEMBERS_CACHE.move_to_end(key)
        return entry[0]


def _store_members(key: tuple[str, str, str], members: dict[str, Any], size_bytes: int) -> None:
    global _MEMBERS_CACHE_BYTES
    weight = max(1, int(size_bytes))
    with _CACHE_LOCK:
        existing = _MEMBERS_CACHE.pop(key, None)
        if existing is not None:
            _MEMBERS_CACHE_BYTES -= existing[1]
        _MEMBERS_CACHE[key] = (members, weight)
        _MEMBERS_CACHE_BYTES += weight
        _MEMBERS_CACHE.move_to_end(key)
        while len(_MEMBERS_CACHE) > CACHE_SIZE or (_MEMBERS_CACHE_BYTES > CACHE_MAX_BYTES and len(_MEMBERS_CACHE) > 1):
            _, (_, evicted_bytes) = _MEMBERS_CACHE.popitem(last=False)
            _MEMBERS_CACHE_BYTES -= evicted_bytes


def _cached_commit(key: tuple[str, str, str, str]) -> _CommitSummaryEntry | None:
    with _CACHE_LOCK:
        entry = _COMMIT_SUMMARY_CACHE.get(key)
        if entry is None:
            return None
        _COMMIT_SUMMARY_CACHE.move_to_end(key)
        return entry


def _store_commit(key: tuple[str, str, str, str], entry: _CommitSummaryEntry) -> None:
    with _CACHE_LOCK:
        _COMMIT_SUMMARY_CACHE[key] = entry
        _COMMIT_SUMMARY_CACHE.move_to_end(key)
        while len(_COMMIT_SUMMARY_CACHE) > _COMMIT_CACHE_SIZE:
            _COMMIT_SUMMARY_CACHE.popitem(last=False)


def _evict_commit(commit_key: tuple[str, str, str, str], members_key: tuple[str, str, str]) -> None:
    global _MEMBERS_CACHE_BYTES
    with _CACHE_LOCK:
        _COMMIT_SUMMARY_CACHE.pop(commit_key, None)
        existing = _MEMBERS_CACHE.pop(members_key, None)
        if existing is not None:
            _MEMBERS_CACHE_BYTES -= existing[1]


def _members_size(read: Any, paths: Iterable[str]) -> int:
    total = 0
    for path in paths:
        try:
            total += int(read.size(path))
        except Exception:  # noqa: BLE001 - best-effort byte weight
            total += 1
    return max(1, total)


def load(project: Any, commit: str) -> tuple[dict[str, Any], dict[str, Any]]:
    """``(members, headers)``: each ready bundle member's parsed JSON by path, and the read's response headers.

    Raises ``DesignDataPending`` / ``DesignDataFailed`` like every bundle read.
    A cache hit reuses the parsed member mappings, so callers must not mutate them.
    """

    project_id = design_index.project_id_of(project)
    gen_digest = design_index.current_generator_digest()
    commit_key: tuple[str, str, str, str] | None = None
    if project_id and design_revision.is_full_sha(commit) and gen_digest is not None:
        commit_key = (project_id, commit.lower(), design_index.project_cache_sig(project), gen_digest)
        entry = _cached_commit(commit_key)
        if entry is not None:
            if design_index.archive_stat_stamp(entry.archive_path) == entry.archive_stamp:
                cached = _cached_members(entry.members_key)
                if cached is not None:
                    return cached, dict(entry.headers)
            else:
                _evict_commit(commit_key, entry.members_key)

    from app.services.design_bundle import consumer

    read = consumer.bundle_read("PROJECT_METADATA", project_id, commit, MEMBERS)
    headers = read.response_headers()
    opened = getattr(read, "opened", None)
    archive = getattr(opened, "archive", None) if opened is not None else None
    members_key: tuple[str, str, str] | None = None
    if opened is not None and archive is not None:
        stored_as = str(getattr(opened, "archive_revision_key", None) or getattr(opened, "revision_key", None) or "")
        opened_gen = str(getattr(opened, "generator_digest", "") or "")
        manifest_sha = str(getattr(archive, "manifest_sha256", "") or "")
        if stored_as and opened_gen and manifest_sha:
            members_key = (stored_as, opened_gen, manifest_sha)

    members = _cached_members(members_key) if members_key is not None else None
    if members is None:
        ready_paths = [path for path in MEMBERS if read.ready(path)]
        members = {path: read.json(path) for path in ready_paths}
        if members_key is not None:
            _store_members(members_key, members, _members_size(read, ready_paths))

    archive_path = getattr(archive, "path", None) if archive is not None else None
    stat_stamp_fn = getattr(archive, "stat_stamp", None) if archive is not None else None
    opened_stamp = stat_stamp_fn() if callable(stat_stamp_fn) else None
    aliased = bool(getattr(opened, "aliased", False)) if opened is not None else False
    if (
        commit_key is not None
        and members_key is not None
        and not aliased
        and not headers
        and getattr(opened, "generator_digest", None) == gen_digest
        and archive_path is not None
        and opened_stamp is not None
        and design_index.archive_stat_stamp(archive_path) == opened_stamp
    ):
        _store_commit(commit_key, _CommitSummaryEntry(members_key, dict(headers), archive_path, opened_stamp))
    return members, headers


def _mm(value: Any) -> float | None:
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        return None
    return round(float(value) / _NM, 3)


def _outline(placements: dict[str, Any]) -> dict[str, Any] | None:
    bounds = placements.get("outlineBounds")
    if not isinstance(bounds, dict):
        return None
    low, high = bounds.get("minNm") or {}, bounds.get("maxNm") or {}
    values = [_mm(low.get("xNm")), _mm(low.get("yNm")), _mm(high.get("xNm")), _mm(high.get("yNm"))]
    if any(value is None for value in values):
        return None
    x0, y0, x1, y1 = values
    return {
        "minXMm": x0,
        "minYMm": y0,
        "maxXMm": x1,
        "maxYMm": y1,
        "widthMm": round(x1 - x0, 3),
        "heightMm": round(y1 - y0, 3),
    }


def _stackup(member: dict[str, Any]) -> dict[str, Any]:
    layers = []
    for layer in member.get("layers") or []:
        if layer.get("kind") not in LAYER_KINDS:
            continue  # one row per sub-layer: each counts toward the board thickness
        layers.append(
            {
                "name": str(layer.get("name") or ""),
                "kind": str(layer.get("kind") or ""),
                "type": str(layer.get("type") or ""),
                "material": str(layer.get("material") or ""),
                "thicknessMm": _mm(layer.get("thicknessNm")),
                "epsilonR": layer.get("epsilonR") if isinstance(layer.get("epsilonR"), (int, float)) else None,
            }
        )
    copper = [str(name) for name in member.get("copperLayers") or []]
    return {
        "present": bool(member.get("present", bool(layers))),
        "boardThicknessMm": _mm(member.get("boardThicknessNm")),
        "copperLayerCount": len(copper),
        "copperLayers": copper,
        "layers": layers,
    }


def _routing(member: dict[str, Any]) -> list[dict[str, Any]]:
    rows = []
    for entry in member.get("nets") or []:
        if not isinstance(entry, dict) or not entry.get("netName"):
            continue
        length = entry.get("routeLengthNm")
        rows.append(
            {
                "net": str(entry["netName"]),
                "lengthMm": _mm(length) if isinstance(length, (int, float)) else 0.0,
                "vias": int(entry.get("viaCount") or 0),
                "layers": [str(layer) for layer in entry.get("usedLayers") or []],
            }
        )
    return rows


def _find(rows: list[dict[str, Any]], name: str) -> dict[str, Any] | None:
    """The routing row for a net, under either spelling (``a/b`` or ``a{slash}b``) and without case."""

    plain = design_index.unescape_net_name(name)
    folded = plain.casefold()
    exact = None
    for row in rows:
        if row["net"] == name:
            return row
        printed = design_index.unescape_net_name(row["net"])
        if printed == plain:
            exact = exact or row
        elif exact is None and printed.casefold() == folded:
            exact = row
    return exact


def _net_classes(project: dict[str, Any]) -> list[dict[str, Any]]:
    rows = []
    for entry in project.get("netClasses") or []:
        if not isinstance(entry, dict) or not entry.get("name"):
            continue
        rows.append(
            {
                "name": str(entry["name"]),
                "trackWidthMm": _mm(entry.get("trackWidthNm")),
                "clearanceMm": _mm(entry.get("clearanceNm")),
                "viaDiameterMm": _mm(entry.get("viaDiameterNm")),
                "viaDrillMm": _mm(entry.get("viaDrillNm")),
            }
        )
    return rows


def summarize(
    members: dict[str, Any],
    index: dict[str, Any],
    *,
    nets: Iterable[str] | None = None,
    top_nets: int = DEFAULT_TOP_NETS,
) -> dict[str, Any]:
    """The summary: ``board``, ``stackup``, ``counts``, ``netClasses``, per-net ``routing`` and the nets asked for but not routed.

    ``nets`` names the nets whose routing is wanted; without it the ``top_nets``
    longest routes are listed (``0`` lists none). ``counts.vias`` is every via of the
    board, not only those on the nets listed.
    """

    stackup = _stackup(members.get(STACKUP) or {})
    placements = members.get(PLACEMENTS) or {}
    routing = _routing(members.get(ROUTE_METRICS) or {})
    project = members.get(PROJECT) or {}
    footprints = [item for item in placements.get("footprints") or [] if isinstance(item, dict)]
    spans = (members.get(STACKUP) or {}).get("viaSpans") or []
    vias = sum(int(span.get("count") or 0) for span in spans if isinstance(span, dict)) or sum(row["vias"] for row in routing)

    asked = [name for name in dict.fromkeys(nets or []) if name]
    missing: list[str] = []
    if asked:
        listed = []
        for name in asked[:MAX_NETS]:
            row = _find(routing, name)
            if row is None:
                missing.append(name)
            elif row not in listed:
                listed.append(row)
    else:
        limit = max(0, min(int(top_nets), MAX_TOP_NETS))
        listed = sorted(routing, key=lambda row: (-row["lengthMm"], -row["vias"], design_index.natural_key(row["net"])))[:limit]

    return {
        "project": {"name": project.get("projectName") or None, "file": project.get("projectFile") or None},
        "board": {"present": bool(members.get(PLACEMENTS)) or stackup["present"], "outline": _outline(placements)},
        "stackup": stackup,
        "counts": {
            "components": len(index.get("components") or []),
            "placements": len(footprints),
            "dnp": sum(1 for item in footprints if item.get("dnp")),
            "nets": len(index.get("nets") or []),
            "routedNets": len(routing),
            "vias": vias,
            "routeLengthMm": round(sum(row["lengthMm"] for row in routing), 3),
        },
        "netClasses": _net_classes(project),
        "routing": listed,
        "routingTotal": len(routing),
        "missingNets": missing,
    }
