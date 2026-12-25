"""Read a revision's semantic index for design queries (ADR §3.8).

The index is the bundle member ``projections/semantic-index.json``
(``prism.semantic_index.a3``; native/contracts/prism/field-maps/semantic-index.md).
This module turns it into the three answers the MCP read set needs: search,
one component, one net. It parses JSON only; the caller's worker thread runs
``load`` so a multi-megabyte member never blocks the event loop.

Fields used (all names are the member's own, a2):

* ``components[].reference``, ``value``, ``footprint``, ``libraryRef``,
  ``componentUid``, ``fields`` (a ``Record<string>`` whose keys include
  ``Manufacturer Part Number``, ``DNP`` and ``In BOM``), and
  ``schematicRefs[].sheetInstancePath`` / ``page`` (the component's sheet).
* ``terminals[].reference``, ``pin``, ``pinName``, ``componentUid``,
  ``netUid``, ``netName`` — the pad-resolved name — and ``schematicNetName``.
* ``nets[].name``, ``netUid``, ``netClass`` and ``aliases`` (names the net
  absorbed); ``indexes.netByName`` also maps absorbed aliases to their net.
* ``assembly.default.components`` (keyed by ``componentUid``, or by reference
  when the reference is ambiguous) carries the DNP/exclusion flags that are
  true for the default assembly.

A parsed index is immutable for a bundle revision, so it is cached by the
artifact's ``(revision key, generator)`` in a two-entry LRU. Readers treat the
returned mapping as read-only.
"""

from __future__ import annotations

import json
import re
import threading
from collections import OrderedDict
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Iterable, Mapping

from app.services import semantic_index_service
from app.services.design_bundle import cli as bundle_cli
from app.services.design_query import revision as design_revision

#: Bounded LRU of parsed semantic indexes (by entry count and approximate raw
#: JSON byte budget) so multi-project/multi-revision queries reuse parsed dicts
#: without unbounded memory growth.
CACHE_SIZE = 32
CACHE_MAX_BYTES = 256 * 1024 * 1024


class _IndexedDocument(dict):
    """A parsed semantic index carrying O(1) terminal lookup tables built once on load."""

    __slots__ = (
        "_terminals_by_uid",
        "_terminals_by_ref",
        "_terminals_by_net_uid",
        "_terminals_by_net_name",
        "_value_by_uid",
        "_value_by_ref",
        "net_collisions",
    )

    def __init__(self, data: dict[str, Any]) -> None:
        super().__init__(data)
        by_uid: dict[str, list[dict[str, Any]]] = {}
        by_ref: dict[str, list[dict[str, Any]]] = {}
        by_net_uid: dict[str, list[tuple[int, dict[str, Any]]]] = {}
        by_net_name: dict[str, list[tuple[int, dict[str, Any]]]] = {}
        for idx, terminal in enumerate(data.get("terminals") or []):
            uid = terminal.get("componentUid")
            if uid:
                by_uid.setdefault(uid, []).append(terminal)
            ref = str(terminal.get("reference") or "").casefold()
            if ref:
                by_ref.setdefault(ref, []).append(terminal)
            net_uid = terminal.get("netUid")
            if net_uid:
                by_net_uid.setdefault(net_uid, []).append((idx, terminal))
            net_name = terminal.get("netName")
            if net_name:
                by_net_name.setdefault(net_name, []).append((idx, terminal))
            sch_net_name = terminal.get("schematicNetName")
            if sch_net_name and sch_net_name != net_name:
                by_net_name.setdefault(sch_net_name, []).append((idx, terminal))
        self._terminals_by_uid = by_uid
        self._terminals_by_ref = by_ref
        self._terminals_by_net_uid = by_net_uid
        self._terminals_by_net_name = by_net_name
        self._value_by_uid, self._value_by_ref = _values(data)
        self.net_collisions = _collisions(str(net.get("name") or "") for net in data.get("nets") or [])


def _values(data: dict[str, Any]) -> tuple[dict[str, str], dict[str, str]]:
    """Part values by ``componentUid`` and by reference (the first part wins a shared reference)."""

    by_uid: dict[str, str] = {}
    by_ref: dict[str, str] = {}
    for component in data.get("components") or []:
        value = str(component.get("value") or "")
        if component.get("componentUid"):
            by_uid[str(component["componentUid"])] = value
        by_ref.setdefault(str(component.get("reference") or ""), value)
    return by_uid, by_ref


_COMMIT_KEY_MAX = 256


@dataclass(frozen=True)
class _CommitCacheEntry:
    """Cached mapping from a resolved commit to its parsed index key and archive stat."""

    cache_key: tuple[str, str, str]
    archive_path: Path
    archive_stamp: tuple[int, int, int]


