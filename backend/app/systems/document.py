"""The ``prism.system.v4`` document and the ops that edit it (design note §4.2, §4.3).

The document stores only authored decisions: occurrences and their pinned
sources, connections, sub-ports, exports, dismissed suggestions, accepted
findings and the sheet layout. Everything else is derived on read.

:func:`apply_ops` applies a batch to a copy of a document, all or nothing. A
refused op raises :class:`OpRefused` naming its index and a reason code, so a
client can repair its plan (§14.2 rule 6). Refusals cover only what cannot be
stored: unknown or reused ids, ends that name nothing, a kind phase 1 cannot
create. What the derivation can judge (a connector used twice, a sub-port pin
the board no longer has, two exports with one name) is left to its findings.

Ids are chosen by the client (D26), lowercase, unique in the system and never
reused: every removed id goes to ``retiredIds``.
"""

from __future__ import annotations

import copy
import json
import re
from typing import Any, Callable

SCHEMA = "prism.system.v4"
VERSION = 1

OCCURRENCE_KINDS = ("board", "device", "package")
CONNECTION_KINDS = ("b2b", "harness")
#: Kinds this phase can create (D32); ``harness`` arrives in phase 2.
CREATABLE_KINDS = ("b2b",)

ID = re.compile(r"^[a-z][a-z0-9-]{0,47}$")
_COMMIT = re.compile(r"^[0-9a-f]{7,64}$")
_KEY = re.compile(r"^[a-z]+(?:[.-][a-z0-9]+)*:\S{1,400}$")
MAX_NAME = 120
MAX_NOTE = 2000
#: A stored document larger than this is refused, bytes of compact JSON.
MAX_DOCUMENT_BYTES = 2 * 1024 * 1024

#: Ops whose derivation lands in a later work package (P1-14, P1-15).
LATER_OPS = {
    "accept-suggestions": "P1-14",
    "accept-subport-suggestion": "P1-15",
}


class OpRefused(ValueError):
    """Op ``index`` of the batch cannot be applied, for ``reason``."""

    def __init__(self, index: int, op: str, reason: str, detail: str) -> None:
        super().__init__(f"{op}: {detail}")
        self.index, self.op, self.reason, self.detail = index, op, reason, detail

    def as_dict(self) -> dict[str, Any]:
        return {"index": self.index, "op": self.op, "reason": self.reason, "detail": self.detail}


class _Refusal(Exception):
    def __init__(self, reason: str, detail: str) -> None:
        super().__init__(detail)
        self.reason, self.detail = reason, detail


def empty() -> dict[str, Any]:
    return {
        "schema": SCHEMA, "version": VERSION, "occurrences": [], "connections": [], "subports": [],
        "exports": [], "dismissedSubportSuggestions": [], "dismissedSuggestions": [], "acceptedFindings": [],
        "layout": {}, "retiredIds": [],
    }


# ---------------------------------------------------------------- field checks


def _text(value: Any, field: str, *, limit: int = MAX_NAME) -> str:
    if not isinstance(value, str) or not value.strip():
        raise _Refusal("invalid", f"{field} must be non-empty text")
    text = value.strip()
    if len(text) > limit:
        raise _Refusal("invalid", f"{field} is longer than {limit} characters")
    return text


def _flag(value: Any, field: str) -> bool:
    if not isinstance(value, bool):
        raise _Refusal("invalid", f"{field} must be true or false")
    return value


def _key(value: Any, field: str) -> str:
    if not isinstance(value, str) or not _KEY.match(value):
        raise _Refusal("invalid", f"{field} must be a finding or suggestion key such as sug:a/J1~b/J2")
    return value


def _source(kind: str, value: Any) -> dict[str, Any]:
    if not isinstance(value, dict):
        raise _Refusal("invalid", "source must be an object")
    if kind == "board":
        commit = value.get("commit")
        if not isinstance(commit, str) or not _COMMIT.match(commit):
            raise _Refusal("invalid", "a board source pins a commit (D19): 7-64 lowercase hex characters")
        return {"projectId": _text(value.get("projectId"), "source.projectId"), "commit": commit,
                "follow": _flag(value.get("follow", False), "source.follow")}
    if kind == "device":
        return {"componentId": _text(value.get("componentId"), "source.componentId"),
                "revisionId": _text(value.get("revisionId"), "source.revisionId")}
    release = value.get("release")
    if isinstance(release, bool) or not isinstance(release, int) or release < 1:
        raise _Refusal("invalid", "a package source pins a release number (D19)")
    return {"systemId": _text(value.get("systemId"), "source.systemId"), "release": release}


