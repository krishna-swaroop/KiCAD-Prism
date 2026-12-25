"""Unit tests for PR 3 catalog, remote provider, and supply chain query/caching optimizations."""

from __future__ import annotations

import asyncio
import gzip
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

from fastapi import HTTPException, UploadFile  # noqa: E402
from fastapi.responses import Response  # noqa: E402
from starlette.datastructures import Headers  # noqa: E402

from app.api import catalog_admin, catalog_part_relations, remote_provider as rp  # noqa: E402
from app.core.config import settings  # noqa: E402
from app.core.errors import BadRequest  # noqa: E402
from app.core.security import AuthenticatedUser  # noqa: E402
from app.services.catalog import embedded_model_copies, placement, placement_payloads  # noqa: E402
from app.services.catalog.embedded_model_copies import CompressedModelCopies  # noqa: E402
from app.services.catalog.remote_heads import CatalogRemoteHeads  # noqa: E402
from app.services.supply import bom_lookup, dashboard, insights, panel_payload, part_search, parts_view  # noqa: E402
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

    def test_gzipped_preview_uses_distinct_etags_vary_and_respects_q_zero(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp).resolve()
            svg = root / "previews" / "p2.svg"
            svg.parent.mkdir(parents=True)
            (root / "previews" / "p2.svg.gz").write_bytes(gzip.compress(b"<svg>packed</svg>"))
            preview_obj = SimpleNamespace(status="ready", file_path=str(svg), content_type="image/svg+xml")
            with (
                patch.object(settings, "KICAD_PROJECTS_ROOT", str(root)),
                patch.object(catalog_admin.catalog_service, "catalog_preview_path", return_value=(svg, "image/svg+xml")),
                patch.object(rp.catalog_service, "get_preview", return_value=preview_obj),
            ):
                for call in (
                    lambda req: catalog_admin.get_catalog_preview("p2", req, user=self.user),
                    lambda req: asyncio.run(rp.download_preview("p2", req, user=self.user)),
                ):
                    gz_resp = call(_req({"accept-encoding": "gzip"}))
                    self.assertEqual(gz_resp.headers["etag"], '"preview-p2-gzip"')
                    self.assertEqual(gz_resp.headers["vary"], "Accept-Encoding")
                    self.assertEqual(gz_resp.headers["content-encoding"], "gzip")

                    id_resp = call(_req({"accept-encoding": "gzip;q=0"}))
                    self.assertEqual(id_resp.headers["etag"], '"preview-p2"')
                    self.assertEqual(id_resp.headers["vary"], "Accept-Encoding")
                    self.assertNotIn("content-encoding", id_resp.headers)
                    self.assertEqual(id_resp.body, b"<svg>packed</svg>")

                    # 304 carries Vary and only matches the representation's own ETag.
                    not_mod_gz = call(_req({"accept-encoding": "gzip", "if-none-match": '"preview-p2-gzip"'}))
                    self.assertEqual(not_mod_gz.status_code, 304)
                    self.assertEqual(not_mod_gz.headers["vary"], "Accept-Encoding")
                    self.assertEqual(not_mod_gz.headers["etag"], '"preview-p2-gzip"')

                    mismatch = call(_req({"accept-encoding": "identity", "if-none-match": '"preview-p2-gzip"'}))
                    self.assertEqual(mismatch.status_code, 200)
                    self.assertEqual(mismatch.headers["etag"], '"preview-p2"')

    def test_model_glb_etag_304_and_accel_redirect(self) -> None:
        key = "a" * 64
        payload = b"glTF" + (b"\x00\x01\x02\x03" * 512)
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp).resolve()
            glb = root / "models" / f"{key}.glb"
            glb.parent.mkdir(parents=True)
            glb.write_bytes(payload)
            jobs_root = root / "jobs"
            facade = MagicMock()
            facade.model_glb_path.return_value = glb
            with (
                patch.object(settings, "KICAD_PROJECTS_ROOT", str(root)),
                patch.object(settings, "PRISM_JOB_ARTIFACT_ROOT", str(jobs_root)),
                patch.object(type(catalog_part_relations.catalog_service), "part_relations", property(lambda _self: facade)),
            ):
                first = catalog_part_relations.model_glb(key, _req(), user=self.user)
                etag = first.headers["etag"]
                self.assertEqual(etag, f'"glb-{key}"')
                self.assertEqual(first.headers["vary"], "Accept-Encoding")
                self.assertNotIn("content-encoding", first.headers)

                not_mod = catalog_part_relations.model_glb(key, _req({"if-none-match": etag}), user=self.user)
                self.assertEqual(not_mod.status_code, 304)
                self.assertEqual(not_mod.headers["vary"], "Accept-Encoding")

                accel = catalog_part_relations.model_glb(key, _req({"x-prism-accel-projects": "1"}), user=self.user)
                self.assertEqual(accel.headers["x-accel-redirect"], f"/_protected_projects/models/{key}.glb")

                gz = catalog_part_relations.model_glb(key, _req({"accept-encoding": "gzip"}), user=self.user)
                gz_etag = f'"glb-{key}-gzip"'
                self.assertEqual(gz.headers["etag"], gz_etag)
                self.assertEqual(gz.headers["vary"], "Accept-Encoding")
                self.assertEqual(gz.headers["content-encoding"], "gzip")
                gz_bytes = Path(gz.path).read_bytes()
                self.assertLess(len(gz_bytes), len(payload))
                self.assertEqual(gzip.decompress(gz_bytes), payload)

                not_mod_gz = catalog_part_relations.model_glb(
                    key, _req({"accept-encoding": "gzip", "if-none-match": gz_etag}), user=self.user
                )
                self.assertEqual(not_mod_gz.status_code, 304)
                self.assertEqual(not_mod_gz.headers["etag"], gz_etag)
                self.assertEqual(not_mod_gz.headers["vary"], "Accept-Encoding")

                mismatch = catalog_part_relations.model_glb(
                    key, _req({"accept-encoding": "identity", "if-none-match": gz_etag}), user=self.user
                )
                self.assertEqual(mismatch.status_code, 200)
                self.assertEqual(mismatch.headers["etag"], etag)
                self.assertNotIn("content-encoding", mismatch.headers)

                range_resp = catalog_part_relations.model_glb(
                    key, _req({"accept-encoding": "gzip", "range": "bytes=0-3"}), user=self.user
                )
                self.assertEqual(range_resp.headers["etag"], etag)
                self.assertEqual(range_resp.headers["vary"], "Accept-Encoding")
                self.assertNotIn("content-encoding", range_resp.headers)

                accel_gz = catalog_part_relations.model_glb(
                    key,
                    _req({"accept-encoding": "gzip", "x-prism-accel-projects": "1"}),
                    user=self.user,
                )
                self.assertEqual(accel_gz.headers["content-encoding"], "gzip")
                self.assertEqual(accel_gz.headers["etag"], gz_etag)
                self.assertEqual(accel_gz.headers["vary"], "Accept-Encoding")
                self.assertTrue(accel_gz.headers["x-accel-redirect"].startswith("/_protected_projects/jobs/gzip-copies/"))
                self.assertTrue(accel_gz.headers["x-accel-redirect"].endswith(".gz"))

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

    def test_get_component_sets_etag_and_answers_304_without_masking_refresh_or_errors(self) -> None:
        component = {
            "id": "c1", "slug": "c1", "name": "R", "manufacturer": "", "mpn": "", "description": "",
            "package_name": "", "category": "", "datasheet_url": "", "summary": "", "version": "1.0.0",
            "library_name": "L", "symbol_name": "R", "representations": [], "assets": [], "previews": [],
            "availability_state": "place_ready", "missing_assets": [], "place_enabled": True, "revision_id": "r1",
        }
        stock_state = {"stock": 10}

        def _attach(payloads, _user, _origin, *, full=False):
            payloads[0]["supply"] = {"sources": [], "summary": {"stock": stock_state["stock"]}}

        with (
            patch.object(rp, "_provider_origin", return_value="https://prism.example"),
            patch.object(rp.provider_revisions, "released_component", return_value=component),
            patch.object(rp.provider_revisions, "released_revisions", return_value=[]),
            patch.object(rp, "_attach_supply", side_effect=_attach),
        ):
            resp = Response()
            payload = asyncio.run(rp.get_component("c1", _req(), response=resp, representation="", revision="", user=self.user))
            self.assertEqual(payload["id"], "c1")
            etag = resp.headers["etag"]
            self.assertEqual(resp.headers["cache-control"], "private, no-cache")

            # Identical payload matches exact ETag -> 304.
            not_mod = asyncio.run(
                rp.get_component("c1", _req({"if-none-match": etag}), response=Response(), representation="", revision="", user=self.user)
            )
            self.assertEqual(not_mod.status_code, 304)

            # After a manual supply refresh changes stock, the old ETag must NOT return 304.
            stock_state["stock"] = 25
            resp_after = Response()
            refreshed = asyncio.run(
                rp.get_component("c1", _req({"if-none-match": etag}), response=resp_after, representation="", revision="", user=self.user)
            )
            self.assertIsInstance(refreshed, dict)
            self.assertEqual(refreshed["supply"]["summary"]["stock"], 25)
            self.assertNotEqual(resp_after.headers["etag"], etag)

            # If-None-Match: * must never mask 400 on an unknown representation.
            with self.assertRaises(BadRequest) as bad_rep:
                asyncio.run(
                    rp.get_component("c1", _req({"if-none-match": "*"}), response=Response(), representation="missing-rep", revision="", user=self.user)
                )
            self.assertEqual(bad_rep.exception.status_code, 400)

        # If-None-Match: * must never mask 404 on an unknown component.
        with (
            patch.object(rp, "_provider_origin", return_value="https://prism.example"),
            patch.object(rp.provider_revisions, "released_component", return_value=None),
        ):
            with self.assertRaises(HTTPException) as not_found:
                asyncio.run(
                    rp.get_component("nope", _req({"if-none-match": "*"}), response=Response(), representation="", revision="", user=self.user)
                )
            self.assertEqual(not_found.exception.status_code, 404)

    def test_refresh_supply_part_invalidates_data_version_cache(self) -> None:
        panel_payload.forget_data_version()
        self.addCleanup(panel_payload.forget_data_version)

        class _Conn:
            info = SimpleNamespace(dsn="dbname=refresh_invalidation")
            schema = "catalog"

            def __init__(self):
                self.calls = 0

            def execute(self, sql, params=()):
                self.calls += 1
                return SimpleNamespace(fetchone=lambda: {"newest": datetime(2026, 1, 1, self.calls, 0, tzinfo=timezone.utc)})

        conn = _Conn()
        first = panel_payload.data_version(conn)
        self.assertEqual(panel_payload.data_version(conn), first)
        self.assertEqual(conn.calls, 1)

        with patch("app.services.supply.refresh.read_now", return_value={"ok": True}):
            res = asyncio.run(rp.refresh_supply_part("p1", user=self.user))
        self.assertEqual(res, {"ok": True})
        second = panel_payload.data_version(conn)
        self.assertNotEqual(second, first)
        self.assertEqual(conn.calls, 2)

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
    def test_panel_data_version_caches_for_30s_and_isolates_schemas(self) -> None:
        panel_payload.forget_data_version()
        self.addCleanup(panel_payload.forget_data_version)

        class _PgLikeConn:
            pgconn = object()

            def __init__(self, dsn: str, search_path: str, ts: datetime):
                self.info = SimpleNamespace(dsn=dsn)
                self._search_path = search_path
                self._ts = ts
                self.offer_queries = 0

            def execute(self, sql, params=()):
                if sql.strip().upper() == "SHOW SEARCH_PATH":
                    return SimpleNamespace(fetchone=lambda: {"search_path": self._search_path})
                self.offer_queries += 1
                return SimpleNamespace(fetchone=lambda: {"newest": self._ts})

        conn_a = _PgLikeConn("dbname=shared", '"schema_a", public', datetime(2026, 1, 1, 0, 10, tzinfo=timezone.utc))
        conn_b = _PgLikeConn("dbname=shared", '"schema_b", public', datetime(2026, 1, 1, 1, 10, tzinfo=timezone.utc))
        va1 = panel_payload.data_version(conn_a)
        va2 = panel_payload.data_version(conn_a)
        vb1 = panel_payload.data_version(conn_b)
        self.assertEqual(va1, va2)
        self.assertNotEqual(va1, vb1)
        self.assertEqual(conn_a.offer_queries, 1)
        self.assertEqual(conn_b.offer_queries, 1)

    def test_panel_detail_uses_fresh_insights_with_full_contract_and_falls_back_when_stale(self) -> None:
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
            "anomalies": 2,
            "stock": 100,
            "spark": [120, 110, 100],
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
        expected_insight_keys = set(insights.analyse([]).keys()) | {"lead_gap_days", "lead_time_trend"}
        with (
            patch.object(panel_payload, "_resolve", return_value={"c1": "p1"}),
            patch.object(panel_payload.parts_view, "summaries_with_offers", return_value=([item], {"p1": []})),
            patch.object(panel_payload, "_fresh_insight", return_value=stored_insight),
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
        self.assertEqual(set(res["insight"].keys()), expected_insight_keys)
        self.assertEqual(res["insight"]["anomalies"], [])
        self.assertEqual(res["insight"]["inputs"]["current"], 100)
        self.assertEqual(res["insight"]["days_to_zero"], 20)
        self.assertIn("Could run out in about 20 days at the recent rate.", res["risks"])

        # When _fresh_insight returns None (stale or absent), detail falls back to live part_detail.
        live_insight = insights.analyse([]) | {"lead_gap_days": None, "lead_time_trend": None}
        with (
            patch.object(panel_payload, "_resolve", return_value={"c1": "p1"}),
            patch.object(panel_payload.parts_view, "summaries_with_offers", return_value=([item], {"p1": []})),
            patch.object(panel_payload, "_fresh_insight", return_value=None),
            patch.object(
                panel_payload.parts_view,
                "part_detail",
                return_value={"insight": live_insight, "outlook": {"label": "Ending"}},
            ) as full_detail,
            patch.object(panel_payload.assessment, "assess_summaries", return_value={"p1": {"health": 80, "status": "warning", "findings": []}}),
            patch.object(panel_payload.price_quantity, "of_parts", return_value={"p1": 1}),
            patch.object(panel_payload.views, "panel_line", return_value=None),
        ):
            fallback = panel_payload.detail(object(), {"id": "c1", "manufacturer": "Acme", "mpn": "R1"}, None, "https://prism.local")
        full_detail.assert_called_once()
        self.assertEqual(fallback["outlook"], "Ending")

    def test_panel_source_rows_include_expected_incoming_stock(self) -> None:
        now = datetime(2026, 12, 22, 12, 0, tzinfo=timezone.utc)
        rows = panel_payload._source_rows(
            [
                {
                    "connector_name": "Mouser",
                    "provider": "mouser",
                    "sku": "595-LM358DR",
                    "stock": 500,
                    "incoming": [[5000, "2027-01-15"], [2000, None], [0, "2027-02-01"]],
                    "marketplace": False,
                    "price_breaks": [[1, "0.42"]],
                    "currency": "USD",
                    "moq": 1,
                    "order_multiple": 1,
                    "lead_time_days": None,
                    "product_url": "https://www.mouser.com/ProductDetail/595-LM358DR",
                    "fetched_at": now,
                },
            ],
            wanted=1,
        )
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]["incoming"], [[5000, "2027-01-15"], [2000, None]])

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

    def test_with_claimed_fallback_preserves_workflow_stage_and_name(self) -> None:
        hits = [
            {"part_id": "p1", "manufacturer": "Acme", "mpn": "LM358"},
            {"part_id": "p2", "manufacturer": "Texas Instruments", "mpn": "NE-555"},
        ]
        exact_matches = [
            {
                "component_id": "c1",
                "name": "OpAmp LM358",
                "manufacturer": "Acme",
                "manufacturer_part_number": "LM358",
                "workflow_stage": "released",
                "is_active": True,
            },
            None,
        ]
        compact_matches = [
            {
                "id": "c2",
                "name": "Timer NE555",
                "manufacturer": "Texas Instruments",
                "mpn": "NE555",
                "workflow_stage": "done",
            }
        ]
        with (
            patch("app.services.component_catalog_service.catalog_service.match_component_identities", return_value=exact_matches),
            patch("app.services.component_catalog_service.catalog_service.components_by_compact_number", return_value=compact_matches),
        ):
            claimed = part_search._with_claimed([], hits, conn=None)
        by_id = {c["id"]: c for c in claimed}
        self.assertEqual(by_id["c1"]["name"], "OpAmp LM358")
        self.assertEqual(by_id["c1"]["workflow_stage"], "released")
        self.assertEqual(by_id["c2"]["name"], "Timer NE555")
        self.assertEqual(by_id["c2"]["workflow_stage"], "done")

    def test_needs_last_in_stock_respects_quote_holds(self) -> None:
        # Stock covers MOQ (10 >= 1) even though it is below wanted quantity (100): Quote.holds is True -> no last_in_stock needed.
        holding = [{"stock": 10, "moq": 1, "order_multiple": 1, "price_breaks": [[1, "0.50"]], "currency": "USD", "lead_time_days": None}]
        self.assertFalse(parts_view._needs_last_in_stock(holding, 100))
        # Zero stock and no lead time -> falls through to LISTED -> needs last_in_stock.
        out = [{"stock": 0, "moq": 1, "order_multiple": 1, "price_breaks": [[1, "0.50"]], "currency": "USD", "lead_time_days": None}]
        self.assertTrue(parts_view._needs_last_in_stock(out, 100))


if __name__ == "__main__":
    unittest.main()
