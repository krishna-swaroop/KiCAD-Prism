"""Compact text for MCP tool results: the shared layer of the token-diet conventions.

A compact tool answers with one text block after ``invoke.DATA_PREFIX`` and no
``structuredContent``. Everything here is a pure function from a route's JSON to
that text, so the REST API, the UI and the SDK keep their shapes:

* scalars are ``key: value`` lines, and null, empty, ``false`` and bookkeeping
  keys are left out;
* lists of objects are tables: a ``name shown/total`` line, a header row, then
  rows whose cells are separated by ``|`` (a cell with ``|`` or a newline is
  JSON-quoted); a list in a cell reads ``a,b,c +N``;
* a pin is ``REF.PIN``, a part is ``REF`` (``REF[id]`` when the reference is not
  unique), booleans in tables are ``1``/``0``, numbers use their fewest digits;
* caps bound bytes: ``Output.render`` fills every table from a shared byte
  budget, cuts the rest and says ``shown/total``; at most one ``more:`` line
  tells the agent how to get the cut rows;
* a refusal is one line, ``error: <code> <detail>``.

Two ways in. ``auto`` renders any route body generically (given the bookkeeping
keys to drop and the column order), and covers most tools. A tool with
structure worth naming (design parts, pins, nets) builds an ``Output`` itself.
``renders`` binds either to a registered tool and turns it compact.
"""

from __future__ import annotations

import json
import re
from dataclasses import dataclass, field
from typing import Any, Callable, Iterable, Mapping, Sequence

from app.services.mcp import invoke, registry

#: Bytes of table rows in one result, shared by its tables (about 2,000 tokens).
#: A result with room to spare is never padded; one past it is cut with ``shown/total``.
DEFAULT_BUDGET = 8_000
#: A table keeps at least this many rows, whatever the budget, so a tool is never empty.
MIN_ROWS = 3
#: The longest text in one cell or scalar line; a longer one is cut and ends ``…``.
CELL_LIMIT = 600
#: Items in a list shown inline (``a,b,c +N``).
LIST_CAP = 12

_PLAIN = re.compile(r"^[^|\n\r]*$")
_ISO = re.compile(r"^(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d)(?:\.\d+)?(?:Z|\+00:00)$")
_EMPTY: tuple[Any, ...] = (None, "", [], {}, ())


# ---------------------------------------------------------------- scalars


def number(value: float | int) -> str:
    """``value`` with the fewest digits that keep its meaning (six decimals at most)."""

    if isinstance(value, int):
        return str(value)
    if value != value or value in (float("inf"), float("-inf")):
        return str(value)
    text = f"{value:.6f}".rstrip("0").rstrip(".")
    return "0" if text in {"", "-0"} else text


def empty(value: Any) -> bool:
    """Null, an empty string, list or object, or ``false``: what a compact result leaves out."""

    return value is False or value in _EMPTY


class Long(str):
    """Text that is the point of a row (a comment's body): its cell may be longer than ``CELL_LIMIT``."""

    limit: int = CELL_LIMIT * 4


def long_text(value: Any, limit: int = CELL_LIMIT * 4) -> "Long | None":
    if value is None:
        return None
    marked = Long(str(value))
    marked.limit = limit
    return marked


def cell(value: Any, *, limit: int = CELL_LIMIT) -> str:
    """One table cell or scalar value: no padding, quoted only when it has a ``|`` or a line break."""

    if isinstance(value, Long):
        limit = value.limit
    if value is None:
        return ""
    if isinstance(value, bool):
        return "1" if value else "0"
    if isinstance(value, (int, float)):
        return number(value)
    if isinstance(value, (list, tuple)):
        return ",".join(cell(item, limit=limit) for item in value)
    if isinstance(value, dict):
        return json.dumps(value, ensure_ascii=False, separators=(",", ":"), default=str)
    text = str(value)
    iso = _ISO.match(text)
    if iso:
        text = iso.group(1) + "Z"
    if len(text) > limit:
        text = text[: limit - 1].rstrip() + "…"
    if _PLAIN.match(text):
        return text
    return json.dumps(text, ensure_ascii=False)