class _Batch:
    """One batch's working copy and its id bookkeeping."""

    def __init__(self, document: dict[str, Any], *, actor: str, now: str) -> None:
        self.doc = copy.deepcopy(document)
        self.actor, self.now = actor, now

    # ids -------------------------------------------------------------------

    def _live_ids(self) -> set[str]:
        return {item["id"] for group in ("occurrences", "connections", "subports", "exports")
                for item in self.doc[group]}

    def new_id(self, value: Any) -> str:
        if not isinstance(value, str) or not ID.match(value):
            raise _Refusal("invalid-id", "ids are lowercase letters, digits and '-', starting with a letter")
        if value in self._live_ids():
            raise _Refusal("id-taken", f"{value} is already used in this system")
        if value in self.doc["retiredIds"]:
            raise _Refusal("id-retired", f"{value} was used before; ids are never reused")
        return value

    def retire(self, item_id: str) -> None:
        self.doc["retiredIds"].append(item_id)
        self.doc["layout"].pop(item_id, None)

    def find(self, group: str, item_id: Any, label: str) -> dict[str, Any]:
        for item in self.doc[group]:
            if item["id"] == item_id:
                return item
        raise _Refusal("not-found", f"no {label} {item_id}")

    def drop(self, group: str, item_id: str) -> None:
        self.doc[group] = [item for item in self.doc[group] if item["id"] != item_id]
        self.retire(item_id)

    # ends ------------------------------------------------------------------

    def end(self, value: Any, field: str, *, whole: bool = False) -> dict[str, Any]:
        """``{occ, conn, subport?}`` naming an occurrence and, when given, one of its sub-ports."""
        if not isinstance(value, dict):
            raise _Refusal("invalid", f"{field} must be an object {{occ, conn}}")
        occ = self.find("occurrences", value.get("occ"), "occurrence")["id"]
        result = {"occ": occ, "conn": _text(value.get("conn"), f"{field}.conn")}
        if value.get("subport") is not None:
            if whole:
                raise _Refusal("subport-not-allowed", "a B2B connection joins whole connectors (D32)")
            subport = self.find("subports", value["subport"], "sub-port")
            if (subport["occ"], subport["conn"]) != (occ, result["conn"]):
                raise _Refusal("subport-mismatch", f"sub-port {subport['id']} is on {subport['occ']}/{subport['conn']}")
            result["subport"] = subport["id"]
        return result

    def users(self, *, occ: str | None = None, subport: str | None = None) -> list[str]:
        """Connections and exports that use the occurrence or sub-port."""
        found = []
        for connection in self.doc["connections"]:
            ends = (connection["a"], connection["b"])
            if any(e["occ"] == occ or (subport and e.get("subport") == subport) for e in ends):
                found.append(connection["id"])
        for export in self.doc["exports"]:
            if export["end"]["occ"] == occ or (subport and export["end"].get("subport") == subport):
                found.append(export["id"])
        return found


# ---------------------------------------------------------------- ops


def _add_occurrence(b: _Batch, op: dict) -> None:
    kind = op.get("kind")
    if kind not in OCCURRENCE_KINDS:
        raise _Refusal("invalid", f"kind must be one of {', '.join(OCCURRENCE_KINDS)}")
    b.doc["occurrences"].append({"id": b.new_id(op.get("id")), "name": _text(op.get("name"), "name"),
                                 "kind": kind, "source": _source(kind, op.get("source"))})


def _remove_occurrence(b: _Batch, op: dict) -> None:
    occurrence = b.find("occurrences", op.get("id"), "occurrence")
    used = b.users(occ=occurrence["id"])
    if used:
        raise _Refusal("in-use", f"in use by {', '.join(used)}")
    for subport in [s for s in b.doc["subports"] if s["occ"] == occurrence["id"]]:
        b.drop("subports", subport["id"])
    b.drop("occurrences", occurrence["id"])


def _rename_occurrence(b: _Batch, op: dict) -> None:
    b.find("occurrences", op.get("id"), "occurrence")["name"] = _text(op.get("name"), "name")


