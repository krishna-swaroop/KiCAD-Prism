"""3D models and thumbnails follow the model files in folders Prism does not manage (#1427).

A folder the environment sets, or a path library's, changes without its
fingerprint changing. ``ModelFilesTests`` covers what a look at the files says
and costs; ``StalePartsTests`` runs the design_bundle job, the reader and the
backfill over a board whose one part comes from such a folder.
"""

from __future__ import annotations

import json
import os
import tempfile
import threading
import time
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from types import SimpleNamespace
from unittest import mock

from app.core.config import settings
from app.release_studio.documents import artwork
from app.services import derived_assets, model_files, project_import_service, viewer_3d_bundle
from app.services import kicad_libraries as libs
from app.services.design_bundle import backfill, jobs, reader, regenerate, rows, stage_models, store
from app.services.design_render import service as design_render
from app.services.workspace_service import workspace
from support.postgres import requires_scratch_postgres
from support.repo import git
from test_design_bundle_job import _Workspace

OLD = time.time() - 86400


def _placements(*paths: str) -> dict:
    return {"footprints": [{"reference": f"U{n}", "models": [{"path": path}]} for n, path in enumerate(paths, 1)]}


def _write(path: Path, text: str, at: float = OLD) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")
    os.utime(path, (at, at))


class ModelFilesTests(unittest.TestCase):
    def setUp(self) -> None:
        self.root = Path(self.enterContext(tempfile.TemporaryDirectory())).resolve()
        self.folder = self.root / "models"
        _write(self.folder / "a.3dshapes" / "a.step", "one")
        self.taken = libs.Snapshot(environ={"TEAM_3D": str(self.folder)})
        self.found = model_files.references(_placements("${TEAM_3D}/a.3dshapes/a.step", "${TEAM_3D}/b.step"), None)

    def digest(self, taken: libs.Snapshot | None = None) -> str:
        return model_files.look(self.found, taken or self.taken).digests["TEAM_3D"]

    def test_a_file_added_changed_or_removed_is_another_digest(self) -> None:
        seen = [self.digest()]
        _write(self.folder / "b.step", "two")
        seen.append(self.digest())
        _write(self.folder / "b.step", "two, longer")
        seen.append(self.digest())
        os.utime(self.folder / "b.step", (OLD + 60, OLD + 60))
        seen.append(self.digest())
        self.assertEqual(len(set(seen)), 4)
        (self.folder / "b.step").unlink()
        self.assertEqual(self.digest(), seen[0])

    def test_a_file_the_board_does_not_name_changes_nothing(self) -> None:
        before = self.digest()
        _write(self.folder / "a.3dshapes" / "other.step", "x")
        self.assertEqual(self.digest(), before)

    def test_the_mount_point_and_times_below_a_second_do_not_count(self) -> None:
        before = self.digest()
        moved = self.root / "elsewhere"
        self.folder.rename(moved)
        os.utime(moved / "a.3dshapes" / "a.step", (int(OLD) + 0.5, int(OLD) + 0.5))
        self.assertEqual(self.digest(libs.Snapshot(environ={"TEAM_3D": str(moved)})), before)

    def test_only_the_named_files_are_looked_at(self) -> None:
        paths = [f"${{TEAM_3D}}/a.3dshapes/{n}.step" for n in range(200)]
        for n in range(400):
            _write(self.folder / "a.3dshapes" / f"{n}.step", "x")
        found = model_files.references(_placements(*paths, *paths), None)
        with mock.patch.object(model_files.os, "lstat", wraps=os.lstat) as lstat, \
                mock.patch.object(model_files.kicad_variables, "inside", wraps=model_files.kicad_variables.inside) as inside:
            model_files.look(found, self.taken)
        in_folder = [call for call in lstat.call_args_list if str(call.args[0]).endswith(".step")]
        self.assertEqual(len(in_folder), 200)  # once per distinct file, nothing for the other 200
        self.assertEqual(inside.call_count, 1)  # links resolved once per folder

    def test_a_git_library_is_never_looked_at(self) -> None:
        fixed = libs.Snapshot(bindings={"TEAM_3D": libs.Binding("TEAM_3D", self.folder, "git:x@1", "team")})
        with mock.patch.object(model_files.os, "lstat", side_effect=AssertionError("looked")):
            self.assertEqual(model_files.look(self.found, fixed).digests, {})
        path = libs.Snapshot(bindings={"TEAM_3D": libs.Binding("TEAM_3D", self.folder, "path:team#g1", "team")})
        self.assertEqual(self.digest(path), self.digest())

    def test_a_path_or_a_link_leaving_the_folder_reads_as_missing(self) -> None:
        _write(self.root / "secret.step", "s")
        _write(self.root / "outside" / "x.step", "s")
        (self.folder / "link.step").symlink_to(self.root / "secret.step")
        (self.folder / "linked").symlink_to(self.root / "outside")
        for path in ("../secret.step", "link.step", "linked/x.step"):
            with self.subTest(path=path):
                found = model_files.references(_placements(f"${{TEAM_3D}}/{path}"), None)
                self.assertEqual(model_files.look(found, self.taken).newest, 0.0)

    def test_an_empty_or_failing_folder_is_not_known_to_a_reader(self) -> None:
        empty = self.root / "empty"
        empty.mkdir()
        with self.assertRaises(model_files.Unreadable):
            model_files.look(self.found, libs.Snapshot(environ={"TEAM_3D": str(empty)}), strict=True)
        with mock.patch.object(model_files.os, "lstat", side_effect=OSError(5, "Input/output error")), \
                mock.patch.object(model_files.kicad_variables, "inside", return_value=True):
            with self.assertRaises(model_files.Unreadable):
                model_files.look(self.found, self.taken, strict=True)
            self.assertFalse(model_files.look(self.found, self.taken).complete)

    def test_a_slow_mount_costs_a_status_read_its_budget_once(self) -> None:
        release = threading.Event()
        self.addCleanup(release.set)
        calls = []

        def slow() -> str:
            calls.append(1)
            release.wait(10)
            return "seen"

        paced = model_files.Paced(ttl=60, budget=0.05, threads=1)
        self.assertIsNone(paced.get("k", slow))
        started = time.monotonic()
        self.assertIsNone(paced.get("k", slow))  # still on it: no second wait, no second thread
        self.assertIsNone(paced.get("other", slow))  # every thread is held
        self.assertLess(time.monotonic() - started, 0.05)
        release.set()
        deadline = time.monotonic() + 5
        while paced.get("k", slow) is None and time.monotonic() < deadline:
            time.sleep(0.01)
        self.assertEqual((paced.get("k", slow), len(calls)), ("seen", 1))


