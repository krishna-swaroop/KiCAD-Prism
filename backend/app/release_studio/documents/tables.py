"""Rendering projections: board facts as drawable tables (D4).

Every value here comes from an R5 projection, which in turn comes from KiCad's
own data -- ``ComputeBoardStatistics`` for the statistics and the board file's
own stackup for the layers.  Nothing is re-derived from geometry, because a
drawing that disagrees with the board it documents is worse than no drawing.
"""

from __future__ import annotations

import re
from typing import Any, Mapping, Sequence

from app.release_studio.documents.fonts import (
    DEFAULT_TYPOGRAPHY,
    unsupported_codepoints,
)
from app.release_studio.documents.layout import Table, _cell_gutter, fit_text, text_width


def _mm(value: Any, digits: int = 3) -> str:
    try:
        return f"{float(value):.{digits}f}"
    except (TypeError, ValueError):
        return "—"


def _text(value: Any) -> str:
    if value is None or value == "":
        return "—"
    return str(value)


def _drill_rows(stats: Mapping[str, Any]) -> list[Mapping[str, Any]]:
    """`drill_holes` is a *list* of hole groups, not a summary object."""

    holes = stats.get("drill_holes")
    return [item for item in holes if isinstance(item, Mapping)] if isinstance(holes, list) else []


def _yes_no(value: Any) -> str:
    """KiCad's own `_( "Yes" ) : _( "No" )` for a boolean characteristic."""

    return "Yes" if value else "No"


#: The rows `Build_Board_Characteristics_Table` emits, in its order, with its
#: labels (`board_characteristics_table.cpp:78-134`).  Kept as data rather than
#: inline so the conformance test can compare this list against the labels it
#: parses out of the pinned KiCad source, and so a KiCad change that reorders or
#: renames a row fails a test instead of quietly making our sheet disagree.
KICAD_CHARACTERISTIC_LABELS: tuple[str, ...] = (
    "Copper layer count",
    "Board thickness",
    "Board overall dimensions",
    "Min track/spacing",
    "Min hole diameter",
    "Copper finish",
    "Impedance control",
    "Castellated pads",
    "Press-fit pads",
    "Plated board edge",
    "Edge card connectors",
)


def board_characteristics(
    stats: Mapping[str, Any], stackup: Mapping[str, Any]
) -> tuple[tuple[str, str], ...]:
    """Board characteristics as KiCad itself renders them.

    This is a *reproduction* of `Build_Board_Characteristics_Table`
    (`board_characteristics_table.cpp:34`), not an interpretation of it: same
    rows, same order, same labels, same value strings.  A fabricator who opens
    the board in KiCad and inserts its characteristics table has to see the same
    text as the released sheet, or one of the two is lying about the board.

    Both sides are cheap to keep aligned because both read the same numbers.
    KiCad's table calls `ComputeBoardStatistics()`; so does
    `pcb export stats --format json`, and it formats through the same
    `MessageTextFromValue`.  The values are therefore passed through *as KiCad
    wrote them* -- "38.0000 mm", never a float we re-render -- since
    re-formatting is exactly how the two renderings would start to diverge.

    The three facts the statistics JSON does not carry come from the stackup,
    which is where KiCad's table reads them from too.
    """

    board = stats.get("board") or {}
    pads = stats.get("pads") or {}
    settings = stackup.get("settings") or {}

    # `wxString::Format( "%s x %s" )` -- a lowercase ASCII x, not a multiplication
    # sign.  Trivial, and exactly the kind of difference "string-for-string"
    # exists to catch.
    dimensions = f"{_text(board.get('width'))} x {_text(board.get('height'))}"
    track_spacing = (
        f"{_text(board.get('min_track_width'))} / {_text(board.get('min_track_clearance'))}"
    )

    # `edge_connector` is absent when unconstrained, "yes" when in use, and
    # "bevelled" when bevelled (`board_stackup.cpp:808`); KiCad's table renders
    # those three as "No", "Yes", and "Yes, Bevelled".
    edge_connector = str(settings.get("edge_connector") or "").strip().lower()
    connectors = {
        "": "No",
        "yes": "Yes",
        "bevelled": "Yes, Bevelled",
    }.get(edge_connector, "Yes")

    return (
        ("Copper layer count", _text(stackup.get("copper_layer_count"))),
        ("Board thickness", _text(board.get("board_thickness"))),
        ("Board overall dimensions", dimensions),
        ("Min track/spacing", track_spacing),
        ("Min hole diameter", _text(board.get("min_drill_diameter"))),
        ("Copper finish", _text(settings.get("copper_finish"))),
        ("Impedance control", _yes_no(settings.get("dielectric_constraints"))),
        ("Castellated pads", _yes_no(pads.get("castellated"))),
        ("Press-fit pads", _yes_no(pads.get("press_fit"))),
        ("Plated board edge", _yes_no(settings.get("edge_plating"))),
        ("Edge card connectors", connectors),
    )


