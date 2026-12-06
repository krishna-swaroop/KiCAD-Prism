"""System Builder V4 device interfaces: parsing, readiness, the release gate and device search (P1-03)."""

from __future__ import annotations

import sys
import tempfile
import unittest
import uuid
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.services.catalog import device_interface as di, device_store  # noqa: E402
from support.postgres import CATALOG_URL, requires_scratch_postgres  # noqa: E402

ACTOR = "designer@example.com"
FIELDS = {"Prism.P1.Part": "DF40-80", "Prism.P1.MatingPart": "DF40-80R, DF40-80S", "Prism.P1.Origin": "0 0 1.5",
          "Prism.P1.Normal": "+Z", "Prism.P1.Key": "+X"}


def pins(*numbers: str) -> list[dict[str, str]]:
    return [{"number": n, "name": f"N{n}", "type": "passive"} for n in numbers]


def pads(*placed: tuple[str, float, float]) -> list[dict]:
    return [{"number": n, "x": x, "y": y} for n, x, y in placed]


def build(properties=None, symbol_pins=None, footprint_pads=None, has_model=True, models=None) -> di.Parsed:
    return di.build(
        symbol_name="DEV", properties=FIELDS if properties is None else properties,
        pins=pins("P1-1", "P1-2") if symbol_pins is None else symbol_pins, footprint_name="DEV",
        pads=pads(("P1-1", -0.5, 0.0), ("P1-2", 0.5, 0.0)) if footprint_pads is None else footprint_pads,
        has_model=has_model, models=models,
    )


def codes(parsed: di.Parsed) -> list[str]:
    return [f["code"] for f in parsed.findings]


class BuildTests(unittest.TestCase):
    def test_a_part_without_prism_fields_is_not_a_device(self) -> None:
        self.assertEqual(build(properties={"Value": "R"}), di.Parsed(False, None, []))

    def test_a_clean_device_lists_connectors_pins_pads_and_datum(self) -> None:
        parsed = build(models=[{"file": "dev.step", "offset": [0, 0, 0], "rotate": [0, 0, 0], "scale": [1, 1, 1]}])
        self.assertTrue(parsed.is_device)
        self.assertEqual(parsed.findings, [])
        (connector,) = parsed.interface["connectors"]
        self.assertEqual(connector["name"], "P1")
        self.assertEqual(connector["matingParts"], ["DF40-80R", "DF40-80S"])
        self.assertEqual([p["pin"] for p in connector["pins"]], ["1", "2"])
        self.assertEqual(connector["pads"][0], {"number": "P1-1", "pin": "1", "x": -0.5, "y": 0.0})
        self.assertEqual(connector["datum"]["normal"], [0.0, 0.0, 1.0])
        self.assertEqual(parsed.interface["models"][0]["file"], "dev.step")

    def test_unnumbered_pads_are_mechanical(self) -> None:
        parsed = build(footprint_pads=pads(("P1-1", -0.5, 0), ("P1-2", 0.5, 0), ("", 3, 3)))
        self.assertEqual(parsed.findings, [])

    def test_structural_rules_are_errors(self) -> None:
        self.assertEqual(codes(build(symbol_pins=pins("P1-1", "P1-2", "7"))), ["device.pin-pattern"])
        mismatch = build(symbol_pins=pins("P1-1", "P1-3"))
        self.assertEqual(codes(mismatch), ["device.pin-pad-mismatch", "device.pin-pad-mismatch"])
        self.assertEqual(codes(build(has_model=False)), ["device.model-missing"])
        missing = build(properties={k: v for k, v in FIELDS.items() if not k.endswith(".Key")})
        self.assertEqual(codes(missing), ["device.field-missing"])
        lead = build(properties={k: v for k, v in FIELDS.items() if not k.endswith("Part")})
        self.assertEqual([(f["code"], f["severity"]) for f in lead.findings], [("device.part-missing", di.WARNING)])
        self.assertIsNotNone(lead.interface["connectors"][0]["datum"])
        orphan = build(properties={**FIELDS, **{k.replace("P1", "P9"): v for k, v in FIELDS.items()}})
        self.assertEqual(codes(orphan), ["device.field-orphan"])
        skew = build(properties={**FIELDS, "Prism.P1.Key": "+Z"})
        self.assertEqual(codes(skew), ["device.datum-invalid"])
        self.assertTrue(all(f["severity"] == di.ERROR for f in skew.findings + orphan.findings))

    def test_a_square_field_with_pin_one_on_a_diagonal_warns(self) -> None:
        square = pads(("P1-1", -1, -1), ("P1-2", 1, -1), ("P1-3", -1, 1), ("P1-4", 1, 1))
        parsed = build(symbol_pins=pins("P1-1", "P1-2", "P1-3", "P1-4"), footprint_pads=square)
        self.assertEqual([(f["code"], f["severity"]) for f in parsed.findings], [("device.key-ambiguous", di.WARNING)])
        side = build(properties={**FIELDS, "Prism.P1.Normal": "+Y"}, symbol_pins=pins("P1-1", "P1-2", "P1-3", "P1-4"),
                     footprint_pads=square)
        self.assertEqual(side.findings, [])  # a right-angle connector's face is not the pad plane