def items(values: Iterable[Any], *, cap: int = LIST_CAP) -> str:
    """A list inline: ``a,b,c``, or ``a,b,c +N`` when ``cap`` cut it."""

    shown = [cell(value) for value in values if not empty(value)]
    if len(shown) <= cap:
        return ",".join(shown)
    return ",".join(shown[:cap]) + f" +{len(shown) - cap}"


def pin(reference: Any, number_: Any, uid: Any = None) -> str:
    """``REF.PIN``, with ``REF[id]`` when the reference needs its id."""

    return f"{part(reference, uid)}.{cell(number_)}"


def part(reference: Any, uid: Any = None) -> str:
    """``REF``, or ``REF[id]`` when the reference is not unique and ``uid`` names the part."""

    reference = cell(reference)
    return f"{reference}[{cell(uid)}]" if uid else reference


def duplicates(references: Iterable[Any]) -> set[str]:
    """The references that occur more than once: those need their id (``part``)."""

    seen: set[str] = set()
    twice: set[str] = set()
    for reference in references:
        key = str(reference or "")
        (twice if key in seen else seen).add(key)
    return twice


_SHA = re.compile(r"^[0-9a-f]{40}$")


def revision_line(arguments: Mapping[str, Any], commit: Any) -> str | None:
    """The revision a result states: ``commit``, unless the caller already pinned a full commit sha."""

    pinned = str(arguments.get("revision") or "")
    return None if _SHA.match(pinned) or not commit else str(commit)


def error_line(code: Any, detail: Any = "") -> str:
    """The one-line refusal: ``error: <code> <detail>``."""

    return f"error: {code} {' '.join(str(detail or '').split())}".rstrip()


# ----------------------------------------------------------------- output


@dataclass
class Table:
    """A section: ``name shown/total``, a header row, then rows of cells."""

    name: str
    header: list[str]
    rows: list[list[str]]
    #: Rows the route holds in all, when the rows given are a page of them.
    total: int | None = None
    #: The most rows this table may show (a cap the tool chose), beyond the byte budget.
    limit: int | None = None
    #: A primary table is filled before the others share what is left (the parts list before their pins).
    primary: bool = False
    shown: int = field(default=0, init=False)

    def row_bytes(self, row: Sequence[str]) -> int:
        return len("|".join(row).encode("utf-8")) + 1

    def prune(self, count: int) -> None:
        """Drop each column that is empty in the first ``count`` rows (a table of raw lines has no columns)."""

        if not self.header or not count:
            return
        printed = self.rows[:count]
        keep = [index for index in range(len(self.header)) if any(row[index] for row in printed)]
        if len(keep) in {0, len(self.header)}:
            return
        self.header = [self.header[index] for index in keep]
        self.rows = [[row[index] for index in keep] for row in self.rows]

    @property
    def header_bytes(self) -> int:
        return len("|".join(self.header).encode("utf-8")) + 1 if self.header else 0