def board_summary(
    stats: Mapping[str, Any],
    *,
    placements: Sequence[Mapping[str, Any]] | None = None,
) -> tuple[tuple[str, str], ...]:
    """Facts a release cover wants that KiCad's characteristics table omits.

    Kept apart from :func:`board_characteristics` on purpose.  That table has a
    conformance obligation to KiCad's own rendering, so anything Prism wants to
    add to it is really a second table -- adding rows there would break the
    correspondence it exists to maintain.
    """

    board = stats.get("board") or {}
    holes = _drill_rows(stats)
    components = (stats.get("components") or {}).get("total") or {}
    pads = stats.get("pads") if isinstance(stats.get("pads"), Mapping) else {}
    total_holes = sum(int(item.get("count") or 0) for item in holes)

    # The total and its front/back split come from the same KiCad statistics,
    # so they always add up. The position file is a different set: it leaves
    # out footprints marked "exclude from position files", so it gets its own,
    # plainly named row rather than silently replacing the split (JTYU-OBC:
    # 479 / 503 of 982 components, 899 in the position file).
    front = components.get("front")
    back = components.get("back")
    placed = len(placements) if placements else None

    smd = pads.get("smd")
    through_hole = pads.get("through_hole")
    pad_total = None
    if isinstance(smd, (int, float)) or isinstance(through_hole, (int, float)):
        pad_total = int(smd or 0) + int(through_hole or 0) + int(pads.get("npth") or 0)

    rows: list[tuple[str, str]] = [
        ("Board area", _text(board.get("area"))),
        ("Components", _text(components.get("total"))),
        ("Front / back", f"{_text(front)} / {_text(back)}"),
    ]
    if placed is not None:
        rows.append(("In position file", _text(placed)))
    rows.append(("Pads (SMD / TH)", f"{_text(smd)} / {_text(through_hole)}"))
    if pad_total is not None:
        rows.append(("Pads total", _text(pad_total)))
    rows.extend(
        (
            ("Drilled holes", _text(total_holes or None)),
            ("Distinct drills", _text(len(holes) or None)),
        )
    )
    return tuple(rows)


def release_board_characteristics(
    stats: Mapping[str, Any],
    stackup: Mapping[str, Any],
    fields: Mapping[str, Any] | None = None,
) -> tuple[tuple[str, str], ...]:
    """Cover characteristics. Release specs live in :func:`manufacturing_spec`."""

    _ = fields
    return board_characteristics(stats, stackup)


def manufacturing_spec(fields: Mapping[str, Any] | None = None) -> tuple[tuple[str, str], ...]:
    """IPC class and board-finish callouts for the cover manufacturing table."""

    configured = fields or {}
    return (
        ("Manufacturing IPC class", _text(configured.get("manufacturing_ipc_class"))),
        ("Assembly IPC class", _text(configured.get("assembly_ipc_class"))),
        ("Solder mask colour", _text(configured.get("solder_mask_colour"))),
        ("Silkscreen colour", _text(configured.get("silkscreen_colour"))),
        ("Via treatment", _text(configured.get("via_treatment"))),
    )


def variant_table_is_empty(variants: Mapping[str, Any]) -> bool:
    """True when there is nothing useful to show in the variants panel."""

    names = list(variants.get("variants") or [])
    return not names and not variants.get("diverged")


