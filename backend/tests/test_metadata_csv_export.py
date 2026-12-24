"""The metadata CSV export streams size-bounded chunks with unchanged content."""

from __future__ import annotations

import csv
import io
import json
import math
from contextlib import contextmanager
from types import SimpleNamespace
from typing import Any, Iterable, Iterator

import pytest

from app.services.catalog.metadata_csv import CSV_EXPORT_CHUNK_CHARS, CatalogMetadataCsv
from app.services.component_catalog_domain import ComponentCatalogDomainService

FIELDS = [
    {"key": "value", "storage_key": "value", "storage_kind": "column", "type": "text"},
    {"key": "note", "storage_key": "note", "storage_kind": "extra", "type": "text"},
]
AWKWARD = ('say "10k", 1%', "line one\nline two\r\nline three", "10 k\u03a9 \u00b5F \u6297\u5668 \U0001f50c", "")


def _rows(count: int) -> list[dict[str, Any]]:
    return [
        {
            "component_id": f"component-{index}",
            "id": f"revision-{index}",
            "version": 1,
            "release_status": "open",
            "value": AWKWARD[index % len(AWKWARD)],
            "extra_fields": json.dumps({"note": AWKWARD[(index + 1) % len(AWKWARD)]}),
        }
        for index in range(count)
    ]


def _export(rows: Iterable[dict[str, Any]]) -> Iterator[str]:
    """Run the service's own export over ``rows`` instead of a database."""

    @contextmanager
    def connect() -> Iterator[Any]:
        yield SimpleNamespace(iter_rows=lambda sql, batch_size: iter(rows))

    service = SimpleNamespace(
        initialize=lambda: None,
        list_metadata_fields=lambda: FIELDS,
        _metadata_csv=CatalogMetadataCsv(),
        _connect=connect,
    )
    return ComponentCatalogDomainService.iter_metadata_csv(service)  # type: ignore[arg-type]


def _one_write_per_row(rows: list[dict[str, Any]]) -> str:
    prepared = CatalogMetadataCsv.prepare_export(FIELDS)
    return CatalogMetadataCsv.render_header(prepared) + "".join(
        CatalogMetadataCsv.render_row(prepared, row) for row in rows
    )


def test_chunk_count_follows_size_not_rows() -> None:
    rows = _rows(5000)
    header, *chunks = _export(rows)
    longest_row = max(len(_one_write_per_row([row])) for row in rows[: len(AWKWARD) * 2]) + 10

    assert header == _one_write_per_row([])
    assert len(chunks) <= math.ceil(sum(map(len, chunks)) / CSV_EXPORT_CHUNK_CHARS)
    assert all(CSV_EXPORT_CHUNK_CHARS <= len(chunk) < CSV_EXPORT_CHUNK_CHARS + longest_row for chunk in chunks[:-1])


def test_joined_output_is_byte_identical_to_one_write_per_row() -> None:
    rows = _rows(3000)
    joined = "".join(_export(rows))

    assert joined.encode("utf-8") == _one_write_per_row(rows).encode("utf-8")
    parsed = list(csv.DictReader(io.StringIO(joined, newline="")))
    assert len(parsed) == len(rows)
    assert {row["value"].removeprefix("\u200b") for row in parsed} == set(AWKWARD)


def test_empty_library_exports_only_the_header() -> None:
    assert list(_export([])) == [_one_write_per_row([])]


def test_header_is_sent_before_any_row_is_read() -> None:
    def unread() -> Iterator[dict[str, Any]]:
        raise AssertionError("rows were read before the header was sent")
        yield {}

    stream = _export(unread())
    assert next(stream) == _one_write_per_row([])
    with pytest.raises(AssertionError):
        next(stream)


def test_rows_are_pulled_one_chunk_at_a_time() -> None:
    pulled = 0

    def counted() -> Iterator[dict[str, Any]]:
        nonlocal pulled
        for row in _rows(5000):
            pulled += 1
            yield row

    stream = _export(counted())
    next(stream)
    assert pulled == 0
    next(stream)
    assert 0 < pulled < 2500
