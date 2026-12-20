"""Unit tests for PR 3 catalog, remote provider, and supply chain query/caching optimizations."""

from __future__ import annotations

import asyncio
import hashlib
import io
import tempfile
import unittest
from datetime import datetime, timezone
from decimal import Decimal
from pathlib import Path
import sys
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi import UploadFile  # noqa: E402
from fastapi.responses import Response  # noqa: E402
from starlette.datastructures import Headers  # noqa: E402

from app.api import catalog_admin, catalog_part_relations, remote_provider as rp  # noqa: E402
from app.core.config import settings  # noqa: E402
from app.core.security import AuthenticatedUser  # noqa: E402
from app.services.catalog import embedded_model_copies, placement, placement_payloads  # noqa: E402
from app.services.catalog.embedded_model_copies import CompressedModelCopies  # noqa: E402
from app.services.catalog.remote_heads import CatalogRemoteHeads  # noqa: E402
from app.services.supply import bom_lookup, dashboard, panel_payload, part_search  # noqa: E402
from app.services.supply.forecast import views as forecast_views  # noqa: E402


def _req(headers: dict[str, str] | None = None) -> SimpleNamespace:
    return SimpleNamespace(headers=Headers(headers or {}))


class RemoteHeadsQueryTests(unittest.TestCase):
    def test_list_heads_omits_unindexed_name_like_clause(self) -> None:
        executed: list[str] = []

        class _Cursor:
            def __init__(self, rows):
                self._rows = rows

            def fetchone(self):
                return self._rows

            def fetchall(self):
                return self._rows

        class _Conn:
            def execute(self, sql, params=()):
                executed.append(sql)
                if "catalog_meta" in sql:
                    return _Cursor({"value": "1"})
                return _Cursor([])

        CatalogRemoteHeads.list_heads(_Conn(), query="LM358", include_total=False)
        select_sql = next(sql for sql in executed if "FROM remote_component_heads" in sql)
        self.assertIn("LOWER(search_document) LIKE LOWER(%s)", select_sql)
        self.assertIn("LOWER(mpn) LIKE LOWER(%s)", select_sql)
        self.assertNotIn("OR LOWER(name) LIKE LOWER(%s)", select_sql)


