"""The endings a maker puts on a base part number, and what each means. Functions on a connection; none commit.

* ``packaging``: the same part in a reel, tube or tape (``LM358D`` -> ``LM358DR``, ``74AHC1G09GV`` -> ``74AHC1G09GV,125``).
  Listings of such a number count for the part, added to it automatically.
* ``grade``: a different orderable part for the same job (AEC-Q100 automotive, enhanced product). Never counted without a
  person saying so.

A comma and three digits is Nexperia's and NXP's packing code and is always packaging. The rest is the table
``number_suffixes``, which an administrator edits; it began as the list below. What an ending means at one maker only is in
``_MAKER_ENDINGS``.
"""

from __future__ import annotations

import re
import time
from functools import lru_cache
from typing import Any

from app.services.supply.audit import actor_text, write_audit
from app.services.supply.identity import match_key
from app.services.supply.makers import same_maker

PACKAGING = "packaging"
GRADE = "grade"

DEFAULTS: tuple[tuple[str, str], ...] = (
    ("R", PACKAGING), ("RL", PACKAGING), ("TR", PACKAGING), ("T", PACKAGING), ("REEL", PACKAGING), ("REEL7", PACKAGING),
    ("REEL13", PACKAGING), ("#PBF", PACKAGING), ("#TRPBF", PACKAGING), ("/TR", PACKAGING), ("/R", PACKAGING), ("+T", PACKAGING),
    ("+TR", PACKAGING), ("/NOPB", PACKAGING), ("TR7", PACKAGING), ("TR13", PACKAGING), ("T5", PACKAGING),
    ("Q100", GRADE), ("Q101", GRADE), ("Q200", GRADE), ("EP", GRADE),
)

_PACKING_CODE = re.compile(r"^,\d{3}$")
_TABLE: dict[str, str] = dict(DEFAULTS)
_BY_PERSON: frozenset[str] = frozenset()
_loaded_at = 0.0
_TTL = 30.0


def refresh(conn, *, force: bool = False) -> None:
    global _TABLE, _BY_PERSON, _loaded_at
    now = time.monotonic()
    if not force and now - _loaded_at < _TTL:
        return
    exists = conn.execute("SELECT to_regclass('supply_number_suffixes') AS found").fetchone()["found"] is not None
    rows = conn.execute("SELECT suffix_key, kind, source FROM supply_number_suffixes").fetchall() if exists else []
    _TABLE = {row["suffix_key"]: row["kind"] for row in rows} if exists else dict(DEFAULTS)
    _BY_PERSON = frozenset(row["suffix_key"] for row in rows if row["source"] == "person")
    _loaded_at = now


def kind_of(ending: str) -> str | None:
    """What the characters after a base number mean: ``packaging``, ``grade`` or None (unknown)."""

    key = match_key(ending)
    if not key:
        return None
    if _PACKING_CODE.match(key):
        return PACKAGING
    if key in _TABLE:
        return _TABLE[key]
    # A grade may carry a packing letter after it (Q100H).
    for known, kind in _TABLE.items():
        if kind == GRADE and key.startswith(known) and len(key) - len(known) <= 2:
            return GRADE
    return None


def listing_all(conn) -> list[dict[str, Any]]:
    rows = conn.execute("SELECT suffix_key, suffix_text, kind, source FROM supply_number_suffixes ORDER BY kind, suffix_key").fetchall()
    return [dict(row) for row in rows]


def add(conn, text: str, kind: str, actor: str) -> None:
    actor = actor_text(actor)
    key = match_key(text)
    if not key:
        raise ValueError("Give an ending.")
    if kind not in (PACKAGING, GRADE):
        raise ValueError("The kind is packaging or grade.")
    if len(key) > 12:
        raise ValueError("An ending is at most 12 characters.")
    if conn.execute("SELECT 1 FROM supply_number_suffixes WHERE suffix_key = %s", (key,)).fetchone():
        raise ValueError("That ending is already in the list.")
    conn.execute(
        "INSERT INTO supply_number_suffixes (suffix_key, suffix_text, kind, source) VALUES (%s, %s, %s, 'person')", (key, text.strip()[:20], kind)
    )
    write_audit(conn, actor, "number_suffix.add", key, {"kind": kind}, subject_kind="number_suffix")
    refresh(conn, force=True)


def remove(conn, key: str, actor: str) -> bool:
    actor = actor_text(actor)
    gone = conn.execute("DELETE FROM supply_number_suffixes WHERE suffix_key = %s RETURNING suffix_key", (key,)).fetchone()
    if gone:
        write_audit(conn, actor, "number_suffix.remove", key, {}, subject_kind="number_suffix")
        refresh(conn, force=True)
    return gone is not None


