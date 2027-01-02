"""The mechanical team's CAD assembly: what is kept of a file, what is cut from it, and who may.

Needs PostgreSQL."""

from __future__ import annotations

import json
import os
from pathlib import Path
from unittest.mock import patch

from app.api import systems as systems_api, systems_assembly, systems_uploads
from app.core import errors
from app.core.config import settings
from app.core.security import require_designer, require_viewer
from app.systems import models as system_models
from app.systems.assembly import SystemAssemblies
from app.systems.models import SystemModels
from support.postgres import requires_scratch_postgres
from support.system_engine import REAL
from test_systems_scene import make_glb
from test_systems_store import StoreCase

HERE = {"translationMm": [1.0, 2.0, 3.0], "rotation": [0.0, 0.0, 0.0, 1.0]}
PARTS = ("DECK", "DECK/BOX", "DECK/BOX[2]", "DECK/FRAME", "DECK/BAD")


def fake_step(*args: str) -> dict:
    """As ``prism-kicad system --step``: two boxes alike, a frame with no shape, and one part nothing can draw."""
    if Path(args[0]).read_bytes() == b"not a step file":
        raise errors.Invalid("unreadable", code="assembly_unreadable")
    if len(args) == 1:
        return {"name": "SAT", "placements": [
            {"path": p, "name": p.rsplit("/", 1)[-1].split("[")[0], "parent": 0 if "/" in p else None, **HERE, "anchor": HERE,
             "children": 0 if "/" in p else 4, "shape": "/" in p} for p in PARTS]}
    paths, output = json.loads(Path(args[2]).read_text()), Path(args[4])
    for index, path in enumerate(paths):
        if "FRAME" not in path:
            (output / f"{index}.step").write_bytes(b"bad" if "BAD" in path else b"a box")
    return {"written": ["FRAME" not in p for p in paths]}


def convert(data: bytes) -> bytes:
    if data == b"bad":
        raise errors.BadRequest("This STEP file could not be converted for preview", status_code=422)
    return make_glb((0.01, 0.02, 0.03))