class PlacementAndCompressedCopiesTests(unittest.TestCase):
    def test_embedded_footprint_cache_size_increased_to_256(self) -> None:
        self.assertEqual(placement_payloads._EMBEDDED_FOOTPRINT_CACHE_SIZE, 256)

    def test_compressed_model_copies_uses_sidecar_and_skips_decompress_on_hit(self) -> None:
        raw = b"ISO-10303-21;\n" + b"#1=CARTESIAN_POINT('',(0.,0.,0.));\n" * 100
        sha = hashlib.sha256(raw).hexdigest()
        with tempfile.TemporaryDirectory() as tmp:
            copies = CompressedModelCopies(Path(tmp))
            first = copies.compress(raw)
            self.assertTrue(copies.path_for(sha).is_file())
            self.assertTrue(copies.sidecar_path_for(sha).is_file())

            with patch.object(embedded_model_copies, "decompress_model") as decompress:
                second = copies.compress(raw)
            decompress.assert_not_called()
            self.assertEqual(second, first)

            # Removing the sidecar falls back to decompression once and backfills it.
            copies.sidecar_path_for(sha).unlink()
            with patch.object(
                embedded_model_copies, "decompress_model", wraps=embedded_model_copies.decompress_model
            ) as decompress:
                third = copies.compress(raw)
            self.assertEqual(decompress.call_count, 1)
            self.assertEqual(third, first)
            self.assertTrue(copies.sidecar_path_for(sha).is_file())

    def test_asset_by_id_skips_component_payload_hydration(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            step_path = Path(tmp) / "part.step"
            step_path.write_bytes(b"ISO-10303-21;END-ISO-10303-21;")
            asset_row = {
                "id": "a1",
                "asset_type": "3dmodel",
                "canonical_path": str(step_path),
                "target_library": "Lib",
                "target_name": "part",
                "sha256": hashlib.sha256(step_path.read_bytes()).hexdigest(),
            }

            class _Cursor:
                def __init__(self, row):
                    self._row = row

                def fetchone(self):
                    return self._row

            class _Conn:
                def execute(self, sql, params=()):
                    if "FROM assets" in sql:
                        return _Cursor(asset_row)
                    return _Cursor(None)

            kernel = MagicMock()
            read_models = MagicMock()
            svc = placement.CatalogPlacement(kernel, read_models)
            result = svc.asset_by_id(_Conn(), "a1", revision_id="rev-1")
            self.assertIsNotNone(result)
            read_models.component_payload.assert_not_called()
            kernel.revision_row.assert_not_called()


class CatalogRouteCachingAndAsyncTests(unittest.TestCase):
    def setUp(self) -> None:
        self.user = AuthenticatedUser(email="designer@example.com", name="Designer", role="designer")

    def test_catalog_preview_etag_304_and_accel_redirect(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp).resolve()
            svg = root / "previews" / "p1.svg"
            svg.parent.mkdir(parents=True)
            svg.write_bytes(b"<svg/>")
            with (
                patch.object(settings, "KICAD_PROJECTS_ROOT", str(root)),
                patch.object(catalog_admin.catalog_service, "catalog_preview_path", return_value=(svg, "image/svg+xml")),
            ):
                first = catalog_admin.get_catalog_preview("p1", _req(), user=self.user)
                etag = first.headers["etag"]
                self.assertEqual(first.headers["cache-control"], "private, max-age=31536000, immutable")

                not_mod = catalog_admin.get_catalog_preview("p1", _req({"if-none-match": etag}), user=self.user)
                self.assertEqual(not_mod.status_code, 304)

                accel = catalog_admin.get_catalog_preview("p1", _req({"x-prism-accel-projects": "1"}), user=self.user)
                self.assertEqual(accel.status_code, 200)
                self.assertEqual(accel.headers["x-accel-redirect"], "/_protected_projects/previews/p1.svg")

    def test_model_glb_etag_304_and_accel_redirect(self) -> None:
        key = "a" * 64
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp).resolve()
            glb = root / "models" / f"{key}.glb"
            glb.parent.mkdir(parents=True)
            glb.write_bytes(b"glTF")
            facade = MagicMock()
            facade.model_glb_path.return_value = glb
            with (
                patch.object(settings, "KICAD_PROJECTS_ROOT", str(root)),
                patch.object(type(catalog_part_relations.catalog_service), "part_relations", property(lambda _self: facade)),
            ):
                first = catalog_part_relations.model_glb(key, _req(), user=self.user)
                etag = first.headers["etag"]
                self.assertEqual(etag, f'"glb-{key}"')

                not_mod = catalog_part_relations.model_glb(key, _req({"if-none-match": etag}), user=self.user)
                self.assertEqual(not_mod.status_code, 304)

                accel = catalog_part_relations.model_glb(key, _req({"x-prism-accel-projects": "1"}), user=self.user)
                self.assertEqual(accel.headers["x-accel-redirect"], f"/_protected_projects/models/{key}.glb")

    def test_model_preview_disk_cache_and_etag_304(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            store_root = Path(tmp) / "store"
            models_list = [
                {
                    "assetId": "a1",
                    "stepSha256": "deadbeef",
                    "alignment": {"offsetMm": [0.0, 0.0, 0.0], "rotationDeg": [0.0, 0.0, 0.0], "scale": 1.0},
                }
            ]
            facade = MagicMock()
            facade.list_models.return_value = models_list
            facade.model_preview.return_value = "<svg>ok</svg>"
            with (
                patch.object(catalog_part_relations, "_model_preview_cache_dir", return_value=store_root / "model-previews"),
                patch.object(catalog_part_relations.catalog_models, "converter_id", return_value="geometer-1.0"),
                patch.object(type(catalog_part_relations.catalog_service), "part_relations", property(lambda _self: facade)),
            ):
                r1 = catalog_part_relations.model_preview(
                    "c1", "a1", view="front", offset=None, rotation=None, scale=None, partner=None,
                    request=_req(), user=self.user,
                )
                r2 = catalog_part_relations.model_preview(
                    "c1", "a1", view="front", offset=None, rotation=None, scale=None, partner=None,
                    request=_req(), user=self.user,
                )
                r3 = catalog_part_relations.model_preview(
                    "c1", "a1", view="front", offset=None, rotation=None, scale=None, partner=None,
                    request=_req({"if-none-match": r1.headers["etag"]}), user=self.user,
                )
            self.assertEqual(facade.model_preview.call_count, 1)
            self.assertEqual(r1.body, b"<svg>ok</svg>")
            self.assertEqual(r2.body, b"<svg>ok</svg>")
            self.assertEqual(r3.status_code, 304)

    def test_import_proposals_csv_runs_off_event_loop(self) -> None:
        upload = UploadFile(filename="p.csv", file=io.BytesIO(b"proposal_id,value\np1,10k\n"))
        to_thread_calls: list[str] = []

        async def _fake_to_thread(fn, *args, **kwargs):
            to_thread_calls.append(getattr(fn, "__name__", str(fn)))
            return fn(*args, **kwargs)

        with (
            patch.object(catalog_admin.asyncio, "to_thread", side_effect=_fake_to_thread),
            patch.object(catalog_admin, "_import_session_for_user", return_value={"id": "s1"}),
            patch.object(catalog_admin.catalog_service, "list_project_import_proposals", return_value=[{"id": "p1"}]),
            patch.object(catalog_admin.catalog_service, "save_project_import_drafts", return_value=1),
        ):
            result = asyncio.run(catalog_admin.import_proposals_csv("s1", file=upload, user=self.user))
        self.assertEqual(result, {"saved": 1, "skipped_unknown_rows": 0})
        self.assertGreaterEqual(len(to_thread_calls), 2)


class RemoteProviderCachingTests(unittest.TestCase):
    def setUp(self) -> None:
        self.user = AuthenticatedUser(email="designer@example.com", name="Designer", role="designer")

    def test_get_component_sets_etag_and_answers_304(self) -> None:
        component = {
            "id": "c1", "slug": "c1", "name": "R", "manufacturer": "", "mpn": "", "description": "",
            "package_name": "", "category": "", "datasheet_url": "", "summary": "", "version": "1.0.0",
            "library_name": "L", "symbol_name": "R", "representations": [], "assets": [], "previews": [],
            "availability_state": "place_ready", "missing_assets": [], "place_enabled": True, "revision_id": "r1",
        }
        with (
            patch.object(rp, "_provider_origin", return_value="https://prism.example"),
            patch.object(rp.catalog_service, "remote_projection_version", return_value="42"),
            patch.object(rp, "_supply_version", return_value="99"),
            patch.object(rp.provider_revisions, "released_component", return_value=component) as fetch_comp,
            patch.object(rp.provider_revisions, "released_revisions", return_value=[]),
            patch.object(rp, "_attach_supply"),
        ):
            resp = Response()
            payload = asyncio.run(rp.get_component("c1", _req(), response=resp, representation="", revision="", user=self.user))
            self.assertEqual(payload["id"], "c1")
            etag = resp.headers["etag"]
            self.assertEqual(resp.headers["cache-control"], "private, no-cache")

            not_mod = asyncio.run(
                rp.get_component("c1", _req({"if-none-match": etag}), response=Response(), representation="", revision="", user=self.user)
            )
            self.assertEqual(not_mod.status_code, 304)
            self.assertEqual(fetch_comp.call_count, 1)

    def test_download_asset_sets_etag_cache_control_and_answers_304(self) -> None:
        asset = {
            "name": "R.kicad_sym",
            "size_bytes": 4,
            "sha256": "abc123",
            "payload": b"test",
            "content_type": "application/x-kicad-symbol",
        }
        with (
            patch.object(rp.catalog_service, "validate_asset_signature", return_value=True),
            patch.object(rp.catalog_service, "get_asset_by_id", return_value=asset),
        ):
            r1 = asyncio.run(rp.download_asset("a1", rev="r1", representation="", exp=9999999999, sig="ok", request=_req()))
            self.assertEqual(r1.status_code, 200)
            self.assertEqual(r1.headers["etag"], '"abc123"')
            self.assertEqual(r1.headers["cache-control"], "private, max-age=31536000, immutable")

            r2 = asyncio.run(
                rp.download_asset(
                    "a1", rev="r1", representation="", exp=9999999999, sig="ok", request=_req({"if-none-match": '"abc123"'})
                )
            )
            self.assertEqual(r2.status_code, 304)


class SupplyOptimizationUnitTests(unittest.TestCase):
    def test_panel_data_version_caches_for_30s(self) -> None:
        panel_payload.forget_data_version()
        self.addCleanup(panel_payload.forget_data_version)
        calls = [0]

        class _Conn:
            info = SimpleNamespace(dsn="dbname=unit_panel_cache")

            def execute(self, sql, params=()):
                calls[0] += 1
                return SimpleNamespace(fetchone=lambda: {"newest": datetime(2026, 1, 1, 0, 10, tzinfo=timezone.utc)})

        conn = _Conn()
        v1 = panel_payload.data_version(conn)
        v2 = panel_payload.data_version(conn)
        self.assertEqual(v1, v2)
        self.assertEqual(calls[0], 1)

    def test_panel_detail_uses_precomputed_insights_without_part_detail(self) -> None:
        stored_insight = {
            "confidence": "high",
            "trend": "falling",
            "decrease_per_day": 5.0,
            "days_to_zero": 20,
            "days_to_zero_recent": None,
            "pace": "steady",
            "beyond_year": False,
            "restocks": 1,
            "restock_interval_days": None,
            "restock_expected_in_days": None,
            "zero_share": 0.0,
            "volatility": 0.1,
            "sources_change": 0,
            "concentration": 0.5,
            "lead_gap_days": None,
            "lead_time_trend": None,
            "outlook_band": "no_signs",
            "forecast": {"available": False},
        }
        item = {
            "id": "p1", "status": "ok", "stock": 100, "lifecycle": "active",
            "unit_price": "0.10", "price_quantity": 1, "currency": "USD",
            "fetched_at": "2026-01-01T00:00:00+00:00", "tracking": {"tier": 1},
        }
        with (
            patch.object(panel_payload, "_resolve", return_value={"c1": "p1"}),
            patch.object(panel_payload.parts_view, "summaries_with_offers", return_value=([item], {"p1": []})),
            patch.object(panel_payload.part_insights, "of_parts", return_value={"p1": stored_insight}),
            patch.object(panel_payload.parts_view, "part_detail") as full_detail,
            patch.object(panel_payload.assessment, "assess_summaries", return_value={"p1": {"health": 95, "status": "ok", "findings": []}}),
            patch.object(panel_payload.price_quantity, "of_parts", return_value={"p1": 1}),
            patch.object(panel_payload.views, "panel_line", return_value=None) as panel_line,
        ):
            res = panel_payload.detail(object(), {"id": "c1", "manufacturer": "Acme", "mpn": "R1"}, None, "https://prism.local")
        self.assertIsNotNone(res)
        full_detail.assert_not_called()
        panel_line.assert_called_once()
        self.assertEqual(res["outlook"], "No signs of an end")
        self.assertEqual(res["insight"]["days_to_zero"], 20)
        self.assertIn("Could run out in about 20 days at the recent rate.", res["risks"])

    def test_bom_clusters_matches_connected_components(self) -> None:
        draws = {
            "a": {"a": Decimal(10), "shared1": Decimal(5)},
            "b": {"b": Decimal(10), "shared1": Decimal(5), "shared2": Decimal(5)},
            "c": {"c": Decimal(10), "shared2": Decimal(5)},
            "d": {"d": Decimal(10)},
            "e": {"e": Decimal(10), "shared3": Decimal(1)},
            "f": {"f": Decimal(10), "shared3": Decimal(1)},
        }
        clusters = [sorted(c) for c in bom_lookup._clusters(draws)]
        self.assertEqual(sorted(clusters), [["a", "b", "c"], ["d"], ["e", "f"]])

    def test_forecast_part_passes_pooled_rates_to_part_chance(self) -> None:
        pooled_stub = {"pooled": 0.01, "makers": {}, "changes": 0, "part_months": 10.0, "exposure": {}}
        with (
            patch.object(forecast_views.store, "model_states", return_value={
                "runout": {"state": "learning", "checks": 0, "needs": 10, "reason": ""},
                "out_4w": {"state": "learning", "checks": 0, "needs": 10, "reason": ""},
                "can_buy_4w": {"state": "learning", "checks": 0, "needs": 10, "reason": ""},
                "can_buy_8w": {"state": "learning", "checks": 0, "needs": 10, "reason": ""},
                "back_in": {"state": "learning", "checks": 0, "needs": 10, "reason": ""},
                "price_30": {"state": "learning", "checks": 0, "needs": 10, "reason": ""},
                "price_90": {"state": "learning", "checks": 0, "needs": 10, "reason": ""},
                "eol_12": {"state": "learning", "checks": 0, "needs": 10, "reason": ""},
            }),
            patch.object(forecast_views.inputs, "default_quantity", return_value=1),
            patch.object(forecast_views.store, "kept_part", return_value={"stock": {"available": False}, "price": {"available": False}, "price_by_distributor": []}),
            patch.object(forecast_views, "_lifecycle_of", return_value="active"),
            patch.object(forecast_views.inputs, "pooled_rates", return_value=pooled_stub) as pooled_rates,
            patch.object(forecast_views.inputs, "part_chance", return_value={"available": True, "changes": 0, "needs": 5}) as part_chance,
        ):
            forecast_views.part(object(), "p1", now=datetime(2026, 6, 1, tzinfo=timezone.utc))
        pooled_rates.assert_called_once()
        self.assertIs(part_chance.call_args.kwargs["pooled"], pooled_stub)

    def test_dashboard_reads_part_insights_once(self) -> None:
        conn = MagicMock()
        conn.execute.return_value.fetchone.return_value = {"n": 0}
        conn.execute.return_value.fetchall.return_value = []
        with (
            patch.object(dashboard.usage, "visible_project_ids", return_value=None),
            patch.object(dashboard.parts_view, "tracked_states", return_value=[]),
            patch.object(dashboard, "_figures_now", return_value={}),
            patch.object(dashboard, "_figure_series", return_value={}),
            patch.object(dashboard.part_insights, "read_all", return_value=[]) as read_all,
            patch.object(dashboard.risk_views, "risk_grid", return_value={}),
            patch.object(dashboard.risk_views, "deadlines", return_value=[]),
            patch.object(dashboard.parts_view, "tracked_project_rows", return_value=[]),
            patch.object(dashboard.ending_parts, "undecided_count", return_value=0),
            patch.object(forecast_views.store, "model_states", return_value={"out_4w": {"state": "learning"}}),
            patch.object(dashboard, "_alerts_by_day", return_value=[]),
            patch.object(dashboard, "_project_costs", return_value=[]),
            patch.object(dashboard, "failing_feeds", return_value=[]),
            patch.object(dashboard.alerts, "recent_changes", return_value=[]),
        ):
            dashboard.build(conn, now=datetime(2026, 6, 1, tzinfo=timezone.utc))
        self.assertEqual(read_all.call_count, 1)

    def test_part_search_does_not_call_find_part_per_component(self) -> None:
        components = [
            {"id": "c1", "name": "LM358", "manufacturer": "TI", "mpn": "LM358", "workflow_stage": "released"},
            {"id": "c2", "name": "NE555", "manufacturer": "TI", "mpn": "NE555", "workflow_stage": "released"},
        ]
        with (
            patch.object(part_search.catalog_read, "search", return_value=components) as cat_search,
            patch.object(part_search, "supply_hits", return_value=[]),
            patch.object(part_search, "_batch_supply_of", return_value={("TI", "LM358"): "p1", ("TI", "NE555"): None}) as batch_supply,
            patch.object(part_search.parts, "find_part") as find_part,
            patch.object(part_search, "_supply_info", return_value={"p1": {"part_id": "p1", "status": "ok", "stock": 10, "lifecycle": "active", "tracked": True}}),
        ):
            res = part_search.search(object(), "LM358", limit=8)
        cat_search.assert_called_once()
        batch_supply.assert_called_once()
        find_part.assert_not_called()
        self.assertEqual(len(res), 2)


if __name__ == "__main__":
    unittest.main()
