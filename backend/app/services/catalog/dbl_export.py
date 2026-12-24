"""KiCad database-library (DBL) export of released, placeable components.

The bundle is a SQLite interchange file plus per-platform ``.kicad_dbl``
configs, extracted symbol/footprint libraries, library tables, and the 3D
models those footprints use under content-addressed paths. Prism's
runtime state stays in PostgreSQL; SQLite is only the delivery format KiCad
reads. Output is byte-stable for an unchanged catalog.
"""

from __future__ import annotations

import contextlib
import hashlib
import json
from pathlib import Path
import re
import shutil
import sqlite3
from typing import Any, Callable
import uuid

from app.services.catalog.connector_datum import GROUP as DATUM_GROUP
from app.services.catalog.harness_fields import GROUP as HARNESS_GROUP
from app.services.catalog.kicad_embedded_files import (
    native_batch_timeout_ms,
    run_materialize_batch,
)
from app.services.catalog.normalization import sanitize_name
from app.services.catalog.placement import CatalogPlacement
from app.services.catalog.placement_payloads import materialize_asset, symbol_rewrite_spec
from app.services.catalog.runtime import CatalogRuntime
from app.services.design_bundle import cli as design_bundle_cli


DBL_COMMON_COLUMNS: tuple[str, ...] = (
    "Part Number",
    "Part Number Nocolon",
    "Comment",
    "Value",
    "Manufacturer",
    "Manufacturer Part Number",
    "PackageDescription",
    "Status",
    "Part Description",
    "Datasheet",
    "LibSymbol",
    "LibFootprint",
)

DBL_KEY_COLUMN = "Part Number Nocolon"
DBL_LINUX_FILENAME = "Prism_Linux.kicad_dbl"
DBL_WINDOWS_FILENAME = "Prism_Windows.kicad_dbl"
DBL_LINUX_CONNECTION = "Driver={SQLite3};Database=${CWD}/Prism.sqlite;"
DBL_WINDOWS_CONNECTION = "Driver={SQLite3 ODBC Driver};Database=${CWD}/Prism.sqlite;"
DBL_MODEL_DIR = "3DModels"
DBL_EXPORT_LOCK_PREFIX = "prism-catalog-dbl-export:"
DBL_NATIVE_CHUNK_MAX_JOBS = 500
DBL_NATIVE_CHUNK_MAX_MODEL_BYTES = 512 * 1024 * 1024


def _safe_file_size(path: str) -> int:
    try:
        return Path(path).stat().st_size
    except OSError:
        return 0


def _chunk_native_manifest(
    symbols: list[dict[str, Any]],
    footprints: list[dict[str, Any]],
    models: list[dict[str, Any]],
    *,
    max_jobs: int | None = None,
    max_model_bytes: int | None = None,
) -> list[tuple[dict[str, Any], int, int]]:
    """Split a DBL batch manifest into bounded chunks by job count and model bytes."""
    job_cap = max(1, int(DBL_NATIVE_CHUNK_MAX_JOBS if max_jobs is None else max_jobs))
    byte_cap = max(1, int(DBL_NATIVE_CHUNK_MAX_MODEL_BYTES if max_model_bytes is None else max_model_bytes))
    chunks: list[tuple[dict[str, Any], int, int]] = []
    cur_symbols: list[dict[str, Any]] = []
    cur_footprints: list[dict[str, Any]] = []
    cur_models: list[dict[str, Any]] = []
    cur_jobs = 0
    cur_bytes = 0

    def flush() -> None:
        nonlocal cur_symbols, cur_footprints, cur_models, cur_jobs, cur_bytes
        if cur_jobs > 0:
            chunks.append(
                (
                    {"symbols": cur_symbols, "footprints": cur_footprints, "models": cur_models},
                    cur_jobs,
                    cur_bytes,
                )
            )
            cur_symbols = []
            cur_footprints = []
            cur_models = []
            cur_jobs = 0
            cur_bytes = 0

    for sym in symbols:
        if cur_jobs >= job_cap:
            flush()
        cur_symbols.append(sym)
        cur_jobs += 1
    for fp in footprints:
        if cur_jobs >= job_cap:
            flush()
        cur_footprints.append(fp)
        cur_jobs += 1
    for model in models:
        size = _safe_file_size(str(model.get("source_path") or ""))
        if cur_jobs >= job_cap or (cur_jobs > 0 and cur_bytes + size > byte_cap):
            flush()
        cur_models.append(model)
        cur_jobs += 1
        cur_bytes += size
    flush()
    return chunks


