"""Facts entered by key: what a script or an agent states, written where the contract holds it.

A key is the fact's provenance key (``rails/3v3/limits/ripple_pct``,
``part_facts/main:U5/max_junction_c``), an element whose fields the value
gives (``converters/u3-3v3``), or an entry of a list by its id
(``library/c1u-0402``, ``thermal_environment/mounts/plate``). Each field gets
the source it was entered with. Capacitor and regulator models take their
numbers flat; ``fact_guide`` says what every key takes.
"""

from __future__ import annotations

import copy
from typing import Annotated, Any, Iterable, Mapping, Optional

from pydantic import Field

from app.sim_studio import rail_links, setup_warnings, stated_facts
from app.sim_studio.board_facts import BoardFacts, split_ref
from app.sim_studio.json_patch import apply_patch
from app.sim_studio.model_base import Strict
from app.sim_studio.models import FactSource
from app.sim_studio.readiness import SetupReadiness
from app.sim_studio.readiness_facts import MissingFact
from app.sim_studio.setup_warnings import SetupWarning
from app.sim_studio.tree_validation import escape

_RLC = ("capacitance_f", "esr_ohm", "esl_h", "dissipation_factor", "dielectric")
_SERIES = ("resistance_ohm", "inductance_h")
_VRM = ("r0_ohm", "l_out_h", "r_flat_ohm", "l_skew_h")
#: Lists a key enters by an entry's id, and where the entry keeps that id.
_BY_ID = {"rails": "id", "sources": "id", "loads": "id", "converters": "id", "library": "id", "targets": "id", "stimuli": "id", "ports": "id",
          "analyses": "id", "mounts": "id", "attachments": "component", "phases": "id"}
#: Lists a key may start.
_OPEN = {"library", "targets", "stimuli", "ports", "mounts", "attachments", "phases"}
#: Elements whose fields are facts of their own.
_ELEMENTS = {"rails": 2, "loads": 2, "converters": 2, "part_facts": 2, "limits": 1}
#: What says where it came from.
_STATED = {"rails", "sources", "loads", "converters", "part_facts", "limits", "library", "thermal_environment", "components", "confirmed"}


class FactEntry(Strict):
    #: ``loads/u7/step``; several of one kind take the same value as ``loads/u7,u8/step``. A part needs no board: ``part_facts/U7``.
    key: Annotated[str, Field(min_length=1, max_length=20_000)]
    #: The value in the contract's form and units; ``null`` removes the fact.
    value: Any = None
    #: Take what readiness proposes for this key instead of a value.
    accept: bool = False
    source: FactSource = "user"
    note: Optional[Annotated[str, Field(max_length=500)]] = None


class FactError(ValueError):
    """An entry that cannot be written, with what it needs."""


def apply(document: Mapping[str, Any], entries: Iterable[FactEntry], readiness: SetupReadiness, board: BoardFacts) -> tuple[dict[str, Any], list[str]]:
    """``document`` with every entry written, and the keys set.

    Proposals first: their patches count positions in the document readiness read.
    """

    missing = {fact.key: fact for fact in readiness.missing}
    out: dict[str, Any] = copy.deepcopy(dict(document))
    listed = [each for entry in entries for each in _spread(entry, board)]
    patches = [(entry, fact) for entry in listed if (fact := _by_patch(entry, missing))]
    if patches:
        out = _accepted(out, patches, readiness)
    done = [entry.key for entry, _ in patches]
    for entry in listed:
        if entry.key in done:
            continue
        try:
            done += _enter(out, entry, _asked(entry, missing), board, readiness.warnings)
        except FactError as exc:
            raise FactError(f"{entry.key}: {exc}") from None
    return out, done


def _spread(entry: FactEntry, board: BoardFacts) -> list[FactEntry]:
    """An entry per id its key names, each with its key in full."""

    tokens = entry.key.split("/")
    if tokens[0] == "confirmed":
        return [entry]
    if tokens[:2] == ["thermal_environment", "both"]:
        return [entry.model_copy(update={"key": "/".join((tokens[0], face, *tokens[2:]))}) for face in ("top", "bottom")]
    place = 2 if tokens[:2] == ["thermal_environment", "attachments"] else 1
    if len(tokens) <= place:
        return [entry]
    of_parts = tokens[place - 1] in ("components", "part_facts", "attachments")
    idents = [ident.strip() for ident in tokens[place].split(",") if ident.strip()]
    try:
        named = [_known(ident, board) if of_parts else ident for ident in idents]
    except FactError as exc:
        raise FactError(f"{entry.key[:200]}: {exc}") from None
    return [entry.model_copy(update={"key": "/".join((*tokens[:place], ident, *tokens[place + 1:]))}) for ident in dict.fromkeys(named)]


