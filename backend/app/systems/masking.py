"""What a system document says of a connector its reader may not open.

The document holds pins as people decided them: in mappings, sub-ports, wires' cavities and
patch connectors' pinouts. For a connector of a board the reader cannot see, each pin becomes a
token. The same pin is always the same token, so whatever is derived from a masked document still
holds together, and the server alone can read one back.

An edit by such a reader is applied to the masked document and its result unmasked, so that a token
is only ever read back in a place that is masked again when they read it.
"""

from __future__ import annotations

import base64
import functools
import hashlib
import hmac
import re
from typing import Any, Callable, Mapping

from app.core import errors
from app.core.config import settings

#: ``(occurrence id, connector name)`` → whether the reader may not see its pins.
Hidden = Callable[[str, str], bool]
_Change = Callable[[str], str]

_TOKEN = re.compile(r"\?[a-z2-7]{13,}")
_TAG = 5
#: Pins are padded to a multiple of this, so that a token does not tell `9` from `10`.
_BLOCK = 4


@functools.lru_cache(maxsize=256)
def _key(secret: str, system_id: str) -> bytes:
    return hashlib.sha256(b"system-pins\0" + secret.encode() + b"\0" + system_id.encode()).digest()


def _digest_with_key(key: bytes, use: bytes, value: bytes) -> bytes:
    return hmac.new(key, use + value, hashlib.sha256).digest()