def revision_history_table(
    releases: Sequence[Mapping[str, Any]],
    *,
    limit: int = 10,
    width: float = 110.0,
) -> Table:
    """Git tag / release history for the cover.

    An untagged project gets a stated fact rather than a missing column.  A
    table that vanishes reads as history the sheet failed to load, which is a
    different and more alarming thing than a design that has never been tagged
    -- the same reason `variant_table` does not disappear either.
    """

    rows: list[tuple[str, ...]] = []
    for entry in list(releases)[:limit]:
        tag = _text(entry.get("tag") or entry.get("name"))
        date = str(entry.get("date") or "")
        if "T" in date:
            date = date.split("T", 1)[0]
        message = str(entry.get("message") or "").strip().splitlines()[0] if entry.get("message") else ""
        if len(message) > 72:
            message = message[:71].rstrip() + "…"
        commit = str(entry.get("commit_hash") or entry.get("full_hash") or "")[:7]
        rows.append((tag, date or "—", commit or "—", message or "—"))
    if not rows:
        rows.append(("no tagged revisions", "—", "—", "this is the first release of record"))
    # Proportioned to the column it sits in rather than fixed: a table wider
    # than its neighbours puts its header rule through whatever is beside it.
    share = width / 130.0
    return Table(
        title="REVISION HISTORY",
        columns=("Tag", "Date", "Commit", "Message"),
        rows=tuple(rows),
        widths=(28.0 * share, 22.0 * share, 16.0 * share, 64.0 * share),
        align=("start", "start", "start", "start"),
    )


def impedance_spec_table(rows: Sequence[Mapping[str, Any]]) -> Table:
    """Controlled-impedance callouts typeset from the imported CSV."""

    body = []
    for row in rows:
        body.append(
            (
                _text(row.get("Type")),
                _text(row.get("Name")),
                _text(row.get("Layer pair")),
                _text(row.get("Target Z (Ω)") or row.get("Target Z")),
                _text(row.get("Tolerance (Ω)") or row.get("Tolerance")),
                _text(row.get("Width (mm)") or row.get("Width")),
                _text(row.get("Spacing (mm)") or row.get("Spacing")),
                _text(row.get("Notes")),
            )
        )
    return Table(
        title="CONTROLLED IMPEDANCE",
        columns=("Type", "Name", "Pair", "Z", "Tol", "W", "S", "Notes"),
        rows=tuple(body),
        widths=(14.0, 22.0, 28.0, 14.0, 14.0, 14.0, 14.0, 40.0),
        align=("start", "start", "start", "start", "start", "start", "start", "start"),
    )


_BOM_COLUMNS: tuple[tuple[str, tuple[str, ...]], ...] = (
    ("Reference", ("Reference", "Refs", "Ref")),
    ("Qty", ("Qty", "Quantity", "QUANTITY", "${QUANTITY}")),
    ("Value", ("Value",)),
    ("Manufacturer", ("Manufacturer", "Mfr", "MFR")),
    ("MPN", ("Manufacturer Part Number", "MPN", "Mfr Part Number", "Mfr Part")),
    ("Footprint", ("Footprint",)),
    ("Datasheet", ("Datasheet",)),
    ("DNP", ("DNP", "${DNP}")),
)
_BOM_WIDTHS = (28.0, 12.0, 22.0, 28.0, 32.0, 42.0, 48.0, 12.0)


def _bom_header_index(headers: Sequence[str], aliases: Sequence[str]) -> int | None:
    lookup = {str(name).strip().casefold(): index for index, name in enumerate(headers)}
    for alias in aliases:
        index = lookup.get(alias.casefold())
        if index is not None:
            return index
    return None


#: Type sizes an exported BOM tries, largest first, until every header fits its column on one line.
_BOM_FONTS = (2.2, 2.0, 1.8)
#: The widest a column asks for: a longer cell wraps (two lines) and then ends in an ellipsis.
_BOM_MAX_COLUMN = 45.0
#: A typical value this wide or narrower is shown whole, on one line.
_BOM_SHORT_VALUE = 24.0