class ReleaseRenderTests(unittest.TestCase):
    """The release cover's render is cached until a model file the board names changes."""

    def test_the_cover_is_rendered_again_when_a_model_file_changes(self) -> None:
        root = Path(self.enterContext(tempfile.TemporaryDirectory())).resolve()
        self.enterContext(mock.patch.object(settings, "KICAD_PROJECTS_ROOT", str(root / "projects")))
        self.enterContext(mock.patch.object(libs, "declared_rows", return_value=[]))
        self.enterContext(mock.patch.dict(os.environ, {"TEAM_3D": str(root / "models")}))
        self.enterContext(mock.patch.object(artwork, "_board_render", side_effect=lambda payload: payload))
        _write(root / "models" / "other.step", "x")
        board = root / "design" / "board.kicad_pcb"
        _write(board, "(kicad_pcb)")
        models = model_files.references(_placements("${TEAM_3D}/part.step"), None)
        runs: list[int] = []

        def run(args, **_kwargs):
            runs.append(1)
            Path(args[args.index("-o") + 1]).write_bytes(b"render %d" % len(runs))
            return SimpleNamespace(ok=True)

        cli = SimpleNamespace(run=run, version=lambda: "10.0.7")

        def render() -> bytes:
            return artwork.acquire_board_render(cli, board, root / "work", models=models)

        self.assertEqual((render(), render()), (b"render 1", b"render 1"))
        _write(root / "models" / "other.step", "not on the board")
        self.assertEqual(render(), b"render 1")
        _write(root / "models" / "part.step", "added")
        self.assertEqual((render(), render()), (b"render 2", b"render 2"))
        with mock.patch.object(model_files, "_stat", side_effect=OSError(5, "Input/output error")):
            self.assertEqual((render(), render()), (b"render 3", b"render 4"))  # not known: never the cache