# Endings that mean something only at one maker: its lead-free mark, its reel codes. Patterns over the ``match_key`` of the ending (no
# dashes), and where the ending says so only after some numbers, a pattern over the base number. Automotive and other grades are left out on purpose, as is every letter that names a package or a tolerance.
_MAKER_ENDINGS: tuple[tuple[tuple[str, ...], str] | tuple[tuple[str, ...], str, str], ...] = (
    (("Analog Devices",), r"Z?(R2|R5|R7|RL7?|REEL7?)?"),
    (("Linear Technology", "Analog Devices"), r"#TR|#TRM(PBF)?"),
    (("Maxim Integrated", "Dallas Semiconductor"), r"\+(T|TR|T&R)?|/T&R"),
    (("Mini-Circuits",), r"\+"),
    (("onsemi", "Fairchild Semiconductor"), r"(T[1-5]|R2|RL|TX)?G|T[1-5]|R2"),
    (("Diodes Incorporated",), r"(7|13)F?"),
    (("Infineon Technologies", "International Rectifier"), r"([EHL](6327|6433))?(X[KTU][A-Z]{2}\d|XT)?|(TR)?PBF"),
    # A letter after a complete number is its reel; after a bare one it is the package ("BAS16J", "BC847BF").
    (("Nexperia", "NXP Semiconductors"), r"[FX]", r".*[JW]"),
    (("Nexperia", "NXP Semiconductors"), r"[FHJX]", r"(74|HEF|LSF|NX3|CBT|PCA).*(D|DC|DP|PW|BQ|GF|GM|GN|GS|GT|GV|GW|GX)"),
    (("NXP Semiconductors",), r"AZ", r".*UK"),
    (("STMicroelectronics",), r"T4"),
    (("ROHM Semiconductor",), r"TL"),
    (("Vishay",), r"([EGM]\dA?)?(/\d{1,2}[A-Z]{0,2}|/[A-Z]|08|18)?|(TR)?PBF"),
    (("Littelfuse",), r"2|TG|[KNY]R"),
    (("Bourns",), r"[02]"),
    (("Murata",), r"[BDJKL]"),
    (("Coilcraft",), r"[BCD]"),
    (("Kemet",), r"TU"),
    (("TDK",), r"TL?000"),
    (("Samsung Electro-Mechanics",), r"E"),
    (("Panasonic",), r"V"),
    (("TE Connectivity",), r"TDF?"),
    (("Amphenol", "FCI"), r"LF"),
    (("Altera", "Intel"), r"N", r"EP.*"),
    (("Samtec",), r"[FT]R"),
    # The reel as one letter, at the makers that write it so: elsewhere it is a package ("2N7002T"), a pinout ("BF998R") or a colour.
    # T after a grade is a TO-220 at some of them (LM317AT, MIC29302AT), so it needs a surface-mount package code before it.
    (("Texas Instruments", "National Semiconductor"), r"R", r".*[A-Z]"),
    (("Texas Instruments",), r"T", r".*([IQ]D|D[A-Z]{2}|DW|P[A-Z]{2}|PW|[RYZ][A-Z]{2}|KTT|SIL)|CD\d.*M"),
    (("Microchip Technology", "Atmel"), r"[RT]", r"AT.*[A-Z]"),
    (("Everspin",), r"[RT]"),
    (("Cypress Semiconductor", "Infineon Technologies"), r"T", r"(CY|S2).*[A-Z]"),
    (("Maxim Integrated", "Abracon", "AVX", "Connor-Winfield"), r"T", r".*([A-Z]{2}|\d[A-Z]|\+)"),
    (("Silicon Labs",), r"R", r".*([A-Z]|QF[NP]\d+)"),
    (("Panasonic", "TDK"), r"R", r".*[A-Z]"),
    (("Wurth Elektronik",), r"R"),
)
# In ``DEFAULTS`` for any maker, but taken only where the list above says so, unless a person added them.
_ONE_LETTER = frozenset({"R", "T"})


@lru_cache(maxsize=4096)
def _patterns(maker: str) -> tuple[tuple[re.Pattern[str], re.Pattern[str]], ...]:
    """The ending patterns of a maker, each with the pattern of the base numbers it holds for."""

    return tuple((re.compile(rule[1]), re.compile(rule[2] if len(rule) > 2 else ".*")) for rule in _MAKER_ENDINGS if any(same_maker(maker, name) for name in rule[0]))


def _set_apart(base_key: str, listed: str) -> bool:
    """Whether the listed number sets its ending apart from the base with a mark ("MF-RX065/72-0"), not as more digits."""

    taken = ""
    for position, char in enumerate(listed):
        if taken == base_key:
            return not char.isalnum()
        taken = match_key(listed[:position + 1])
    return False


def same_part(base: str, listed: str, maker: str) -> bool:
    """Whether ``listed`` is ``base``, a number of ``maker``'s, with an ending that only says how it is packed or that it is lead-free."""

    base_key, key = match_key(base), match_key(listed)
    ending = key[len(base_key):]
    if not base_key or not ending or not key.startswith(base_key):
        return False
    # Digits after digits are another number ("14102" and "141022") unless the maker writes a mark between them.
    if ending[0].isdigit() and not _set_apart(base_key, listed):
        return False
    if kind_of(ending) is not None and (ending not in _ONE_LETTER or ending in _BY_PERSON):
        return kind_of(ending) == PACKAGING
    return any(pattern.fullmatch(ending) and bases.fullmatch(base_key) for pattern, bases in _patterns(maker))
