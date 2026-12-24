"""Bought-out devices: what a record says and lacks, and how one is made, changed, reviewed and kept out of the parts.

The store cases need PostgreSQL (``TEST_POSTGRES_URL``); the others run bare."""

from __future__ import annotations

import asyncio
import tempfile
import unittest
import uuid
from pathlib import Path
from unittest.mock import patch

from pydantic import ValidationError

from app.core.errors import NotFound
from app.services.catalog import device_record
from app.services.catalog.device_record import DeviceRecord
from support.postgres import CATALOG_URL, requires_scratch_postgres

ACTOR = "designer@example.com"


def connector(name: str = "J1", **values: object) -> dict:
    return {"name": name, "part": "SOCKET-9P", "matingParts": ["PLUG-9S"], "pins": [{"number": "1", "name": "TX"}, {"number": "2"}],
            "at": {"pointMm": [10, 20, 5], "normal": [0, 2, 0]}, **values}


def record(*connectors: dict) -> DeviceRecord:
    return DeviceRecord.model_validate({"connectors": list(connectors)})


class RecordTests(unittest.TestCase):
    def test_it_becomes_the_interface_a_system_reads(self) -> None:
        parsed = device_record.build(device_record.stored(record(connector(contacts=["C-24", "c-24", "C-22"], backshell="SHELL"))),
                                     has_model=True)
        self.assertEqual((parsed.is_device, parsed.findings), (True, []))
        (found,) = parsed.interface["connectors"]
        # Y runs down in the frame datums are written in.
        self.assertEqual((found["datum"]["origin"], found["datum"]["normal"]), ([10, -20, 5], [0, -1, 0]))
        self.assertEqual(sum(a * b for a, b in zip(found["datum"]["normal"], found["datum"]["key"], strict=True)), 0)
        self.assertEqual((found["matingParts"], found["contacts"], found["backshell"]), (["PLUG-9S"], ["C-24", "C-22"], "SHELL"))
        self.assertEqual([(p["pin"], p["name"]) for p in found["pins"]], [("1", "TX"), ("2", "")])

    def test_what_is_missing_is_said_and_only_what_a_system_needs_is_an_error(self) -> None:
        bare = device_record.build(device_record.stored(record({"name": "J1"})), has_model=False)
        self.assertEqual({(f["code"], f["severity"]) for f in bare.findings},
                         {("device.no-pins", "error"), ("device.model-missing", "warning"), ("device.part-missing", "warning"),
                          ("device.mating-part-missing", "warning"), ("device.not-placed", "warning")})
        self.assertEqual([f["code"] for f in device_record.build({}, has_model=True).findings], ["device.no-connectors"])

    def test_joined_pins_and_those_to_leave_open_reach_a_system(self) -> None:
        from app.systems import engine

        parsed = device_record.build(device_record.stored(record(
            connector(pins=[{"number": "1", "joined": "bus"}, {"number": "2", "noConnect": True}]),
            connector("J2", pins=[{"number": "1", "joined": "bus"}]))), has_model=True)
        read = engine._device({"found": True, "isDevice": True, "interface": parsed.interface})
        self.assertEqual([[(p["pin"], p.get("joined"), p.get("type")) for p in c["pins"]] for c in read["connectors"]],
                         [[("1", "bus", ""), ("2", None, "no_connect")], [("1", "bus", "")]])
        # A record from before either was kept still reads.
        old = device_record.stored(record(connector()))
        for pin in old["connectors"][0]["pins"]:
            del pin["joined"], pin["noConnect"]
        self.assertEqual({p["type"] for p in device_record.build(old, has_model=True).interface["connectors"][0]["pins"]}, {""})

    def test_what_cannot_be_is_refused(self) -> None:
        for wrong in (connector(pins=[{"number": "1"}, {"number": "1"}]), connector("J/1"), connector(" "),
                      connector(pins=[{"number": "1", "joined": "bus"}, {"number": "2"}]),
                      connector(pins=[{"number": "1", "joined": "b", "noConnect": True}, {"number": "2", "joined": "b"}]),
                      connector(at={"pointMm": [0, 0, 0], "normal": [0, 0, 0]}),
                      connector(at={"pointMm": [0, 0, 0], "normal": [0, 0, 1], "key": [0, 0, 1]}),
                      connector(at={"pointMm": [0, 0, float("nan")], "normal": [0, 0, 1]})):
            with self.subTest(wrong=wrong), self.assertRaises(ValidationError):
                record(wrong)
        with self.assertRaisesRegex(ValidationError, "J1 is there twice"):
            record(connector(), connector())


