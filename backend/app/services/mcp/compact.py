"""Compact text for MCP tool results: the shared layer of the token-diet conventions.

A compact tool answers with one text block after ``invoke.DATA_PREFIX`` and no
``structuredContent``. The grammar (scalars, ``|`` tables with ``shown/total``, one
``more:`` line, ``REF.PIN``, byte budgets, an ``error:`` line) is the pure,
dependency-free ``compact_core``, which the ``prism`` CLI vendors too. This module
re-exports it and binds a renderer to a registered tool, so the REST API, the UI and
the SDK keep their shapes. See ``compact_core`` for the rules.
"""

from __future__ import annotations

from typing import Any, Callable, Mapping

from app.services.mcp import invoke, registry
from app.services.mcp.compact_core import (
    CELL_LIMIT,
    DEFAULT_BUDGET,
    LIST_CAP,
    MIN_ROWS,
    Long,
    Output,
    Spec,
    Table,
    auto,
    bom_parts,
    cell,
    dropped,
    duplicates,
    empty,
    error_line,
    items,
    long_text,
    number,
    page_more,
    part,
    pin,
    revision_line,
)

# -------------------------------------------------------------- binding


def text_result(text: str, source: Mapping[str, Any] | None = None) -> dict[str, Any]:
    """A compact ``CallToolResult``: the text after the data prefix, and no ``structuredContent``.

    Content that is not text (a rendered image) is kept from ``source``.
    """

    content: list[dict[str, Any]] = [{"type": "text", "text": f"{invoke.DATA_PREFIX}\n{text}"}]
    if source:
        content.extend(item for item in source.get("content") or [] if isinstance(item, dict) and item.get("type") != "text")
    meta = (source or {}).get("_meta") or dict(invoke.UNTRUSTED_META)
    return {"content": content, "isError": False, "_meta": meta}


Render = Callable[[dict[str, Any], dict[str, Any]], "str | Output"]


def renders(name: str, render: Render, *, budget: int = DEFAULT_BUDGET) -> Render:
    """Make tool ``name`` compact: its text is ``render(arguments, structured)``.

    ``render`` may return an ``Output`` (rendered within ``budget`` bytes) or text.
    A route's refusal passes through for ``/mcp`` to shape (``error: <code> <detail>``).
    Any presenter the tool already had (citation links) runs first.
    """

    def present(arguments: dict[str, Any], result: dict[str, Any]) -> dict[str, Any]:
        structured = result.get("structuredContent")
        if result.get("isError") or not isinstance(structured, dict):
            return result
        shaped = render(arguments, structured)
        text = shaped.render(budget) if isinstance(shaped, Output) else shaped
        return text_result(text, result)

    registry.compact(name, present)
    return render


def present_auto(name: str, spec: Spec | None = None, *, lead: Callable[[dict[str, Any], dict[str, Any]], Mapping[str, Any]] | None = None) -> None:
    """Make tool ``name`` compact with the generic renderer; ``lead`` adds scalars before the body."""

    chosen = spec or Spec()

    def render(arguments: dict[str, Any], structured: dict[str, Any]) -> Output:
        out = Output()
        if lead is not None:
            out.scalars(lead(arguments, structured))
        return auto(structured, chosen, out=out)

    renders(name, render, budget=chosen.budget)


__all__ = [
    "CELL_LIMIT",
    "DEFAULT_BUDGET",
    "LIST_CAP",
    "MIN_ROWS",
    "Long",
    "Output",
    "Spec",
    "Table",
    "auto",
    "bom_parts",
    "cell",
    "dropped",
    "duplicates",
    "empty",
    "error_line",
    "items",
    "long_text",
    "number",
    "page_more",
    "part",
    "pin",
    "present_auto",
    "renders",
    "revision_line",
    "text_result",
]