# ------------------------------------------------------------------ proposals


def _by_patch(entry: FactEntry, missing: Mapping[str, MissingFact]) -> MissingFact | None:
    """The missing fact whose own patch enters this: an accepted proposal, or the voltage of a supply that is no rail yet."""

    fact = missing.get(entry.key)
    if entry.accept:
        if fact is None:
            raise FactError(f"{entry.key}: readiness proposes nothing here.")
        if fact.fields:
            raise FactError(f"{entry.key}: there is no proposal to accept; it needs {_takes(fact)}.")
        return fact
    if fact and fact.path == "/rails/-":
        if not isinstance(entry.value, (int, float)):
            raise FactError(f"{entry.key}: give its voltage as a number.")
        return fact
    return None


def _asked(entry: FactEntry, missing: Mapping[str, MissingFact]) -> MissingFact | None:
    """The missing fact an entry answers, if any: its own, or the first of the fields its object gives."""

    fields = entry.value if isinstance(entry.value, dict) else ()
    return next((missing[key] for key in (entry.key, *(f"{entry.key}/{name}" for name in fields)) if key in missing), None)


def _accepted(document: dict[str, Any], patches: list[tuple[FactEntry, MissingFact]], readiness: SetupReadiness) -> dict[str, Any]:
    operations: list[dict[str, Any]] = []
    for entry, fact in patches:
        for item in fact.patch:
            value = copy.deepcopy(item.value)
            if item.path == "/rails/-" and value.get("voltage_v") is None:
                value["voltage_v"] = entry.value
            if item.path.startswith("/provenance/") and value.get("source") is None:
                value = _said(entry)
            operations.append({"op": item.op, "path": item.path, "value": value})
    parents = [item.model_dump() for item in readiness.prepare if any(made["path"].startswith(item.path + "/") for made in operations)]
    return apply_patch(document, parents + operations)


def _takes(fact: MissingFact) -> str:
    return ", ".join(item.name for item in fact.fields if item.name != "source")


def _said(entry: FactEntry) -> dict[str, Any]:
    return {"source": entry.source, **({"note": entry.note} if entry.note else {})}


# --------------------------------------------------------------------- values


def _enter(
    document: dict[str, Any],
    entry: FactEntry,
    fact: MissingFact | None,
    board: BoardFacts,
    warnings: Iterable[SetupWarning] = (),
) -> list[str]:
    collection, *rest = entry.key.split("/")
    if collection == "confirmed":
        raw = "/".join(rest)
        base, sep, given_digest = raw.partition("@")
        if not base.strip():
            raise FactError("name the warning to confirm, as confirmed/<warning-key>.")
        base_key = f"confirmed/{base}"
        if entry.value is None:
            _clear_confirmed(document, base_key, entry.key)
            return [entry.key]
        code = base.split("/", 1)[0]
        active = next((item for item in warnings if item.key == base), None)
        if code in setup_warnings.NON_CONFIRMABLE_CODES or (active is not None and not active.confirmable):
            raise FactError("this warning cannot be confirmed; fix the board or setup instead.")
        if not (entry.note or "").strip():
            raise FactError("confirming a warning requires a note explaining why it is right.")
        if active is not None and active.confirm_key:
            if sep and entry.key != active.confirm_key:
                raise FactError("this warning's values have changed; check readiness and confirm the current key.")
            target_key = active.confirm_key
        elif sep and given_digest:
            target_key = entry.key
        else:
            existing = [
                name for name in (document.get("provenance") or {})
                if name.startswith(f"{base_key}@")
            ]
            if not existing:
                raise FactError("no active warning matches this key.")
            target_key = existing[-1]
        _clear_confirmed(document, base_key, target_key)
        _record(document, target_key, _said(entry))
        return [target_key]
    if collection in ("sources", "loads") and fact is not None and fact.path.endswith("/-"):
        raise FactError("add the element itself with an edit of the tree; its facts follow.")
    keys = [entry.key]
    if collection in ("part_facts", "components"):
        if not rest:
            raise FactError(f"name the part, as {collection}/main:U5.")
        # Readiness asks once for all parts of one value and footprint.
        keys = ["/".join((collection, ref, *rest[1:])) for ref in dict.fromkeys([rest[0], *(fact.refs if fact else [])])]
    written: list[str] = []
    for key in keys:
        if collection == "components":
            _model(document, key, entry, board)
            written.append(key)
            continue
        for name, value in _fields(key, _shaped(key, entry.value)):
            steady = name.endswith(("/step", "/input_step")) and isinstance(value, dict) and value.get("amplitude_a") == 0
            # A step of 0 is no step, and that someone said so.
            _put(document, name, None if steady else value)
            _record(document, name, None if value is None else _said(entry))
            written.append(name)
    return written