class PlacementTests(unittest.TestCase):
    def test_a_model_is_placed_as_kicad_places_it(self) -> None:
        model = {"offset": [1, 2, 3], "rotate": [0, 0, 90], "scale": [1, 1, 1]}
        self.assertEqual(tuple(round(v, 9) for v in device_store.placed((1, 0, 0), model)), (1.0, -1.0, 3.0))
        self.assertEqual(device_store.outside([0, 0, 0], ([-1, -1, -1], [1, 1, 1])), 0.0)
        self.assertAlmostEqual(device_store.outside([3, 0, 0], ([-1, -1, -1], [1, 1, 1])), 2.0)

    def test_the_footprint_model_is_matched_by_file_name(self) -> None:
        models = [{"file": "${KIPRJMOD}/a.step"}, {"file": "C:\\models\\B.STEP"}]
        self.assertEqual(device_store.footprint_model(models, "b.step"), models[1])
        self.assertIsNone(device_store.footprint_model(models, "c.step"))
        self.assertEqual(device_store.footprint_model(models[:1], "c.step"), models[0])


SYMBOL = """(kicad_symbol_lib (version 20231120) (generator "test")
  (symbol "{name}"
    (property "Reference" "U" (at 0 0 0) (effects (font (size 1.27 1.27))))
    (property "Value" "{name}" (at 0 0 0) (effects (font (size 1.27 1.27))))
{fields}
    (symbol "{name}_1_1"
      (pin passive line (at 0 0 0) (length 2.54) (name "A" (effects (font (size 1.27 1.27))))
        (number "P1-1" (effects (font (size 1.27 1.27)))))
      (pin passive line (at 0 -2.54 0) (length 2.54) (name "B" (effects (font (size 1.27 1.27))))
        (number "P1-2" (effects (font (size 1.27 1.27)))))
    )
  )
)
"""
FOOTPRINT = """(footprint "{name}" (version 20240108) (generator "test") (layer "F.Cu")
  (pad "P1-1" smd rect (at -0.5 0) (size 0.3 0.3) (layers "F.Cu"))
  (pad "P1-2" smd rect (at 0.5 0) (size 0.3 0.3) (layers "F.Cu"))
  (model "${{KIPRJMOD}}/{name}.step" (offset (xyz 0 0 0)) (scale (xyz 1 1 1)) (rotate (xyz 0 0 0)))
)
"""