def _exported_bom_widths(
    columns: Sequence[str], rows: Sequence[Sequence[str]], available: float
) -> tuple[tuple[float, ...], float]:
    """Column widths for the BOM exactly as exported, and the type size they were measured at.

    A header always gets room for its own text (no ``Ma…``), a cell the room of its typical value
    (the 90th percentile, up to :data:`_BOM_MAX_COLUMN`), and what is left is shared in proportion. The
    type steps down while the headers alone do not fit the sheet's width; below the smallest the
    columns shrink together.
    """

    for font in _BOM_FONTS:
        reserved = 2 * _cell_gutter(font)
        heads = [text_width(name, font, bold=True) + reserved + 0.4 for name in columns]
        if sum(heads) <= available or font == _BOM_FONTS[-1]:
            break
    typical: list[float] = []
    for index in range(len(columns)):
        measured = sorted(text_width(row[index], font) + reserved + 0.4 for row in rows)
        typical.append(measured[min(len(measured) - 1, int(len(measured) * 0.9))] if measured else 0.0)
    # A short value is never broken mid-word to make room: it keeps its width before a long one gets any.
    shorts = [size if size <= _BOM_SHORT_VALUE else 0.0 for size in typical]
    floors = list(heads)
    room = available - sum(heads)
    for index in sorted(range(len(heads)), key=lambda i: max(heads[i], shorts[i]) - heads[i]):
        need = max(heads[index], shorts[index]) - heads[index]
        if need <= room:
            floors[index] += need
            room -= need
    wants = [max(floor, min(size, _BOM_MAX_COLUMN)) for floor, size in zip(floors, typical)]
    if sum(floors) >= available:
        scale = available / sum(floors)
        return tuple(round(floor * scale, 2) for floor in floors), font
    if sum(wants) <= available:
        scale = available / sum(wants)
        return tuple(round(want * scale, 2) for want in wants), font
    spare = (available - sum(floors)) / (sum(wants) - sum(floors))
    return tuple(round(floor + (want - floor) * spare, 2) for floor, want in zip(floors, wants)), font


def _exported_bom_table(
    headers: Sequence[str], rows: Sequence[Sequence[str]], width: float | None = None
) -> Table:
    """The BOM exactly as exported: the CSV's columns, order and headers, across the sheet's width."""

    columns = tuple(str(name).strip() or "—" for name in headers)
    count = len(columns)
    mapped: list[tuple[str, ...]] = []
    for row in rows:
        cells = [str(row[index]).strip() if index < len(row) else "" for index in range(count)]
        mapped.append(tuple(cell or "—" for cell in cells))
    if not mapped:
        mapped.append(tuple("—" for _ in columns))
    widths, font = _exported_bom_widths(columns, mapped, width or sum(_BOM_WIDTHS))
    return Table(
        title="BILL OF MATERIALS",
        columns=columns,
        rows=tuple(mapped),
        widths=widths,
        align=tuple("start" for _ in columns),
        bordered=True,
        max_cell_lines=2,
        cell_family="sans",
        font_size=font,
        row_height=round(4.0 * font / _BOM_FONTS[0], 2),
    )


def bom_schedule_table(
    headers: Sequence[str],
    rows: Sequence[Sequence[str]],
    *,
    as_exported: bool = False,
    width: float | None = None,
) -> Table:
    """BOM as a bordered schedule: Qty second, manufacturer columns, tight wrap.

    ``as_exported`` prints the CSV's own columns instead of the fixed schedule:
    an organization BOM preset chose them, so the sheet keeps its layout.
    """

    if as_exported and headers:
        return _exported_bom_table(headers, rows, width)
    mapped: list[tuple[str, ...]] = []
    for row in rows:
        cells: list[str] = []
        for _label, aliases in _BOM_COLUMNS:
            index = _bom_header_index(headers, aliases)
            value = str(row[index]).strip() if index is not None and index < len(row) else ""
            cells.append(value or "—")
        mapped.append(tuple(cells))
    if not mapped:
        mapped.append(tuple("—" for _ in _BOM_COLUMNS))
    columns = tuple(label for label, _aliases in _BOM_COLUMNS)
    return Table(
        title="BILL OF MATERIALS",
        columns=columns,
        rows=tuple(mapped),
        widths=_BOM_WIDTHS,
        align=tuple("start" for _ in columns),
        bordered=True,
        max_cell_lines=2,
        cell_family="sans",
        font_size=2.2,
        row_height=4.0,
    )