class AgentToolTests(unittest.TestCase):
    """What an agent reads of a device it can write back as it is."""

    def test_a_place_reads_as_it_is_written(self) -> None:
        from app.services.mcp import tools_systems

        parsed = device_record.build(device_record.stored(record(connector())), has_model=True)
        read = {"componentId": "c", "revisionId": "r", "isDevice": True, "interface": parsed.interface, "findings": parsed.findings}
        text = tools_systems._device({}, read).render()
        self.assertIn("|10 20 5|0 1 0|", text.replace(" | ", "|"))

    def test_a_write_names_the_revision_it_is_based_on(self) -> None:
        from app.services.mcp import tools_systems

        asked: dict = {}

        async def request(app, method, path, query, authorization, body, *, if_match):
            asked.update(method=method, path=path, body=body, if_match=if_match)
            return 412, b'{"detail": "stale"}'

        asyncio.run(tools_systems._write_device(None, {"component_id": "c-1", "revision_id": "r-1", "connectors": []}, "", request))
        self.assertEqual(asked, {"method": "put", "path": "/api/v1/catalog/devices/c-1", "body": {"connectors": []},
                                 "if_match": '"component:c-1:r-1"'})


@requires_scratch_postgres("catalog device record tests")
class DeviceStoreTests(unittest.TestCase):
    def setUp(self) -> None:
        from app.services.component_catalog_service_postgres import ComponentCatalogPostgresService

        for name, value in (("PRISM_SYSTEMS_ENABLED", True), ("CATALOG_KLC_ENABLED", True), ("CATALOG_KLC_RELEASE_GATE", "block")):
            patcher = patch(f"app.core.config.settings.{name}", value)
            patcher.start()
            self.addCleanup(patcher.stop)
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.service = ComponentCatalogPostgresService(store_root=Path(tmp.name) / "components", database_url=CATALOG_URL)
        self.service.initialize()
        self.addCleanup(self.service.close)
        self.token = uuid.uuid4().hex[:8]

    def make(self, mpn: str = "WHEEL", *connectors: dict) -> dict:
        payload = {"name": f"Wheel {self.token}", "value": f"Wheel {self.token}", "description": "Reaction wheel",
                   "manufacturer": "Prism Devices", "mpn": f"{mpn}-{self.token}", "datasheet_url": ""}
        component_id = self.service.part_relations.create_device(payload, record(*connectors), actor=ACTOR, change_summary="New")
        self.addCleanup(self.service.deactivate_component, component_id, actor=ACTOR, reason="cleanup")
        return self.service.get_component(component_id)

    def write(self, device: dict, *connectors: dict, on: str | None = None) -> dict:
        self.service.part_relations.write_device(device["id"], record(*connectors), actor=ACTOR, change_summary="Edit",
                                                 expected_revision_id=on or device["revision_id"])
        return self.service.get_component(device["id"])

    def release(self, device: dict) -> dict:
        self.service.set_release_status(device["id"], "in_progress", actor=ACTOR)
        review = self.service.set_release_status(device["id"], "qa_review", actor=ACTOR)
        at = {"expected_revision_id": review["revision_id"], "expected_manifest_hash": review["manifest_hash"]}
        self.service.set_release_status(device["id"], "done", actor="qa@example.com", actor_role="qa", **at)
        return self.service.set_release_status(device["id"], "released", actor=ACTOR, actor_role="designer", **at)

    def test_it_is_reviewed_and_released_without_a_symbol_and_never_reaches_kicad(self) -> None:
        device = self.make("WHEEL", connector())
        self.assertEqual((device["kind"], device["missing_assets"], device["interface"]["connectors"][0]["name"]), ("device", [], "J1"))
        self.assertEqual(self.service.part_relations.search_devices(self.token, limit=5), [])
        (waiting,) = self.service.part_relations.search_devices(self.token, limit=5, waiting=True)
        self.assertEqual((waiting["componentId"], waiting["revisionId"]), (device["id"], None))
        released = self.release(device)
        self.assertEqual(released["release_status"], "released")
        self.assertFalse(released["place_enabled"])
        (found,) = self.service.part_relations.search_devices(self.token, limit=5)
        self.assertEqual((found["componentId"], found["revisionId"], found["connectors"]), (device["id"], released["revision_id"], ["J1"]))

        listed = {kind: [c["id"] for c in self.service.list_components(query=self.token, kind=kind)["items"]] for kind in ("part", "device", None)}
        self.assertEqual(listed, {"part": [], "device": [device["id"]], None: [device["id"]]})
        with self.service.connection() as conn:
            heads = conn.execute("SELECT count(*) AS n FROM remote_component_heads WHERE component_id = %s", (device["id"],)).fetchone()
        self.assertEqual(heads["n"], 0)

    def test_one_without_pins_is_not_released(self) -> None:
        with self.assertRaisesRegex(ValueError, "device.no-pins"):
            self.release(self.make("BARE", {"name": "J1"}))

    def test_an_edit_is_a_new_revision_only_when_it_says_something_new(self) -> None:
        from app.services.catalog.conflicts import CatalogConflict

        device = self.make("WHEEL", connector())
        self.assertEqual(self.write(device, connector())["revision_id"], device["revision_id"])
        changed = self.write(device, connector(backshell="SHELL"), connector("J2"))
        self.assertNotEqual(changed["revision_id"], device["revision_id"])
        with self.assertRaises(CatalogConflict):
            self.write(device, connector(), on=device["revision_id"])
        compared = self.service.compare_component_revisions(device["id"], device["revision_id"], changed["revision_id"])
        said = {c["field"]: c["after"] for c in compared["metadataChanges"] if c["status"] != "unchanged"}
        self.assertEqual(said["device:J1 backshell"], "SHELL")
        self.assertEqual(said["device:J2 pins"], "1 TX, 2")
        # Other edits keep the record.
        renamed = self.service.update_component_metadata(device["id"], {"description": "Another"}, actor=ACTOR,
                                                         expected_revision_id=changed["revision_id"])
        self.assertEqual(renamed["interface"], changed["interface"])

    def test_a_new_model_takes_the_old_ones_place_and_keeps_the_connectors(self) -> None:
        device = self.make("WHEEL", connector())
        for name in ("first.step", "second.step"):
            self.service.attach_auxiliary_asset(device["id"], asset_type="3dmodel", upload_name=name, payload=name.encode() + self.token.encode(),
                                                target_library=self.token, actor=ACTOR, expected_revision_id=device["revision_id"])
            device = self.service.get_component(device["id"])
        self.assertEqual([m["name"] for m in self.service.part_relations.list_models(device["id"])], ["second.step"])
        self.assertEqual(device["interface"]["connectors"][0]["name"], "J1")

    def test_a_part_and_a_device_do_not_take_each_others_place(self) -> None:
        part = {"value": "W", "description": "part", "datasheet": "https://example.com/d.pdf", "manufacturer": "Prism Devices", "actor": ACTOR}
        device = self.make("WHEEL", connector())
        with self.assertRaisesRegex(ValueError, "already exists"):
            self.service.create_manual_component(manufacturer_part_number=f"WHEEL-{self.token}", **part)
        with self.assertRaises(ValueError):
            self.make("WHEEL", connector())
        self.service.deactivate_component(device["id"], actor=ACTOR, reason="gone")
        with self.assertRaisesRegex(ValueError, "A device with this manufacturer part number"):
            self.service.create_manual_component(manufacturer_part_number=f"WHEEL-{self.token}", **part)
        self.assertEqual(self.make("WHEEL", connector("J9"))["interface"]["connectors"][0]["name"], "J9")
        made = self.service.create_manual_component(manufacturer_part_number=f"PLAIN-{self.token}", **part)
        self.addCleanup(self.service.deactivate_component, made["id"], actor=ACTOR, reason="cleanup")
        with self.assertRaisesRegex(NotFound, "Device not found"):
            self.write(made, connector())

    def test_a_system_gets_the_facts_of_what_its_connectors_take(self) -> None:
        device = self.make("WHEEL", connector(matingParts=[f"PLUG-{self.token}"]))
        plug = self.service.create_manual_component(value="Plug", description="plug", datasheet="https://example.com/p.pdf",
                                                    manufacturer="Prism Devices", manufacturer_part_number=f"PLUG-{self.token}", actor=ACTOR)
        self.addCleanup(self.service.deactivate_component, plug["id"], actor=ACTOR, reason="cleanup")
        facts = self.service.part_relations.system_parts([], [(device["id"], device["revision_id"])], [])
        self.assertIn(f"plug-{self.token}", facts["parts"])
        self.assertTrue(facts["devices"][f"{device['id']}|{device['revision_id']}"]["isDevice"])


if __name__ == "__main__":
    unittest.main()