def _known(ref: str, board: BoardFacts) -> str:
    part = ref.removeprefix(f"{board.board_id}:")
    if part not in board.components:
        raise FactError(f"{ref} is not a part on the board.")
    return f"{board.board_id}:{part}"


def _fields(key: str, value: Any) -> list[tuple[str, Any]]:
    """The facts a value holds: itself, or each field of an element."""

    collection, *rest = key.split("/")
    if len(rest) + 1 != _ELEMENTS.get(collection):
        # A rail's limits are facts of their own too.
        if not (collection == "rails" and rest[1:] == ["limits"]):
            return [(key, value)]
    if value is None and collection == "part_facts":
        return [(key, None)]
    if not isinstance(value, dict) or not value:
        raise FactError("give its fields as an object, or name one field in the key.")
    out = []
    for name, item in value.items():
        out += _fields(f"{key}/{name}", item) if collection == "rails" and name == "limits" else [(f"{key}/{name}", _shaped(f"{key}/{name}", item))]
    return out


def _shaped(key: str, value: Any) -> Any:
    """A value in the contract's form, from the shorter forms an entry may use."""

    collection, *rest = key.split("/")
    if not isinstance(value, dict):
        return value
    if collection == "part_facts" and rest[1:] == ["thermal"] and "kind" not in value:
        return {"kind": "pad-resolved" if "groups" in value else "two-resistor", **value}
    if collection == "library" and len(rest) == 1 and "model" not in value:
        own = {name: item for name, item in value.items() if name not in (*_RLC, "dc_bias", "temperature")}
        return {**own, "id": rest[0], "model": _snapshot("capacitor", value)}
    if key == "thermal_environment" and "both" in value:
        faces = {name: copy.deepcopy(value["both"]) for name in ("top", "bottom")}
        return {**faces, **{name: item for name, item in value.items() if name != "both"}}
    return value


def _snapshot(kind: str, value: Mapping[str, Any], before: Mapping[str, Any] | None = None) -> dict[str, Any]:
    """A part's model from its numbers; what ``before`` says and ``value`` does not is kept."""

    kept = dict(before or {})
    if any(name in value for name in _VRM):
        phase = {"percent": 100.0, **{name: value.get(name) for name in _VRM}}
        if left := [name for name in _VRM if phase[name] is None]:
            raise FactError(f"an output impedance also needs {', '.join(left)}.")
        return {**kept, "kind": "regulator", "ac": {"kind": "vrm", "phases": [phase]}}
    ac = kept.get("ac") if (kept.get("ac") or {}).get("kind") == "rlc" else None
    if any(name in value for name in _RLC):
        ac = {**(ac or {}), "kind": "rlc", **{name: value[name] for name in _RLC if name in value}}
        if left := [name for name in _RLC[:3] if ac.get(name) is None]:
            raise FactError(f"a capacitor's model also needs {', '.join(left)}.")
    derating = {**(kept.get("derating") or {}), **{name: value[name] for name in ("dc_bias", "temperature") if name in value}}
    return {**kept, "kind": kept.get("kind", kind), **({"ac": ac} if ac else {}), **({"derating": derating} if derating else {})}


def _series(part: str, text: str, value: Mapping[str, Any], before: Mapping[str, Any] | None) -> dict[str, Any]:
    """The model of a part that joins two rails."""

    if other := sorted(set(value) - set(_SERIES)):
        raise FactError(f"a part that joins two rails takes no {', '.join(other)}.")
    ac = (before or {}).get("ac") or {}
    own = ac if ac.get("kind") == "series" else {"resistance_ohm": stated_facts.resistance_ohm(text), "inductance_h": rail_links.body_h(part, text)}
    given = {name: value.get(name, own.get(name)) for name in _SERIES}
    if left := [name for name in _SERIES if given[name] is None]:
        raise FactError(f"a part that joins two rails also needs {', '.join(left)}.")
    return rail_links.model(part, text, **given)