@dataclass
class Output:
    """Lines and tables in order; ``render`` fills the tables from one byte budget."""

    blocks: list[str | Table] = field(default_factory=list)
    #: The ``more:`` line: text printed only when a section was cut, or a function of this
    #: output (after ``cut`` is set) that returns the text, or ``None`` for no line.
    more: "str | Callable[[Output], str | None] | None" = None
    #: ``{section: (shown, total)}`` for every section ``render`` cut (not one the route paged), set by ``render``.
    cut: dict[str, tuple[int, int]] = field(default_factory=dict)

    def line(self, text: str) -> "Output":
        if text:
            self.blocks.append(text)
        return self

    def scalar(self, key: str, value: Any, *, keep: bool = False) -> "Output":
        """``key: value`` unless ``value`` is empty (``keep`` prints a ``false`` or an empty value)."""

        if keep or not empty(value):
            self.blocks.append(f"{key}: {cell(True if value is True else value)}")
        return self

    def scalars(self, pairs: Mapping[str, Any]) -> "Output":
        for key, value in pairs.items():
            self.scalar(key, value)
        return self

    def table(
        self,
        name: str,
        header: Sequence[str],
        rows: Iterable[Sequence[Any]],
        *,
        total: int | None = None,
        limit: int | None = None,
        primary: bool = False,
    ) -> "Output":
        """A section; ``rows`` hold raw values, formatted here. An empty section is a bare ``name 0``."""

        formatted = [[cell(value) for value in row] for row in rows]
        self.blocks.append(Table(name, list(header), formatted, total=total, limit=limit, primary=primary))
        return self

    def text(self, name: str, lines: Iterable[Any], *, total: int | None = None, limit: int | None = None) -> "Output":
        """Raw lines (a log tail) under ``name shown/total``; filled from the byte budget like a table."""

        rows = [[cell(line, limit=2_000)] for line in lines]
        self.blocks.append(Table(name, [], rows, total=total, limit=limit))
        return self

    def render(self, budget: int = DEFAULT_BUDGET) -> str:
        """The text: every table cut to its share of ``budget`` bytes, then at most one ``more:`` line."""

        tables = [block for block in self.blocks if isinstance(block, Table)]
        for table in tables:  # a column empty on the whole page costs nothing, so the rows share its bytes
            table.prune(len(table.rows))
        for table, rows in zip(tables, _shares(tables, budget)):
            table.shown = rows
            table.prune(rows)  # and one empty only where the cut falls is gone from the header too
        self.cut = {}
        lines: list[str] = []
        for block in self.blocks:
            if isinstance(block, str):
                lines.append(block)
                continue
            total = block.total if block.total is not None else len(block.rows)
            total = max(total, len(block.rows))
            if block.shown < len(block.rows):  # cut here, as against a page the route itself holds more of
                self.cut[block.name] = (block.shown, total)
            lines.append(f"{block.name} {block.shown}/{total}" if block.shown < total else f"{block.name} {total}")
            if block.rows:
                if block.header:
                    lines.append("|".join(block.header))
                lines.extend("|".join(row) for row in block.rows[: block.shown])
        more = self.more(self) if callable(self.more) else (self.more if self.cut else None)
        if more:
            lines.append(f"more: {more}")
        return "\n".join(lines)


def _shares(tables: list[Table], budget: int) -> list[int]:
    """How many rows each table shows: byte shares, small tables first, unused bytes passed on."""

    wanted = [min(len(table.rows), table.limit if table.limit is not None else len(table.rows)) for table in tables]
    costs = [sum(table.row_bytes(row) for row in table.rows[:count]) + table.header_bytes for table, count in zip(tables, wanted)]
    remaining = budget
    shown = [0] * len(tables)
    first = [index for index, table in enumerate(tables) if table.primary]
    for index in first:  # a primary table takes what it needs, up to the whole budget
        table = tables[index]
        used, count = table.header_bytes, 0
        for row in table.rows[: wanted[index]]:
            size = table.row_bytes(row)
            if used + size > remaining and count >= min(MIN_ROWS, wanted[index]):
                break
            used += size
            count += 1
        shown[index] = count
        remaining = max(0, remaining - used)
    order = sorted((index for index in range(len(tables)) if not tables[index].primary), key=lambda index: costs[index])
    for position, index in enumerate(order):
        table = tables[index]
        share = remaining // (len(order) - position)
        if costs[index] <= share:
            shown[index] = wanted[index]
            remaining -= costs[index]
            continue
        used = table.header_bytes
        count = 0
        for row in table.rows[: wanted[index]]:
            size = table.row_bytes(row)
            if used + size > share and count >= min(MIN_ROWS, wanted[index]):
                break
            used += size
            count += 1
        shown[index] = count
        remaining = max(0, remaining - used)
    return shown


# ------------------------------------------------------------------- auto