def _set_follow(b: _Batch, op: dict) -> None:
    occurrence = b.find("occurrences", op.get("id"), "occurrence")
    if occurrence["kind"] != "board":
        raise _Refusal("not-a-board", "only a board follows a branch")
    occurrence["source"]["follow"] = _flag(op.get("follow"), "follow")


def _accept_change(b: _Batch, op: dict) -> None:
    """Move the occurrence's pin to the reviewed source (§7): a commit, a catalog revision or a release."""
    occurrence = b.find("occurrences", op.get("id"), "occurrence")
    to = op.get("to")
    if occurrence["kind"] == "board":
        if not isinstance(to, str) or not _COMMIT.match(to):
            raise _Refusal("invalid", "to must be a commit: 7-64 lowercase hex characters")
        occurrence["source"]["commit"] = to
    elif occurrence["kind"] == "device":
        occurrence["source"]["revisionId"] = _text(to, "to")
    else:
        if isinstance(to, bool) or not isinstance(to, int) or to < 1:
            raise _Refusal("invalid", "to must be a release number")
        occurrence["source"]["release"] = to


def _connect(b: _Batch, op: dict) -> None:
    kind = op.get("kind")
    if kind not in CONNECTION_KINDS:
        raise _Refusal("invalid", f"kind must be one of {', '.join(CONNECTION_KINDS)}")
    if kind not in CREATABLE_KINDS:
        raise _Refusal("kind-not-available", f"{kind} connections arrive in phase 2")
    connection_id = b.new_id(op.get("id"))
    a, z = b.end(op.get("a"), "a", whole=kind == "b2b"), b.end(op.get("b"), "b", whole=kind == "b2b")
    if (a["occ"], a["conn"]) == (z["occ"], z["conn"]):
        raise _Refusal("same-connector", "a connection joins two different connectors")
    pair = {(a["occ"], a["conn"]), (z["occ"], z["conn"])}
    for existing in b.doc["connections"]:
        if {(e["occ"], e["conn"]) for e in (existing["a"], existing["b"])} == pair and not (
                a.get("subport") or z.get("subport")):
            raise _Refusal("duplicate", f"{existing['id']} already joins these connectors")
    b.doc["connections"].append({"id": connection_id, "kind": kind, "a": a, "b": z})


def _disconnect(b: _Batch, op: dict) -> None:
    b.drop("connections", b.find("connections", op.get("id"), "connection")["id"])


def _pins(value: Any) -> list[str]:
    if not isinstance(value, list) or not value or not all(isinstance(p, str) and p.strip() for p in value):
        raise _Refusal("invalid", "pins must be a non-empty list of pin numbers")
    pins = [p.strip() for p in value]
    if len(set(pins)) != len(pins):
        raise _Refusal("invalid", "a pin is listed twice")
    return pins


def _add_subport(b: _Batch, op: dict) -> None:
    subport_id = b.new_id(op.get("id"))
    occ = b.find("occurrences", op.get("occ"), "occurrence")["id"]
    b.doc["subports"].append({"id": subport_id, "occ": occ, "conn": _text(op.get("conn"), "conn"),
                              "name": _text(op.get("name"), "name"), "pins": _pins(op.get("pins"))})


def _rename_subport(b: _Batch, op: dict) -> None:
    b.find("subports", op.get("id"), "sub-port")["name"] = _text(op.get("name"), "name")


def _set_subport_pins(b: _Batch, op: dict) -> None:
    b.find("subports", op.get("id"), "sub-port")["pins"] = _pins(op.get("pins"))


def _delete_subport(b: _Batch, op: dict) -> None:
    subport = b.find("subports", op.get("id"), "sub-port")
    used = b.users(subport=subport["id"])
    if used:
        raise _Refusal("in-use", f"in use by {', '.join(used)}")
    b.drop("subports", subport["id"])


def _export(b: _Batch, op: dict) -> None:
    export_id = b.new_id(op.get("id"))
    b.doc["exports"].append({"id": export_id, "name": _text(op.get("name"), "name"), "end": b.end(op.get("end"), "end")})


def _rename_export(b: _Batch, op: dict) -> None:
    b.find("exports", op.get("id"), "export")["name"] = _text(op.get("name"), "name")