def stackup_table(stackup: Mapping[str, Any], *, highlight: str = "") -> Table:
    """The layer stack, outside in, exactly as the board file declares it.

    ``highlight`` marks the layer the current page plots, so a reader working
    through a multi-page fabrication document always knows where they are.  The
    mark is a leading arrow rather than a bold weight because the table is set
    in one weight and a second one would not survive the scale ladder.
    """

    marker = highlight.strip().lower()
    rows: list[tuple[str, ...]] = []
    for layer in stackup.get("layers") or []:
        thickness = layer.get("thickness")
        name = str(layer.get("user_name") or layer.get("name") or "")
        shown = f"> {name}" if marker and name.strip().lower() == marker else name
        rows.append(
            (
                _text(shown),
                _text(layer.get("kind") or layer.get("type")),
                _mm(thickness, 4) if thickness is not None else "—",
                _text(layer.get("material")),
                _text(layer.get("epsilon_r")),
            )
        )
    return Table(
        title="LAYER STACKUP",
        columns=("Layer", "Type", "Thickness mm", "Material", "Er"),
        rows=tuple(rows),
        widths=(42.0, 20.0, 24.0, 34.0, 12.0),
        align=("start", "start", "end", "start", "end"),
    )


def drill_table(stackup: Mapping[str, Any], stats: Mapping[str, Any]) -> Table:
    """Via spans and hole counts by diameter.

    Both facts a fabricator asks for first: which layer pairs are drilled, and
    how many holes of each size there are.
    """

    rows: list[tuple[str, ...]] = []
    for entry in _drill_rows(stats):
        rows.append(
            (
                _text(entry.get("source")),
                # An arrow would be nicer, but it is outside WinAnsi and the PDF
                # backend can only emit what the base-14 fonts encode -- so the
                # two renderings of this sheet would show different text.
                f"{_text(entry.get('start_layer'))} - {_text(entry.get('stop_layer'))}",
                _drill_size(entry),
                "yes" if entry.get("plated") else "no",
                _text(entry.get("count")),
            )
        )
    # Ordering is the projection's, which is KiCad's; a re-sort here would make
    # two builds of the same board differ for presentational reasons only.
    return Table(
        title="DRILL SCHEDULE",
        columns=("Source", "Span", "Drill", "Plated", "Count"),
        rows=tuple(rows),
        widths=(18.0, 34.0, 22.0, 16.0, 14.0),
        align=("start", "start", "end", "middle", "end"),
    )


def _drill_size(entry: Mapping[str, Any]) -> str:
    """A round hole's diameter, or a slot's length by width.

    KiCad's statistics group slots by both sizes (``shape: "Slot"``); printing
    only ``x_size`` would read as a round hole of the slot's length.
    """

    x_size = _text(entry.get("x_size"))
    y_size = entry.get("y_size")
    if str(entry.get("shape") or "").casefold() != "slot" or not y_size or y_size == entry.get("x_size"):
        return x_size
    unit = " mm"
    length = x_size[: -len(unit)] if x_size.endswith(unit) else x_size
    return f"{length} x {_text(y_size)}"


def via_statistics_table(stackup: Mapping[str, Any]) -> Table:
    """Via technology and layer-span counts for the drill drawing."""

    rows: list[tuple[str, ...]] = []
    spans = stackup.get("via_spans") if isinstance(stackup.get("via_spans"), list) else []
    for entry in spans:
        if not isinstance(entry, Mapping):
            continue
        start = _text(entry.get("start_layer"))
        stop = _text(entry.get("stop_layer"))
        rows.append((
            _text(entry.get("via_type")).replace("_", " ").title(),
            f"{start} - {stop}",
            _text(entry.get("span_layer_count")),
            _text(entry.get("count")),
        ))
    if not rows:
        counts = stackup.get("via_type_counts") if isinstance(stackup.get("via_type_counts"), Mapping) else {}
        rows.extend(
            (str(via_type).replace("_", " ").title(), "—", "—", _text(count))
            for via_type, count in counts.items()
            if isinstance(count, (int, float)) and count
        )
    if not rows:
        rows.append(("No vias", "—", "—", "0"))
    return Table(
        title="VIA STATISTICS",
        columns=("Type", "Span", "Layers", "Count"),
        rows=tuple(rows),
        widths=(22.0, 34.0, 16.0, 16.0),
        align=("start", "start", "end", "end"),
    )


