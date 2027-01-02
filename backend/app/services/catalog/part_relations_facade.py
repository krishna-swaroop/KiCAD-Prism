"""Part-to-part relations in the catalog: "mates with", 3D model alignment and system devices.

A facade beside the compatibility facade (``component_catalog_domain``), which
exposes it as ``catalog_service.part_relations``. It owns its transactions, like
that facade, over the shared revision kernel. ``connect`` opens a catalog
connection and ``initialize`` makes sure the schema exists.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Callable, ContextManager, Iterable

from app.services.catalog import device_record, device_store, footprint_datums, harness_catalog, harness_parts, mates as catalog_mates, models as catalog_models, system_parts
from app.services.catalog.component_writer import CatalogComponentWriter
from app.services.catalog.normalization import utc_now_iso
from app.services.catalog.revision_kernel import CatalogRevisionKernel
from app.services.catalog.runtime import CatalogRuntime


class CatalogPartRelationsFacade:
    def __init__(
        self, *, connect: Callable[[], ContextManager[Any]], initialize: Callable[[], None], runtime: CatalogRuntime,
        revision_kernel: CatalogRevisionKernel, component_writer: CatalogComponentWriter,
    ) -> None:
        self._connect = connect
        self._initialize = initialize
        self._runtime = runtime
        self._revision_kernel = revision_kernel
        self._component_writer = component_writer

    # "Mates with" ---------------------------------------------------------------------

    def list_mates_with(self, component_id: str) -> list[dict[str, Any]]:
        self._initialize()
        with self._connect() as conn:
            catalog_mates.require_part(conn, component_id)
            return catalog_mates.list_mates(conn, component_id)

    def set_mate(self, component_id: str, other_id: str, *, mates: bool, actor: str = "") -> list[dict[str, Any]]:
        """Add (``mates``) or remove the pair, audited on both components' histories."""
        self._initialize()
        with self._connect() as conn:
            for part in (component_id, other_id):
                catalog_mates.require_part(conn, part)
            changed = (catalog_mates.add(conn, component_id, other_id, actor=actor, now=utc_now_iso()) if mates
                       else catalog_mates.remove(conn, component_id, other_id))
            if changed:
                for part, partner in ((component_id, other_id), (other_id, component_id)):
                    _component, revision = self._revision_kernel.active_revision_row(conn, part)
                    self._revision_kernel.append_audit_event(
                        conn, component_id=part, revision_id=str((revision or {}).get("id") or ""),
                        event_type="component.mates_with_added" if mates else "component.mates_with_removed",
                        actor=actor, details={"partner": partner})
            conn.commit()
            return catalog_mates.list_mates(conn, component_id)

    def set_pair_data(self, component_id: str, other_id: str, changes: dict[str, Any], *,
                      actor: str = "") -> list[dict[str, Any]]:
        """Set how the two parts mate (gap, tolerance, key relation, pin map), pairing them if needed.

        ``changes`` is seen from ``component_id``; a ``None`` value clears a field. Audited on both parts.
        """
        checked = catalog_mates.validate_pair_data(changes)
        self._initialize()
        with self._connect() as conn:
            for part in (component_id, other_id):
                catalog_mates.require_part(conn, part)
            created = catalog_mates.set_pair_data(conn, component_id, other_id, checked, actor=actor,
                                                  now=utc_now_iso())
            for part, partner in ((component_id, other_id), (other_id, component_id)):
                _component, revision = self._revision_kernel.active_revision_row(conn, part)
                self._revision_kernel.append_audit_event(
                    conn, component_id=part, revision_id=str((revision or {}).get("id") or ""),
                    event_type="component.mates_with_added" if created else "component.mates_with_updated",
                    actor=actor, details={"partner": partner, "fields": sorted(checked)})
            conn.commit()
            return catalog_mates.list_mates(conn, component_id)

    # Footprint datums ------------------------------------------------------------

    def list_footprint_datums(self, component_id: str) -> list[dict[str, Any]]:
        self._initialize()
        with self._connect() as conn:
            catalog_mates.require_part(conn, component_id, "only parts carry connector datums")
            return footprint_datums.list_datums(conn, component_id)

    def set_footprint_datums(self, component_id: str, changes: dict[str, Any], *,
                             actor: str = "") -> list[dict[str, Any]]:
        """Set or remove (``None``) the part's datum per footprint; audited when something changed."""
        checked = footprint_datums.validate_changes(changes)
        self._initialize()
        with self._connect() as conn:
            catalog_mates.require_part(conn, component_id, "only parts carry connector datums")
            changed = footprint_datums.apply(conn, component_id, checked, actor=actor, now=utc_now_iso())
            if changed:
                _component, revision = self._revision_kernel.active_revision_row(conn, component_id)
                self._revision_kernel.append_audit_event(
                    conn, component_id=component_id, revision_id=str((revision or {}).get("id") or ""),
                    event_type="component.footprint_datums_updated", actor=actor,
                    details={"footprints": changed})
            conn.commit()
            return footprint_datums.list_datums(conn, component_id)

    # Part sets for harnesses ------------------------------------------------------

    def list_part_sets(self, component_id: str) -> dict[str, Any]:
        self._initialize()
        with self._connect() as conn:
            catalog_mates.require_part(conn, component_id, "only parts have part sets")
            return harness_parts.part_sets(conn, component_id)

    def set_part_sets(self, component_id: str, sets: list[dict[str, Any]], *, seen: str | None, actor: str = "") -> dict[str, Any]:
        """Replace the part's sets; audited when something changed."""
        checked = harness_parts.validate_sets(sets)
        self._initialize()
        with self._connect() as conn:
            catalog_mates.require_part(conn, component_id, "only parts have part sets")
            if harness_parts.set_part_sets(conn, component_id, checked, seen=seen, actor=actor, now=utc_now_iso()):
                _component, revision = self._revision_kernel.active_revision_row(conn, component_id)
                self._revision_kernel.append_audit_event(
                    conn, component_id=component_id, revision_id=str((revision or {}).get("id") or ""),
                    event_type="component.part_sets_updated", actor=actor, details={"sets": [s["name"] for s in checked]})
            conn.commit()
            return harness_parts.part_sets(conn, component_id)

    def pinout(self, component_id: str) -> dict[str, Any]:
        """The wires the part's current revision is bought with."""
        self._initialize()
        with self._connect() as conn:
            catalog_mates.require_part(conn, component_id, "only parts have a pinout")
            found = harness_parts.engine_pinouts(conn, [component_id]).get(component_id)
            return {"lengthMm": None, "wires": [], **(found or {})}

    def write_pinout(self, component_id: str, pinout: dict[str, Any] | None, *, actor: str, change_summary: str, expected_revision_id: str,
                     expected_manifest_hash: str) -> None:
        """Replace the wires the part is bought with, in the draft being worked on or a new one; nothing happens when they are the same."""
        checked = harness_parts.validate_pinout(pinout)
        self._initialize()
        with self._connect() as conn:
            if self._component_writer.write_pinout(
                    conn, self._runtime, component_id, checked, actor=actor, change_summary=change_summary, expected_revision_id=expected_revision_id,
                    expected_manifest_hash=expected_manifest_hash):
                conn.commit()

    def search_harness_parts(self, **filters: Any) -> dict[str, Any]:
        self._initialize()
        with self._connect() as conn:
            return harness_catalog.search(conn, **filters)

    def harness_part(self, component_id: str) -> dict[str, Any]:
        self._initialize()
        with self._connect() as conn:
            return harness_catalog.read(conn, component_id)

    def parts_by_mpn(self, mpns: list[str]) -> dict[str, dict[str, Any]]:
        self._initialize()
        with self._connect() as conn:
            return catalog_mates.parts_by_mpn(conn, mpns)

    def mate_pairs(self, component_ids: list[str]) -> set[tuple[str, str]]:
        self._initialize()
        with self._connect() as conn:
            return catalog_mates.pairs_among(conn, component_ids)

    # System devices ---------------------------------------------------------------------

    def device_interface(self, component_id: str, revision_id: str | None = None) -> dict[str, Any]:
        """The part's device interface and findings at ``revision_id`` (default: the current revision)."""
        self._initialize()
        with self._connect() as conn:
            part = catalog_mates.require_modelled(conn, component_id)
            revision = revision_id or str(part["current_revision_id"] or "")
            owned = conn.execute("SELECT 1 FROM component_revisions WHERE id = %s AND component_id = %s",
                                 (revision, component_id)).fetchone()
            if not owned:
                raise LookupError("Revision not found on this part")
            result = device_store.readiness(conn, component_id, revision)
            conn.commit()
            return result

    def create_device(self, payload: dict[str, Any], record: device_record.DeviceRecord, *, actor: str,
                      change_summary: str) -> str:
        """A new device, or a deleted one of the same maker and part number again; returns its id."""
        self._initialize()
        with self._connect() as conn:
            component_id = self._component_writer.create_component(
                conn, self._runtime, payload, actor=actor, change_summary=change_summary, kind=device_record.KIND,
                interface=device_record.stored(record))
            conn.commit()
            return component_id

    def write_device(self, component_id: str, record: device_record.DeviceRecord, *, actor: str, change_summary: str,
                     expected_revision_id: str) -> None:
        """Replace a device's record in a new revision; nothing happens when it says the same."""
        self._initialize()
        with self._connect() as conn:
            if self._component_writer.write_device(
                    conn, self._runtime, component_id, device_record.stored(record), actor=actor,
                    change_summary=change_summary, expected_revision_id=expected_revision_id):
                conn.commit()

    def search_devices(self, query: str, *, limit: int, waiting: bool = False) -> list[dict[str, Any]]:
        """Released devices, and parts whose symbol describes one, with no interface errors. ``waiting`` adds those never released."""
        self._initialize()
        with self._connect() as conn:
            items = device_store.search(conn, query, limit=limit, waiting=waiting)
            conn.commit()
            return items

    def system_parts(self, mpns: list[str], device_sources: list[tuple[str, str]],
                     harness_mpns: list[str] | None = None) -> dict[str, Any]:
        """The catalog facts a System Builder view needs (``system_parts.gather``)."""
        self._initialize()
        with self._connect() as conn:
            facts = system_parts.gather(conn, mpns=mpns, device_sources=device_sources, harness_mpns=harness_mpns)
            conn.commit()  # ensure() may have parsed a revision saved before migration 26
            return facts

    # Models and alignment -------------------------------------------------------------

    def _models_root(self) -> Path:
        return Path(self._runtime.store_root) / "models"

    def list_models(self, component_id: str, revision_id: str | None = None) -> list[dict[str, Any]]:
        """The part's STEP models at ``revision_id`` (default: the current revision) with their cached GLB
        (or None) and alignment."""
        self._initialize()
        converter = catalog_models.converter_id()
        with self._connect() as conn:
            catalog_mates.require_modelled(conn, component_id)
            assets = catalog_models.step_assets(conn, component_id, revision_id)
            keys = {a["id"]: catalog_models.glb_key(a["sha256"], converter) for a in assets}
            glbs = catalog_models.cached(conn, keys.values())
            aligned = catalog_models.alignments(conn, component_id)
        return [catalog_models.model_doc(a, glbs.get(keys[a["id"]]), aligned.get(a["id"])) for a in assets]

    def device_model(self, component_id: str, revision_id: str) -> dict[str, Any] | None:
        """The 3D model of a bought-out device at a revision, as ``list_models`` gives it; None without one,
        and for a part, whose model sits on its footprint."""
        self._initialize()
        with self._connect() as conn:
            component = self._revision_kernel.component_row(conn, component_id)
        if component is None or str(component["kind"]) != device_record.KIND or not component["is_active"]:
            return None
        return next(iter(self.list_models(component_id, revision_id)), None)

    def device_models(self, pairs: Iterable[tuple[str, str]]) -> dict[tuple[str, str], dict[str, Any] | None]:
        """Batched ``device_model`` over many ``(component_id, revision_id)`` pairs in one connection."""
        wanted = sorted({(str(c), str(r)) for c, r in pairs})
        if not wanted:
            return {}
        self._initialize()
        converter = catalog_models.converter_id()
        results: dict[tuple[str, str], dict[str, Any] | None] = {pair: None for pair in wanted}
        with self._connect() as conn:
            active_rows = conn.execute(
                "SELECT id FROM components WHERE id = ANY(%s) AND kind = %s AND is_active = 1",
                (sorted({c for c, _ in wanted}), device_record.KIND),
            ).fetchall()
            active = {str(r["id"]) for r in active_rows}
            valid = [(c, r) for c, r in wanted if c in active]
            if not valid:
                return results
            asset_rows = conn.execute(
                """
                SELECT t.component_id, t.revision_id, a.id, a.name, a.canonical_path, a.sha256
                FROM unnest(%s::text[], %s::text[]) AS t(component_id, revision_id)
                JOIN component_revisions cr ON cr.id = t.revision_id AND cr.component_id = t.component_id
                JOIN revision_assets ra ON ra.revision_id = cr.id AND ra.asset_type = '3dmodel'
                JOIN assets a ON a.id = ra.asset_id
                ORDER BY t.component_id, t.revision_id, a.name, a.id
                """,
                ([c for c, _ in valid], [r for _, r in valid]),
            ).fetchall()
            first_asset: dict[tuple[str, str], dict[str, Any]] = {}
            for row in asset_rows:
                pair = (str(row["component_id"]), str(row["revision_id"]))
                if pair not in first_asset and str(row["canonical_path"]).lower().endswith(catalog_models.STEP_SUFFIXES):
                    first_asset[pair] = dict(row)
            if not first_asset:
                return results
            keys = {pair: catalog_models.glb_key(str(a["sha256"]), converter) for pair, a in first_asset.items()}
            glbs = catalog_models.cached(conn, keys.values())
            align_rows = conn.execute(
                "SELECT component_id, asset_id, alignment_json, updated_by, updated_at"
                " FROM catalog_model_alignment WHERE component_id = ANY(%s)",
                (sorted({c for c, _ in first_asset}),),
            ).fetchall()
            aligned = {
                (str(r["component_id"]), str(r["asset_id"])): {
                    **json.loads(r["alignment_json"]),
                    "updatedBy": str(r["updated_by"]),
                    "updatedAt": str(r["updated_at"]),
                }
                for r in align_rows
            }
        for pair, asset in first_asset.items():
            results[pair] = catalog_models.model_doc(
                asset, glbs.get(keys[pair]), aligned.get((pair[0], str(asset["id"])))
            )
        return results

    def mating_model(self, mpn: str) -> dict[str, Any] | None:
        """The 3D model of the one part with this number, as ``list_models`` gives it, once someone has aligned it:
        until then nothing says which way it mates."""
        self._initialize()
        with self._connect() as conn:
            part = catalog_mates.parts_by_mpn(conn, [mpn]).get(mpn.strip().lower())
        if part is None:
            return None
        aligned = [m for m in self.list_models(part["componentId"]) if m["alignment"]["updatedAt"]]
        return {**aligned[0], "componentId": part["componentId"]} if aligned else None

    def mating_models(self, mpns: Iterable[str]) -> dict[str, dict[str, Any] | None]:
        """Batched ``mating_model`` over many MPNs in one connection."""
        requested = list(dict.fromkeys(mpns))
        if not requested:
            return {}
        self._initialize()
        converter = catalog_models.converter_id()
        norm = {m: m.strip().lower() for m in requested}
        results: dict[str, dict[str, Any] | None] = {m: None for m in requested}
        with self._connect() as conn:
            parts = catalog_mates.parts_by_mpn(conn, requested)
            comp_ids = sorted({str(p["componentId"]) for p in parts.values()})
            if not comp_ids:
                return results
            align_rows = conn.execute(
                "SELECT component_id, asset_id, alignment_json, updated_by, updated_at"
                " FROM catalog_model_alignment WHERE component_id = ANY(%s)",
                (comp_ids,),
            ).fetchall()
            aligned: dict[tuple[str, str], dict[str, Any]] = {}
            for row in align_rows:
                updated_at = str(row["updated_at"])
                if updated_at:
                    aligned[(str(row["component_id"]), str(row["asset_id"]))] = {
                        **json.loads(row["alignment_json"]),
                        "updatedBy": str(row["updated_by"]),
                        "updatedAt": updated_at,
                    }
            aligned_cids = sorted({cid for cid, _aid in aligned})
            if not aligned_cids:
                return results
            asset_rows = conn.execute(
                """
                SELECT c.id AS component_id, a.id, a.name, a.canonical_path, a.sha256
                FROM components c
                JOIN revision_assets ra ON ra.revision_id = c.current_revision_id AND ra.asset_type = '3dmodel'
                JOIN assets a ON a.id = ra.asset_id
                WHERE c.id = ANY(%s)
                ORDER BY c.id, a.name, a.id
                """,
                (aligned_cids,),
            ).fetchall()
            chosen: dict[str, dict[str, Any]] = {}
            for row in asset_rows:
                cid = str(row["component_id"])
                aid = str(row["id"])
                if cid not in chosen and (cid, aid) in aligned and str(row["canonical_path"]).lower().endswith(catalog_models.STEP_SUFFIXES):
                    chosen[cid] = dict(row)
            if not chosen:
                return results
            keys = {cid: catalog_models.glb_key(str(a["sha256"]), converter) for cid, a in chosen.items()}
            glbs = catalog_models.cached(conn, keys.values())
        by_comp = {
            cid: {
                **catalog_models.model_doc(asset, glbs.get(keys[cid]), aligned[(cid, str(asset["id"]))]),
                "componentId": cid,
            }
            for cid, asset in chosen.items()
        }
        for mpn in requested:
            part = parts.get(norm[mpn])
            if part is not None:
                results[mpn] = by_comp.get(str(part["componentId"]))
        return results

    def convert_models(self, component_id: str, revision_id: str | None = None) -> list[dict[str, Any]]:
        """Convert every STEP model of the part at ``revision_id`` (default: the current revision) that has
        no GLB for the current converter yet."""
        self._initialize()
        converter = catalog_models.converter_id()
        with self._connect() as conn:
            catalog_mates.require_modelled(conn, component_id)
            for asset in catalog_models.step_assets(conn, component_id, revision_id):
                key = catalog_models.glb_key(asset["sha256"], converter)
                if catalog_models.cached(conn, [key]):
                    continue
                converted = catalog_models.convert(Path(str(asset["canonical_path"])).read_bytes())
                catalog_models.store_glb(conn, self._models_root(), key=key, step_sha256=str(asset["sha256"]),
                                         converter=converter, converted=converted, now=utc_now_iso())
            conn.commit()
        return self.list_models(component_id, revision_id)

    def model_glb_path(self, key: str) -> Path | None:
        self._initialize()
        with self._connect() as conn:
            found = catalog_models.cached(conn, [key]).get(key)
        return Path(found["glb_path"]) if found else None

    def model_step_path(self, glb_key: str) -> Path | None:
        """The STEP a converted model came from: an assembly STEP export places the source."""
        self._initialize()
        with self._connect() as conn:
            row = conn.execute(
                """
                SELECT a.canonical_path FROM catalog_model_glb g JOIN assets a ON a.sha256 = g.step_sha256
                WHERE g.key = %s ORDER BY a.id LIMIT 1
                """,
                (glb_key,),
            ).fetchone()
        return Path(str(row["canonical_path"])) if row else None

    def _step_asset(self, conn: Any, component_id: str, asset_id: str) -> dict[str, Any]:
        asset = next((a for a in catalog_models.step_assets(conn, component_id) if str(a["id"]) == asset_id), None)
        if asset is None:
            raise LookupError("Model not found on this part")
        return asset

    def set_model_alignment(self, component_id: str, asset_id: str, alignment: dict[str, Any], *,
                            actor: str = "") -> list[dict[str, Any]]:
        self._initialize()
        value = catalog_models.normalized_alignment(alignment)
        with self._connect() as conn:
            catalog_mates.require_modelled(conn, component_id)
            self._step_asset(conn, component_id, asset_id)
            catalog_models.set_alignment(conn, component_id, asset_id, value, actor=actor, now=utc_now_iso())
            _component, revision = self._revision_kernel.active_revision_row(conn, component_id)
            self._revision_kernel.append_audit_event(conn, component_id=component_id, revision_id=str((revision or {}).get("id") or ""),
                                     event_type="component.model_aligned", actor=actor,
                                     details={"assetId": asset_id, **value})
            conn.commit()
        return self.list_models(component_id)

    def model_preview(self, component_id: str, asset_id: str, *, view: str, alignment: dict[str, Any] | None,
                      partner_id: str | None) -> str:
        """An SVG view of the model under ``alignment`` (the saved one when None), mated to ``partner_id``'s
        first model when given."""
        self._initialize()
        with self._connect() as conn:
            catalog_mates.require_modelled(conn, component_id)
            asset = self._step_asset(conn, component_id, asset_id)
            value = catalog_models.normalized_alignment(
                alignment if alignment is not None else catalog_models.alignments(conn, component_id).get(asset_id))
            partner = None
            if partner_id:
                catalog_mates.require_part(conn, partner_id)
                partner_assets = catalog_models.step_assets(conn, partner_id)
                if not partner_assets:
                    raise ValueError("the mating part has no STEP model")
                first = partner_assets[0]
                partner = (Path(str(first["canonical_path"])).read_bytes(), catalog_models.normalized_alignment(
                    catalog_models.alignments(conn, partner_id).get(str(first["id"]))))
        return catalog_models.preview_svg(Path(str(asset["canonical_path"])).read_bytes(), value, view, partner)
