"""Exact copper, holes, nets and stackup of a KiCad board file (.kicad_pcb)."""

from __future__ import annotations

import json
from collections.abc import Sequence
from typing import Any, Literal, TypedDict

from ._native import BoardError, __version__, materialize_json

__all__ = ["BoardError", "Document", "Product", "__version__", "materialize"]

Product = Literal["copper", "holes", "dielectric", "solder_mask", "paste", "silkscreen", "components"]


class Document(TypedDict):
    """The parts of a document. The contract (see the README) describes what is in each."""

    schema: str
    type: str
    version: str
    producer: dict[str, Any]
    source: dict[str, Any]
    coordinate_system: dict[str, Any]
    scope: dict[str, Any]
    stack: dict[str, Any]
    nets: list[dict[str, Any]]
    net_classes: list[dict[str, Any]]
    diff_pairs: list[dict[str, Any]]
    components: list[dict[str, Any]]
    operations: list[dict[str, Any]]
    binding: list[dict[str, Any]]
    chunks: list[dict[str, Any]]
    diagnostics: list[dict[str, Any]]
    design_facts: dict[str, Any]


def materialize(
    board: str,
    project: str | None = None,
    products: Sequence[Product] = ("copper", "holes", "dielectric"),
) -> Document:
    """The board as a ``kicad_monkey.materialization`` document: closed shapes in nanometres (Y down)
    with their layer and net, holes, stackup, nets and components.

    ``board`` and ``project`` are the texts of the .kicad_pcb and .kicad_pro files. Raises
    :class:`BoardError` when they cannot be read, and a plain ``ValueError`` for an unknown product.
    What was read only in part, or comes from a KiCad version this package is not tested with, is in
    the document's ``diagnostics``.
    """
    return json.loads(materialize_json(board, project, list(products)))