#: (archive_revision_key, generator_digest, manifest_sha256) -> (document, raw_bytes)
_CACHE: "OrderedDict[tuple[str, str, str], tuple[_IndexedDocument, int]]" = OrderedDict()
_COMMIT_KEY_CACHE: "OrderedDict[tuple[str, str, str, str], _CommitCacheEntry]" = OrderedDict()
_CACHE_BYTES = 0
_CACHE_LOCK = threading.Lock()

_NATURAL_PART = re.compile(r"(\d+)")
_ASSEMBLY_FLAGS = ("dnp", "excludeFromBom", "excludeFromBoard", "excludeFromSim", "excludeFromPosFiles")


def _project_field(project: Any, name: str) -> Any:
    if isinstance(project, Mapping):
        return project.get(name)
    return getattr(project, name, None)


def project_id_of(project: Any) -> str:
    return str(_project_field(project, "id") or "")


def project_cache_sig(project: Any) -> str:
    """Identity of the project fields that influence design-bundle revision keying."""

    checkout = str(_project_field(project, "path") or "")
    parent = str(_project_field(project, "parent_repo_path") or "")
    rel = _project_field(project, "relative_path")
    if rel in (None, "", "."):
        rel = _project_field(project, "sub_path")
    rel_text = "" if rel in (None, "", ".") else str(rel).strip("/")
    anchor = str(_project_field(project, "project_file_rel") or _project_field(project, "project_file") or "")
    settings_val = _project_field(project, "path_settings")
    settings_json = json.dumps(settings_val or {}, sort_keys=True, separators=(",", ":"), default=str)
    return f"{checkout}|{parent}|{rel_text}|{anchor}|{settings_json}"


def archive_stat_stamp(path: Path | None) -> tuple[int, int, int] | None:
    """Stat stamp of a stored ``.prism`` archive (replaced by rename, never edited in place)."""

    if path is None:
        return None
    try:
        info = path.stat()
    except OSError:
        return None
    return (info.st_mtime_ns, info.st_size, info.st_ino)


def current_generator_digest() -> str | None:
    """Current ``prism-kicad`` generator digest, or ``None`` when the CLI is unavailable."""

    try:
        return str(bundle_cli.generator().digest)
    except (bundle_cli.CliUnavailable, bundle_cli.CliFailure):
        return None


def load(project: Any, commit: str) -> tuple[dict[str, Any], str | None]:
    """The parsed index at a resolved commit and the bundle's revision key.

    ``commit`` is already resolved (``design_query.revision.resolve``); the
    bundle read is the same one every semantic-index consumer makes. The
    revision key is the response's ``designKey``. A cache hit reuses the parsed
    mapping, so callers must not mutate it.
    """

    project_id = project_id_of(project)
    gen_digest = current_generator_digest()
    commit_key: tuple[str, str, str, str] | None = None
    if project_id and design_revision.is_full_sha(commit) and gen_digest is not None:
        commit_key = (project_id, commit.lower(), project_cache_sig(project), gen_digest)
        entry = _cached_commit(commit_key)
        if entry is not None:
            if archive_stat_stamp(entry.archive_path) == entry.archive_stamp:
                cached = _cached(entry.cache_key)
                if cached is not None:
                    return cached, entry.cache_key[0] or None
            else:
                _evict_commit_entry(commit_key, entry.cache_key)

    artifact = semantic_index_service.artifact_file(project, commit)
    path, revision_key = artifact
    artifact_gen = str(getattr(artifact, "generator", "") or "")
    archive_path = getattr(artifact, "archive_path", None)
    opened_stamp = getattr(artifact, "archive_stamp", None)
    archive_rev = str(getattr(artifact, "archive_revision_key", "") or revision_key)
    manifest_sha = str(getattr(artifact, "manifest_sha256", "") or "")
    aliased = bool(getattr(artifact, "aliased", False))
    key = (archive_rev, artifact_gen, manifest_sha)
    cached = _cached(key)
    if cached is None:
        file_path = Path(path)
        try:
            raw_bytes = int(file_path.stat().st_size)
        except OSError:
            raw_bytes = 0
        with file_path.open("r", encoding="utf-8") as handle:
            cached = _IndexedDocument(json.load(handle))
        _store(key, cached, raw_bytes)
    if (
        commit_key is not None
        and not aliased
        and artifact_gen == gen_digest
        and archive_path is not None
        and opened_stamp is not None
        and archive_stat_stamp(archive_path) == opened_stamp
    ):
        _store_commit(commit_key, _CommitCacheEntry(key, archive_path, opened_stamp))
    return cached, str(revision_key) or None


