"""The KiCAD Prism Python SDK and ``prism`` CLI."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

from ._version import __version__

if TYPE_CHECKING:
    from .client import Client, PrismError

__all__ = ["Client", "PrismError", "__version__"]


def __getattr__(name: str) -> Any:
    if name in ("Client", "PrismError"):
        from . import client

        return getattr(client, name)
    raise AttributeError(f"module {__name__!r} has no attribute {name!r}")
