"""Time catalog presence lookups against a catalog of realistic size (issue #157).

Seeds an empty scratch catalog database with ``--parts`` released components
(one real component built through the service, then copied in SQL), then
times what the Visualizer inspector and the Import Center do:

- one inspector click (``presence`` for one reference): stamped, matched by
  remote symbol name, matched by manufacturer part number, and not in the
  catalog;
- a whole-project resolve (the background scan) of ``--symbols`` symbols;
- an Import Center listing of ``--proposals`` candidate proposals.

The database must be empty and disposable::

    PYTHONPATH=$PWD python scripts/bench_catalog_presence.py \
        --database-url postgresql://ci:ci@127.0.0.1:55432/bench --parts 60000
"""

from __future__ import annotations

import argparse
import statistics
import tempfile
import time
from pathlib import Path
from typing import Any, Callable

from app.core.config import settings
from app.services.catalog.catalog_presence import component_summaries, proposal_catalog_matches
from app.services.catalog.placement_payloads import remote_library_nickname
from app.services.catalog.placement_stamp import PlacedSymbol, Stamp
from app.services.catalog.project_placements import CatalogProjectPlacements
from app.services.component_catalog_service_postgres import ComponentCatalogPostgresService

ACTOR = "bench@example.com"
MANUFACTURER = "Bench Parts"
LIBRARY = "Bench_Passives"

# Columns that hold an id of a copied row, or must stay unique per copy.
_SUFFIXED = {
    "components": {"id", "slug", "normalized_part_number", "current_revision_id", "released_revision_id"},
    "component_revisions": {"id", "component_id", "parent_revision_id", "mpn", "normalized_mpn", "name"},
    "component_release_records": {"id", "component_id", "revision_id"},
    "assets": {"id", "canonical_path", "target_name", "sha256"},
    "revision_assets": {"revision_id", "asset_id"},
}


def _template(service: ComponentCatalogPostgresService) -> str:
    created = service.create_manual_component(
        value="100nF", description="Capacitor", datasheet="https://example.com/c.pdf",
        manufacturer=MANUFACTURER, manufacturer_part_number="BENCH", package_name="0603",
        actor=ACTOR, change_summary="Create component",
    )
    component_id = str(created["id"])
    symbol = (
        '(kicad_symbol_lib (version 20231120) (generator "bench")\n  (symbol "C"\n'
        '    (property "Reference" "C" (at 0 0 0) (effects (font (size 1.27 1.27))))\n  )\n)\n'
    ).encode()
    service.import_symbol_library(
        component_id, upload_name="C.kicad_sym", payload=symbol, target_library=LIBRARY,
        selected_symbol="C", actor=ACTOR,
    )
    service.import_footprint(
        component_id, upload_name="C_0603.kicad_mod",
        payload=b'(footprint "C_0603" (version 20240108) (generator "bench"))\n',
        target_library=LIBRARY, selected_footprint="C_0603", actor=ACTOR,
    )
    service.set_release_status(component_id, "in_progress", actor=ACTOR)
    review = service.set_release_status(component_id, "qa_review", actor=ACTOR)
    approved = service.set_release_status(
        component_id, "done", actor="qa@example.com", actor_role="qa",
        expected_revision_id=review["revision_id"], expected_manifest_hash=review["manifest_hash"],
    )
    service.set_release_status(
        component_id, "released", actor=ACTOR, actor_role="designer",
        expected_revision_id=approved["revision_id"], expected_manifest_hash=approved["manifest_hash"],
    )
    return component_id


def _copy(conn: Any, table: str, where: str, params: tuple, parts: int) -> None:
    columns = [
        str(row["column_name"]) for row in conn.execute(
            "SELECT column_name FROM information_schema.columns "
            "WHERE table_schema = 'catalog' AND table_name = %s ORDER BY ordinal_position",
            (table,),
        ).fetchall()
    ]
    select = ", ".join(
        f"CASE WHEN {column} IS NULL OR {column} = '' THEN {column} ELSE {column} || '-' || g END"
        if column in _SUFFIXED[table] else column
        for column in columns
    )
    conn.execute(
        f"INSERT INTO {table} ({', '.join(columns)}) "
        f"SELECT {select} FROM {table}, generate_series(1, %s) AS g WHERE {where}",
        (parts, *params),
    )


def seed(service: ComponentCatalogPostgresService, parts: int) -> str:
    component_id = _template(service)
    with service.connection() as conn:
        conn.execute("SET session_replication_role = replica")  # skip the finalized-revision guards
        revisions = "SELECT id FROM component_revisions WHERE component_id = %s"
        assets = f"SELECT asset_id FROM revision_assets WHERE revision_id IN ({revisions})"
        _copy(conn, "components", "id = %s", (component_id,), parts)
        _copy(conn, "component_revisions", "component_id = %s", (component_id,), parts)
        _copy(conn, "component_release_records", "component_id = %s", (component_id,), parts)
        _copy(conn, "assets", f"id IN ({assets})", (component_id,), parts)
        _copy(conn, "revision_assets", f"revision_id IN ({revisions})", (component_id,), parts)
        conn.commit()
        conn.execute("ANALYZE")
    return component_id