@requires_scratch_postgres("stale library models")
class StalePartsTests(_Workspace, unittest.TestCase):
    def setUp(self) -> None:
        super().setUp()
        self.folder = self.tmp / "models"
        _write(self.folder / "other.step", "x")
        self.enterContext(mock.patch.dict(os.environ, {"TEAM_3D": str(self.folder)}))
        self.enterContext(mock.patch.object(libs, "declared_rows", return_value=[]))
        self.enterContext(mock.patch.object(settings, "PRISM_DESIGN_BUNDLE_AUTO_BUILD", True))
        self.enterContext(mock.patch.object(
            stage_models, "_documents", return_value=(_placements("${TEAM_3D}/part.step"), {})
        ))
        self.enterContext(mock.patch.object(reader, "_looks", model_files.Paced(ttl=0, budget=10)))
        self.enterContext(mock.patch.object(reader, "_references", type(reader._references)()))
        self.repo = self.add_project()
        self.state = backfill.BackfillState()

    def build(self) -> dict:
        return self.run_job(jobs.start_design_bundle_job("p1", head=True)).details

    def exports(self) -> int:
        return self.kicad_log.read_text().count("pcb export glb")

    def thumbnails(self) -> list[dict]:
        return [row for row in self.queue.rows.values() if row["kind"] == "project_thumbnail"]

    def outdated(self) -> bool:
        return reader.models_outdated(reader.open_revision("p1"))

    def record(self) -> tuple[Path, dict]:
        opened = reader.open_revision("p1")
        path = store.models_record_path("p1", opened.archive_revision_key, opened.generator_digest)
        return path, json.loads(path.read_text())

    def make_legacy(self, *, at: float | None = None) -> None:
        """The record as a release before this one wrote it."""

        path, record = self.record()
        record.pop("files")
        path.write_text(json.dumps(record))
        if at is not None:
            os.utime(path, (at, at))

    def ended(self, job_id: str, *, ago: timedelta) -> mock._patch:
        payload = self.seen[job_id]["payload"]
        return mock.patch.object(rows, "job_outline", return_value={
            "status": "completed", "payload": payload, "error_message": "",
            "ended_at": datetime.now(timezone.utc) - ago,
        })

    def refresh(self) -> str:
        job_id = reader.refresh_models(reader.open_revision("p1"), requested_by="t")
        self.assertIsNotNone(job_id)
        self.run_job(job_id)
        return job_id

    # -- detection -------------------------------------------------------------

    def test_a_model_added_later_refreshes_the_parts_and_the_thumbnail(self) -> None:
        self.build()
        self.assertFalse(self.outdated())
        self.assertEqual(self.thumbnails(), [])  # an ordinary build: import or sync queued one
        _write(self.folder / "part.step", "added")  # an old modification time, as rsync -a leaves
        self.assertTrue(self.outdated())
        self.refresh()
        self.assertEqual(self.exports(), 2)  # not the GLB cached for the empty folder
        self.assertFalse(self.outdated())
        self.assertEqual([row["requested_by"] for row in self.thumbnails()], ["kicad-library-refresh"])

    def test_the_record_holds_no_folder_path(self) -> None:
        self.build()
        self.assertNotIn(str(self.folder), self.record()[0].read_text())

    def test_a_mount_that_vanished_refreshes_nothing(self) -> None:
        _write(self.folder / "part.step", "one")
        self.build()
        for file in self.folder.iterdir():
            file.unlink()
        self.assertFalse(self.outdated())  # an empty mount point is not a library emptied

    def test_a_refresh_that_saw_other_files_is_not_queued_again_at_once(self) -> None:
        self.build()
        _write(self.folder / "part.step", "seen here only")
        job_id = reader.refresh_models(reader.open_revision("p1"), requested_by="t")
        hidden = self.tmp / "worker-view"
        hidden.mkdir()
        _write(hidden / "other.step", "x")
        self.folder.rename(self.tmp / "aside")
        hidden.rename(self.folder)
        self.run_job(job_id)  # the worker's mount has no such file: it records what it did before
        self.assertEqual(self.thumbnails(), [])  # nothing changed, so nothing to draw again
        self.folder.rename(self.tmp / "worker-view")
        (self.tmp / "aside").rename(self.folder)
        with self.ended(job_id, ago=timedelta(minutes=30)):
            self.assertFalse(self.outdated())
        with self.ended(job_id, ago=timedelta(hours=2)):
            self.assertTrue(self.outdated())

    def test_files_that_keep_changing_refresh_at_most_every_ten_minutes(self) -> None:
        self.build()
        _write(self.folder / "part.step", "one")
        job_id = self.refresh()
        _write(self.folder / "part.step", "one and more")
        with self.ended(job_id, ago=timedelta(minutes=1)):
            self.assertFalse(self.outdated())
        with self.ended(job_id, ago=timedelta(minutes=11)):
            self.assertTrue(self.outdated())

    # -- upgrade ---------------------------------------------------------------

    def test_a_record_from_before_is_not_outdated_by_itself(self) -> None:
        _write(self.folder / "part.step", "one")
        self.build()
        self.make_legacy()
        self.assertFalse(self.outdated())

    def test_a_record_from_before_is_outdated_by_a_model_that_was_missing_or_is_newer(self) -> None:
        self.build()
        self.make_legacy()
        _write(self.folder / "part.step", "added")
        self.assertTrue(self.outdated())
        self.refresh()
        self.make_legacy(at=OLD + 10)
        self.assertFalse(self.outdated())
        os.utime(self.folder / "part.step", (OLD + 100, OLD + 100))
        self.assertTrue(self.outdated())

    def test_the_backfill_takes_the_files_of_an_old_record_as_its_start_without_a_rebuild(self) -> None:
        _write(self.folder / "part.step", "one")
        self.build()
        self.make_legacy()
        backfill.tick(self.state)
        outcome = backfill.tick(self.state)
        self.assertNotIn("refreshed", outcome)
        self.assertEqual(self.exports(), 1)
        self.assertIn("TEAM_3D", self.record()[1]["files"])
        _write(self.folder / "part.step", "replaced")  # an old time: only the recorded size tells
        self.assertTrue(self.outdated())

    # -- backfill --------------------------------------------------------------

    def test_the_backfill_refreshes_head_with_no_library_declared(self) -> None:
        self.build()
        backfill.tick(self.state)
        backfill.tick(self.state)  # the first tick keys HEAD, the second looks at its models
        self.assertEqual(list(self.state.files), ["p1"])
        _write(self.folder / "part.step", "added")
        with mock.patch.object(model_files, "look", side_effect=AssertionError("looked again too soon")):
            self.assertNotIn("refreshed", backfill.tick(self.state))
        self.state.files["p1"] -= backfill.FILES_CHECK_SECONDS
        outcome = backfill.tick(self.state)
        self.assertEqual([item["project_id"] for item in outcome["refreshed"]], ["p1"])
        self.run_job(outcome["refreshed"][0]["job_id"])
        self.assertFalse(self.outdated())

    def test_a_failed_look_does_not_end_the_watch(self) -> None:
        self.build()
        backfill.tick(self.state)
        backfill.tick(self.state)
        self.state.files["p1"] -= backfill.FILES_CHECK_SECONDS
        with mock.patch.object(reader, "open_revision", side_effect=LookupError):
            backfill.tick(self.state)
        self.assertIn("p1", self.state.files)

    def test_a_board_that_uses_no_such_folder_is_opened_once(self) -> None:
        with mock.patch.object(stage_models, "_documents", return_value=(_placements("${KIPRJMOD}/a.step"), {})):
            self.build()
        backfill.tick(self.state)
        backfill.tick(self.state)
        self.assertEqual(self.state.files, {})
        with mock.patch.object(reader, "open_revision", side_effect=AssertionError("opened again")):
            backfill.tick(self.state)

    # -- regenerate and the cache ------------------------------------------------

    # -- pictures --------------------------------------------------------------

    def test_a_3d_render_follows_the_model_files_and_a_2d_plot_does_not(self) -> None:
        head = git(self.repo, "rev-parse", "HEAD")

        def render_id(view: str) -> str:
            request = design_render.normalize_request({"view": view})
            return design_render.render_id("p1", head, request, None, design_render.model_file_digests("p1", head, request))

        unbuilt = render_id("3d")
        self.assertEqual(design_render.model_file_digests("p1", head, {"view": "3d"}), {})  # and nothing was queued
        self.assertEqual(self.queue.rows, {})
        self.build()
        before, plot = render_id("3d"), render_id("pcb")
        self.assertNotEqual(before, unbuilt)
        self.assertEqual(render_id("3d"), before)
        _write(self.folder / "part.step", "added")
        after = render_id("3d")
        self.assertNotEqual(after, before)
        self.assertEqual(render_id("pcb"), plot)
        self.refresh()
        self.folder.rename(self.tmp / "away")
        self.folder.mkdir()  # the mount is gone: the picture drawn with it stays
        self.assertEqual(render_id("3d"), after)

    def test_starting_a_render_after_a_model_changed_draws_it_again(self) -> None:
        self.build()
        project = workspace.get_project_by_id("p1")
        project = SimpleNamespace(id="p1", path=project["path"], project_file=project["project_file_rel"])
        self.enterContext(mock.patch.object(derived_assets, "derived_root", return_value=self.tmp / "derived"))

        def start() -> dict:
            return design_render.start_render(project, {"view": "3d"})

        first = start()
        record = derived_assets.find_render(project.path, first["renderId"], anchor=project.project_file)
        derived_assets.store_render(
            project.path, first["renderId"], b"png", {**record, "status": "completed"}, anchor=project.project_file
        )
        self.assertEqual(start(), {"renderId": first["renderId"], "status": "completed"})
        _write(self.folder / "part.step", "added")
        again = start()
        self.assertEqual(again["status"], "queued")
        self.assertNotEqual(again["renderId"], first["renderId"])

    def test_regenerate_exports_again_and_replaces_the_cached_glb(self) -> None:
        self.build()
        cached = next(stage_models.cache_root().glob("*.glb"))
        good = cached.read_bytes()
        cached.write_bytes(b"stale")
        self.run_job(regenerate.regenerate("p1", requested_by="t").job_id)
        self.assertEqual(self.exports(), 2)
        self.assertEqual(cached.read_bytes(), good)
        self.assertEqual([row["requested_by"] for row in self.thumbnails()], ["design-bundle-regenerate"])

    def test_regenerating_an_older_commit_leaves_the_thumbnail(self) -> None:
        old = git(self.repo, "rev-parse", "HEAD")
        (self.repo / "board" / "demo.kicad_pcb").write_text("(kicad_pcb (version 20260206) (v2))\n")
        git(self.repo, "add", "-A")
        git(self.repo, "-c", "commit.gpgsign=false", "commit", "-qm", "v2")
        self.run_job(regenerate.regenerate("p1", commit=old, requested_by="t").job_id)
        self.assertEqual(self.thumbnails(), [])

    def test_a_board_with_no_such_folder_keeps_its_cache_entries(self) -> None:
        record = {"config": {"board": "b"}, "entries": []}
        generator = mock.Mock(kicad_version="10", models_procedure="a0")
        fixed = {"LIB": "git:x@1"}
        self.assertEqual(
            stage_models.cache_key(record, generator, "10", fixed), stage_models.cache_key(record, generator, "10", fixed, {})
        )
        self.assertNotEqual(
            stage_models.cache_key(record, generator, "10", fixed), stage_models.cache_key(record, generator, "10", fixed, {"T": "1"})
        )

    def test_the_viewers_url_changes_with_the_parts_and_not_otherwise(self) -> None:
        self.build()
        opened = reader.open_revision("p1")
        sha = opened.archive.member(viewer_3d_bundle.COMPONENTS)["sha256"]
        before = viewer_3d_bundle.status("p1", None)["readiness"]["revision"]
        self.assertTrue(before.endswith(f":{sha[:12]}"))
        with mock.patch.object(type(opened.archive), "member", return_value={"sha256": "f" * 64}):
            self.assertNotEqual(viewer_3d_bundle._models_tag(opened), sha[:12])

    # -- the thumbnail queue -----------------------------------------------------

    def test_a_thumbnail_asked_for_during_a_render_waits_its_turn(self) -> None:
        first = project_import_service.start_thumbnail_job("p1")
        self.assertEqual(project_import_service.start_thumbnail_job("p1"), first)  # still waiting: one is enough
        self.queue.claim("w", worker_pool="prism")
        second = project_import_service.start_thumbnail_job("p1")
        self.assertNotEqual(second, first)
        self.assertEqual(project_import_service.start_thumbnail_job("p1"), second)
        self.assertEqual(len(self.thumbnails()), 2)
        lock = {"key": "thumbnail:p1", "mode": "write"}
        self.assertTrue(all(lock in row["lock_requirements"] for row in self.thumbnails()))


if __name__ == "__main__":
    unittest.main()