def _cover_with_key(key: bytes, tag: bytes, value: bytes) -> bytes:
    stream = b"".join(_digest_with_key(key, b"cover" + bytes([n]), tag) for n in range(len(value) // 32 + 1))
    return bytes(a ^ b for a, b in zip(value, stream))


@functools.lru_cache(maxsize=8192)
def _token_cached(secret: str, system_id: str, pin: str) -> str:
    key = _key(secret, system_id)
    raw = pin.encode()
    raw += b"\0" * (-len(raw) % _BLOCK)
    tag = _digest_with_key(key, b"tag", raw)[:_TAG]
    return "?" + base64.b32encode(tag + _cover_with_key(key, tag, raw)).decode().rstrip("=").lower()


def _token(system_id: str, pin: str) -> str:
    return _token_cached(settings.SESSION_SECRET, system_id, pin)


@functools.lru_cache(maxsize=8192)
def _pin_cached(secret: str, system_id: str, token: str) -> str | None:
    text = token[1:].upper()
    try:
        whole = base64.b32decode(text + "=" * (-len(text) % 8))
    except ValueError:
        whole = b""
    key = _key(secret, system_id)
    raw = _cover_with_key(key, whole[:_TAG], whole[_TAG:])
    if not raw or not hmac.compare_digest(_digest_with_key(key, b"tag", raw)[:_TAG], whole[:_TAG]):
        return None
    return raw.rstrip(b"\0").decode()


def _pin(system_id: str, token: str) -> str | None:
    """The pin of a token, or None for other text that only looks like one."""
    return _pin_cached(settings.SESSION_SECRET, system_id, token)


def _clone(value: Any) -> Any:
    if isinstance(value, dict):
        return {k: _clone(v) for k, v in value.items()}
    if isinstance(value, list):
        return [_clone(v) for v in value]
    return value


def _freeze(value: Any) -> Any:
    if isinstance(value, dict):
        return tuple(sorted((k, _freeze(v)) for k, v in value.items()))
    if isinstance(value, list):
        return tuple(_freeze(v) for v in value)
    return value


def _each(value: Any, change: _Change) -> Any:
    if isinstance(value, list):
        return [_each(item, change) for item in value]
    return change(value) if isinstance(value, str) else value


def _pins_of_hidden(document: Mapping[str, Any], hidden: Hidden, change: _Change) -> dict[str, Any]:
    """A copy with every pin of a hidden connector changed."""
    made = _clone(dict(document))

    def shut(end: Mapping[str, Any]) -> bool:
        return hidden(str(end.get("occ")), str(end.get("conn")))

    links_from: set[str] = set()
    for connection in made.get("connections") or []:
        a, b = shut(connection["a"]), shut(connection["b"])
        if a:
            links_from.add(connection["id"])
        pins = (connection.get("mapping") or {}).get("pinMap")
        if pins and (a or b):
            connection["mapping"]["pinMap"] = {change(k) if a else k: _each(v, change) if b else v for k, v in pins.items()}
    for subport in made.get("subports") or []:
        if shut(subport):
            subport["pins"] = _each(subport["pins"], change)
    for patch in made.get("patches") or []:
        for held in (patch.get("pins") or {}).values():
            for on in held:
                if on["link"] in links_from:
                    on["pin"] = change(on["pin"])
    for harness in made.get("harnesses") or []:
        ends = {end["id"] for end in harness.get("ends") or [] if end.get("occ") is not None and shut(end)}
        for end in harness.get("ends") or []:
            if end["id"] in ends and end.get("cavities"):
                end["cavities"] = {change(k): v for k, v in end["cavities"].items()}
        for wire in harness.get("wires") or []:
            for side in ("a", "b"):
                if wire[side].get("at") in ends and wire[side].get("cavity") is not None:
                    wire[side]["cavity"] = change(wire[side]["cavity"])
    return made


def _about_pattern(ids: set[str]) -> re.Pattern[str] | None:
    if not ids:
        return None
    joined = "|".join(re.escape(name) for name in sorted(ids, key=len, reverse=True))
    return re.compile(rf"(?<![\w-])(?:{joined})(?![\w-])")


def _hidden_suggestion(key: str, hidden: Hidden, occurrences: set[str]) -> bool:
    """Whether a mate suggestion key ``sug:occ/conn~occ/conn`` names a connector the reader may not see."""
    if not key.startswith("sug:"):
        return False
    sides = key[4:].split("~")
    if len(sides) != 2:
        return False
    for side in sides:
        occ, sep, conn = side.partition("/")
        if not sep:
            return False
        if occ in occurrences and hidden(occ, conn):
            return True
    return False


def _set_apart(document: Mapping[str, Any], hidden: Hidden, occurrences: set[str]) -> dict[str, list[Any]]:
    """What is kept by a key that may name a hidden board's pins or nets: of the board, or of what reaches it."""
    def reaches(*ends: Mapping[str, Any]) -> bool:
        return any(end.get("occ") in occurrences for end in ends)

    about = {*occurrences,
             *(h["id"] for h in document.get("harnesses") or [] if reaches(*(h.get("ends") or []))),
             *(c["id"] for c in document.get("connections") or [] if reaches(c["a"], c["b"])),
             *(s["id"] for s in document.get("subports") or [] if reaches(s))}
    pattern = _about_pattern(about)
    if pattern is None:
        return {"acceptedFindings": [], "dismissedSubportSuggestions": [], "dismissedSuggestions": []}
    match = pattern.search
    return {
        "acceptedFindings": [f for f in document.get("acceptedFindings") or [] if match(f["key"])],
        "dismissedSubportSuggestions": [k for k in document.get("dismissedSubportSuggestions") or [] if match(k)],
        "dismissedSuggestions": [k for k in document.get("dismissedSuggestions") or [] if _hidden_suggestion(k, hidden, occurrences)],
    }


def _has_token(value: Any, system_id: str) -> bool:
    stack: list[Any] = [value]
    while stack:
        item = stack.pop()
        if isinstance(item, str):
            if "?" in item and any(_pin(system_id, tok) is not None for tok in _TOKEN.findall(item)):
                return True
        elif isinstance(item, dict):
            for key, val in item.items():
                if isinstance(key, str) and "?" in key and any(_pin(system_id, tok) is not None for tok in _TOKEN.findall(key)):
                    return True
                stack.append(val)
        elif isinstance(item, list):
            stack.extend(item)
    return False


def mask(document: Mapping[str, Any], system_id: str, hidden: Hidden, occurrences: set[str]) -> dict[str, Any]:
    """``document`` as someone reads it who may not see ``occurrences`` whole."""
    made = _pins_of_hidden(document, hidden, lambda pin: _token(system_id, pin))
    for group, apart in _set_apart(document, hidden, occurrences).items():
        if apart:
            apart_frozen = {_freeze(item) for item in apart}
            made[group] = [item for item in made[group] if _freeze(item) not in apart_frozen]
    return made


def unmask(masked: Mapping[str, Any], before: Mapping[str, Any], system_id: str, hidden: Hidden, occurrences: set[str]) -> dict[str, Any]:
    """An edited masked document as it is stored; ``before`` is the stored one the edit began from."""
    def back(text: str) -> str:
        # Its token would come back, so guesses typed in turn would tell which pin each token is.
        if not _TOKEN.fullmatch(text):
            raise errors.Forbidden("You cannot name pins of a board you do not have access to", code="hidden_pin")
        pin = _pin(system_id, text)
        if pin is None:
            raise errors.Conflict("This names a pin of a board you do not have access to, and it can no longer be read. Reload the system.",
                                  code="hidden_pin_unreadable")
        return pin

    made = _pins_of_hidden(masked, hidden, back)
    left = {o["id"] for o in made.get("occurrences") or []}
    for group, apart in _set_apart(before, hidden, occurrences & left).items():
        if apart:
            edited = made.get(group) or []
            edited_frozen = {_freeze(item) for item in edited}
            apart_frozen = {_freeze(item) for item in apart}
            # In the order they were in, so that an edit elsewhere changes nothing here.
            kept = [item for item in before[group] if (frozen := _freeze(item)) in edited_frozen or frozen in apart_frozen]
            kept_frozen = {_freeze(item) for item in kept}
            made[group] = [*kept, *[item for item in edited if _freeze(item) not in kept_frozen]]
    # A token anywhere else came there with its connector's board, or was put there to be read.
    if _has_token(made, system_id):
        raise errors.Forbidden("This would show pins of a board you do not have access to", code="hidden_pin")
    return made


#: What a token is printed as.
HIDDEN = "hidden"


def plain(value: Any) -> Any:
    """A derived answer with every token spelled out for a person, for what is printed."""
    if isinstance(value, dict):
        return {plain(key): plain(item) for key, item in value.items()}
    if isinstance(value, list):
        return [plain(item) for item in value]
    return _TOKEN.sub(HIDDEN, value) if isinstance(value, str) else value


__all__ = ["HIDDEN", "Hidden", "mask", "plain", "unmask"]