def _unexport(b: _Batch, op: dict) -> None:
    b.drop("exports", b.find("exports", op.get("id"), "export")["id"])


def _dismiss(field: str) -> Callable[[_Batch, dict], None]:
    def apply(b: _Batch, op: dict) -> None:
        key = _key(op.get("key"), "key")
        if key not in b.doc[field]:
            b.doc[field].append(key)
    return apply


def _restore_suggestion(b: _Batch, op: dict) -> None:
    key = _key(op.get("key"), "key")
    b.doc["dismissedSuggestions"] = [k for k in b.doc["dismissedSuggestions"] if k != key]


def _accept_finding(b: _Batch, op: dict) -> None:
    key = _key(op.get("key"), "key")
    note = _text(op.get("note"), "note", limit=MAX_NOTE)  # D27: accepting needs a note
    b.doc["acceptedFindings"] = [f for f in b.doc["acceptedFindings"] if f["key"] != key]
    b.doc["acceptedFindings"].append({"key": key, "note": note, "by": b.actor, "at": b.now})


def _unaccept_finding(b: _Batch, op: dict) -> None:
    key = _key(op.get("key"), "key")
    b.doc["acceptedFindings"] = [f for f in b.doc["acceptedFindings"] if f["key"] != key]


def _set_layout(b: _Batch, op: dict) -> None:
    """``items``: id → layout object, or null to drop it. Layout is the sheet, not design data."""
    items = op.get("items")
    if not isinstance(items, dict) or not items:
        raise _Refusal("invalid", "items must map ids to layout objects or null")
    live = b._live_ids()
    for item_id, value in items.items():
        if item_id not in live:
            raise _Refusal("not-found", f"no item {item_id}")
        if value is None:
            b.doc["layout"].pop(item_id, None)
        elif isinstance(value, dict):
            b.doc["layout"][item_id] = value
        else:
            raise _Refusal("invalid", f"layout of {item_id} must be an object or null")


OPS: dict[str, Callable[[_Batch, dict], None]] = {
    "add-occurrence": _add_occurrence,
    "remove-occurrence": _remove_occurrence,
    "rename-occurrence": _rename_occurrence,
    "set-follow": _set_follow,
    "accept-change": _accept_change,
    "connect": _connect,
    "disconnect": _disconnect,
    "add-subport": _add_subport,
    "rename-subport": _rename_subport,
    "set-subport-pins": _set_subport_pins,
    "delete-subport": _delete_subport,
    "dismiss-subport-suggestion": _dismiss("dismissedSubportSuggestions"),
    "export": _export,
    "rename-export": _rename_export,
    "unexport": _unexport,
    "dismiss-suggestion": _dismiss("dismissedSuggestions"),
    "restore-suggestion": _restore_suggestion,
    "accept-finding": _accept_finding,
    "unaccept-finding": _unaccept_finding,
    "set-layout": _set_layout,
}


def apply_ops(document: dict[str, Any], ops: list[Any], *, actor: str, now: str) -> dict[str, Any]:
    """The document after every op in ``ops``, in order; ``document`` is not changed.

    Raises :class:`OpRefused` for the first op that cannot be applied, and nothing is applied.
    """
    batch = _Batch(document, actor=actor, now=now)
    for index, op in enumerate(ops):
        name = op.get("op") if isinstance(op, dict) else None
        if not isinstance(name, str):
            raise OpRefused(index, str(name), "invalid", "each op is an object with an 'op' name")
        if name in LATER_OPS:
            raise OpRefused(index, name, "op-not-available", f"{name} arrives with {LATER_OPS[name]}")
        handler = OPS.get(name)
        if handler is None:
            raise OpRefused(index, name, "unknown-op", f"unknown op {name}")
        try:
            handler(batch, op)
        except _Refusal as refusal:
            raise OpRefused(index, name, refusal.reason, refusal.detail) from None
    if len(json.dumps(batch.doc, separators=(",", ":"))) > MAX_DOCUMENT_BYTES:
        raise OpRefused(len(ops) - 1, "batch", "too-large", "the system document would exceed 2 MB")
    return batch.doc


__all__ = ["CONNECTION_KINDS", "LATER_OPS", "OCCURRENCE_KINDS", "OPS", "OpRefused", "SCHEMA", "VERSION",
           "apply_ops", "empty"]