@requires_scratch_postgres("catalog device interface tests")
class DeviceStoreTests(unittest.TestCase):
    def setUp(self) -> None:
        from app.services.component_catalog_service_postgres import ComponentCatalogPostgresService

        for target, value in (
            ("app.core.config.settings.CATALOG_KLC_ENABLED", False),
            ("app.core.config.settings.CATALOG_KLC_RELEASE_GATE", "warn"),
        ):
            patcher = patch(target, value)
            patcher.start()
            self.addCleanup(patcher.stop)
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.service = ComponentCatalogPostgresService(store_root=Path(tmp.name) / "components", database_url=CATALOG_URL)
        self.service.initialize()
        self.addCleanup(self.service.close)
        self.token = uuid.uuid4().hex[:8]

    def _release(self, component_id: str) -> dict:
        self.service.set_release_status(component_id, "in_progress", actor=ACTOR)
        review = self.service.set_release_status(component_id, "qa_review", actor=ACTOR)
        approved = self.service.set_release_status(
            component_id, "done", actor="qa@example.com", actor_role="qa",
            expected_revision_id=review["revision_id"], expected_manifest_hash=review["manifest_hash"],
        )
        return self.service.set_release_status(
            component_id, "released", actor=ACTOR, actor_role="designer",
            expected_revision_id=approved["revision_id"], expected_manifest_hash=approved["manifest_hash"],
        )

    def _part(self, mpn: str, fields: dict[str, str]) -> str:
        name = f"DEV_{self.token}_{mpn}"
        created = self.service.create_manual_component(
            value=name, description="system device", datasheet="https://example.com/d.pdf",
            manufacturer="Prism Devices", manufacturer_part_number=f"{mpn}-{self.token}", actor=ACTOR,
        )
        component_id = str(created["id"])
        self.addCleanup(self.service.deactivate_component, component_id, actor="device-test@local", reason="cleanup")
        lines = "\n".join(f'    (property "{k}" "{v}" (at 0 0 0) (effects (font (size 1.27 1.27)) hide))'
                          for k, v in fields.items())
        self.service.import_symbol_library(
            component_id, upload_name=f"{name}.kicad_sym", payload=SYMBOL.format(name=name, fields=lines).encode(),
            target_library=f"Dev_{self.token}", selected_symbol=name, actor=ACTOR,
        )
        self.service.import_footprint(
            component_id, upload_name=f"{name}.kicad_mod", payload=FOOTPRINT.format(name=name).encode(),
            target_library=f"Dev_{self.token}", selected_footprint=name, actor=ACTOR,
        )
        return component_id

    def _attach_model(self, component_id: str) -> None:
        self.service.attach_auxiliary_asset(
            component_id, asset_type="3dmodel", upload_name=f"dev_{self.token}.step",
            payload=f"ISO-10303-21;/* {self.token} */END-ISO-10303-21;".encode(),
            target_library=f"Dev_{self.token}", actor=ACTOR,
        )

    def test_a_device_with_errors_cannot_be_released_and_is_released_once_fixed(self) -> None:
        component_id = self._part("FPA", FIELDS)
        read = self.service.part_relations.device_interface(component_id)
        self.assertTrue(read["isDevice"])
        self.assertIn("device.model-missing", [f["code"] for f in read["findings"]])
        self.assertGreaterEqual(read["errorCount"], 1)
        with self.assertRaisesRegex(ValueError, "device.model-missing"):
            self._release(component_id)
        self.assertEqual(self.service.part_relations.search_devices(self.token, limit=10), [])

        self._attach_model(component_id)
        fixed = self.service.part_relations.device_interface(component_id)
        self.assertEqual(fixed["errorCount"], 0, fixed["findings"])
        # The connector and mating parts are not in the catalog: warnings, not errors.
        self.assertIn("device.part-unresolved", [f["code"] for f in fixed["findings"]])
        released = self._release(component_id)

        (found,) = self.service.part_relations.search_devices(self.token, limit=10)
        self.assertEqual((found["componentId"], found["revisionId"], found["connectors"]),
                         (component_id, released["revision_id"], ["P1"]))

    def test_a_plain_part_is_not_a_device_and_releases(self) -> None:
        component_id = self._part("PLAIN", {})
        read = self.service.part_relations.device_interface(component_id)
        self.assertEqual((read["isDevice"], read["findings"]), (False, []))
        self._release(component_id)
        self.assertEqual(self.service.part_relations.search_devices(self.token, limit=10), [])

    def test_catalog_findings_follow_the_connector_part(self) -> None:
        self._part("CONN", {})
        connector_mpn = f"CONN-{self.token}"
        device = self._part("EPS", {**FIELDS, "Prism.P1.Part": connector_mpn, "Prism.P1.MatingPart": ""})
        self._attach_model(device)
        found = {f["code"] for f in self.service.part_relations.device_interface(device)["findings"]}
        self.assertIn("device.part-no-datum", found)
        self.assertNotIn("device.part-unresolved", found)

    def _revision(self, component_id: str) -> str:
        with self.service.connection() as conn:
            return str(conn.execute("SELECT current_revision_id FROM components WHERE id = %s",
                                    (component_id,)).fetchone()["current_revision_id"])

    def test_system_parts_gathers_parts_datums_pairs_and_devices(self) -> None:
        socket = self._part("SOCK", {})
        plug = self._part("PLUG", {})
        self.service.update_component_metadata(
            socket, {"category": "Connectors", "extra_fields": {"connector_datum_origin": "0 0 1.5",
                                                                "connector_datum_normal": "+Z",
                                                                "connector_datum_key": "+X",
                                                                "connector_mount": "board"}},
            actor=ACTOR, expected_revision_id=self._revision(socket))
        self.service.update_component_metadata(
            plug, {"category": "Mechanical", "extra_fields": {"connector_datum_origin": "0 0"}},
            actor=ACTOR, expected_revision_id=self._revision(plug))
        self.service.part_relations.set_pair_data(socket, plug, {"matedGapMm": 3.0, "keyRelation": "aligned",
                                                                 "pinMap": {"1": "2"}})
        device = self._part("FPA", {**FIELDS, "Prism.P1.Part": f"PLUG-{self.token}"})
        revision = self._revision(device)

        facts = self.service.part_relations.system_parts(
            [f"sock-{self.token}", f"NOPE-{self.token}"], [(device, revision), ("other", revision)])
        sock, plug_part = facts["parts"][f"sock-{self.token}"], facts["parts"][f"plug-{self.token}"]
        self.assertEqual((sock["componentId"], sock["connector"], sock["mount"]), (socket, True, "board"))
        self.assertEqual(sock["datum"], {"origin": [0.0, 0.0, 1.5], "normal": [0.0, 0.0, 1.0], "key": [1.0, 0.0, 0.0]})
        self.assertEqual((plug_part["connector"], plug_part["datum"]), (False, None))
        self.assertEqual(plug_part["datumError"], "missing Datum normal, Datum key")
        self.assertNotIn(f"nope-{self.token}", facts["parts"])
        self.assertEqual(facts["pairs"][f"{socket}|{plug}"]["pinMap"], {"1": "2"})
        self.assertEqual(facts["pairs"][f"{plug}|{socket}"]["pinMap"], {"2": "1"})
        found = facts["devices"][f"{device}|{revision}"]
        self.assertTrue(found["isDevice"])
        self.assertEqual(found["interface"]["connectors"][0]["name"], "P1")
        self.assertIn("device.model-missing", [e["code"] for e in found["errors"]])
        self.assertIsNone(found["latestReleased"])
        self.assertEqual(facts["devices"][f"other|{revision}"], {"found": False, "latestReleased": None})

    def test_system_parts_gives_a_converted_devices_model_box_in_the_footprint_frame(self) -> None:
        from app.services.catalog import models as catalog_models

        device = self._part("BOXED", FIELDS)
        self._attach_model(device)
        revision = self._revision(device)
        with self.service.connection() as conn:
            (asset,) = catalog_models.step_assets(conn, device, revision)
            catalog_models.store_glb(
                conn, Path(self.service.store_root) / "glb", key=catalog_models.glb_key(str(asset["sha256"]), "conv"),
                step_sha256=str(asset["sha256"]), converter="conv", now="2026-12-06T00:00:00Z",
                converted={"glb": b"glTF", "bounds": {"minMm": [-20, -5, 0], "maxMm": [20, 15, 5]}, "materials": 1})
        with patch.object(catalog_models, "converter_id", return_value="conv"):
            facts = self.service.part_relations.system_parts([], [(device, revision)])
        # The STEP is Y up and the footprint Y down: the model's y from -5..15 lands at -15..5.
        self.assertEqual(facts["devices"][f"{device}|{revision}"]["modelBoxMm"],
                         {"minMm": [-20.0, -15.0, 0.0], "maxMm": [20.0, 5.0, 5.0]})

        unconverted = self._part("BARE", FIELDS)
        self._attach_model(unconverted)
        bare = self._revision(unconverted)
        self.assertNotIn("modelBoxMm", self.service.part_relations.system_parts([], [(unconverted, bare)])["devices"][f"{unconverted}|{bare}"])

    def test_system_parts_adds_cable_partners_and_contacts_by_family(self) -> None:
        socket = self._part("HSOCK", {})
        housing = self._part("HSG", {})
        contact = self._part("CT", {})
        family = f"fam-{self.token}"
        for component_id, extra in (
            (housing, {"harness_role": "housing", "harness_cavities": "4", "harness_contact_family": family.upper()}),
            (contact, {"harness_role": "contact", "harness_contact_family": family,
                       "harness_gauge_min_awg": "22", "harness_gauge_max_awg": "26"}),
        ):
            self.service.update_component_metadata(component_id, {"extra_fields": extra}, actor=ACTOR,
                                                   expected_revision_id=self._revision(component_id))
        self.service.part_relations.set_pair_data(socket, housing, {"keyRelation": "aligned"})

        facts = self.service.part_relations.system_parts([f"hsock-{self.token}", f"ct-{self.token}"], [])
        found = facts["parts"][f"hsg-{self.token}"]
        self.assertEqual(found["harness"], {"role": "housing", "cavities": 4, "contactFamily": family.upper()})
        self.assertEqual(facts["parts"][f"ct-{self.token}"]["harness"]["gaugeMaxAwg"], "26")
        self.assertNotIn("harness", facts["parts"][f"hsock-{self.token}"])
        self.assertIn(f"{socket}|{housing}", facts["pairs"])
        self.assertEqual(facts["contacts"], {family: [f"CT-{self.token}"]})

    def test_a_stale_parser_row_is_parsed_again(self) -> None:
        component_id = self._part("STALE", FIELDS)
        with self.service.connection() as conn:
            revision = conn.execute("SELECT current_revision_id FROM components WHERE id = %s",
                                    (component_id,)).fetchone()["current_revision_id"]
            conn.execute("UPDATE catalog_device_interfaces SET parser_version = 0, is_device = false "
                         "WHERE revision_id = %s", (revision,))
            conn.commit()
            row = device_store.ensure(conn, [revision])[revision]
            conn.commit()
        self.assertEqual((row["is_device"], row["parser_version"]), (True, di.PARSER_VERSION))

    def test_a_revision_of_another_part_is_not_found(self) -> None:
        component_id = self._part("OWN", FIELDS)
        with self.assertRaises(LookupError):
            self.service.part_relations.device_interface(component_id, str(uuid.uuid4()))


if __name__ == "__main__":
    unittest.main()