def variant_table(variants: Mapping[str, Any], selected: str) -> Table:
    """Declared variants, marking the one this release was built for.

    A project with no variants gets a stated fact rather than a header row over
    nothing: an empty table reads as data that failed to load, which is a
    different and more alarming thing than a board that has one build.
    """

    rows: list[tuple[str, ...]] = []
    for name in variants.get("variants") or []:
        rows.append((str(name), "released" if str(name) == selected else ""))
    if variants.get("diverged"):
        # A board and schematic that disagree about the variant set is a real
        # defect, and the sheet says so rather than silently picking one.
        rows.append(("variant sets disagree", "review"))
    if not rows:
        return Table(
            title="VARIANTS",
            columns=("Variant", "Status"),
            rows=(("no variants declared", "—"),),
            widths=(52.0, 24.0),
        )
    return Table(
        title="VARIANTS",
        columns=("Variant", "Status"),
        rows=tuple(rows),
        widths=(52.0, 24.0),
    )


def member_table(members: Sequence[Mapping[str, Any]]) -> Table:
    """The released members and their digests.

    This is the sheet that makes the drawing self-describing: a recipient can
    hash the files they received and compare them here without any Prism.

    Every member is listed.  Capping the list here would decide, before the
    sheet size is known, that a release is too long to describe -- whereas
    `layout.fit_columns` knows how much room the sheet actually has and trims
    with the count stated only when it must.
    """

    rows: list[tuple[str, ...]] = []
    for member in members:
        rows.append(
            (
                _text(member.get("path")),
                _text(member.get("canonicalizer")),
                str(member.get("released_digest") or "")[:16],
            )
        )
    return Table(
        title="RELEASED MEMBERS",
        # "Canonicalizer" named Prism's internal machinery at a reader who only
        # needs to know what kind of file this is and how it was normalised.
        columns=("Path", "Type", "SHA-256 (first 16)"),
        rows=tuple(rows),
        widths=(68.0, 18.0, 30.0),
    )


def testpoints_for_side(
    testpoints: Mapping[str, Any] | Sequence[Mapping[str, Any]], side: str
) -> list[Mapping[str, Any]]:
    """The testpoints on one side, from the R5 testpoint projection."""

    rows = (
        testpoints.get("testpoints") or ()
        if isinstance(testpoints, Mapping)
        else testpoints or ()
    )
    return [
        item
        for item in rows
        if str(item.get("side") or "").lower() == side.lower()
    ]


def _designator_sort_key(reference: str) -> tuple[str, int, str]:
    """Sort ``TP2`` before ``TP10`` while leaving odd names in a stable place."""

    match = re.match(r"^([A-Za-z_]+)(\d+)$", reference.strip())
    if match:
        return (match.group(1).upper(), int(match.group(2)), "")
    return (reference.strip().upper(), 0, reference)


#: KiCad writes an overbar as ``~{TEXT}``.
_OVERBAR = re.compile(r"~\{([^}]*)\}")
_COMBINING_OVERLINE = "\u0305"


def _can_set_overbar(typography: str) -> bool:
    return not unsupported_codepoints(
        _COMBINING_OVERLINE, role="mono", typography=typography
    )


def _render_overbar(value: str, typography: str) -> str:
    """Turn ``~{RESET}`` into an overline the selected face can actually set.

    Geist has no combining overline, so the fallback is KiCad's older ``/X``
    form: a reader of a plotter drawing already knows that slash means "bar
    over the following text", and a sheet must not carry a missing glyph.
    """

    supported = _can_set_overbar(typography)

    def _run(match: re.Match[str]) -> str:
        text = match.group(1)
        if supported:
            return "".join(character + _COMBINING_OVERLINE for character in text)
        return "/" + text

    return _OVERBAR.sub(_run, value)


def _shortest_unique_suffix(net: str, peers: Sequence[str]) -> str:
    """The shortest path suffix that names this net uniquely among *peers*."""

    text = str(net or "").strip()
    if not text or "/" not in text:
        return text
    parts = [part for part in text.split("/") if part]
    if len(parts) <= 1:
        return text
    for count in range(1, len(parts) + 1):
        candidate = "/".join(parts[-count:])
        matches = [
            peer
            for peer in peers
            if peer == text or peer.endswith("/" + candidate)
        ]
        if len(matches) <= 1:
            return candidate
    return text


def _net_display(
    net: Any, peers: Sequence[str], typography: str
) -> str:
    text = str(net or "").strip()
    if not text or text == "—":
        return "—"
    return _render_overbar(_shortest_unique_suffix(text, peers), typography)