def clear_cache() -> None:
    """Drop every parsed index and commit mapping (tests and operators; the cache is process-local)."""

    global _CACHE_BYTES
    with _CACHE_LOCK:
        _CACHE.clear()
        _COMMIT_KEY_CACHE.clear()
        _CACHE_BYTES = 0


def invalidate_bundle(
    project_id: str,
    revision_key: str,
    generator_digest: str,
    *,
    archive_path: Path | None = None,
) -> None:
    """Drop cached entries referencing a deleted or rebuilt bundle."""

    global _CACHE_BYTES
    rev = str(revision_key)
    gen = str(generator_digest)
    with _CACHE_LOCK:
        stale_commit_keys: list[tuple[str, str, str, str]] = []
        evicted_cache_keys: set[tuple[str, str, str]] = {
            ck for ck in _CACHE if ck[0] == rev and ck[1] == gen
        }
        for ckey, entry in _COMMIT_KEY_CACHE.items():
            if (
                entry.cache_key in evicted_cache_keys
                or (archive_path is not None and entry.archive_path == archive_path)
                or (ckey[0] == project_id and entry.cache_key[0] == rev and entry.cache_key[1] == gen)
            ):
                stale_commit_keys.append(ckey)
                evicted_cache_keys.add(entry.cache_key)
        for ckey in stale_commit_keys:
            _COMMIT_KEY_CACHE.pop(ckey, None)
        for key in evicted_cache_keys:
            existing = _CACHE.pop(key, None)
            if existing is not None:
                _CACHE_BYTES -= existing[1]


def invalidate_project(project_id: str) -> None:
    """Drop commit-key mappings for ``project_id`` (e.g. after project settings change)."""

    with _CACHE_LOCK:
        stale = [ckey for ckey in _COMMIT_KEY_CACHE if ckey[0] == project_id]
        for ckey in stale:
            _COMMIT_KEY_CACHE.pop(ckey, None)


def cache_stats() -> dict[str, int]:
    """The LRU's entry count, byte usage, and bounds (tests and operators)."""

    with _CACHE_LOCK:
        return {
            "entries": len(_CACHE),
            "maxEntries": CACHE_SIZE,
            "commitEntries": len(_COMMIT_KEY_CACHE),
            "maxCommitEntries": _COMMIT_KEY_MAX,
            "bytes": _CACHE_BYTES,
            "maxBytes": CACHE_MAX_BYTES,
        }


def _cached_commit(key: tuple[str, str, str, str]) -> _CommitCacheEntry | None:
    with _CACHE_LOCK:
        entry = _COMMIT_KEY_CACHE.get(key)
        if entry is None:
            return None
        _COMMIT_KEY_CACHE.move_to_end(key)
        return entry


def _store_commit(key: tuple[str, str, str, str], entry: _CommitCacheEntry) -> None:
    with _CACHE_LOCK:
        _COMMIT_KEY_CACHE[key] = entry
        _COMMIT_KEY_CACHE.move_to_end(key)
        while len(_COMMIT_KEY_CACHE) > _COMMIT_KEY_MAX:
            _COMMIT_KEY_CACHE.popitem(last=False)


def _evict_commit_entry(commit_key: tuple[str, str, str, str], cache_key: tuple[str, str, str]) -> None:
    global _CACHE_BYTES
    with _CACHE_LOCK:
        _COMMIT_KEY_CACHE.pop(commit_key, None)
        existing = _CACHE.pop(cache_key, None)
        if existing is not None:
            _CACHE_BYTES -= existing[1]


def _cached(key: tuple[str, str, str]) -> dict[str, Any] | None:
    with _CACHE_LOCK:
        entry = _CACHE.get(key)
        if entry is None:
            return None
        _CACHE.move_to_end(key)
        return entry[0]


def _store(
    key: tuple[str, str, str],
    index: _IndexedDocument,
    size_bytes: int = 0,
) -> None:
    global _CACHE_BYTES
    weight = max(1, int(size_bytes))
    with _CACHE_LOCK:
        existing = _CACHE.pop(key, None)
        if existing is not None:
            _CACHE_BYTES -= existing[1]
        _CACHE[key] = (index, weight)
        _CACHE_BYTES += weight
        _CACHE.move_to_end(key)
        while len(_CACHE) > CACHE_SIZE or (_CACHE_BYTES > CACHE_MAX_BYTES and len(_CACHE) > 1):
            _, (_, evicted_bytes) = _CACHE.popitem(last=False)
            _CACHE_BYTES -= evicted_bytes


# ---------------------------------------------------------------------------
# Ordering
# ---------------------------------------------------------------------------


