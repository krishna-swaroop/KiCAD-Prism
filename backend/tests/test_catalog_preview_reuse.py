"""A revision write renders an asset only when its stored preview is not valid.

Every render is a kicad-cli process inside the write's transaction, so these
tests count the runs of a fake kicad-cli through the real finalize path.
"""

from __future__ import annotations

import gzip
import itertools
from pathlib import Path
import re
import tempfile
import unittest
from unittest.mock import patch
import uuid

from app.services.catalog import preview_pipeline
from app.services.catalog.asset_imports import CatalogAssetImports
from app.services.catalog.normalization import sha256_bytes
from app.services.catalog.preview_files import compressed_path, preview_sha256
from app.services.catalog.preview_store import CatalogPreviewStore
from app.services.component_catalog_service_postgres import ComponentCatalogPostgresService
from app.services.kicad_tools import ToolResult, ToolUnavailable
from support.postgres import CATALOG_URL, requires_scratch_postgres


class FakeKicadCli:
    """Exports SVGs that differ on every run, as the date in KiCad's own does."""

    name = "kicad-cli"

    def __init__(self) -> None:
        self.release = "10.0.8"
        self.failure: Exception | None = None
        self.renders: list[str] = []
        self.version_calls = 0
        self._serial = itertools.count(1)

    def version(self) -> str:
        self.version_calls += 1
        return self.release

    def run(self, args: list[str], *, timeout: float) -> ToolResult:
        self.renders.append(args[0])
        if self.failure:
            raise self.failure
        output = Path(args[args.index("--output") + 1])
        if args[0] == "sym":
            name = args[args.index("--symbol") + 1]
            units = {int(unit) for unit in re.findall(rf'"{name}_(\d+)_\d+"', Path(args[3]).read_text())}
            names = [f"{name}_unit{unit}.svg" for unit in range(1, max((*units, 1)) + 1)]
        else:
            names = [f"{args[args.index('--footprint') + 1]}.svg"]
        for name in names:
            (output / name).write_text(f"<svg><title>{name} {next(self._serial)}</title></svg>")
        return ToolResult(returncode=0)