def quote_identifier(identifier: str) -> str:
    return '"' + identifier.replace('"', '""') + '"'


def sexpr_string(value: str) -> str:
    return value.replace("\\", "\\\\").replace('"', '\\"')


def part_number_nocolon(value: str) -> str:
    cleaned = re.sub(r":+", "_", value.strip())
    cleaned = re.sub(r"\s+", "_", cleaned)
    return cleaned or "PART"


def dbl_part_numbers(components: list[dict[str, Any]]) -> dict[str, str]:
    """Map component id to its DBL key (``Part Number Nocolon``).

    The key is the manufacturer part number (else the value, else the
    component id) with runs of colons and whitespace replaced by ``_``. When
    several exported components share a key, the oldest (component creation
    time, then id) keeps it and each other one gets ``_`` plus the first eight
    characters of its own component id; should that still collide, the whole
    id is used. The key therefore depends only on the set of exported
    components, never on their order, and adding a newer look-alike part never
    renames an existing one.
    """
    groups: dict[str, list[dict[str, Any]]] = {}
    for component in components:
        base = part_number_nocolon(component["mpn"] or component["value"] or component["id"])
        groups.setdefault(base, []).append(component)
    keys: dict[str, str] = {}
    contested: list[tuple[str, dict[str, Any]]] = []
    for base, members in groups.items():
        members.sort(key=lambda c: (str(c.get("component_created_at") or ""), str(c["id"])))
        keys[str(members[0]["id"])] = base
        contested.extend((base, member) for member in members[1:])
    taken = set(keys.values())
    short_keys = [(f"{base}_{part_number_nocolon(str(c['id'])[:8])}", base, c) for base, c in contested]
    short_counts: dict[str, int] = {}
    for key, _, _ in short_keys:
        short_counts[key] = short_counts.get(key, 0) + 1
    for key, base, component in short_keys:
        if key in taken or short_counts[key] > 1:
            key = f"{base}_{part_number_nocolon(str(component['id']))}"
        keys[str(component["id"])] = key
    return keys


def dbl_symbol_library_name(part_number: str, symbol_asset: dict[str, Any] | None) -> str:
    if not symbol_asset:
        return ""
    raw = f"Prism_{part_number}_{symbol_asset['target_library']}_{symbol_asset['target_name']}"
    return sanitize_name(raw, "Prism_Symbol")


# Another part of the app may mark released components (supply does: "Not for new designs"). It is asked for the marked ids and
# answers with the text their Status column carries instead of the workflow stage. Registered at start-up; the catalog never
# imports whoever answers, and a failure leaves every Status as it was.
StatusMarks = Callable[[list[str]], dict[str, str]]
_status_marks: StatusMarks | None = None


def set_status_marks(provider: StatusMarks | None) -> None:
    global _status_marks
    _status_marks = provider


def status_marks_for(component_ids: list[str]) -> dict[str, str]:
    if _status_marks is None or not component_ids:
        return {}
    try:
        return dict(_status_marks(component_ids))
    except Exception:  # noqa: BLE001 - a mark is a courtesy; the export must not depend on it
        return {}


def dbl_model_relpath(model_asset: dict[str, Any]) -> str:
    """Bundle path of a 3D model, keyed by the asset row's content hash."""
    name = Path(str(model_asset.get("canonical_path") or model_asset.get("name") or "model.step")).name
    return f"{DBL_MODEL_DIR}/{str(model_asset['sha256'])[:16]}/{sanitize_name(name, 'model.step')}"


def dbl_model_path(model_asset: dict[str, Any]) -> str:
    """Model path written into exported footprints."""
    return "${PRISM_LIB_DIR}/" + dbl_model_relpath(model_asset)


def dbl_footprint_ref(component: dict[str, Any]) -> str:
    """``library:name`` of the default footprint, as written to ``LibFootprint`` and ``fp-lib-table``."""
    default_representation = next(
        (item for item in component.get("representations", []) if item.get("is_default")),
        None,
    )
    footprint_asset = default_representation.get("footprint") if default_representation else None
    if not footprint_asset:
        return ""
    return f"{footprint_asset['target_library']}:{footprint_asset['target_name']}"


