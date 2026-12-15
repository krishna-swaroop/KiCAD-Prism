"""Organization BOM presets: one BOM layout an administrator defines for every project.

A preset is what KiCad's own BOM preset holds, minus the per-schematic
storage: ordered columns (a symbol field and the header printed for it), the
fields lines are grouped by, the sort field (always ascending: KiCad 10.0's
``--sort-asc`` dies with ``bad_any_cast`` whatever value it is given), a
filter and whether do-not-populate parts are left out. ``kicad-cli sch export bom`` cannot read a preset that is
not saved in the schematic, so a build passes the preset as explicit flags
(:func:`cli_argv`), as it already does for KiCad's built-in presets.

A build never reads the table: the request snapshots the preset's definition
(:func:`definition`) into the build's configuration, so editing or deleting a
preset leaves earlier builds reproducible.
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Any, Mapping

from app.core.errors import Invalid

#: Names Release Studio already gives a meaning; an organization preset cannot take one.
RESERVED_NAMES = frozenset(
    {"current project settings", "grouped by value", "grouped by value and footprint", "attributes"}
)
MAX_COLUMNS = 60
MAX_TEXT = 200
#: ``kicad-cli`` takes ``--fields``/``--labels``/``--group-by`` as comma lists.
_FORBIDDEN = re.compile(r"[,\r\n\t\x00]")
#: KiCad's generated fields, written bare or as ``${NAME}``.
GENERATED_FIELDS = (
    "ITEM_NUMBER",
    "QUANTITY",
    "DNP",
    "EXCLUDE_FROM_BOM",
    "EXCLUDE_FROM_BOARD",
    "EXCLUDE_FROM_SIM",
    "EXCLUDE_FROM_POS_FILES",
)


@dataclass(frozen=True)
class Column:
    field: str
    label: str


@dataclass(frozen=True)
class Preset:
    name: str
    description: str
    columns: tuple[Column, ...]
    group_by: tuple[str, ...]
    sort_field: str
    filter: str
    exclude_dnp: bool


def _text(value: Any, what: str, *, required: bool = True, max_length: int = MAX_TEXT) -> str:
    if value is None:
        value = ""
    if not isinstance(value, str):
        raise Invalid(f"{what} must be text")
    text = value.strip()
    if required and not text:
        raise Invalid(f"{what} is required")
    if len(text) > max_length:
        raise Invalid(f"{what} is longer than {max_length} characters")
    return text


def _list_item(value: Any, what: str) -> str:
    text = _text(value, what)
    if _FORBIDDEN.search(text):
        raise Invalid(f"{what} cannot contain a comma, tab or line break: {text!r}")
    return text


def _field_name(value: Any, what: str) -> str:
    """A symbol field, with KiCad's generated fields written one way (``${QUANTITY}``)."""

    text = _list_item(value, what)
    bare = text[2:-1] if text.startswith("${") and text.endswith("}") else text
    if bare.upper() in GENERATED_FIELDS:
        return "${" + bare.upper() + "}"
    return text


def validate(raw: Mapping[str, Any]) -> Preset:
    """A preset from an API body or a stored row. Raises ``Invalid`` with what is wrong."""

    name = _text(raw.get("name"), "Name", max_length=120)
    if name.casefold() in RESERVED_NAMES:
        raise Invalid(f"{name} is a KiCad preset name; choose another")
    columns_raw = raw.get("columns")
    if not isinstance(columns_raw, list) or not columns_raw:
        raise Invalid("A preset needs at least one column")
    if len(columns_raw) > MAX_COLUMNS:
        raise Invalid(f"A preset has at most {MAX_COLUMNS} columns")
    columns: list[Column] = []
    seen_labels: set[str] = set()
    for index, item in enumerate(columns_raw, start=1):
        if not isinstance(item, Mapping):
            raise Invalid(f"Column {index} must have a field and a label")
        field = _field_name(item.get("field"), f"Column {index} field")
        label = _list_item(item.get("label") or field, f"Column {index} label")
        if label.casefold() in seen_labels:
            raise Invalid(f"Two columns are labelled {label}")
        seen_labels.add(label.casefold())
        columns.append(Column(field=field, label=label))
    group_raw = raw.get("group_by") or []
    if not isinstance(group_raw, list):
        raise Invalid("Group by must be a list of fields")
    group_by = tuple(dict.fromkeys(_field_name(item, "Group by field") for item in group_raw))
    sort_field = _field_name(raw.get("sort_field") or "Reference", "Sort field")
    exclude_dnp = raw.get("exclude_dnp", False)
    if not isinstance(exclude_dnp, bool):
        raise Invalid("Exclude DNP must be true or false")
    return Preset(
        name=name,
        description=_text(raw.get("description"), "Description", required=False, max_length=2000),
        columns=tuple(columns),
        group_by=group_by,
        sort_field=sort_field,
        filter=_text(raw.get("filter"), "Filter", required=False, max_length=500),
        exclude_dnp=exclude_dnp,
    )


def definition(preset: Preset) -> dict[str, Any]:
    """The JSON a build snapshots: everything that decides the exported file, nothing else."""

    return {
        "name": preset.name,
        "columns": [{"field": column.field, "label": column.label} for column in preset.columns],
        "group_by": list(preset.group_by),
        "sort_field": preset.sort_field,
        "filter": preset.filter,
        "exclude_dnp": preset.exclude_dnp,
    }


def cli_argv(snapshot: Mapping[str, Any]) -> tuple[str, ...]:
    """``kicad-cli sch export bom`` flags for a snapshotted definition."""

    preset = validate(snapshot)
    argv = [
        "--fields",
        ",".join(column.field for column in preset.columns),
        "--labels",
        ",".join(column.label for column in preset.columns),
        "--group-by",
        ",".join(preset.group_by),
        "--sort-field",
        preset.sort_field,
    ]
    if preset.filter:
        argv.extend(("--filter", preset.filter))
    if preset.exclude_dnp:
        argv.append("--exclude-dnp")
    return tuple(argv)