def _model(document: dict[str, Any], key: str, entry: FactEntry, board: BoardFacts) -> None:
    """A part's model, its derating alone (``.../derating``), or neither (``null``)."""

    _, ref, *rest = key.split("/")
    if rest not in (["model"], ["model", "derating"]):
        raise FactError("the key is components/<part>/model, or its derating.")
    components = document["components"]
    value = entry.value
    if value is None:
        components.pop(ref, None)
        _record(document, f"components/{ref}/model", None)
        return
    if len(rest) == 2:
        value = {"dc_bias": value} if isinstance(value, list) else value
    if not isinstance(value, dict):
        raise FactError("give the model's numbers as an object.")
    before = (components.get(ref) or {}).get("model")
    if "kind" in value:
        model = value
    else:
        if unknown := sorted(set(value) - {*_RLC, *_SERIES, *_VRM, "dc_bias", "temperature"}):
            raise FactError(f"a model takes no {', '.join(unknown)}.")
        part = split_ref(ref)[1]
        text = board.parts.get(part, {}).get("value", "")
        stated = stated_facts.capacitance_f(text)
        given = {**value}
        if {"esr_ohm", "esl_h"} & set(value) and "capacitance_f" not in value and not (before or {}).get("ac") and stated:
            given["capacitance_f"] = stated
        model = _series(part, text, value, before) if set(value) & set(_SERIES) else _snapshot("capacitor", given, before)
    source = "assumed" if entry.source == "assumed" else "override"
    if len(rest) == 2 and ref in components:
        source = components[ref]["source"]
    components[ref] = {"source": source, "model": model}
    _record(document, "/".join(("components", ref, *rest)), _said(entry))


# ------------------------------------------------------------ where it is held


def _put(document: dict[str, Any], key: str, value: Any) -> None:
    """Write ``value`` at ``key``, or take away what is there; an object that is not there yet is made."""

    tokens = key.split("/")
    node: Any = document
    for position, token in enumerate(tokens):
        last = position == len(tokens) - 1
        if isinstance(node, list):
            named = _BY_ID.get(tokens[position - 1], "id")
            index = next((i for i, item in enumerate(node) if item.get(named) == token), None)
            if last and value is None:
                if index is not None:
                    del node[index]
                return
            if last and isinstance(value, dict) and (index is not None or tokens[position - 1] in _OPEN):
                entry = {**value, named: token}
                if index is None:
                    node.append(entry)
                else:
                    node[index] = entry
                return
            if last or index is None:
                raise FactError(f"the setup has no {tokens[position - 1]} {token!r}; it has {', '.join(sorted(str(item.get(named)) for item in node)[:8]) or 'none'}.")
            node = node[index]
        elif not isinstance(node, dict):
            raise FactError(f"{tokens[position - 1]} holds one value, not fields.")
        elif last:
            if value is None:
                node.pop(token, None)
            else:
                node[token] = value
        else:
            if node.get(token) is None:
                if value is None:
                    return
                node[token] = [] if token in _OPEN else {}
            node = node[token]


def _clear_confirmed(document: dict[str, Any], base_key: str, exact_key: str) -> None:
    provenance = document.get("provenance")
    if not provenance:
        return
    document["provenance"] = {
        name: item for name, item in provenance.items()
        if name != exact_key and name != base_key and not name.startswith(f"{base_key}@")
    }


def _record(document: dict[str, Any], key: str, said: dict[str, Any] | None) -> None:
    if key.split("/")[0] not in _STATED:
        return
    kept = {name: item for name, item in (document.get("provenance") or {}).items() if name != key and not name.startswith(key + "/")}
    document["provenance"] = {**kept, key: said} if said else kept


def patch_between(before: Any, after: Any, path: str = "") -> list[dict[str, Any]]:
    """The JSON Patch from one document to another; a list that differs is replaced as a whole."""

    if before == after:
        return []
    if not isinstance(before, dict) or not isinstance(after, dict):
        return [{"op": "replace", "path": path, "value": after}]
    operations: list[dict[str, Any]] = []
    for key in dict.fromkeys((*before, *after)):
        at = f"{path}/{escape(key)}"
        if key not in after:
            operations.append({"op": "remove", "path": at})
        elif key not in before:
            operations.append({"op": "add", "path": at, "value": after[key]})
        else:
            operations += patch_between(before[key], after[key], at)
    return operations


def forget_replaced_models(before: Mapping[str, Any], after: dict[str, Any]) -> dict[str, Any]:
    """``after`` without the source of a part's model that something else has replaced since."""

    said = after.get("provenance") or {}
    old = before.get("provenance") or {}

    def stale(key: str) -> bool:
        if not key.startswith("components/") or old.get(key) != said[key]:
            return False
        ref = key.split("/")[1]
        then, now = (((document.get("components") or {}).get(ref) or {}) for document in (before, after))
        if key.endswith("/derating"):
            return (then.get("model") or {}).get("derating") != (now.get("model") or {}).get("derating")
        return _without_derating(then) != _without_derating(now)

    gone = {key for key in said if stale(key)}
    return {**after, "provenance": {key: item for key, item in said.items() if key not in gone}} if gone else after


def _without_derating(item: Mapping[str, Any]) -> dict[str, Any]:
    return {**item, "model": {key: value for key, value in (item.get("model") or {}).items() if key != "derating"}}


