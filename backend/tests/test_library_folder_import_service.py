from __future__ import annotations

import sys
import hashlib
import shutil
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest import mock


BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.services.library_folder_import_service import (  # noqa: E402
    configured_import_roots,
    build_folder_proposals,
    resolve_server_import_path,
)
from app.services.local_artifact_store import LocalArtifactStore  # noqa: E402
from app.services.component_catalog_domain import ComponentCatalogDomainService  # noqa: E402


class LibraryFolderImportTests(unittest.TestCase):
    def test_snapshot_paths_reject_parent_traversal(self) -> None:
        with self.assertRaises(ValueError):
            LocalArtifactStore.normalize_relative_path("../secrets/file.kicad_sym")
        self.assertEqual(
            LocalArtifactStore.normalize_relative_path("Libraries\\symbols\\part.kicad_sym"),
            "Libraries/symbols/part.kicad_sym",
        )

    def test_server_roots_are_named_and_subpaths_cannot_escape(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            (root / "team-library").mkdir()
            with mock.patch(
                "app.services.library_folder_import_service.settings.CATALOG_IMPORT_ROOTS",
                f"engineering={root}",
            ):
                self.assertEqual(configured_import_roots()["engineering"], root.resolve())
                self.assertEqual(
                    resolve_server_import_path("engineering", "team-library"),
                    (root / "team-library").resolve(),
                )
                with self.assertRaises(ValueError):
                    resolve_server_import_path("engineering", "../outside")

    SYMBOL = (
        '(kicad_symbol_lib (version 20231120) (generator "test") '
        '(symbol "Part" (property "Value" "Sensor") '
        '(property "Footprint" "Package:Body") '
        '(property "Manufacturer" "Acme") '
        '(property "Manufacturer Part Number" "ACME-1") '
        '(property "Description" "Sensor") '
        '(property "Datasheet" "https://example.test/part.pdf") '
        '(property "Voltage Rating" "5V")))'
    )
    FOOTPRINT = '(footprint "Body" (model "${KICAD9_3DMODEL_DIR}/Package.3dshapes/Body.step"))'

    def _proposals(self, sources: dict[str, bytes], **kwargs: object) -> list[dict]:
        """Stage proposals for a folder snapshot holding ``sources``."""

        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            objects: dict[str, Path] = {}
            files = []
            for relative_path, payload in sources.items():
                digest = hashlib.sha256(payload).hexdigest()
                source = root / "sources" / digest
                source.parent.mkdir(parents=True, exist_ok=True)
                source.write_bytes(payload)
                objects[digest] = source
                files.append(
                    {
                        "relative_path": relative_path,
                        "sha256": digest,
                        "size_bytes": len(payload),
                        "object_path": str(source),
                    }
                )

            def put_stream(stream: object, **_kwargs: object) -> SimpleNamespace:
                payload = stream.read()  # type: ignore[attr-defined]
                digest = hashlib.sha256(payload).hexdigest()
                path = root / "objects" / digest
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(payload)
                objects[digest] = path
                return SimpleNamespace(sha256=digest, size_bytes=len(payload), path=path)

            def materialize(digest: str, destination: Path) -> Path:
                destination.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(objects[digest], destination)
                return destination

            fake_store = SimpleNamespace(
                get_snapshot=lambda _snapshot_id: {
                    "id": "snapshot-1",
                    "status": "ready",
                    "manifest_sha256": "manifest-1",
                },
                snapshot_files=lambda _snapshot_id: [dict(item) for item in files],
                put_stream=put_stream,
                materialize=materialize,
            )
            # Proposal construction only needs the domain's pure KiCad symbol helpers;
            # persistence is deliberately outside this unit test.
            service = ComponentCatalogDomainService(store_root=root / "catalog")
            service.store_root.mkdir(parents=True, exist_ok=True)
            with (
                mock.patch("app.services.library_folder_import_service.artifact_store", fake_store),
                mock.patch("app.services.library_folder_import_service.catalog_service", service),
            ):
                return build_folder_proposals("snapshot-1", "session-1", **kwargs)  # type: ignore[arg-type]

    def test_folder_snapshot_correlates_symbol_footprint_and_model(self) -> None:
        proposals = self._proposals({
            "symbols/Devices.kicad_sym": self.SYMBOL.encode(),
            "footprints/Package.pretty/Body.kicad_mod": self.FOOTPRINT.encode(),
            "3d/Package.3dshapes/Body.step": b"STEP bytes",
        })

        self.assertEqual(len(proposals), 1)
        proposal = proposals[0]
        self.assertEqual(proposal["metadata"]["manufacturer_part_number"], "ACME-1")
        self.assertEqual(proposal["metadata"]["fields"]["Voltage Rating"], "5V")
        self.assertEqual(
            {asset["asset_type"] for asset in proposal["assets"]},
            {"symbol", "footprint", "3dmodel"},
        )
        self.assertFalse(proposal["findings"])

    def test_an_ambiguous_model_is_reported_as_ambiguous(self) -> None:
        """Discovery shows two candidate models; the proposal must say the same.

        It used to resolve the reference again on its own, get no unique
        match, and report the model as merely unresolved.
        """
        proposals = self._proposals({
            "symbols/Devices.kicad_sym": self.SYMBOL.encode(),
            "footprints/Package.pretty/Body.kicad_mod": self.FOOTPRINT.encode(),
            "3d/a/Body.step": b"STEP a",
            "3d/b/Body.step": b"STEP b",
        })

        proposal = proposals[0]
        self.assertNotIn("3dmodel", {asset["asset_type"] for asset in proposal["assets"]})
        self.assertEqual([finding["code"] for finding in proposal["findings"]], ["ambiguous_3d_model"])

    DERIVED_LIBRARY = (
        '(kicad_symbol_lib (version 20231120) (generator "test")\n'
        '  (symbol "ParentPart"\n'
        '    (property "Reference" "U" (at 0 5.08 0))\n'
        '    (property "Value" "ParentPart" (at 0 -5.08 0))\n'
        '    (property "Footprint" "Package:Body" (at 0 0 0))\n'
        '    (property "Manufacturer" "Acme" (at 0 0 0))\n'
        '    (property "Manufacturer Part Number" "ACME-BASE" (at 0 0 0))\n'
        '    (property "Description" "Base buffer" (at 0 0 0))\n'
        '    (property "Datasheet" "https://example.test/base.pdf" (at 0 0 0))\n'
        '    (symbol "ParentPart_1_1"\n'
        '      (pin output line (at 5.08 0 180) (length 2.54) (name "Y") (number "1"))\n'
        '    )\n'
        '  )\n'
        '  (symbol "ChildPart" (extends "ParentPart")\n'
        '    (property "Reference" "U" (at 0 5.08 0))\n'
        '    (property "Value" "ChildPart" (at 0 -5.08 0))\n'
        '    (property "Footprint" "Package:Body" (at 0 0 0))\n'
        '    (property "Manufacturer" "Acme" (at 0 0 0))\n'
        '    (property "Manufacturer Part Number" "ACME-CHILD" (at 0 0 0))\n'
        '    (property "Description" "Derived buffer" (at 0 0 0))\n'
        '    (property "Datasheet" "https://example.test/child.pdf" (at 0 0 0))\n'
        '  )\n'
        ')\n'
    )

    def test_derived_symbol_is_flattened_without_dangling_extends(self) -> None:
        from app.services.kicad_library_reader import symbol_names

        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            objects: dict[str, Path] = {}
            sources = {
                "symbols/Devices.kicad_sym": self.DERIVED_LIBRARY.encode(),
                "footprints/Package.pretty/Body.kicad_mod": self.FOOTPRINT.encode(),
            }
            files = []
            for relative_path, payload in sources.items():
                digest = hashlib.sha256(payload).hexdigest()
                source = root / "sources" / digest
                source.parent.mkdir(parents=True, exist_ok=True)
                source.write_bytes(payload)
                objects[digest] = source
                files.append({
                    "relative_path": relative_path,
                    "sha256": digest,
                    "size_bytes": len(payload),
                    "object_path": str(source),
                })

            def put_stream(stream: object, **_kwargs: object) -> SimpleNamespace:
                payload = stream.read()  # type: ignore[attr-defined]
                digest = hashlib.sha256(payload).hexdigest()
                path = root / "objects" / digest
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(payload)
                objects[digest] = path
                return SimpleNamespace(sha256=digest, size_bytes=len(payload), path=path)

            def materialize(digest: str, destination: Path) -> Path:
                destination.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(objects[digest], destination)
                return destination

            fake_store = SimpleNamespace(
                get_snapshot=lambda _snapshot_id: {
                    "id": "snapshot-1",
                    "status": "ready",
                    "manifest_sha256": "manifest-1",
                },
                snapshot_files=lambda _snapshot_id: [dict(item) for item in files],
                put_stream=put_stream,
                materialize=materialize,
            )
            service = ComponentCatalogDomainService(store_root=root / "catalog")
            service.store_root.mkdir(parents=True, exist_ok=True)
            with (
                mock.patch("app.services.library_folder_import_service.artifact_store", fake_store),
                mock.patch("app.services.library_folder_import_service.catalog_service", service),
            ):
                proposals = build_folder_proposals("snapshot-1", "session-1")

            child = next(item for item in proposals if item["reference"] == "ChildPart")
            symbol_asset = next(asset for asset in child["assets"] if asset["asset_type"] == "symbol")
            written = Path(symbol_asset["staged_path"]).read_text(encoding="utf-8")

            self.assertNotIn("(extends", written)
            self.assertEqual(symbol_names(written), ["ChildPart"])
            self.assertIn('(symbol "ChildPart_1_1"', written)
            self.assertIn('(name "Y")', written)
            self.assertIn('"Value" "ChildPart"', written)
            self.assertFalse([f for f in child["findings"] if f["severity"] == "error"])

    def test_derived_symbol_with_missing_parent_reports_finding_without_writing_broken_symbol(self) -> None:
        orphan_library = (
            '(kicad_symbol_lib (version 20231120) (generator "test")\n'
            '  (symbol "OrphanPart" (extends "MissingParent")\n'
            '    (property "Reference" "U" (at 0 5.08 0))\n'
            '    (property "Value" "OrphanPart" (at 0 -5.08 0))\n'
            '    (property "Footprint" "Package:Body" (at 0 0 0))\n'
            '    (property "Manufacturer" "Acme" (at 0 0 0))\n'
            '    (property "Manufacturer Part Number" "ACME-ORPHAN" (at 0 0 0))\n'
            '    (property "Description" "Orphan buffer" (at 0 0 0))\n'
            '    (property "Datasheet" "https://example.test/orphan.pdf" (at 0 0 0))\n'
            '  )\n'
            ')\n'
        )
        proposals = self._proposals({
            "symbols/Devices.kicad_sym": orphan_library.encode(),
            "footprints/Package.pretty/Body.kicad_mod": self.FOOTPRINT.encode(),
        })

        self.assertEqual(len(proposals), 1)
        proposal = proposals[0]
        self.assertNotIn("symbol", {asset["asset_type"] for asset in proposal["assets"]})
        error_findings = [f for f in proposal["findings"] if f["severity"] == "error"]
        self.assertEqual([f["code"] for f in error_findings], ["unresolved_symbol_parent"])

    def test_multi_symbol_library_is_read_and_parsed_once(self) -> None:
        from app.services import kicad_library_reader, library_folder_import_service
        from app.services.catalog.asset_files import CatalogAssetFiles

        symbol_defs = [
            '(symbol "Part_0"\n'
            '  (property "Reference" "U" (at 0 5.08 0))\n'
            '  (property "Value" "Part_0" (at 0 -5.08 0))\n'
            '  (property "Footprint" "Package:Body" (at 0 0 0))\n'
            '  (symbol "Part_0_1_1" (pin input line (at 0 0 0) (length 2.54) (name "A") (number "1")))\n'
            ')',
            '(symbol "Part_1"\n'
            '  (property "Reference" "U" (at 0 5.08 0))\n'
            '  (property "Value" "Part_1" (at 0 -5.08 0))\n'
            '  (property "Footprint" "Package:Body" (at 0 0 0))\n'
            ')',
            '(symbol "Part_1_1_1" (pin output line (at 0 0 0) (length 2.54) (name "Y") (number "1")))',
            '(symbol "Derived_2" (extends "Part_0")\n'
            '  (property "Reference" "U" (at 0 5.08 0))\n'
            '  (property "Value" "Derived_2" (at 0 -5.08 0))\n'
            '  (property "Footprint" "Package:Body" (at 0 0 0))\n'
            ')',
            '(symbol "Derived_3" (extends "Derived_2")\n'
            '  (property "Reference" "U" (at 0 5.08 0))\n'
            '  (property "Value" "Derived_3" (at 0 -5.08 0))\n'
            '  (property "Footprint" "Package:Body" (at 0 0 0))\n'
            ')',
            *(
                f'(symbol "Part_{i}"\n'
                f'  (property "Reference" "U" (at 0 5.08 0))\n'
                f'  (property "Value" "Part_{i}" (at 0 -5.08 0))\n'
                f'  (property "Footprint" "Package:Body" (at 0 0 0))\n'
                f')'
                for i in range(4, 10)
            ),
        ]
        library_text = '(kicad_symbol_lib (version 20231120) (generator "test")\n' + "\n".join(symbol_defs) + "\n)\n"
        expected_symbols = [
            "Part_0", "Part_1", "Derived_2", "Derived_3", *(f"Part_{i}" for i in range(4, 10))
        ]
        parse_calls: list[str] = []
        header_calls: list[str] = []
        read_calls: list[Path] = []
        real_parse = kicad_library_reader.top_level_symbol_blocks
        real_header = kicad_library_reader.library_header
        real_read_text = Path.read_text

        def spy_parse(text: str) -> list[tuple[str, str]]:
            parse_calls.append(text[:32])
            return real_parse(text)

        def spy_header(text: str) -> tuple[str, str]:
            header_calls.append(text[:32])
            return real_header(text)

        def spy_read_text(path: Path, *args: object, **kwargs: object) -> str:
            read_calls.append(path)
            return real_read_text(path, *args, **kwargs)  # type: ignore[arg-type]

        with (
            mock.patch.object(library_folder_import_service, "top_level_symbol_blocks", side_effect=spy_parse),
            mock.patch.object(library_folder_import_service, "library_header", side_effect=spy_header),
            mock.patch.object(Path, "read_text", new=spy_read_text),
        ):
            proposals = self._proposals({
                "symbols/Devices.kicad_sym": library_text.encode("utf-8"),
                "footprints/Package.pretty/Body.kicad_mod": self.FOOTPRINT.encode("utf-8"),
            })

        self.assertEqual(len(parse_calls), 1)
        self.assertEqual(len(header_calls), 1)
        # discover_library may read the file once (on cache miss) and build_folder_proposals
        # must read it once (not N=10 times).
        sym_reads = [
            p for p in read_calls
            if p.parent.name == "sources"
            and p.name == hashlib.sha256(library_text.encode("utf-8")).hexdigest()
        ]
        self.assertIn(len(sym_reads), {1, 2})
        self.assertEqual([p["reference"] for p in proposals], expected_symbols)
        for proposal in proposals:
            name = proposal["reference"]
            expected_bytes = CatalogAssetFiles.single_symbol_payload(library_text, name)
            symbol_asset = next(asset for asset in proposal["assets"] if asset["asset_type"] == "symbol")
            self.assertEqual(symbol_asset["sha256"], hashlib.sha256(expected_bytes).hexdigest())
            self.assertEqual(symbol_asset["size_bytes"], len(expected_bytes))

    def test_multi_file_duplicate_names_and_special_characters_match_single_symbol_payload(self) -> None:
        from app.services import kicad_library_reader, library_folder_import_service
        from app.services.catalog.asset_files import CatalogAssetFiles

        lib_a = (
            '(kicad_symbol_lib (version 20231120) (generator "gen_a")\n'
            '  (symbol "Shared"\n'
            '    (property "Reference" "U" (at 0 0 0))\n'
            '    (property "Value" "FromA" (at 0 0 0))\n'
            '  )\n'
            '  (symbol "Jack 1/4\\" Mono"\n'
            '    (property "Reference" "J" (at 0 0 0))\n'
            '    (property "Value" "Jack" (at 0 0 0))\n'
            '  )\n'
            '  (symbol "Ω_Sensor"\n'
            '    (property "Reference" "U" (at 0 0 0))\n'
            '    (property "Value" "Ohm" (at 0 0 0))\n'
            '  )\n'
            '  (symbol "Ω_Sensor_1_1" (pin input line (at 0 0 0) (length 2.54) (name "IN") (number "1")))\n'
            '  (symbol "R+C.(1)"\n'
            '    (property "Reference" "U" (at 0 0 0))\n'
            '    (property "Value" "Meta" (at 0 0 0))\n'
            '  )\n'
            ')\n'
        )
        lib_b = (
            '(kicad_symbol_lib (version 20251024) (generator "gen_b")\n'
            '  (symbol "Shared"\n'
            '    (property "Reference" "U" (at 0 0 0))\n'
            '    (property "Value" "FromB" (at 0 0 0))\n'
            '  )\n'
            '  (symbol "Shared"\n'
            '    (property "Reference" "U" (at 0 0 0))\n'
            '    (property "Value" "FromB_Second" (at 0 0 0))\n'
            '  )\n'
            ')\n'
        )
        empty_lib = '(kicad_symbol_lib (version 20231120) (generator "empty"))\n'
        malformed_lib = '(kicad_symbol_lib (version 20231120) (symbol "Broken"'

        sources = {
            "symbols/LibA.kicad_sym": lib_a.encode("utf-8"),
            "symbols/LibB.kicad_sym": lib_b.encode("utf-8"),
            "symbols/Empty.kicad_sym": empty_lib.encode("utf-8"),
            "symbols/Malformed.kicad_sym": malformed_lib.encode("utf-8"),
        }
        texts = {path: payload.decode("utf-8") for path, payload in sources.items()}
        parse_count = 0
        real_parse = kicad_library_reader.top_level_symbol_blocks

        def spy_parse(text: str) -> list[tuple[str, str]]:
            nonlocal parse_count
            parse_count += 1
            return real_parse(text)

        with mock.patch.object(library_folder_import_service, "top_level_symbol_blocks", side_effect=spy_parse):
            proposals = self._proposals(sources)

        # Only LibA and LibB produce components, so only those two are parsed.
        self.assertEqual(parse_count, 2)
        self.assertEqual(len(proposals), 6)
        for proposal in proposals:
            symbol_path = proposal["provenance"][0]["symbolPath"]
            symbol_name = proposal["reference"]
            expected_bytes = CatalogAssetFiles.single_symbol_payload(texts[symbol_path], symbol_name)
            symbol_asset = next(asset for asset in proposal["assets"] if asset["asset_type"] == "symbol")
            self.assertEqual(symbol_asset["sha256"], hashlib.sha256(expected_bytes).hexdigest())
            self.assertEqual(symbol_asset["size_bytes"], len(expected_bytes))

    def test_cyclic_extends_reports_unresolved_symbol_parent(self) -> None:
        cyclic_lib = (
            '(kicad_symbol_lib (version 20231120) (generator "test")\n'
            '  (symbol "A" (extends "B")\n'
            '    (property "Reference" "U" (at 0 5.08 0))\n'
            '    (property "Value" "A" (at 0 -5.08 0))\n'
            '    (property "Footprint" "Package:Body" (at 0 0 0))\n'
            '    (property "Manufacturer" "Acme" (at 0 0 0))\n'
            '    (property "Manufacturer Part Number" "ACME-A" (at 0 0 0))\n'
            '    (property "Description" "Cyclic A" (at 0 0 0))\n'
            '    (property "Datasheet" "https://example.test/a.pdf" (at 0 0 0))\n'
            '  )\n'
            '  (symbol "B" (extends "A")\n'
            '    (property "Reference" "U" (at 0 5.08 0))\n'
            '    (property "Value" "B" (at 0 -5.08 0))\n'
            '    (property "Footprint" "Package:Body" (at 0 0 0))\n'
            '    (property "Manufacturer" "Acme" (at 0 0 0))\n'
            '    (property "Manufacturer Part Number" "ACME-B" (at 0 0 0))\n'
            '    (property "Description" "Cyclic B" (at 0 0 0))\n'
            '    (property "Datasheet" "https://example.test/b.pdf" (at 0 0 0))\n'
            '  )\n'
            ')\n'
        )
        proposals = self._proposals({
            "symbols/Cyclic.kicad_sym": cyclic_lib.encode("utf-8"),
            "footprints/Package.pretty/Body.kicad_mod": self.FOOTPRINT.encode("utf-8"),
        })

        self.assertEqual(len(proposals), 2)
        for proposal in proposals:
            self.assertNotIn("symbol", {asset["asset_type"] for asset in proposal["assets"]})
            error_findings = [f for f in proposal["findings"] if f["severity"] == "error"]
            self.assertEqual([f["code"] for f in error_findings], ["unresolved_symbol_parent"])

    def test_single_symbol_payload_parses_derived_library_once(self) -> None:
        from app.services import kicad_library_reader, project_component_bundle_assets
        from app.services.catalog.asset_files import CatalogAssetFiles

        real_parse = kicad_library_reader.top_level_symbol_blocks
        calls = 0

        def spy_parse(text: str) -> list[tuple[str, str]]:
            nonlocal calls
            calls += 1
            return real_parse(text)

        with (
            mock.patch.object(kicad_library_reader, "top_level_symbol_blocks", side_effect=spy_parse),
            mock.patch.object(project_component_bundle_assets, "top_level_symbol_blocks", side_effect=spy_parse),
        ):
            payload = CatalogAssetFiles.single_symbol_payload(self.DERIVED_LIBRARY, "ChildPart")

        self.assertEqual(calls, 1)
        self.assertNotIn(b"(extends", payload)


if __name__ == "__main__":
    unittest.main()