def _symbol(index: int, *, lib_id: str, mpn: str = "", stamp: Stamp | None = None) -> PlacedSymbol:
    properties = {"Manufacturer": MANUFACTURER, "Manufacturer Part Number": mpn} if mpn else {}
    return PlacedSymbol(
        schematic="bench.kicad_sch", symbol_uuid=f"00000000-0000-0000-0000-{index:012d}",
        lib_id=lib_id, references=(f"C{index}",), properties=properties, stamp=stamp,
    )


def project(conn: Any, template_id: str, parts: int, count: int) -> dict[str, list[PlacedSymbol]]:
    """A project of ``count`` symbols: a quarter of each kind."""
    step = max(1, parts // count)
    quarter = max(1, count // 4)
    copies = [str(1 + (i * step) % parts) for i in range(count)]
    revisions = {
        str(row["component_id"]): str(row["released_revision_id"]) for row in conn.execute(
            "SELECT id AS component_id, released_revision_id FROM components WHERE id = ANY(%s::text[])",
            ([f"{template_id}-{g}" for g in copies],),
        ).fetchall()
    }
    nickname = remote_library_nickname(LIBRARY)
    kinds: dict[str, list[PlacedSymbol]] = {"stamped": [], "remote name": [], "part number": [], "not in catalog": []}
    for i, g in enumerate(copies):
        kind = list(kinds)[min(i // quarter, 3)]
        component_id = f"{template_id}-{g}"
        if kind == "stamped":
            symbol = _symbol(i, lib_id=f"{nickname}:C-{g}", stamp=Stamp(component_id, revisions[component_id]))
        elif kind == "remote name":
            symbol = _symbol(i, lib_id=f"{nickname}:C-{g}")
        elif kind == "part number":
            symbol = _symbol(i, lib_id="Device:C", mpn=f"BENCH-{g}")
        else:
            symbol = _symbol(i, lib_id="Device:C", mpn=f"ABSENT-{g}")
        kinds[kind].append(symbol)
    return kinds


def _time(label: str, call: Callable[[], Any], repeat: int) -> None:
    samples = []
    for _ in range(repeat):
        started = time.perf_counter()
        call()
        samples.append((time.perf_counter() - started) * 1000)
    print(f"  {label:<34} median {statistics.median(samples):8.1f} ms   max {max(samples):8.1f} ms")


def click(conn: Any, symbol: PlacedSymbol) -> None:
    """What ``presence`` does with the database for one reference."""
    rows, _counts = CatalogProjectPlacements.resolve(conn, [symbol])
    component_summaries(conn, [row["component_id"] for row in rows])


def scan(conn: Any, symbols: list[PlacedSymbol]) -> None:
    rows, _counts = CatalogProjectPlacements.resolve(conn, symbols)
    component_summaries(conn, [row["component_id"] for row in rows])


def proposals(conn: Any, template_id: str, parts: int, count: int) -> list[dict[str, Any]]:
    step = max(1, parts // count)
    listed = []
    for i in range(count):
        mpn = f"BENCH-{1 + (i * step) % parts}" if i % 2 == 0 else f"ABSENT-{i}"
        listed.append({
            "metadata": {"manufacturer": MANUFACTURER, "manufacturer_part_number": mpn},
            "assets": [{"asset_type": "symbol"}, {"asset_type": "footprint"}, {"asset_type": "3dmodel"}],
            "draft": {},
        })
    return listed


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--database-url", required=True)
    parser.add_argument("--parts", type=int, default=60000)
    parser.add_argument("--symbols", type=int, default=400)
    parser.add_argument("--proposals", type=int, default=500)
    parser.add_argument("--repeat", type=int, default=7)
    args = parser.parse_args()

    settings.CATALOG_KLC_ENABLED = False
    settings.CATALOG_KLC_RELEASE_GATE = "warn"
    store = Path(tempfile.mkdtemp(prefix="bench-catalog-"))
    service = ComponentCatalogPostgresService(store_root=store, database_url=args.database_url)
    service.initialize()
    started = time.perf_counter()
    template_id = seed(service, args.parts)
    with service.connection() as conn:
        counts = conn.execute(
            "SELECT (SELECT count(*) FROM components) AS components, (SELECT count(*) FROM assets) AS assets, "
            "(SELECT count(*) FROM component_release_records) AS releases"
        ).fetchone()
    print(f"seeded in {time.perf_counter() - started:.1f} s: {dict(counts)}")

    with service.connection() as conn:
        kinds = project(conn, template_id, args.parts, args.symbols)
        print("inspector click (one reference):")
        for kind, symbols in kinds.items():
            _time(kind, lambda symbol=symbols[0]: click(conn, symbol), args.repeat)
        everything = [symbol for symbols in kinds.values() for symbol in symbols]
        print(f"whole project ({len(everything)} symbols):")
        _time("resolve + summaries", lambda: scan(conn, everything), max(3, args.repeat // 2))
        listed = proposals(conn, template_id, args.parts, args.proposals)
        print(f"import center ({len(listed)} candidate proposals):")
        _time("catalog matches", lambda: proposal_catalog_matches(conn, listed), 3)
        conn.rollback()


if __name__ == "__main__":
    main()