def dbl_row_for_component(
    component: dict[str, Any],
    part_number: str,
    custom_fields: list[dict[str, Any]],
    status_override: str = "",
) -> dict[str, str]:
    default_representation = next(
        (item for item in component.get("representations", []) if item.get("is_default")),
        None,
    )
    symbol_asset = default_representation.get("symbol") if default_representation else None
    lib_symbol = ""
    if symbol_asset:
        lib_symbol = f"{dbl_symbol_library_name(part_number, symbol_asset)}:{symbol_asset['target_name']}"
    row = {
        "Part Number": part_number,
        "Part Number Nocolon": part_number,
        "Comment": component["value"] or component["name"],
        "Value": component["value"],
        "Manufacturer": component["manufacturer"],
        "Manufacturer Part Number": component["mpn"],
        "PackageDescription": component["package_name"],
        "Status": status_override or component["workflow_stage"],
        "Part Description": component["description"],
        "Datasheet": component["datasheet_url"],
        "LibSymbol": lib_symbol,
        "LibFootprint": dbl_footprint_ref(component),
    }
    extras = dict(component.get("extra_fields") or {})
    row.update({field["key"]: str(extras.get(field["storage_key"], "")) for field in custom_fields})
    return row


def write_dbl_config(
    export_root: Path,
    *,
    filename: str,
    connection_string: str,
    libraries: list[dict[str, Any]],
) -> None:
    payload = {
        "meta": {"version": 0},
        "name": "KiCAD Prism Database Library",
        "description": "KiCAD Prism released component database library",
        "source": {
            "type": "odbc",
            "dsn": "",
            "username": "",
            "password": "",
            "timeout_seconds": 2,
            "connection_string": connection_string,
        },
        "cache": {"max_age": 28800},
        "libraries": libraries,
    }
    (export_root / filename).write_text(json.dumps(payload, indent=4) + "\n", encoding="utf-8")