@requires_scratch_postgres("the system assembly tests")
class SystemAssemblyTests(StoreCase):
    def setUp(self) -> None:
        super().setUp()
        models = SystemModels(self.schema.connection, self.root / "models")
        for target, name, value in ((systems_api, "_models", models), (system_models, "convert_step", convert),
                                    (systems_assembly, "_assemblies", lambda: SystemAssemblies(models, fake_step)),
                                    (settings, "SESSION_SECRET", "signs an upload's URL")):
            patcher = patch.object(target, name, value)
            patcher.start()
            self.addCleanup(patcher.stop)

    def ops(self, client, url: str, *ops: dict):
        return client.post(f"{url}/ops", json={"ops": list(ops)}, headers={"If-Match": client.get(url).headers["ETag"]})

    def test_a_file_is_kept_once_and_its_parts_are_cut_on_demand(self) -> None:
        client, url = self.client("designer"), f"/api/systems/{self.make()['id']}"
        sent = client.post(f"{url}/assemblies", params={"name": "sat.stp"}, content=b"ISO-10303-21;")
        self.assertEqual(sent.status_code, 201, sent.text)
        file = sent.json()
        self.assertEqual(client.post(f"{url}/assemblies", params={"name": "again.stp"}, content=b"ISO-10303-21;").json(), file)
        cut = client.post(f"{url}/assemblies/{file['key']}/models", json={"paths": list(PARTS[1:])})
        self.assertEqual(cut.status_code, 200, cut.text)
        box, second, frame, bad = cut.json()["items"]
        self.assertEqual(box["model"]["name"], "BOX.step")
        self.assertEqual(second["model"], box["model"])
        self.assertEqual((frame["model"], frame["reason"]), (None, "It has no shape"))
        self.assertIsNone(bad["model"])
        self.assertIn("could not be converted", bad["reason"])
        self.assertEqual(list((self.root / "models" / "staging").iterdir()), [])

    def test_the_newest_file_is_the_one_brought_in_last(self) -> None:
        client, url = self.client("designer"), f"/api/systems/{self.make()['id']}"
        self.assertEqual(client.get(f"{url}/assemblies").json(), {"newest": None})
        one, two = (client.post(f"{url}/assemblies", params={"name": f"{n}.stp"}, content=b"ISO-10303-21;" + n.encode()).json() for n in "ab")
        self.assertEqual(client.get(f"{url}/assemblies").json(), {"newest": two})
        client.post(f"{url}/assemblies", params={"name": "a.stp"}, content=b"ISO-10303-21;a")
        self.assertEqual(client.get(f"{url}/assemblies").json(), {"newest": one})

    def test_files_that_newer_ones_replaced_go_after_a_day(self) -> None:
        client, system = self.client("designer"), self.make()
        url = f"/api/systems/{system['id']}"
        def send(n: str) -> str:
            return client.post(f"{url}/assemblies", params={"name": f"{n}.stp"}, content=b"ISO-10303-21;" + n.encode()).json()["key"]
        def age() -> None:
            with self.schema.connection() as conn:
                conn.execute("UPDATE ws_system_assemblies SET created_at = created_at - interval '2 days'")
                conn.commit()
            for path in (self.root / "models").rglob("*"):
                if path.is_file():
                    os.utime(path, (0, 0))
        exported, named = send("exported"), send("named")
        for file in (exported, named):
            with self.schema.connection() as conn:
                conn.execute("UPDATE ws_systems SET document = jsonb_set(document, '{assembly}', %s::jsonb) WHERE id = %s",
                             (json.dumps({"file": file, "name": "x"}), system["id"]))
                conn.commit()
            if file == exported:
                self.export(system)
        old = send("old")
        recent = send("recent")
        def known() -> set[str]:
            with self.schema.connection() as conn:
                return {row["key"] for row in conn.execute("SELECT key FROM ws_system_assemblies").fetchall()}
        self.assertEqual(known(), {exported, named, old, recent})
        age()
        newest = send("newest")
        self.assertEqual(known(), {exported, named, newest})
        kept = {p.name for p in (self.root / "models").rglob("*") if p.is_file()}
        self.assertTrue({exported, named, newest} <= kept)
        self.assertFalse({old, recent} & kept)

    def test_what_is_not_an_assembly_is_refused_and_not_kept(self) -> None:
        client, url = self.client("designer"), f"/api/systems/{self.make()['id']}"
        for name, data in (("a.glb", b"glTF"), ("a.step", b"not a step file")):
            self.assertEqual(client.post(f"{url}/assemblies", params={"name": name}, content=data).status_code, 422)
        self.assertEqual([p for p in (self.root / "models").rglob("*") if p.is_file()], [])

    def upload(self, client, url: str, name: str, data: bytes) -> str:
        """A file sent to a slot's signed URL, as a client that sends only JSON does."""
        slot = client.post(f"{url}/uploads", json={"fileName": name})
        self.assertEqual(slot.status_code, 201, slot.text)
        sent = client.put(slot.json()["uploadPath"].replace("/api/v1/", "/api/"), content=data)
        self.assertEqual((sent.status_code, sent.json().get("sizeBytes")), (200, len(data)), sent.text)
        return f"{url}/uploads/{slot.json()['uploadId']}"

    def test_an_uploaded_file_comes_in_as_one_that_was_sent_and_its_slot_is_gone(self) -> None:
        client, url = self.client("designer"), f"/api/systems/{self.make()['id']}"
        for name, data, kind, route in (("sat.stp", b"ISO-10303-21;", "assembly", "assemblies"),
                                        ("box.glb", make_glb((0.01, 0.02, 0.03)), "model", "models")):
            with self.subTest(kind):
                slot = self.upload(client, url, name, data)
                made = client.post(f"{slot}/{kind}")
                self.assertEqual(made.status_code, 201, made.text)
                self.assertEqual(client.post(f"{url}/{route}", params={"name": name}, content=data).json(), made.json())
                self.assertEqual(client.post(f"{slot}/{kind}").status_code, 404)

    def test_an_upload_is_for_who_opened_it_its_own_url_and_one_file(self) -> None:
        client, url = self.client("designer"), f"/api/systems/{self.make()['id']}"
        slot = self.upload(client, url, "sat.stp", b"ISO-10303-21;")
        self.assertEqual(self.client("admin").post(f"{slot}/assembly").status_code, 404)
        opened = client.post(f"{url}/uploads", json={"fileName": "sat.stp"}).json()
        path = opened["uploadPath"].replace("/api/v1/", "/api/")
        self.assertEqual(client.put(path[:-1] + ("0" if path[-1] != "0" else "1"), content=b"x").status_code, 403)
        self.assertEqual(client.post(f"{url}/uploads/{opened['uploadId']}/assembly").status_code, 409)
        self.assertEqual(client.put(path, content=b"x").status_code, 200)
        self.assertEqual(client.put(path, content=b"y").status_code, 409)
        self.assertEqual(client.post(f"{url}/uploads", json={"fileName": "sat.obj"}).status_code, 422)
        hidden = f"/api/systems/{self.make(folder='hidden')['id']}"
        self.assertEqual(client.post(f"{hidden}/uploads", json={"fileName": "sat.stp"}).status_code, 404)

    def test_only_what_was_brought_into_this_system_can_be_named(self) -> None:
        client, url = self.client("designer"), f"/api/systems/{self.make()['id']}"
        refused = self.ops(client, url, {"op": "set-assembly", "assembly": {"file": "0" * 64, "name": "x"}})
        self.assertEqual((refused.status_code, refused.json()["code"]), (404, "system_assembly_not_found"))
        refused = self.ops(client, url, {"op": "set-assembly-parts", "items": {"a": {"path": "p", "at": HERE, "model": "0" * 64}}})
        self.assertEqual((refused.status_code, refused.json()["code"]), (404, "system_model_not_found"))
        self.assertEqual(client.get(f"{url}/assemblies/{'0' * 64}").status_code, 404)

    def test_a_reader_may_look_but_not_bring_in(self) -> None:
        routes = (*systems_assembly.router.routes, *systems_uploads.router.routes)
        needs = {route.name: {d.call for d in route.dependant.dependencies} for route in routes}
        for name in ("open_system_upload", "add_uploaded_system_model", "add_uploaded_system_assembly"):
            self.assertIn(require_designer, needs[name])
        self.assertIn(require_designer, needs["add_system_assembly"])
        self.assertIn(require_designer, needs["add_system_assembly_models"])
        self.assertIn(require_viewer, needs["get_system_assembly"])
        self.assertIn(require_viewer, needs["get_newest_system_assembly"])
        viewer = self.client("viewer")
        hidden = f"/api/systems/{self.make(folder='hidden')['id']}"
        self.assertEqual(viewer.get(f"{hidden}/assemblies/{'0' * 64}").json()["code"], "system_not_found")
        self.assertEqual(viewer.get(f"{hidden}/assemblies").json()["code"], "system_not_found")

    def test_upload_slot_caps_glb_and_discards_rejected_payloads(self) -> None:
        client, url = self.client("designer"), f"/api/systems/{self.make()['id']}"
        glb_slot = client.post(f"{url}/uploads", json={"fileName": "part.glb"}).json()
        self.assertEqual(glb_slot["maxBytes"], system_models.MAX_BYTES["glb"])
        step_slot = client.post(f"{url}/uploads", json={"fileName": "assy.stp"}).json()
        self.assertEqual(step_slot["maxBytes"], systems_assembly.system_assembly.MAX_BYTES)
        # Wrong-route refusals (size or kind) keep the slot so the client can attach to the right route.
        glb_for_wrong_route = self.upload(client, url, "box.glb", make_glb((0.01, 0.02, 0.03)))
        self.assertEqual(client.post(f"{glb_for_wrong_route}/assembly").status_code, 422)
        self.assertEqual(client.post(f"{glb_for_wrong_route}/model").status_code, 201)
        with patch.dict(system_models.MAX_BYTES, {"step": 5}):
            big_step = self.upload(client, url, "sat.stp", b"ISO-10303-21;")
            self.assertEqual(client.post(f"{big_step}/model").status_code, 413)
            self.assertEqual(client.post(f"{big_step}/assembly").status_code, 201)
        # Unreadable file content discards the slot immediately so broken payloads do not linger on disk.
        bad_model = self.upload(client, url, "bad.glb", b"not a glb")
        self.assertEqual(client.post(f"{bad_model}/model").status_code, 422)
        self.assertEqual(client.post(f"{bad_model}/model").status_code, 404)
        bad_assy = self.upload(client, url, "bad.stp", b"not a step file")
        self.assertEqual(client.post(f"{bad_assy}/assembly").status_code, 422)
        self.assertEqual(client.post(f"{bad_assy}/assembly").status_code, 404)

    def test_taken_parts_are_drawn_and_reviewed(self) -> None:
        if not REAL:
            self.skipTest("the engine reviews")
        client, url = self.client("designer"), f"/api/systems/{self.make()['id']}"
        file = client.post(f"{url}/assemblies", params={"name": "sat.stp"}, content=b"ISO-10303-21;").json()
        model = client.post(f"{url}/assemblies/{file['key']}/models", json={"paths": ["DECK/BOX"]}).json()["items"][0]["model"]
        part = {"path": "DECK/BOX", "at": HERE, "model": model["key"]}
        done = self.ops(client, url, {"op": "set-assembly", "assembly": {"file": file["key"], "name": file["name"], "marks": {"BOX": "device"}}},
                        {"op": "add-occurrence", "id": "d1", "name": "Wheel", "kind": "device", "connectors": [{"name": "J1", "pinCount": 4}]},
                        {"op": "add-patch", "id": "pc1", "name": "PC1", "pinCount": 9},
                        {"op": "set-poses", "items": {"d1": HERE, "pc1": HERE}},
                        {"op": "set-assembly-parts", "items": {"d1": part, "pc1": part}})
        self.assertEqual(done.status_code, 200, done.text)
        items = {i["path"]: i for i in client.get(f"{url}/scene").json()["items"]}
        self.assertEqual({k: (v["kind"], v["model"]["key"]) for k, v in items.items()},
                         {"d1": ("device", model["key"]), "pc1": ("patch", model["key"])})
        found = client.get(f"{url}/assemblies/{file['key']}").json()
        self.assertEqual({p["id"]: p["state"] for p in found["parts"]}["d1"], "same")
        self.assertEqual([p["parent"] for p in found["placements"]], [None, 0, 0, 0, 0])
        view = client.get(f"{url}/view").json()
        self.assertEqual(len(view["occurrences"][0]["connectors"][0]["pins"]), 4)
