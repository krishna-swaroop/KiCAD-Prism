"""Every pin of a revision, filtered: the board-wide read behind ``list_pins``.

``get_component`` lists one part's pins and ``get_net`` one net's. A review
question such as "which ``input`` or ``power_in`` pins float" spans the whole
board, and answering it part by part costs a call per part. ``find`` walks the
semantic index's ``terminals[]`` once and returns the pins that match every
filter given, in reference then pin order, as one page.

A pin is *floating* when nothing else is on its net: no net at all, or a net
that holds this pin alone (KiCad names it ``unconnected-(U1-Pad3)``). A pin
typed ``NO_CONNECT`` is meant to be open, so ``floating_only`` leaves it out
unless ``pin_type`` asks for it. Types are the index's own (``INPUT``,
``OUTPUT``, ``BIDIRECTIONAL``, ``POWER_IN``, ``POWER_OUT``, ``PASSIVE``,
``OPEN_COLLECTOR``, ``NO_CONNECT``, ...), matched without case and with ``_``,
``-`` or a space alike.
"""

from __future__ import annotations

import fnmatch
import hashlib
import json
import re
from typing import Any, Iterable

from app.services.design_query import index as design_index

#: Longest ``pin_name`` filter accepted.
MAX_PATTERN = 100
_NO_CONNECT = "NO_CONNECT"


class InvalidFilter(ValueError):
    """A filter that cannot be applied (the route answers 400)."""


def normalise_type(value: str) -> str:
    """A pin type spelled the index's way: upper case, ``_`` between words."""

    return re.sub(r"[\s\-]+", "_", str(value or "").strip()).upper()


def pin_types(value: str | Iterable[str] | None) -> set[str]:
    """The types a ``pin_type`` filter names: one, or several separated by commas."""

    if value is None:
        return set()
    parts = value.split(",") if isinstance(value, str) else [part for item in value for part in str(item).split(",")]
    return {normalise_type(part) for part in parts if part.strip()}


def cursor_scope(
    design_key: str | None,
    *,
    reference: str | None = None,
    pin_name: str | None = None,
    pin_type: str | None = None,
    net: str | None = None,
    sheet: str | None = None,
    floating_only: bool = False,
) -> str:
    """What a ``list_pins`` cursor is bound to: the design and the filters, so it cannot page another listing."""

    listing = [design_key, reference, pin_name, sorted(pin_types(pin_type)), net, sheet, bool(floating_only)]
    return "pins:" + hashlib.sha256(json.dumps(listing).encode("utf-8")).hexdigest()[:24]


def _name_matcher(pattern: str | None):
    """A predicate for ``pin_name``: ``|``-separated texts, any of which the name holds, without case.

    ``*`` and ``?`` are wildcards, and ``^`` / ``$`` tie a text to the name's start / end.
    It is not a regular expression: a caller's own one can backtrack for minutes on a
    single pin name, and ``re`` holds the interpreter lock while it does.
    """

    text = (pattern or "").strip()
    if not text:
        return None
    if len(text) > MAX_PATTERN:
        raise InvalidFilter(f"pin_name is longer than {MAX_PATTERN} characters")
    globs = []
    for part in text.casefold().split("|"):
        body = part.strip()
        head, tail = body.startswith("^"), body.endswith("$")
        body = body.removeprefix("^").removesuffix("$").replace(".*", "*").replace("[", "[[]")
        if body:
            globs.append(f"{'' if head else '*'}{body}{'' if tail else '*'}")
    return lambda name: any(fnmatch.fnmatchcase(name.casefold(), glob) for glob in globs)


def _net_name(terminal: dict[str, Any]) -> str | None:
    return terminal.get("netName") or terminal.get("schematicNetName") or None