@dataclass(frozen=True)
class Spec:
    """What the generic renderer leaves out and how it orders what is left."""

    #: Keys never shown, at any depth, or a dotted path from the root (``a.b``): bookkeeping.
    drop: frozenset[str] = frozenset()
    #: Columns that come first, in this order, when a table has them.
    first: tuple[str, ...] = ("id", "name", "key", "reference")
    #: A table keeps at most this many rows (before the byte budget); ``None``: no cap.
    rows: int | None = None
    budget: int = DEFAULT_BUDGET
    cell_limit: int = CELL_LIMIT
    #: ``{section: total key}``: where a table's total lives in the body (``total`` for ``rows``).
    totals: Mapping[str, str] = field(default_factory=dict)
    #: The ``more:`` text, given the body; ``None`` when there is nothing more to ask for.
    more: Callable[[Mapping[str, Any]], str | None] | None = None
    #: The ``more:`` text printed only when a section was cut (``narrow the query``).
    more_cut: str | None = None
    #: Rename a key in the output (``jobId`` as ``job``).
    rename: Mapping[str, str] = field(default_factory=dict)
    #: Reshape the body before it is rendered (turn ``is_active: false`` into ``inactive``, say).
    prep: Callable[[dict[str, Any]], dict[str, Any]] | None = None


def auto(data: Any, spec: Spec | None = None, *, out: Output | None = None) -> Output:
    """``data`` (a route body) as an ``Output``: scalars, flattened objects, tables."""

    spec = spec or Spec()
    out = out or Output()
    if isinstance(data, dict):
        _object(out, spec.prep(data) if spec.prep else data, "", "", spec)
    elif isinstance(data, list):
        _list(out, "items", data, "items", spec)
    elif not empty(data):
        out.line(cell(data, limit=spec.cell_limit))
    if spec.more is not None and isinstance(data, dict):
        out.more = _spec_more(spec.more, data)
    elif spec.more_cut:
        out.more = spec.more_cut
    return out


def _spec_more(more: Callable[[Mapping[str, Any]], str | None], data: Mapping[str, Any]) -> Callable[["Output"], str | None]:
    return lambda out: more(data)


def dropped(spec: Spec, key: str, path: str) -> bool:
    return key in spec.drop or path in spec.drop


def _object(out: Output, data: Mapping[str, Any], prefix: str, path: str, spec: Spec) -> None:
    pending: list[tuple[str, list[Any], str]] = []
    ordered = data.items() if path else sorted(data.items(), key=lambda entry: spec.first.index(entry[0]) if entry[0] in spec.first else len(spec.first))
    for key, value in ordered:
        here = f"{path}.{key}" if path else key
        if dropped(spec, key, here) or empty(value):
            continue
        name = prefix + spec.rename.get(key, key)
        if isinstance(value, dict) and len(value) >= 3 and all(isinstance(item, dict) for item in value.values()):
            pending.append((name, [{"key": inner, **item} for inner, item in value.items()], here))
        elif isinstance(value, dict):
            _object(out, value, name + ".", here, spec)
        elif isinstance(value, list):
            if all(isinstance(item, dict) for item in value):
                pending.append((name, value, here))
            else:
                out.line(f"{name}: {items(value, cap=LIST_CAP)}")
        else:
            out.line(f"{name}: {cell(value, limit=spec.cell_limit)}")
    for name, value, here in pending:
        total = data.get(spec.totals[name]) if name in spec.totals else None
        _list(out, name, value, here, spec, total=total if isinstance(total, int) else None)


def _flatten(row: Mapping[str, Any], prefix: str, path: str, spec: Spec, depth: int = 0) -> dict[str, Any]:
    flat: dict[str, Any] = {}
    for key, value in row.items():
        here = f"{path}.{key}" if path else key
        if dropped(spec, key, here):
            continue
        name = prefix + spec.rename.get(key, key)
        if isinstance(value, dict) and depth < 2 and value:
            flat.update(_flatten(value, name + ".", here, spec, depth + 1))
        else:
            flat[name] = value
    return flat


