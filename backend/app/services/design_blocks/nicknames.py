"""The KiCad library nickname of a Prism design block library.

The desktop agent registers each Prism library in KiCad's design block library
table as ``Prism_<library>``. KiCad writes that nickname into the ``lib_id`` of
every group it places from the library, which is how a project's groups map
back to blocks.
"""

from __future__ import annotations

NICKNAME_PREFIX = "Prism_"


def kicad_nickname(library: str) -> str:
    return f"{NICKNAME_PREFIX}{library}"


def library_item_for(lib_id: str) -> tuple[str, str] | None:
    """``(library, block name)`` for a ``lib_id`` with a Prism nickname, else ``None``."""
    nickname, separator, name = lib_id.partition(":")
    if not separator or not nickname.startswith(NICKNAME_PREFIX) or not name:
        return None
    return nickname[len(NICKNAME_PREFIX):], name


__all__ = ["NICKNAME_PREFIX", "kicad_nickname", "library_item_for"]