@requires_scratch_postgres("catalog preview reuse")
class PreviewReuseTests(unittest.TestCase):
    def setUp(self) -> None:
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.service = ComponentCatalogPostgresService(
            store_root=Path(folder.name) / "components", database_url=CATALOG_URL
        )
        self.service.initialize()
        self.addCleanup(self.service.close)
        upload = patch.object(
            CatalogAssetImports, "normalize_symbol_upload", staticmethod(lambda _kicad, _name, payload: payload)
        )
        upload.start()
        self.addCleanup(upload.stop)
        self.kicad = FakeKicadCli()
        self.service._preview_pipeline._kicad = self.kicad

        self.name = "REUSE" + uuid.uuid4().hex[:8]
        self.id = str(self._create(self.name)["id"])
        self._import_symbol()
        self._import_footprint(self.name)
        self.kicad.renders.clear()

    def _create(self, mpn: str) -> dict:
        component = self.service.create_manual_component(
            value="1k", description="Preview reuse", datasheet="https://example.com/r.pdf",
            manufacturer="Prism Preview Reuse", manufacturer_part_number=mpn, actor="author@example.com",
        )
        self.addCleanup(
            self.service.deactivate_component, str(component["id"]), actor="author@example.com", reason="cleanup"
        )
        return component

    def _import_symbol(self) -> None:
        units = "".join(f'(symbol "{self.name}_{unit}_1")' for unit in range(3))
        self.service.import_symbol_library(
            self.id, upload_name="s.kicad_sym", target_library="Reuse", selected_symbol=self.name,
            payload=f'(kicad_symbol_lib (version 20241209) (generator "t") (symbol "{self.name}" {units}))'.encode(),
            actor="author@example.com",
        )

    def _import_footprint(self, name: str, component_id: str = "") -> None:
        self.service.import_footprint(
            component_id or self.id, upload_name="f.kicad_mod", target_library="Reuse", selected_footprint=name,
            payload=f'(footprint "{name}" (version 20240108) (generator "t"))'.encode(), actor="author@example.com",
        )

    def _save(self, description: str = "") -> list[str]:
        """Save a metadata edit; the kinds of asset it rendered."""
        self.kicad.renders.clear()
        current = self.service.get_component(self.id)
        self.service.update_component_metadata(
            self.id, {"description": description or uuid.uuid4().hex},
            expected_revision_id=str(current["revision_id"]), actor="author@example.com",
        )
        return list(self.kicad.renders)

    def _previews(self) -> dict[str, dict]:
        with self.service.connection() as conn:
            revision_id = str(self.service._revision_kernel.component_row(conn, self.id)["current_revision_id"])
            rows = self.service._preview_pipeline._read_models.load_previews_for_revision(conn, revision_id)
        return {str(row["kind"]): row for row in rows}

    def _asset(self, asset_type: str) -> dict:
        with self.service.connection() as conn:
            revision_id = str(self.service._revision_kernel.component_row(conn, self.id)["current_revision_id"])
            assets = self.service._revision_kernel.load_assets_for_revision(conn, revision_id)
        return next(asset for asset in assets if asset["asset_type"] == asset_type)

    def test_metadata_edits_keep_the_previews_without_rendering(self) -> None:
        before = self._previews()
        self.assertEqual(set(before), {"symbol", "symbol:unit2", "footprint"})
        self.assertEqual(self._save(), [])
        self.assertEqual(self._save(), [])
        self.assertEqual(self._previews(), before)

    def test_a_bulk_edit_renders_nothing(self) -> None:
        current = self.service.get_component(self.id)
        batch = self.service.stage_metadata_batch(
            [{"component_id": self.id, "expected_revision_id": current["revision_id"], "patch": {"description": "b"}}],
            source="grid", actor="author@example.com", change_summary="bulk",
        )
        self.assertEqual(self.service.apply_metadata_batch(str(batch["id"]), actor="author@example.com")["applied"], 1)
        self.assertEqual(self.kicad.renders, [])

    def test_the_manifest_and_audit_match_a_save_that_rendered(self) -> None:
        def sealed() -> tuple[str, dict]:
            with self.service.connection() as conn:
                event = conn.execute(
                    "SELECT event_type, actor, details_json, revision_id FROM catalog_audit_events "
                    "WHERE component_id = %s ORDER BY sequence DESC LIMIT 1", (self.id,),
                ).fetchone()
            component = self.service.get_component(self.id)
            self.assertEqual(event["revision_id"], component["revision_id"])
            return component["manifest_hash"], {key: event[key] for key in ("event_type", "actor", "details_json")}

        self.assertEqual(self._save("same text"), [])
        reused = sealed()
        self._save("other text")
        with patch.object(
            preview_pipeline.CatalogPreviewPipeline, "_previews_still_valid", return_value=False
        ):
            self.assertEqual(self._save("same text"), ["sym", "fp"])
        self.assertEqual(sealed(), reused)
        self.assertTrue(self.service.verify_component_audit_chain(self.id)["valid"])

    def test_an_import_renders_only_the_asset_it_brings(self) -> None:
        self._import_footprint(self.name + "B")
        self.assertEqual(self.kicad.renders, ["fp"])

    def test_an_asset_another_component_already_uses_renders_when_attached(self) -> None:
        other = str(self._create(self.name + "O")["id"])
        self._import_footprint(self.name, other)
        self.assertEqual(self.kicad.renders, ["fp"])

    def test_a_missing_or_damaged_preview_file_renders_its_asset_again(self) -> None:
        damage = {
            "missing": lambda path: path.unlink(),
            "empty": lambda path: path.write_bytes(b""),
            "truncated": lambda path: path.write_bytes(path.read_bytes()[:-12]),
            "bad deflate data": lambda path: path.write_bytes(path.read_bytes()[:10] + b"\xff" * 40),
            "not gzip": lambda path: path.write_bytes(b"<svg/>"),
            "another picture": lambda path: path.write_bytes(gzip.compress(b"<svg/>")),
        }
        for case, harm in damage.items():
            with self.subTest(case):
                harm(compressed_path(Path(str(self._previews()["symbol:unit2"]["file_path"]))))
                self.assertEqual(self._save(), ["sym"])
                healed = self._previews()["symbol:unit2"]
                self.assertEqual(preview_sha256(Path(str(healed["file_path"]))), healed["sha256"])
                self.assertEqual(self._save(), [])

    def test_a_symbol_with_an_unattached_unit_renders_again(self) -> None:
        store = CatalogPreviewStore.store_preview_version

        def fail_on_unit_2(conn: object, **kwargs: object) -> dict:
            if kwargs["kind"] == "symbol:unit2":
                raise OSError("disk full")
            return store(conn, **kwargs)

        # Unit 1 is stored, then unit 2 fails: attaching the symbol to a second
        # component binds the one unit there is.
        self.name += "U"
        with patch.object(CatalogPreviewStore, "store_preview_version", staticmethod(fail_on_unit_2)):
            self._import_symbol()
        self.id = str(self._create(self.name)["id"])
        with patch.object(CatalogPreviewStore, "store_preview_version", staticmethod(fail_on_unit_2)):
            self._import_symbol()
        self.assertEqual(set(self._previews()), {"symbol"})
        self.assertEqual(self._save(), ["sym"])
        self.assertEqual(set(self._previews()), {"symbol", "symbol:unit2"})
        self.assertEqual(self._save(), [])

    def test_a_failed_preview_is_tried_again_on_the_next_save(self) -> None:
        self.kicad.failure = ToolUnavailable("not installed")
        self._import_footprint(self.name + "F")
        for _ in range(2):
            self.assertEqual(self._save(), ["fp"])
        self.kicad.failure = None
        self.assertEqual(self._save(), ["fp"])
        self.assertEqual(self._save(), [])

    def test_a_new_kicad_or_pipeline_version_renders_once(self) -> None:
        self.kicad.release = "10.0.9"
        self.assertEqual(self._save(), ["sym", "fp"])
        self.assertEqual(self._save(), [])
        with patch.object(preview_pipeline, "PREVIEW_PIPELINE_VERSION", "next"):
            self.assertEqual(self._save(), ["sym", "fp"])
            self.assertEqual(self._save(), [])

    def test_an_unreadable_kicad_version_never_vouches_for_a_preview(self) -> None:
        self.kicad.release = "unknown"
        self.assertEqual(self._save(), ["sym", "fp"])
        self.assertEqual(self._save(), ["sym", "fp"])

    def test_a_unit_zero_only_symbol_retries_failures_and_then_reuses(self) -> None:
        unit_zero_name = self.name + "Z"
        self.id = str(self._create(unit_zero_name)["id"])
        payload = (
            f'(kicad_symbol_lib (version 20241209) (generator "t") '
            f'(symbol "{unit_zero_name}" (symbol "{unit_zero_name}_0_1")))'
        ).encode()
        self.kicad.failure = ToolUnavailable("not installed")
        self.service.import_symbol_library(
            self.id, upload_name="z.kicad_sym", target_library="Reuse", selected_symbol=unit_zero_name,
            payload=payload, actor="author@example.com",
        )
        self.assertEqual(self._previews(), {})
        self.assertEqual(self._save(), ["sym"])
        self.kicad.failure = None
        self.assertEqual(self._save(), ["sym"])
        self.assertEqual(set(self._previews()), {"symbol"})
        self.assertEqual(self._save(), [])

    def test_a_preview_with_an_empty_or_unconfined_path_renders_again(self) -> None:
        outside = tempfile.TemporaryDirectory()
        self.addCleanup(outside.cleanup)
        outside_svg = b"<svg><title>outside store root</title></svg>"
        outside_path = Path(outside.name) / "moved.svg"
        compressed_path(outside_path).write_bytes(gzip.compress(outside_svg))

        for bad_path, payload in (("", b"<svg><title>empty path</title></svg>"), (str(outside_path), outside_svg)):
            with self.subTest(bad_path=bad_path or "empty"):
                current_fp = self._previews()["footprint"]
                bad_id = str(uuid.uuid4())
                with self.service.connection() as conn:
                    revision_id = str(self.service._revision_kernel.component_row(conn, self.id)["current_revision_id"])
                    conn.execute(
                        """
                        INSERT INTO asset_preview_versions (
                            id, asset_id, kind, status, content_type, file_path, sha256, size_bytes,
                            generator_name, generator_version, pipeline_version, generator_fingerprint,
                            generation_error, created_at
                        ) VALUES (%s, %s, %s, 'ready', 'image/svg+xml', %s, %s, %s, %s, %s, %s, %s, '', %s)
                        """,
                        (
                            bad_id,
                            current_fp["asset_id"],
                            current_fp["kind"],
                            bad_path,
                            sha256_bytes(payload),
                            len(payload),
                            current_fp["generator_name"],
                            current_fp["generator_version"],
                            current_fp["pipeline_version"],
                            current_fp["generator_fingerprint"],
                            current_fp["created_at"],
                        ),
                    )
                    conn.execute(
                        "UPDATE revision_preview_outputs SET preview_id = %s "
                        "WHERE revision_id = %s AND asset_id = %s AND kind = %s",
                        (bad_id, revision_id, current_fp["asset_id"], current_fp["kind"]),
                    )
                    conn.commit()
                self.assertEqual(self._save(), ["fp"])
                self.assertEqual(self._save(), [])

    def test_a_missing_kicad_keeps_the_previews_it_cannot_replace(self) -> None:
        before = self._previews()
        self.kicad.release, self.kicad.failure = "unavailable", ToolUnavailable("not installed")
        self.kicad.version_calls = 0
        self.assertEqual(self._save(), ["sym", "fp"])
        self.assertEqual(self.kicad.version_calls, 1)
        self.assertEqual(self._previews(), before)

    def test_a_changed_asset_file_renders_until_a_repair_is_rendered(self) -> None:
        path = Path(str(self._asset("symbol")["canonical_path"]))
        path.write_bytes(path.read_bytes() + b"\n")
        self.assertEqual(self._save(), ["sym"])
        self._import_symbol()  # the same bytes again: repairs the file, attaches nothing new
        self.assertEqual(self._save(), ["sym"])
        self.assertEqual(self._save(), [])

    def test_regenerate_always_renders(self) -> None:
        self.service.regenerate_component_previews(self.id)
        self.assertEqual(self.kicad.renders, ["sym", "fp"])

    def test_generate_missing_renders_only_what_is_missing_and_reports_failures(self) -> None:
        # Other tests share this database; the sweep must see this component only.
        def sweep() -> dict:
            self.kicad.renders.clear()
            progress: list[dict] = []
            result = self.service.generate_missing_component_previews(progress.append)
            self.assertEqual(progress[-1], result)
            return result

        with self.service.connection() as conn:
            conn.execute("UPDATE components SET is_active = 0 WHERE id <> %s", (self.id,))
            conn.commit()
        self.assertEqual((sweep()["skipped_ready"], self.kicad.renders), (2, []))

        def drop_footprint_preview() -> None:
            compressed_path(Path(str(self._previews()["footprint"]["file_path"]))).unlink()

        drop_footprint_preview()
        self.kicad.failure = ToolUnavailable("not installed")
        result = sweep()
        self.assertEqual((result["generated"], result["failed"]), (0, 1))
        self.assertEqual(result["errors"][0]["component_id"], self.id)
        self.kicad.failure = None
        self.assertEqual((sweep()["generated"], self.kicad.renders), (1, ["fp"]))
        self.assertEqual(sweep()["generated"], 0)


if __name__ == "__main__":
    unittest.main()