def dnp_table(designators: Sequence[Any], *, width: float = 92.0) -> Table:
    """The do-not-populate designators, as a small schedule under the legend.

    Sorted naturally (``R2`` before ``R10``) and wrapped into the column, so the
    assembly sheet can keep the note's promise that they are listed separately.
    """

    references = sorted(
        {str(item).strip() for item in designators if str(item).strip()},
        key=_designator_sort_key,
    )
    rows = ((", ".join(references),),) if references else (("—",),)
    return Table(
        title="DO NOT POPULATE",
        columns=("Designators",),
        rows=rows,
        widths=(width,),
        max_cell_lines=12,
        cell_family="mono",
    )


def testpoint_table(
    testpoints: Mapping[str, Any] | Sequence[Mapping[str, Any]],
    side: str,
    *,
    width: float = 92.0,
    typography: str = DEFAULT_TYPOGRAPHY,
) -> Table:
    """Where to put a probe: designator, net and position, for one side.

    A testpoint drawing without coordinates only says a testpoint exists
    somewhere.  These are the footprint's own board coordinates, which is what
    a probe fixture is dimensioned against.  The net is the electrical target a
    reader actually probes for; it is one line per row and ellipsized at the
    column edge rather than wrapped, because a schedule that grows a second
    line for every long net name stops being a schedule.

    The coordinates are the position file's (``assembly/positions.csv`` of the
    same release): KiCad's page origin with y pointing up, so a probe fixture
    dimensioned from either agrees. The projection carries KiCad's internal y,
    which points down; it is negated here.

    The net's hierarchical sheet path is dropped when the leaf is unique on the
    side, and otherwise reduced to the shortest unique suffix.  ``/Debugger/
    MCU_SWCLK`` is a location, not a probe target; ``MCU_SWCLK`` is.
    """

    share = width / 4.0
    # The net is the wide column; designators are short but their header is
    # not, so neither is squeezed to make room for the coordinates.
    widths = (share * 0.8, share * 1.3, share * 0.95, share * 0.95)
    # Fit the net at this table's own type size and cell gutter so a long name
    # ends in an ellipsis at the column edge instead of being clipped there.
    net_limit = max(widths[1] - 2.4 * 0.5, 1.0)
    found = sorted(
        testpoints_for_side(testpoints, side),
        key=lambda item: _designator_sort_key(str(item.get("ref") or "")),
    )
    peers = [str(item.get("net") or "").strip() for item in found]
    rows = [
        (
            str(item.get("ref") or ""),
            fit_text(
                _net_display(item.get("net"), peers, typography),
                net_limit,
                2.4,
                family="mono",
                typography=typography,
            ),
            _mm(item.get("x"), 3),
            _mm(_position_file_y(item.get("y")), 3),
        )
        for item in found
    ]
    if not rows:
        rows = [("no testpoints on this side", "—", "—", "—")]
    return Table(
        title=f"TESTPOINTS — {side.upper()}",
        columns=("Designator", "Net", "X mm", "Y mm"),
        rows=tuple(rows),
        widths=widths,
        align=("start", "start", "end", "end"),
        max_cell_lines=1,
    )


def _position_file_y(value: Any) -> Any:
    """KiCad's internal y (down) as the position file writes it (up)."""

    try:
        return -float(value) if value is not None else None
    except (TypeError, ValueError):
        return value


def key_value_table(title: str, pairs: Sequence[tuple[str, str]], *, width: float = 110.0) -> Table:
    """Render key/value pairs as a two-column table."""

    return Table(
        title=title,
        columns=("Property", "Value"),
        rows=tuple((key, value) for key, value in pairs),
        widths=(width * 0.42, width * 0.58),
    )


def notes_table(notes: Sequence[str], *, width: float = 136.0) -> Table:
    """A drawing sheet's numbered notes as a schedule for a continuation page.

    Used only when a sheet's notes cannot sit under its drawing at the set's
    ratio; the continuation page then carries them with the sheet's tables.
    """

    rows = tuple((str(index), str(note)) for index, note in enumerate(notes, start=1))
    return Table(
        title="NOTES",
        columns=("#", "Note"),
        rows=rows or (("—", "—"),),
        widths=(8.0, width - 8.0),
        align=("end", "start"),
        max_cell_lines=6,
    )
