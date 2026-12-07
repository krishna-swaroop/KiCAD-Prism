"""Unit tests for Bucket 4B: EAIT test package, connector face PDFs, firmware manifest, and SDK codegen."""

from __future__ import annotations

import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend"))
sys.path.insert(0, str(ROOT / "sdk" / "python"))

from app.systems import eait, firmware_manifest, harness_docs  # noqa: E402
from prism import codegen  # noqa: E402
from tests.release_studio_support import documents_stub  # noqa: E402


def _sample_view() -> dict:
    return {
        "occurrences": [
            {"id": "obc", "name": "OBC", "kind": "board", "source": {"projectId": "p1", "commit": "aaa111"}},
            {"id": "rad", "name": "Radio", "kind": "board", "source": {"projectId": "p2", "commit": "bbb222"}},
        ],
        "connections": [],
        "harnesses": [
            {
                "id": "h1",
                "name": "MAIN_BUS",
                "designators": {"e1": "P1", "e2": "P2", "w1": "W1", "w2": "W2", "w3": "W3", "w4": "W4"},
                "ends": [
                    {
                        "id": "e1", "occ": "obc", "occurrence": "OBC", "conn": "J1", "mount": "board",
                        "housing": "JST-GH-4P", "contact": "SSHL-002T",
                        "cavities": [
                            {"number": "1", "name": "+28V", "wire": "w1", "pads": [[0.0, 0.0]]},
                            {"number": "2", "name": "GND", "wire": "w2", "pads": [[1.25, 0.0]]},
                            {"number": "3", "name": "SPI_1_MOSI", "wire": "w3", "pads": [[2.5, 0.0]]},
                            {"number": "4", "name": "SPI_2_MOSI", "wire": "w4", "pads": [[3.75, 0.0]]},
                        ],
                    },
                    {
                        "id": "e2", "occ": "rad", "occurrence": "Radio", "conn": "J2", "mount": "cable",
                        "housing": "JST-GH-4P", "contact": "SSHL-002T",
                        "cavities": [
                            {"number": "1", "name": "+28V", "wire": "w1"},
                            {"number": "2", "name": "GND", "wire": "w2"},
                            {"number": "3", "name": "SPI_1_MOSI", "wire": "w3"},
                            {"number": "4", "name": "SPI_2_MOSI", "wire": "w4"},
                        ],
                    },
                ],
                "nodes": [],
                "bundles": [{"id": "b1", "a": "e1", "b": "e2", "lengthMm": 1000.0, "usedMm": 1000.0, "lengthSource": "typed", "wires": ["w1", "w2", "w3", "w4"]}],
                "wires": [
                    {
                        "id": "w1", "signal": "+28V_BUS", "net": "n_pwr", "awg": 20, "colour": {"base": "red"},
                        "lengthMm": 1000.0, "lengthSource": "typed", "route": ["b1"], "currentA": 2.5,
                        "a": {"end": "e1", "occ": "obc", "conn": "J1", "cavity": "1"},
                        "b": {"end": "e2", "occ": "rad", "conn": "J2", "cavity": "1"},
                    },
                    {
                        "id": "w2", "signal": "GND", "net": "n_gnd", "awg": 20, "colour": {"base": "black"},
                        "lengthMm": 1000.0, "lengthSource": "typed", "route": ["b1"],
                        "a": {"end": "e1", "occ": "obc", "conn": "J1", "cavity": "2"},
                        "b": {"end": "e2", "occ": "rad", "conn": "J2", "cavity": "2"},
                    },
                    {
                        "id": "w3", "signal": "SPI_1_MOSI", "net": "n_spi1_mosi", "awg": 26, "colour": {"base": "blue"},
                        "lengthMm": 1000.0, "lengthSource": "typed", "route": ["b1"],
                        "a": {"end": "e1", "occ": "obc", "conn": "J1", "cavity": "3"},
                        "b": {"end": "e2", "occ": "rad", "conn": "J2", "cavity": "3"},
                    },
                    {
                        "id": "w4", "signal": "SPI_2_MOSI", "net": "n_spi2_mosi", "awg": 26, "colour": {"base": "green"},
                        "lengthMm": 1000.0, "lengthSource": "typed", "route": ["b1"],
                        "a": {"end": "e1", "occ": "obc", "conn": "J1", "cavity": "4"},
                        "b": {"end": "e2", "occ": "rad", "conn": "J2", "cavity": "4"},
                    },
                ],
                "bom": [],
            }
        ],
        "nets": [
            {"id": "n_pwr", "label": "+28V_BUS", "nets": [{"occ": "obc", "net": "+28V_BUS"}, {"occ": "rad", "net": "+28V_BUS"}], "pins": ["obc/J1/1", "rad/J2/1"]},
            {"id": "n_gnd", "label": "GND", "nets": [{"occ": "obc", "net": "GND"}, {"occ": "rad", "net": "GND"}], "pins": ["obc/J1/2", "rad/J2/2"]},
            {"id": "n_spi1_mosi", "label": "SPI_1_MOSI", "nets": [{"occ": "obc", "net": "SPI_1_MOSI"}, {"occ": "rad", "net": "SPI_1_MOSI"}], "pins": ["obc/J1/3", "rad/J2/3"]},
            {"id": "n_spi2_mosi", "label": "SPI_2_MOSI", "nets": [{"occ": "obc", "net": "SPI_2_MOSI"}, {"occ": "rad", "net": "SPI_2_MOSI"}], "pins": ["obc/J1/4", "rad/J2/4"]},
        ],
        "findings": [],
    }