class CatalogDblExport:
    """Write the DBL bundle for an already-selected set of components."""

    def __init__(self, placement: CatalogPlacement) -> None:
        self._placement = placement

    def collect_dbl_assets(
        self,
        conn: Any,
        component: dict[str, Any],
        part_number: str,
        export_root: Path,
        exported_models: dict[str, str] | None = None,
        missing_models: list[dict[str, Any]] | None = None,
        *,
        preloaded_assets: list[dict[str, Any]] | None = None,
        verified_models: dict[tuple[str, str], str] | None = None,
    ) -> None:
        """Write the component's symbol, footprint and 3D models into ``export_root``.

        ``exported_models`` maps written model paths to their SHA-256 across
        components; unreadable or mismatching models go to ``missing_models``.
        """
        exported_models = {} if exported_models is None else exported_models
        missing_models = [] if missing_models is None else missing_models
        if preloaded_assets is None:
            _, assets = self._placement.placement_assets(conn, component["revision_id"])
        else:
            assets = preloaded_assets
        # Exactly what ``LibFootprint`` says, empty included: without a default
        # footprint the symbol must not name the remote provider's library.
        footprint_ref = dbl_footprint_ref(component)
        for raw_asset in assets:
            if raw_asset["asset_type"] not in {"symbol", "footprint"}:
                continue
            asset = materialize_asset(
                raw_asset, assets, component, footprint_ref=footprint_ref, model_path=dbl_model_path
            )
            if raw_asset["asset_type"] == "symbol":
                library_name = dbl_symbol_library_name(part_number, asset)
                destination = export_root / "SchLib" / f"{library_name}.kicad_sym"
            else:
                destination = (
                    export_root / "PcbLib" / f"{asset['target_library']}.pretty" / f"{asset['target_name']}.kicad_mod"
                )
            destination.parent.mkdir(parents=True, exist_ok=True)
            destination.write_bytes(asset["payload"])

        for model in assets:
            if model["asset_type"] == "3dmodel":
                self._export_model(
                    export_root,
                    component["id"],
                    component["revision_id"],
                    model,
                    exported_models,
                    missing_models,
                    verified_models=verified_models,
                )

    def _query_released_models(self, conn: Any) -> list[dict[str, Any]]:
        rows = conn.execute(
            """
            SELECT DISTINCT rr.component_id, rr.revision_id, a.*
            FROM component_release_records rr
            JOIN components c ON c.id = rr.component_id
            JOIN revision_assets ra ON ra.revision_id = rr.revision_id
            JOIN assets a ON a.id = ra.asset_id
            WHERE a.asset_type = '3dmodel' AND c.kind = %s
            ORDER BY rr.component_id, rr.revision_id, a.sha256, a.id
            """,
            ("part",),
        ).fetchall()
        return [dict(row) for row in rows]

    def collect_released_models(
        self,
        conn: Any,
        export_root: Path,
        exported_models: dict[str, str],
        missing_models: list[dict[str, Any]],
        *,
        verified_models: dict[tuple[str, str], str] | None = None,
    ) -> None:
        """Export the models of every revision ever released, of any library part.

        Boards keep referencing a model after its component moves to a newer
        release or is deactivated, so this does not follow the exported set.
        Modules and assemblies are never library parts (``is_library_part``),
        so their models never ship.
        """
        for model in self._query_released_models(conn):
            self._export_model(
                export_root,
                model["component_id"],
                model["revision_id"],
                model,
                exported_models,
                missing_models,
                verified_models=verified_models,
            )

    @staticmethod
    def _verify_and_copy_model(source: Path, destination: Path, expected_sha256: str) -> str:
        """Stream-hash ``source`` and copy it to ``destination`` only when its SHA-256 matches."""
        digest = hashlib.sha256()
        try:
            with source.open("rb") as reader:
                for chunk in iter(lambda: reader.read(65536), b""):
                    digest.update(chunk)
        except OSError:
            return "file_missing"
        if digest.hexdigest() != expected_sha256:
            return "sha256_mismatch"
        destination.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source, destination)
        return ""

    @staticmethod
    def _export_model(
        export_root: Path,
        component_id: str,
        revision_id: str,
        model: dict[str, Any],
        exported_models: dict[str, str],
        missing_models: list[dict[str, Any]],
        *,
        verified_models: dict[tuple[str, str], str] | None = None,
    ) -> None:
        relpath = dbl_model_relpath(model)
        expected = str(model["sha256"])
        if exported_models.get(relpath) == expected:
            return
        if relpath in exported_models:
            raise ValueError(f"3D model path collision in DBL export: {relpath}")
        canonical_path = str(model["canonical_path"])
        cache_key = (canonical_path, expected)
        if verified_models is not None and cache_key in verified_models:
            reason = verified_models[cache_key]
        else:
            reason = CatalogDblExport._verify_and_copy_model(Path(canonical_path), export_root / relpath, expected)
            if verified_models is not None:
                verified_models[cache_key] = reason
        if reason:
            missing_models.append(
                {
                    "component_id": component_id,
                    "revision_id": revision_id,
                    "asset_id": str(model["id"]),
                    "reason": reason,
                }
            )
            return
        exported_models[relpath] = expected

    def export_bundle(
        self,
        conn: Any,
        runtime: CatalogRuntime,
        components: list[dict[str, Any]],
        metadata_fields: list[dict[str, Any]],
    ) -> dict[str, Any]:
        """Rebuild the export root from ``components`` (already released and placeable).

        The bundle is written to a sibling directory and swapped in by rename,
        so a failed export leaves the previous bundle untouched. Exports to the
        same root are serialized by a transaction-scoped advisory lock on
        ``conn``, held until the caller ends the transaction, so any build or
        retired sibling found here belongs to an interrupted export.
        """
        export_root = runtime.export_root
        conn.execute(
            "SELECT pg_advisory_xact_lock(hashtext(%s))", (f"{DBL_EXPORT_LOCK_PREFIX}{export_root}",)
        ).fetchone()
        export_root.parent.mkdir(parents=True, exist_ok=True)
        sweep_leftovers(export_root)
        build_root = _sibling(export_root, "build")
        build_root.mkdir()
        try:
            summary = self._write_bundle(conn, build_root, components, metadata_fields)
            _swap_in(build_root, export_root)
        except BaseException:
            shutil.rmtree(build_root, ignore_errors=True)
            raise
        return {
            "export_root": str(export_root),
            "component_count": summary["component_count"],
            "category_count": summary["category_count"],
            "sqlite_path": str(export_root / "Prism.sqlite"),
            "linux_dbl": str(export_root / DBL_LINUX_FILENAME),
            "windows_dbl": str(export_root / DBL_WINDOWS_FILENAME),
            "sym_lib_table": str(export_root / "sym-lib-table"),
            "fp_lib_table": str(export_root / "fp-lib-table"),
            "model_count": summary["model_count"],
            "missing_models": summary["missing_models"],
        }

    def _load_assets_by_revision(
        self, conn: Any, components: list[dict[str, Any]]
    ) -> dict[str, list[dict[str, Any]]]:
        revision_ids = [str(component["revision_id"]) for component in components]
        if not revision_ids:
            return {}
        if hasattr(self._placement, "placement_assets_batch"):
            batched = self._placement.placement_assets_batch(conn, revision_ids)
            return {rev_id: assets for rev_id, (_, assets) in batched.items()}
        loaded: dict[str, list[dict[str, Any]]] = {}
        for rev_id in dict.fromkeys(revision_ids):
            _, assets = self._placement.placement_assets(conn, rev_id)
            loaded[rev_id] = assets
        return loaded

    def _materialize_bundle_assets(
        self,
        conn: Any,
        export_root: Path,
        components: list[dict[str, Any]],
        part_numbers: dict[str, str],
        assets_by_revision: dict[str, list[dict[str, Any]]],
    ) -> tuple[dict[str, str], list[dict[str, Any]]]:
        """Materialize symbols, footprints, and 3D models via Rust batch CLI or Python fallback."""
        exported_models: dict[str, str] = {}
        missing_models: list[dict[str, Any]] = []
        released_models = self._query_released_models(conn)

        if design_bundle_cli.locate() and (components or released_models):
            if self._materialize_bundle_native(
                export_root,
                components,
                part_numbers,
                assets_by_revision,
                released_models,
                exported_models,
                missing_models,
            ):
                return exported_models, missing_models

        verified_models: dict[tuple[str, str], str] = {}
        symbol_writes: dict[Path, tuple[dict[str, Any], list[dict[str, Any]], dict[str, Any], str]] = {}
        footprint_writes: dict[Path, tuple[dict[str, Any], list[dict[str, Any]], dict[str, Any]]] = {}
        for component in components:
            part_number = part_numbers[str(component["id"])]
            assets = assets_by_revision[str(component["revision_id"])]
            footprint_ref = dbl_footprint_ref(component)
            for raw_asset in assets:
                if raw_asset["asset_type"] == "symbol":
                    library_name = dbl_symbol_library_name(part_number, raw_asset)
                    destination = export_root / "SchLib" / f"{library_name}.kicad_sym"
                    symbol_writes[destination] = (raw_asset, assets, component, footprint_ref)
                elif raw_asset["asset_type"] == "footprint":
                    destination = (
                        export_root
                        / "PcbLib"
                        / f"{raw_asset['target_library']}.pretty"
                        / f"{raw_asset['target_name']}.kicad_mod"
                    )
                    footprint_writes[destination] = (raw_asset, assets, component)
            for model in assets:
                if model["asset_type"] == "3dmodel":
                    self._export_model(
                        export_root,
                        component["id"],
                        component["revision_id"],
                        model,
                        exported_models,
                        missing_models,
                        verified_models=verified_models,
                    )
        for destination, (raw_asset, assets, component, footprint_ref) in symbol_writes.items():
            asset = materialize_asset(
                raw_asset, assets, component, footprint_ref=footprint_ref, model_path=dbl_model_path
            )
            destination.parent.mkdir(parents=True, exist_ok=True)
            destination.write_bytes(asset["payload"])
        for destination, (raw_asset, assets, component) in footprint_writes.items():
            asset = materialize_asset(raw_asset, assets, component, model_path=dbl_model_path)
            destination.parent.mkdir(parents=True, exist_ok=True)
            destination.write_bytes(asset["payload"])
        for model in released_models:
            self._export_model(
                export_root,
                model["component_id"],
                model["revision_id"],
                model,
                exported_models,
                missing_models,
                verified_models=verified_models,
            )
        return exported_models, missing_models

    def _materialize_bundle_native(
        self,
        export_root: Path,
        components: list[dict[str, Any]],
        part_numbers: dict[str, str],
        assets_by_revision: dict[str, list[dict[str, Any]]],
        released_models: list[dict[str, Any]],
        exported_models: dict[str, str],
        missing_models: list[dict[str, Any]],
    ) -> bool:
        """Run all symbol/footprint rewrites and 3D model verify-and-copies in one Rust CLI call."""
        symbol_jobs_by_dest: dict[str, dict[str, Any]] = {}
        footprint_jobs_by_dest: dict[str, dict[str, Any]] = {}
        model_refs: list[tuple[str, str, dict[str, Any]]] = []

        for idx, component in enumerate(components):
            part_number = part_numbers[str(component["id"])]
            assets = assets_by_revision[str(component["revision_id"])]
            footprint_ref = dbl_footprint_ref(component)
            models = [candidate for candidate in assets if candidate["asset_type"] == "3dmodel"]
            model_inputs = [
                {
                    "id": str(model.get("id") or f"m-{m_idx}"),
                    "canonical_path": str(model.get("canonical_path") or ""),
                    "name": Path(str(model.get("canonical_path") or model.get("name") or "model.step")).name,
                    "external_path": dbl_model_path(model),
                }
                for m_idx, model in enumerate(models)
            ]
            for raw_asset in assets:
                if raw_asset["asset_type"] == "symbol":
                    library_name = dbl_symbol_library_name(part_number, raw_asset)
                    dest = str(export_root / "SchLib" / f"{library_name}.kicad_sym")
                    spec = symbol_rewrite_spec(footprint_ref, component, stamp=False)
                    symbol_jobs_by_dest[dest] = {
                        "id": f"sym-{idx}",
                        "source_path": str(raw_asset["canonical_path"]),
                        "dest_path": dest,
                        **spec,
                    }
                elif raw_asset["asset_type"] == "footprint":
                    dest = str(
                        export_root
                        / "PcbLib"
                        / f"{raw_asset['target_library']}.pretty"
                        / f"{raw_asset['target_name']}.kicad_mod"
                    )
                    footprint_jobs_by_dest[dest] = {
                        "id": f"fp-{idx}",
                        "source_path": str(raw_asset["canonical_path"]),
                        "dest_path": dest,
                        "models": model_inputs,
                        "embed_models": False,
                    }
            for model in models:
                model_refs.append((str(component["id"]), str(component["revision_id"]), model))
        for model in released_models:
            model_refs.append((str(model["component_id"]), str(model["revision_id"]), model))

        # Deduplicate 3D models so every dest_path appears at most once in the
        # native manifest (preventing duplicate-destination failures). Any
        # subsequent candidate sharing the same relpath — whether with the same
        # sha256 at another canonical_path or a conflicting sha256 — is deferred
        # and handled deterministically in order after the batch runs.
        unique_model_jobs: list[dict[str, Any]] = []
        job_id_by_key: dict[tuple[str, str], str] = {}
        dest_owner_key: dict[str, tuple[str, str]] = {}
        for _component_id, _revision_id, model in model_refs:
            relpath = dbl_model_relpath(model)
            expected = str(model["sha256"])
            canonical = str(model["canonical_path"])
            key = (canonical, expected)
            if key in job_id_by_key or relpath in dest_owner_key:
                continue
            dest_owner_key[relpath] = key
            job_id = f"m-{len(unique_model_jobs)}"
            job_id_by_key[key] = job_id
            unique_model_jobs.append(
                {
                    "id": job_id,
                    "source_path": canonical,
                    "dest_path": str(export_root / relpath),
                    "expected_sha256": expected,
                }
            )

        chunks = _chunk_native_manifest(
            list(symbol_jobs_by_dest.values()),
            list(footprint_jobs_by_dest.values()),
            unique_model_jobs,
        )
        status_by_job_id: dict[str, str] = {}
        for chunk_manifest, chunk_jobs, chunk_model_bytes in chunks:
            batch_result = run_materialize_batch(
                chunk_manifest,
                timeout_ms=native_batch_timeout_ms(chunk_jobs, chunk_model_bytes),
            )
            if batch_result is None:
                return False
            for entry in batch_result.get("models", []):
                status_by_job_id[entry["id"]] = entry["status"]

        verified_cache: dict[tuple[str, str], str] = {}
        for component_id, revision_id, model in model_refs:
            relpath = dbl_model_relpath(model)
            expected = str(model["sha256"])
            if exported_models.get(relpath) == expected:
                continue
            if relpath in exported_models:
                raise ValueError(f"3D model path collision in DBL export: {relpath}")
            key = (str(model["canonical_path"]), expected)
            if dest_owner_key.get(relpath) == key and key in job_id_by_key:
                status = status_by_job_id.get(job_id_by_key[key], "file_missing")
                if status == "ok":
                    exported_models[relpath] = expected
                else:
                    verified_cache[key] = status
                    missing_models.append(
                        {
                            "component_id": component_id,
                            "revision_id": revision_id,
                            "asset_id": str(model["id"]),
                            "reason": status,
                        }
                    )
            else:
                self._export_model(
                    export_root,
                    component_id,
                    revision_id,
                    model,
                    exported_models,
                    missing_models,
                    verified_models=verified_cache,
                )
        return True

    def _write_bundle(
        self,
        conn: Any,
        export_root: Path,
        components: list[dict[str, Any]],
        metadata_fields: list[dict[str, Any]],
    ) -> dict[str, Any]:
        (export_root / "SchLib").mkdir(parents=True, exist_ok=True)
        (export_root / "PcbLib").mkdir(parents=True, exist_ok=True)

        components = sorted(components, key=lambda c: (c["category"], c["mpn"], c["id"]))
        # Harness attributes and connector datums are System Builder data, not KiCad symbol fields.
        custom_fields = [
            field
            for field in metadata_fields
            if field["storage_kind"] == "extra"
            and field["key"] not in DBL_COMMON_COLUMNS
            and field.get("group") not in (HARNESS_GROUP, DATUM_GROUP)
        ]
        effective_columns = (*DBL_COMMON_COLUMNS, *(field["key"] for field in custom_fields))
        db_path = export_root / "Prism.sqlite"
        part_numbers = dbl_part_numbers(components)
        grouped_rows: dict[str, list[dict[str, str]]] = {}

        marks = status_marks_for([component["id"] for component in components])
        for component in components:
            part_number = part_numbers[str(component["id"])]
            category = component["category"] or "Uncategorized"
            grouped_rows.setdefault(category, []).append(
                dbl_row_for_component(component, part_number, custom_fields, marks.get(component["id"], ""))
            )

        assets_by_revision = self._load_assets_by_revision(conn, components)
        exported_models, missing_models = self._materialize_bundle_assets(
            conn, export_root, components, part_numbers, assets_by_revision
        )
        # The current revision's models are seen again through its release
        # record, and an unchanged model is shared by every later revision:
        # report each stored model once, at the first revision that names it.
        reported: set[str] = set()
        unique_missing_models: list[dict[str, Any]] = []
        for entry in missing_models:
            if entry["asset_id"] not in reported:
                reported.add(entry["asset_id"])
                unique_missing_models.append(entry)

        with contextlib.closing(sqlite3.connect(db_path)) as dbl_conn:
            dbl_conn.execute("PRAGMA synchronous = OFF")
            dbl_conn.execute("PRAGMA journal_mode = MEMORY")
            with dbl_conn:
                for category, rows in sorted(grouped_rows.items()):
                    table = quote_identifier(category)
                    columns_sql = ", ".join(
                        f"{quote_identifier(column)} TEXT NOT NULL DEFAULT ''" for column in effective_columns
                    )
                    dbl_conn.execute(f"CREATE TABLE {table} ({columns_sql})")
                    column_names = ", ".join(quote_identifier(column) for column in effective_columns)
                    placeholders = ", ".join("?" for _ in effective_columns)
                    dbl_conn.executemany(
                        f"INSERT INTO {table} ({column_names}) VALUES ({placeholders})",
                        (tuple(row.get(column, "") for column in effective_columns) for row in rows),
                    )

        fields = [
            {
                "column": column,
                "name": column,
                "visible_on_add": False,
                "visible_in_chooser": column not in {"LibSymbol", "LibFootprint"},
                "show_name": True,
                "inherit_properties": True,
            }
            for column in effective_columns
            if column != DBL_KEY_COLUMN
        ]
        libraries = [
            {
                "name": category,
                "table": category,
                "key": DBL_KEY_COLUMN,
                "symbols": "LibSymbol",
                "footprints": "LibFootprint",
                "fields": fields,
            }
            for category in sorted(grouped_rows)
        ]
        write_dbl_config(
            export_root,
            filename=DBL_LINUX_FILENAME,
            connection_string=DBL_LINUX_CONNECTION,
            libraries=libraries,
        )
        write_dbl_config(
            export_root,
            filename=DBL_WINDOWS_FILENAME,
            connection_string=DBL_WINDOWS_CONNECTION,
            libraries=libraries,
        )

        symbol_libraries = sorted(path.stem for path in (export_root / "SchLib").glob("*.kicad_sym"))
        # Only libraries actually written: a component's other footprints
        # (non-default representations) are never exported.
        footprint_libraries = sorted(path.stem for path in (export_root / "PcbLib").glob("*.pretty"))
        sym_lines = [
            "(sym_lib_table",
            f'  (lib (name "Prism")(type "Database")(uri "${{PRISM_LIB_DIR}}/{DBL_LINUX_FILENAME}")(options "")(descr ""))',
        ]
        sym_lines.extend(
            f'  (lib (name "{sexpr_string(library)}")(type "KiCad")(uri "${{PRISM_LIB_DIR}}/SchLib/{sexpr_string(library)}.kicad_sym")(options "")(descr "")(hidden))'
            for library in symbol_libraries
        )
        sym_lines.append(")")
        (export_root / "sym-lib-table").write_text("\n".join(sym_lines) + "\n", encoding="utf-8")

        fp_lines = ["(fp_lib_table"]
        fp_lines.extend(
            f'  (lib (name "{sexpr_string(library)}")(type "KiCad")(uri "${{PRISM_LIB_DIR}}/PcbLib/{sexpr_string(library)}.pretty")(options "")(descr ""))'
            for library in footprint_libraries
        )
        fp_lines.append(")")
        (export_root / "fp-lib-table").write_text("\n".join(fp_lines) + "\n", encoding="utf-8")

        return {
            "component_count": len(components),
            "category_count": len(grouped_rows),
            "model_count": len(exported_models),
            "missing_models": unique_missing_models,
        }