def _sheets(index: dict[str, Any]) -> tuple[dict[str, str | None], dict[str, str | None]]:
    """Each part's sheet instance path, by ``componentUid`` and by (first) reference."""

    by_uid: dict[str, str | None] = {}
    by_ref: dict[str, str | None] = {}
    for component in index.get("components") or []:
        refs = component.get("schematicRefs") or []
        sheet = (refs[0] or {}).get("sheetInstancePath") if refs else None
        if component.get("componentUid"):
            by_uid[str(component["componentUid"])] = sheet
        by_ref.setdefault(str(component.get("reference") or "").casefold(), sheet)
    return by_uid, by_ref


def _occupancy(terminals: list[dict[str, Any]]) -> dict[str, int]:
    """How many distinct pins sit on each net, keyed by net uid, else by net name."""

    seen: dict[str, set[tuple[str, str]]] = {}
    for terminal in terminals:
        key = str(terminal.get("netUid") or _net_name(terminal) or "")
        if key:
            owner = str(terminal.get("componentUid") or terminal.get("reference") or "")
            seen.setdefault(key, set()).add((owner, str(terminal.get("pin") or "")))
    return {key: len(pins) for key, pins in seen.items()}


def find(
    index: dict[str, Any],
    *,
    reference: str | None = None,
    pin_name: str | None = None,
    pin_type: str | Iterable[str] | None = None,
    net: str | None = None,
    sheet: str | None = None,
    floating_only: bool = False,
) -> list[dict[str, Any]]:
    """Every pin matching all the filters given: ``{reference, id, pin, pinName, pinType, net, sheet, floating}``.

    ``reference`` is an exact designator or a ``*``/``?`` pattern (``U*``), without
    case. ``net`` is one net's name (``a/b`` or ``a{slash}b``). ``sheet`` is a
    substring of the part's sheet path. ``id`` is the part's component uid, set only
    when its reference is shared by several parts.
    """

    terminals: list[dict[str, Any]] = index.get("terminals") or []
    name_matches = _name_matcher(pin_name)
    types = pin_types(pin_type)
    wanted_ref = (reference or "").strip().casefold() or None
    wanted_sheet = (sheet or "").strip().casefold() or None

    allowed: set[int] | None = None
    if net is not None and net.strip():
        record = design_index.net_record(index, net.strip())
        allowed = (
            {id(t) for t in design_index.terminals_of_net(design_index.indexed(index), record, by_component=True)}
            if record is not None
            else set()
        )

    occupancy = _occupancy(terminals)
    by_uid, by_ref = _sheets(index)
    counts: dict[str, int] = {}
    for component in index.get("components") or []:
        key = str(component.get("reference") or "").casefold()
        counts[key] = counts.get(key, 0) + 1

    rows: list[dict[str, Any]] = []
    for terminal in terminals:
        ref = str(terminal.get("reference") or "")
        folded = ref.casefold()
        if wanted_ref is not None and not fnmatch.fnmatchcase(folded, wanted_ref):
            continue
        kind = normalise_type(str(terminal.get("pinType") or ""))
        if types and kind not in types:
            continue
        pin_label = str(terminal.get("pinName") or "")
        if name_matches is not None and not name_matches(pin_label or str(terminal.get("pin") or "")):
            continue
        if allowed is not None and id(terminal) not in allowed:
            continue
        uid = terminal.get("componentUid")
        where = by_uid.get(str(uid)) if uid and str(uid) in by_uid else by_ref.get(folded)
        if wanted_sheet is not None and wanted_sheet not in str(where or "").casefold():
            continue
        name = _net_name(terminal)
        key = str(terminal.get("netUid") or name or "")
        floating = not key or occupancy.get(key, 0) <= 1
        if floating_only and (not floating or (kind == _NO_CONNECT and _NO_CONNECT not in types)):
            continue
        rows.append(
            {
                "reference": ref,
                "id": str(uid) if uid and counts.get(folded, 0) > 1 else None,
                "pin": str(terminal.get("pin") or ""),
                "pinName": pin_label,
                "pinType": terminal.get("pinType") or None,
                "net": name,
                "sheet": where,
                "floating": floating,
            }
        )
    rows.sort(key=lambda row: (design_index.natural_key(row["reference"]), design_index.natural_key(row["pin"]), row["id"] or ""))
    return rows