def _list(out: Output, name: str, rows: list[dict[str, Any]], path: str, spec: Spec, *, total: int | None = None) -> None:
    columns, body, children = _rows(rows, path, spec)
    if not body:
        if rows:
            out.line(f"{name} {total if total is not None else len(rows)}")
        else:
            out.line(f"{name} {total if total is not None else 0}")
        return
    lines: list[str] = []
    for column in list(columns):
        values = [row.get(column) for row in body]
        if len(body) >= MIN_ROWS + 1 and values[0] not in _EMPTY and all(value == values[0] for value in values):
            lines.append(f"{name}.{column}: {cell(values[0], limit=spec.cell_limit)}")
            columns.remove(column)
    for line in lines:
        out.line(line)
    shown_rows = [[row.get(column) for column in columns] for row in body]
    out.table(name, columns, shown_rows, total=total, limit=spec.rows)
    for child_name, child_rows in children.items():
        child_path = f"{path}.{child_name}"
        _list_children(out, child_name, child_rows, child_path, spec)


def _rows(
    rows: list[dict[str, Any]], path: str, spec: Spec
) -> tuple[list[str], list[dict[str, Any]], dict[str, list[tuple[Any, dict[str, Any]]]]]:
    """``(columns, flat rows, child sections)`` for a list of objects; empty columns are gone."""

    flat_rows: list[dict[str, Any]] = []
    children: dict[str, list[tuple[Any, dict[str, Any]]]] = {}
    for row in rows:
        flat = _flatten(row, "", path, spec)
        for key in list(flat):
            value = flat[key]
            if isinstance(value, list) and value and all(isinstance(item, dict) for item in value):
                parent = next((flat.get(column) for column in spec.first if flat.get(column) not in _EMPTY), len(flat_rows))
                children.setdefault(key, []).extend((parent, item) for item in value)
                flat[key] = len(value)
            elif isinstance(value, dict):
                flat[key] = json.dumps(value, ensure_ascii=False, separators=(",", ":"), default=str)
        flat_rows.append(flat)
    seen: list[str] = []
    for flat in flat_rows:
        for key in flat:
            if key not in seen:
                seen.append(key)
    live = [key for key in seen if any(not empty(flat.get(key)) for flat in flat_rows)]
    ordered = [key for key in spec.first if key in live] + [key for key in live if key not in spec.first]
    return ordered, flat_rows, children


def _list_children(out: Output, name: str, pairs: list[tuple[Any, dict[str, Any]]], path: str, spec: Spec) -> None:
    rows = [{"of": parent, **item} for parent, item in pairs]
    first = Spec(
        drop=spec.drop,
        first=("of", *spec.first),
        rows=spec.rows,
        budget=spec.budget,
        cell_limit=spec.cell_limit,
        rename=spec.rename,
    )
    _list(out, name, rows, path, first)


def page_more(tool: str, section: str, arguments: Mapping[str, Any], next_cursor: Any, *, cursor: str = "cursor") -> Callable[[Output], str | None]:
    """The ``more:`` line of a paged tool.

    A cursor starts after the whole page, so rows this renderer cut from the page would be
    skipped by it: then the line asks again for a page that fits (``limit=<shown>``, same cursor).
    Otherwise it names the next cursor, or nothing when this was the last page.
    """

    here = arguments.get(cursor)

    def more(out: Output) -> str | None:
        cut = out.cut.get(section)
        if cut:
            return f"{tool}(limit={cut[0]}" + (f", {cursor}={here}" if here else "") + ")"
        return f"{tool}({cursor}={next_cursor})" if next_cursor else None

    return more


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
    "Output",
    "Spec",
    "Table",
    "auto",
    "cell",
    "duplicates",
    "empty",
    "error_line",
    "items",
    "long_text",
    "number",
    "page_more",
    "revision_line",
    "part",
    "pin",
    "present_auto",
    "renders",
    "text_result",
]