def _sibling(export_root: Path, role: str) -> Path:
    """A unique hidden directory next to ``export_root``, on the same filesystem so renames are atomic."""
    return export_root.parent / f".{export_root.name}.{role}-{uuid.uuid4().hex}"


def sweep_leftovers(export_root: Path) -> list[Path]:
    """Remove build and retired siblings an interrupted export left behind.

    Call only while holding the export lock: a running export's build
    directory looks exactly like a leftover.
    """
    removed: list[Path] = []
    for role in ("build", "old"):
        for path in sorted(export_root.parent.glob(f".{export_root.name}.{role}-*")):
            if path.is_dir() and not path.is_symlink():
                shutil.rmtree(path, ignore_errors=True)
                removed.append(path)
    return removed


def _swap_in(build_root: Path, export_root: Path) -> None:
    """Replace ``export_root`` with ``build_root``; the old bundle is restored if the swap fails."""
    if not export_root.exists():
        build_root.rename(export_root)
        return
    retired = _sibling(export_root, "old")
    export_root.rename(retired)
    try:
        build_root.rename(export_root)
    except BaseException:
        retired.rename(export_root)
        raise
    shutil.rmtree(retired, ignore_errors=True)


__all__ = [
    "DBL_COMMON_COLUMNS",
    "DBL_KEY_COLUMN",
    "DBL_EXPORT_LOCK_PREFIX",
    "DBL_LINUX_FILENAME",
    "DBL_MODEL_DIR",
    "DBL_WINDOWS_FILENAME",
    "CatalogDblExport",
    "dbl_footprint_ref",
    "dbl_model_path",
    "dbl_model_relpath",
    "dbl_part_numbers",
    "dbl_row_for_component",
    "dbl_symbol_library_name",
    "sweep_leftovers",
    "part_number_nocolon",
    "quote_identifier",
    "sexpr_string",
    "write_dbl_config",
]