def natural_key(text: str) -> tuple[tuple[int, Any], ...]:
    """A case-insensitive order where ``R2`` precedes ``R10``.

    Digits compare as numbers; text compares as text. Used for references and
    net names, never for JSON output.
    """

    parts = _NATURAL_PART.split(text.casefold())
    return tuple((1, int(part)) if part.isdigit() else (0, part) for part in parts if part)


#: KiCad escapes characters in a net name with ``{token}`` (``UnescapeString`` in
#: ``common/string_utils.cpp``). Net names are only ever written with ``{slash}``
#: (``/`` is the sheet separator); the semantic index keeps that spelling, while
#: the netlist and the PCB print ``/``. The other tokens are KiCad's complete
#: list; none occurs in the public boards (cynthion, ThunderScope, vme-wren,
#: usb-pd), and an overbar such as ``~{RST}`` is not one (``RST`` is no token).
_NET_ESCAPES = {
    "slash": "/",
    "backslash": "\\",
    "dblquote": '"',
    "quote": "'",
    "lt": "<",
    "gt": ">",
    "bar": "|",
    "comma": ",",
    "colon": ":",
    "space": " ",
    "dollar": "$",
    "tab": "\t",
    "return": "\n",
    "brace": "{",
}
_NET_ESCAPE = re.compile(r"\{(" + "|".join(_NET_ESCAPES) + r")\}")


def unescape_net_name(name: str) -> str:
    """A net name as KiCad's netlist spells it (``{slash}`` is ``/``); other names are unchanged."""

    return _NET_ESCAPE.sub(lambda match: _NET_ESCAPES[match.group(1)], name) if "{" in name else name


def _collisions(names: Iterable[str]) -> frozenset[str]:
    """The names KiCad's netlist would print the same for two different nets.

    ``a{slash}b`` (a label with a ``/`` in it) and a real ``a/b`` (the net ``b`` of sheet
    ``a``) both print ``a/b``; the result holds that printed spelling.
    """

    spellings: dict[str, set[str]] = {}
    for name in names:
        if name:
            spellings.setdefault(unescape_net_name(name), set()).add(name)
    return frozenset(plain for plain, raw in spellings.items() if len(raw) > 1)


def colliding_net_names(index: dict[str, Any]) -> frozenset[str]:
    """Printed net names (``unescape_net_name``) that more than one net of ``index`` carries."""

    return indexed(index).net_collisions


def colliding_net_names_of(design_key: str | None) -> frozenset[str]:
    """``colliding_net_names`` of the cached index with this ``designKey``; empty when it is not cached.

    For a presenter that has only a route body: the route has just loaded the index, so
    it is there unless the cache dropped it in between (then names print unescaped).
    """

    if not design_key:
        return frozenset()
    with _CACHE_LOCK:
        for (key, _generator, _manifest), (document, _size) in reversed(_CACHE.items()):
            if key == str(design_key):
                return document.net_collisions
    return frozenset()


def printed_net_name(name: str, collisions: frozenset[str] | set[str] = frozenset()) -> str:
    """How a net is named in MCP text: KiCad's netlist spelling, unless another net prints the same.

    Then the raw spelling stays, so ``a{slash}b`` and ``a/b`` remain two names and each
    one is accepted by ``get_net`` as printed.
    """

    plain = unescape_net_name(name)
    return name if plain in collisions else plain


