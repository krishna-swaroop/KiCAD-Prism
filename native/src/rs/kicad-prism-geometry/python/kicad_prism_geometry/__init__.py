"""Exact copper, holes, nets and stackup of a KiCad board file (.kicad_pcb)."""

from __future__ import annotations

import json
from collections.abc import Sequence
from typing import Any

from ._native import __version__, materialize_json

__all__ = ["__version__", "materialize"]


def materialize(
    board: str,
    project: str | None = None,
    products: Sequence[str] = ("copper", "holes", "dielectric"),
) -> dict[str, Any]:
    """The board as a ``kicad_monkey.materialization`` document: closed shapes in nanometres (Y down)
    with their layer and net, holes, stackup, nets and components.

    ``board`` and ``project`` are the texts of the .kicad_pcb and .kicad_pro files. Raises ValueError
    when the board cannot be read. What was read only in part is in the document's ``diagnostics``.
    """
    return json.loads(materialize_json(board, project, list(products)))