def _sample_board_ifaces() -> dict:
    return {
        "obc": {
            "components": [
                {
                    "reference": "U1", "libId": "MCU:STM32H7", "mpn": "STM32H743",
                    "pins": [
                        {"pad": "PA7", "nets": ["SPI_1_MOSI"], "pinNames": ["SPI1_MOSI"], "pinTypes": ["output"], "powerNet": False},
                        {"pad": "PB15", "nets": ["SPI_2_MOSI"], "pinNames": ["SPI2_MOSI"], "pinTypes": ["output"], "powerNet": False},
                        {"pad": "VOUT", "nets": ["+28V_BUS"], "pinNames": ["VOUT"], "pinTypes": ["power_out"], "powerNet": True},
                    ],
                },
                {
                    "reference": "TP1", "libId": "Connector:TestPoint", "value": "TP_MOSI",
                    "pins": [{"pad": "1", "nets": ["SPI_1_MOSI"], "pinNames": ["1"], "pinTypes": ["passive"], "powerNet": False}],
                },
            ]
        },
        "rad": {
            "components": [
                {
                    "reference": "U2", "libId": "RF:SX1262", "mpn": "SX1262",
                    "pins": [
                        {"pad": "12", "nets": ["SPI_1_MOSI"], "pinNames": ["MOSI"], "pinTypes": ["input"], "powerNet": False},
                        {"pad": "VDD", "nets": ["+28V_BUS"], "pinNames": ["VIN"], "pinTypes": ["power_in"], "powerNet": True},
                    ],
                }
            ]
        },
    }


class Bucket4BTests(unittest.TestCase):
    def test_eait_package_json_csv_and_pdf(self) -> None:
        view = _sample_view()
        pkg = eait.build_eait_package("sys_1", "SatBus", "Release 1", view)
        self.assertEqual(pkg["summary"]["continuityChecks"], 4)
        self.assertEqual(pkg["summary"]["isolationGroups"], 4)
        self.assertEqual(pkg["summary"]["powerLines"], 1)
        self.assertTrue(pkg["summary"]["readyForMate"])
        # Expected resistance for 1 m of 20 AWG (~33.31 mOhm) + 2*10 mOhm contacts ≈ 53.31 mOhm
        w1 = next(r for r in pkg["continuity"] if r["wire"] == "W1")
        self.assertAlmostEqual(w1["expectedResistanceMohm"], 53.31, places=1)
        # Power budget ΔV & I²R loss computed cleanly
        pb = pkg["powerBudget"][0]
        self.assertEqual(pb["nominalV"], 28.0)
        self.assertGreater(pb["voltageDropV"], 0.2)
        self.assertGreater(pb["powerLossW"], 0.5)

        csv_out = eait.eait_csv(pkg)
        self.assertIn("CONTINUITY", csv_out)
        self.assertIn("ISOLATION", csv_out)
        self.assertIn("POWER_BUDGET", csv_out)
        self.assertIn("SAFE_TO_MATE", csv_out)

        with documents_stub():
            pdf_bytes = eait.eait_pdf({"project": "SatBus", "revision": "Release 1", "date": "2026-12-07"}, pkg)
        self.assertTrue(pdf_bytes.startswith(b"%PDF-"))
        self.assertGreater(len(pdf_bytes), 1000)

    def test_harness_drawing_includes_connector_face_sheet(self) -> None:
        view = _sample_view()
        with documents_stub():
            pdf_bytes = harness_docs.drawing(
                {"project": "SatBus", "revision": "Release 1", "date": "2026-12-07"},
                view["harnesses"][0],
            )
            face_sheets = harness_docs.connector_faces(
                {"project": "SatBus", "revision": "Release 1", "date": "2026-12-07"},
                view["harnesses"][0],
                key_prefix="faces",
            )
        self.assertTrue(pdf_bytes.startswith(b"%PDF-"))
        self.assertEqual(len(face_sheets), 1)

    def test_firmware_manifest_and_sdk_codegen(self) -> None:
        manifest = firmware_manifest.build_firmware_manifest(
            "sys_1", "SatBus", "Release 1", _sample_view(), _sample_board_ifaces()
        )
        bus_ids = [b["id"] for b in manifest["buses"]]
        self.assertEqual(bus_ids, ["SPI_1", "SPI_2"])
        self.assertEqual(manifest["summary"]["powerRails"], 2)
        rail_28v = next(r for r in manifest["powerTree"]["rails"] if r["rail"] == "+28V_BUS")
        self.assertEqual(rail_28v["nominalV"], 28.0)
        self.assertEqual(len(rail_28v["sources"]), 1)
        self.assertEqual(len(rail_28v["loads"]), 1)

        pinmux = codegen.generate(manifest, "pinmux-h")
        self.assertIn("#define RAIL__28V_BUS_MV 28000", pinmux)
        self.assertIn('#define OBC_SPI_1_MOSI_PIN "PA7"', pinmux)
        self.assertIn("TPs: obc:TP1", pinmux)

        dts = codegen.generate(manifest, "zephyr-dts")
        self.assertIn("&spi_1 {", dts)
        self.assertIn("&spi_2 {", dts)

        hil = json.loads(codegen.generate(manifest, "hil-json"))
        self.assertEqual(hil["schema"], "prism.system.hil_pinmap.v1")
        self.assertEqual(len(hil["signals"]), 4)


if __name__ == "__main__":
    unittest.main()