def _ordered(hits: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Best match first, then natural reference or name order.

    Exact matches rank first, then reference and net-name prefixes, then value
    and net-name substrings, then other field values. Without the tiers a
    query like "R" listed every part with an "r" in its description ahead of
    the resistors.
    """

    keyed: list[tuple[tuple[int, tuple[tuple[int, Any], ...], str], dict[str, Any]]] = []
    for hit in hits:
        label = str(hit.get("reference") or hit.get("name") or "")
        rank = int(hit.pop("_rank", 3))
        keyed.append(((rank, natural_key(label), label), hit))
    keyed.sort(key=lambda item: item[0])
    return [hit for _, hit in keyed]


# ---------------------------------------------------------------------------
# Search
# ---------------------------------------------------------------------------


def find(
    index: dict[str, Any],
    q: str,
    kinds: set[str],
    limit: int = 50,
) -> list[dict[str, Any]]:
    """Components and nets matching ``q``, exact names first.

    Components match on reference (exact or prefix), value, or any field value
    (MPN included), case-insensitively. Nets match on name substring. An empty
    query returns nothing, so a caller cannot accidentally dump the design.
    """

    needle = q.strip().casefold()
    if not needle or limit <= 0:
        return []
    wanted = {kind.casefold() for kind in kinds} or {"component", "net"}
    hits: list[dict[str, Any]] = []
    if "component" in wanted:
        hits.extend(_component_hits(index, needle))
    if "net" in wanted:
        hits.extend(_net_hits(index, needle))
    return _ordered(hits)[:limit]


def _component_hits(index: dict[str, Any], needle: str) -> list[dict[str, Any]]:
    hits: list[dict[str, Any]] = []
    seen_refs: set[str] = set()
    for component in _components(index):
        reference = str(component.get("reference") or "")
        folded = reference.casefold()
        if folded:
            seen_refs.add(folded)
        matched: str | None = None
        field: str | None = None
        rank = 3
        if folded == needle:
            matched, rank = "reference", 0
        elif folded.startswith(needle):
            matched, rank = "reference", 1
        elif needle in str(component.get("value") or "").casefold():
            matched, rank = "value", 2
        else:
            for name, value in (component.get("fields") or {}).items():
                if needle in str(value or "").casefold():
                    matched, field = "field", str(name)
                    break
        if matched is None:
            continue
        hits.append(
            {
                "kind": "component",
                "reference": reference,
                "name": None,
                "value": str(component.get("value") or ""),
                "footprint": str(component.get("footprint") or ""),
                "matched": matched,
                "field": field,
                "_rank": rank,
            }
        )
    # Include pinless assembly occurrences (e.g. EMI shields, mounting holes) that
    # ``find_component`` resolves via ``_occurrence_component`` but are absent from ``components[]``.
    occurrences = ((index.get("assembly") or {}).get("default") or {}).get("occurrences")
    for entry in occurrences.values() if isinstance(occurrences, dict) else ():
        if not isinstance(entry, dict):
            continue
        reference = str(entry.get("reference") or "")
        folded = reference.casefold()
        if not folded or folded in seen_refs:
            continue
        if folded == needle:
            rank = 0
        elif folded.startswith(needle):
            rank = 1
        else:
            continue
        seen_refs.add(folded)
        hits.append(
            {
                "kind": "component",
                "reference": reference,
                "name": None,
                "value": "",
                "footprint": "",
                "matched": "reference",
                "field": None,
                "_rank": rank,
            }
        )
    return hits


def _net_hits(index: dict[str, Any], needle: str) -> list[dict[str, Any]]:
    hits: list[dict[str, Any]] = []
    for net in _nets(index):
        name = str(net.get("name") or "")
        folded = name.casefold()
        # ``a/b`` finds ``a{slash}b``: either spelling matches.
        if needle not in folded and needle not in unescape_net_name(folded):
            continue
        hits.append(
            {
                "kind": "net",
                "reference": None,
                "name": name,
                "value": None,
                "footprint": None,
                "matched": "name",
                "field": None,
                "_rank": 0 if folded == needle else 1 if folded.startswith(needle) else 2,
            }
        )
    return hits


# ---------------------------------------------------------------------------
# One component
# ---------------------------------------------------------------------------


def component(index: dict[str, Any], ref: str, component_id: str | None = None) -> dict[str, Any] | None:
    """One component by reference (or ``REF[id]``, or reference plus ``component_id``) with its fields and pins, or ``None``."""

    found = find_component(index, ref, component_id)
    if found is None:
        return None
    fields = {str(name): str(value or "") for name, value in (found.get("fields") or {}).items()}
    flags = _assembly_flags(index, found)
    dnp = flags.get("dnp")
    if dnp is None:
        dnp = _truthy(fields.get("DNP"))
    in_bom: bool | None = None
    if "excludeFromBom" in flags:
        in_bom = not flags["excludeFromBom"]
    elif "In BOM" in fields:
        in_bom = _truthy(fields["In BOM"])
    sheet_ref = next(iter(found.get("schematicRefs") or []), {}) or {}
    return {
        "reference": str(found.get("reference") or ""),
        "componentUid": found.get("componentUid"),
        "value": str(found.get("value") or ""),
        "footprint": str(found.get("footprint") or ""),
        "libraryRef": found.get("libraryRef"),
        "sheet": sheet_ref.get("sheetInstancePath"),
        "page": sheet_ref.get("page"),
        "dnp": bool(dnp),
        "inBom": in_bom,
        "assembly": {name: flags[name] for name in _ASSEMBLY_FLAGS if name in flags},
        "fields": fields,
        "pins": _component_pins(index, found),
    }


def _component(index: dict[str, Any], ref: str) -> dict[str, Any] | None:
    components = _components(index)
    by_reference = (index.get("indexes") or {}).get("componentByReference") or {}
    position = by_reference.get(ref)
    if isinstance(position, int) and 0 <= position < len(components):
        return components[position]
    folded = ref.casefold()
    for candidate in components:
        if str(candidate.get("reference") or "").casefold() == folded:
            return candidate
    return None


def _reference_is_unique(index: dict[str, Any], folded: str, uid: Any) -> bool:
    """False when another component carries the reference: its terminals are not this part's."""

    if not uid:
        return True
    return sum(1 for c in _components(index) if str(c.get("reference") or "").casefold() == folded) <= 1


def _component_pins(index: dict[str, Any], component: dict[str, Any]) -> list[dict[str, Any]]:
    uid = component.get("componentUid")
    reference = str(component.get("reference") or "")
    folded = reference.casefold()
    pins: list[dict[str, Any]] = []
    if isinstance(index, _IndexedDocument):
        matched_terminals: list[dict[str, Any]] = []
        seen_ids: set[int] = set()
        if uid:
            for terminal in index._terminals_by_uid.get(uid, ()):
                tid = id(terminal)
                if tid not in seen_ids:
                    seen_ids.add(tid)
                    matched_terminals.append(terminal)
        if folded and _reference_is_unique(index, folded, uid):
            for terminal in index._terminals_by_ref.get(folded, ()):
                tid = id(terminal)
                if tid not in seen_ids:
                    seen_ids.add(tid)
                    matched_terminals.append(terminal)
        for terminal in matched_terminals:
            pins.append(
                {
                    "pin": str(terminal.get("pin") or ""),
                    "pinName": str(terminal.get("pinName") or ""),
                    "net": terminal.get("netName") or terminal.get("schematicNetName"),
                    "netUid": terminal.get("netUid"),
                    "pinType": terminal.get("pinType") or None,
                }
            )
    else:
        for terminal in _terminals(index):
            same_component = bool(uid) and terminal.get("componentUid") == uid
            if not same_component and folded and _reference_is_unique(index, folded, uid):
                same_component = str(terminal.get("reference") or "").casefold() == folded
            if not same_component:
                continue
            pins.append(
                {
                    "pin": str(terminal.get("pin") or ""),
                    "pinName": str(terminal.get("pinName") or ""),
                    "net": terminal.get("netName") or terminal.get("schematicNetName"),
                    "netUid": terminal.get("netUid"),
                    "pinType": terminal.get("pinType") or None,
                }
            )
    pins.sort(key=lambda pin: (natural_key(pin["pin"]), pin["pinName"]))
    return pins


def _assembly_flags(index: dict[str, Any], component: dict[str, Any]) -> dict[str, bool]:
    """The default assembly's true flags for ``component`` (empty when none)."""

    default = ((index.get("assembly") or {}).get("default") or {})
    entries = default.get("components") or {}
    entry = None
    uid = component.get("componentUid")
    if uid:
        entry = entries.get(uid)
    if entry is None:
        entry = entries.get(component.get("reference"))
    if not isinstance(entry, dict):
        return {}
    return {name: bool(entry[name]) for name in _ASSEMBLY_FLAGS if name in entry}


def _truthy(value: Any) -> bool:
    return str(value or "").strip().casefold() in {"yes", "true", "1"}


# ---------------------------------------------------------------------------
# One net
# ---------------------------------------------------------------------------


def net(index: dict[str, Any], name: str) -> dict[str, Any] | None:
    """One net by name (or an absorbed alias) with its pins, or ``None``."""

    found = _net(index, name)
    if found is None:
        return None
    net_uid = found.get("netUid")
    net_name = str(found.get("name") or "")
    names = {net_name, *(str(alias) for alias in (found.get("aliases") or []))}
    document = indexed(index)
    values = (document._value_by_uid, document._value_by_ref)
    pins: list[dict[str, Any]] = []
    seen: set[tuple[str, str]] = set()
    clashes = bool(net_uid) and unescape_net_name(net_name) in document.net_collisions
    if isinstance(index, _IndexedDocument):
        candidates: list[tuple[int, dict[str, Any]]] = []
        if net_uid:
            candidates.extend(index._terminals_by_net_uid.get(net_uid, ()))
        for candidate_name in sorted(names):
            if candidate_name:
                candidates.extend(index._terminals_by_net_name.get(candidate_name, ()))
        candidates.sort(key=lambda item: item[0])
        for _idx, terminal in candidates:
            if clashes and terminal.get("netUid") not in (None, net_uid):
                continue  # matched by a name another net prints too (``a/b`` beside ``a{slash}b``)
            reference = str(terminal.get("reference") or "")
            pin = str(terminal.get("pin") or "")
            if (reference, pin) in seen:
                continue
            seen.add((reference, pin))
            pins.append(
                {
                    "reference": reference,
                    "pin": pin,
                    "pinName": str(terminal.get("pinName") or ""),
                    "pinType": terminal.get("pinType") or None,
                    "value": _terminal_value(values, terminal),
                }
            )
    else:
        for terminal in _terminals(index):
            same_net = bool(net_uid) and terminal.get("netUid") == net_uid
            if not same_net:
                same_net = (
                    terminal.get("netName") in names or terminal.get("schematicNetName") in names
                )
            if not same_net:
                continue
            reference = str(terminal.get("reference") or "")
            pin = str(terminal.get("pin") or "")
            if (reference, pin) in seen:
                continue
            seen.add((reference, pin))
            pins.append(
                {
                    "reference": reference,
                    "pin": pin,
                    "pinName": str(terminal.get("pinName") or ""),
                    "pinType": terminal.get("pinType") or None,
                    "value": _terminal_value(values, terminal),
                }
            )
    pins.sort(key=lambda pin: (natural_key(pin["reference"]), natural_key(pin["pin"])))
    references = sorted({pin["reference"] for pin in pins}, key=natural_key)
    return {
        "name": net_name,
        "netUid": net_uid,
        "netClass": str(found.get("netClass") or ""),
        "aliases": [str(alias) for alias in (found.get("aliases") or [])],
        "components": references,
        "pins": pins,
    }


def _net(index: dict[str, Any], name: str) -> dict[str, Any] | None:
    nets = _nets(index)
    by_name = (index.get("indexes") or {}).get("netByName") or {}
    position = by_name.get(name)
    if isinstance(position, int) and 0 <= position < len(nets):
        return nets[position]
    for candidate in nets:
        if candidate.get("name") == name or name in (candidate.get("aliases") or []):
            return candidate
    # The same net spelled the other way (``a/b`` for ``a{slash}b``, or the reverse).
    plain = unescape_net_name(name)
    for candidate in nets:
        if unescape_net_name(str(candidate.get("name") or "")) == plain or plain in (
            unescape_net_name(str(alias)) for alias in (candidate.get("aliases") or [])
        ):
            return candidate
    folded = plain.casefold()
    for candidate in nets:
        if unescape_net_name(str(candidate.get("name") or "")).casefold() == folded:
            return candidate
    return None


def _terminal_value(values: tuple[dict[str, str], dict[str, str]], terminal: dict[str, Any]) -> str:
    """The value of the part a terminal belongs to (by component, else by reference)."""

    by_uid, by_ref = values
    uid = terminal.get("componentUid")
    if uid and str(uid) in by_uid:
        return by_uid[str(uid)]
    return by_ref.get(str(terminal.get("reference") or ""), "")


# ---------------------------------------------------------------------------
# Raw lookups for graph readers (``design_query.neighborhood``)
# ---------------------------------------------------------------------------


def indexed(index: dict[str, Any]) -> _IndexedDocument:
    """``index`` with the terminal lookup tables (built once if it came from elsewhere)."""

    return index if isinstance(index, _IndexedDocument) else _IndexedDocument(index)


def component_record(index: dict[str, Any], ref: str) -> dict[str, Any] | None:
    """The raw ``components[]`` entry for ``ref``, or ``None``.

    The lookup ``component`` makes: ``indexes.componentByReference`` (the later
    component wins when a reference repeats), else a case-insensitive scan.
    """

    return _component(index, ref)


_REFERENCE_WITH_ID = re.compile(r"^(?P<ref>.+)\[(?P<id>[^\[\]]+)\]$")


def component_ids(component: dict[str, Any]) -> list[str]:
    """Every id that names ``component``: footprint UUIDs, occurrence ids, then the component uid."""

    ids = [str(ref["footprintUuid"]) for ref in component.get("pcbRefs") or [] if ref.get("footprintUuid")]
    ids += [str(ref["occurrenceId"]) for ref in component.get("schematicRefs") or [] if ref.get("occurrenceId")]
    if component.get("componentUid"):
        ids.append(str(component["componentUid"]))
    return ids


def preferred_id(component: dict[str, Any]) -> str | None:
    """The id a result prints for a part whose reference is not unique: footprint UUID, else occurrence id, else component uid."""

    ids = component_ids(component)
    return ids[0] if ids else None


def find_component(index: dict[str, Any], ref: str, component_id: str | None = None) -> dict[str, Any] | None:
    """A component by reference, optionally told apart by id.

    ``ref`` may be written ``REF[id]`` (how results print a duplicated
    reference) or ``REF`` with ``component_id``. With an id, the component must
    carry that reference and one of its ids; without one this is
    ``component_record``.
    """

    match = _REFERENCE_WITH_ID.match(ref)
    if component_id is None and match:
        found = find_component(index, match["ref"], match["id"])
        if found is not None:
            return found
    if component_id is None:
        return _component(index, ref) or _occurrence_component(index, ref)
    folded = ref.casefold()
    for candidate in _components(index):
        if str(candidate.get("reference") or "").casefold() == folded and component_id in component_ids(candidate):
            return candidate
    return None


def _occurrence_component(index: dict[str, Any], ref: str) -> dict[str, Any] | None:
    """A part the index lists only as an assembly occurrence (no component, no pin), or ``None``.

    A symbol that is off the board and out of the BOM and has no pin to wire (a
    shield, a mounting hole, a logo) gets no ``components[]`` entry, but the
    default assembly still names it by reference and sheet. The answer for it is
    minimal: its reference, its sheet and its assembly flags; no value, no
    footprint, no pins.
    """

    folded = ref.casefold()
    occurrences = ((index.get("assembly") or {}).get("default") or {}).get("occurrences") or {}
    for path, entry in occurrences.items():
        if not isinstance(entry, dict) or str(entry.get("reference") or "").casefold() != folded:
            continue
        sheet_paths = {
            str(sheet.get("sheetInstancePath")): sheet.get("sheetPath")
            for sheet in index.get("sheetInstances") or []
        }
        parent = str(path).rsplit("/", 1)[0]
        return {
            "reference": str(entry["reference"]),
            "componentUid": None,
            "value": "",
            "footprint": "",
            "libraryRef": None,
            "fields": {},
            "schematicRefs": [
                {"sheetInstancePath": sheet_paths.get(parent) or None, "page": None, "occurrenceId": str(path)}
            ],
            "pcbRefs": [],
        }
    return None


def net_record(index: dict[str, Any], name: str) -> dict[str, Any] | None:
    """The raw ``nets[]`` entry for a net name or absorbed alias, or ``None``."""

    return _net(index, name)


def terminals_of_component(
    index: _IndexedDocument, uid: str | None, reference: str, *, match_reference: bool = True
) -> list[dict[str, Any]]:
    """The raw terminals of one part: by ``componentUid``, then by reference, once each.

    ``match_reference=False`` is for a reference that more than one component
    carries: the terminals of the other components must not join this one.
    """

    found: list[dict[str, Any]] = []
    seen: set[int] = set()
    sources = (
        (index._terminals_by_uid.get(uid, ()) if uid else ()),
        (index._terminals_by_ref.get(reference.casefold(), ()) if match_reference or not uid else ()),
    )
    for source in sources:
        for terminal in source:
            if id(terminal) not in seen:
                seen.add(id(terminal))
                found.append(terminal)
    return found


def terminals_of_net(
    index: _IndexedDocument, net: dict[str, Any], *, by_component: bool = False
) -> list[dict[str, Any]]:
    """The raw terminals on a net, in index order, one per (reference, pin).

    The same membership ``net`` reports: terminals by ``netUid``, plus terminals
    carrying the net's name or one of its aliases. ``by_component=True`` counts
    one terminal per (component, pin) instead, so two parts that share a
    reference (an unannotated ``R?``) and both have a pin 1 on the net are both
    members.
    """

    net_uid = net.get("netUid")
    names = {str(net.get("name") or ""), *(str(alias) for alias in (net.get("aliases") or []))}
    candidates: list[tuple[int, dict[str, Any]]] = []
    if net_uid:
        candidates.extend(index._terminals_by_net_uid.get(net_uid, ()))
    for name in sorted(name for name in names if name):
        candidates.extend(index._terminals_by_net_name.get(name, ()))
    candidates.sort(key=lambda item: item[0])
    clashes = bool(net_uid) and unescape_net_name(str(net.get("name") or "")) in index.net_collisions
    seen: set[tuple[str, str]] = set()
    members: list[dict[str, Any]] = []
    for _position, terminal in candidates:
        if clashes and terminal.get("netUid") not in (None, net_uid):
            continue  # matched by a name another net prints too (``a/b`` beside ``a{slash}b``)
        owner = str(terminal.get("componentUid") or "") if by_component else ""
        key = (owner or str(terminal.get("reference") or ""), str(terminal.get("pin") or ""))
        if key not in seen:
            seen.add(key)
            members.append(terminal)
    return members


# ---------------------------------------------------------------------------
# Member access
# ---------------------------------------------------------------------------


def _components(index: dict[str, Any]) -> list[dict[str, Any]]:
    return index.get("components") or []


def _nets(index: dict[str, Any]) -> list[dict[str, Any]]:
    return index.get("nets") or []


def _terminals(index: dict[str, Any]) -> list[dict[str, Any]]:
    return index.get("terminals") or []
