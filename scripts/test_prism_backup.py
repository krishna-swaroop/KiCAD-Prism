"""Tests for the backup tool's pure logic.

Everything Docker-facing is left to the runbook's restore rehearsal; what is
covered here is the part that decides *what* goes into an archive and whether
one is safe to restore, which is where a silent mistake costs data.
"""

from __future__ import annotations

import argparse
import contextlib
import gzip
import io
import json
import os
import shutil
import subprocess
import sys
import tarfile
import tempfile
import time
import unittest
import unittest.mock
from pathlib import Path
from unittest.mock import patch

import prism_backup

CADDY_VOLUME = gzip.compress(b"caddy-volume", mtime=0)


def member_names(archive_path: Path) -> set[str]:
    with tarfile.open(archive_path, "r:gz") as archive:
        return {
            name[2:] if name.startswith("./") else name
            for name in archive.getnames()
        }


class RegenerableContentTests(unittest.TestCase):
    def test_authoritative_component_store_is_kept(self) -> None:
        """The catalog's rows are useless without these files."""
        for path in (
            ".kicad-prism/components/symbols/Prism_R.kicad_sym",
            ".kicad-prism/components/footprints/R_0402.kicad_mod",
            ".kicad-prism/components/3dmodels/R_0402.step",
            ".kicad-prism/components/revisions/rev-1.json",
            ".kicad-prism/artifacts/objects/sha256/ab/cd/abcd",
            ".kicad-prism/comment-attachments/ab/abcd.png",
            ".kicad-prism/derived/thumbnails/board/custom.webp",
            ".kicad-prism/git/prj_1.git/HEAD",
            ".kicad-prism/sim/models/prj_1/abcd",
            ".kicad-prism/sim/runs/run-1/result.json",
            ".kicad-prism/validation/klc/run-3.json",
            "JTYU-OBC/JTYU-OBC.kicad_pcb",
        ):
            self.assertFalse(prism_backup.is_regenerable(path), path)

    def test_derived_output_is_dropped(self) -> None:
        for path in (
            ".kicad-prism/bundles/project/scene.glb",
            ".kicad-prism/refill-cache/abcd.kicad_pcb",
            ".kicad-prism/semantic-cache/project/scene.glb",
            ".kicad-prism/design-compare/revision-cache/prj_1/abcd/index.json",
            ".kicad-prism/sim/meshes/prj_1/abcd.dcmesh",
            ".kicad-prism/exports/kicad-dbl/library.sqlite",
        ):
            self.assertTrue(prism_backup.is_regenerable(path), path)

    def test_a_prefix_match_is_not_a_path_match(self) -> None:
        """`components` must not be dropped because `cache` starts a rule."""
        self.assertFalse(prism_backup.is_regenerable(".kicad-prism/bundles-authoritative/x"))
        self.assertFalse(prism_backup.is_regenerable(".kicad-prism/cached-work/x"))

    def test_leading_dot_slash_from_tarfile_is_handled(self) -> None:
        # tarfile hands the filter names like "./.kicad-prism/bundles/x".
        self.assertTrue(prism_backup.is_regenerable("./.kicad-prism/bundles/x"))


class ArchiveShapeTests(unittest.TestCase):
    def test_archiving_prunes_only_the_regenerable_tree(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "projects"
            for relative in (
                ".kicad-prism/components/symbols/a.kicad_sym",
                ".kicad-prism/artifacts/objects/sha256/ab/cd/abcd",
                ".kicad-prism/bundles/project/scene.glb",
                "Board/Board.kicad_pcb",
            ):
                path = root / relative
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text("x", encoding="utf-8")

            target = Path(tmp) / "projects.tar.gz"
            copy = prism_backup.ProjectCopy(root, Path(tmp) / "spool")
            copy.update(final=True)
            copy.write(target, Path(tmp) / "list")
            copy.close()

            names = member_names(target)
            self.assertIn(".kicad-prism/components/symbols/a.kicad_sym", names)
            self.assertIn("Board/Board.kicad_pcb", names)
            self.assertIn(".kicad-prism/artifacts/objects/sha256/ab/cd/abcd", names)
            self.assertFalse([name for name in names if name.startswith(".kicad-prism/bundles")])

    def test_ssh_payload_keeps_everything(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "ssh"
            root.mkdir()
            (root / "id_ed25519").write_text("key", encoding="utf-8")
            target = Path(tmp) / "ssh.tar.gz"

            prism_backup.archive_directory(root, target)

            self.assertIn("id_ed25519", member_names(target))


class ManifestTests(unittest.TestCase):
    def _manifest(self, **versions: str) -> dict:
        return prism_backup.build_manifest(
            created_at="20260727T101500Z",
            root=Path("/srv/prism"),
            env={
                "POSTGRES_USER": "kicad_prism",
                "POSTGRES_DB": "kicad_prism",
                "PRISM_BACKEND_IMAGE": "ghcr.io/x/backend@sha256:abc",
                "SESSION_SECRET": "must-not-appear",
            },
            versions=versions or {"workspace_schema": "7", "catalog_schema": "2"},
            entries={"postgres.dump": "0" * 64},
            hot=False,
        )

    def test_manifest_records_images_but_not_secrets(self) -> None:
        manifest = self._manifest()
        serialised = json.dumps(manifest)
        self.assertIn("PRISM_BACKEND_IMAGE", manifest["images"])
        self.assertNotIn("must-not-appear", serialised)
        self.assertNotIn("SESSION_SECRET", serialised)

    def test_restore_into_an_older_build_is_refused(self) -> None:
        """The archive's schema is ahead of the code being restored into."""
        manifest = self._manifest(workspace_schema="9", catalog_schema="2")

        problems = prism_backup.compare_versions(
            manifest, {"workspace_schema": "7", "catalog_schema": "2"}
        )

        self.assertEqual(len(problems), 1)
        self.assertIn("downgrade", problems[0])

    def test_restore_into_a_newer_build_is_allowed(self) -> None:
        """Forward is the normal case: startup migrations carry it the rest."""
        manifest = self._manifest(workspace_schema="5", catalog_schema="1")

        self.assertEqual(
            prism_backup.compare_versions(
                manifest, {"workspace_schema": "7", "catalog_schema": "2"}
            ),
            [],
        )

    def test_a_foreign_archive_is_rejected(self) -> None:
        manifest = dict(self._manifest(), schema="something.else")
        problems = prism_backup.compare_versions(manifest, {})
        self.assertTrue(any("schema" in problem for problem in problems))

    def test_an_unreadable_version_is_reported_rather_than_raised(self) -> None:
        """This gate decides whether to touch the deployment; it must not throw."""
        manifest = dict(self._manifest(), versions={"workspace_schema": "2026.7", "catalog_schema": "2"})

        problems = prism_backup.compare_versions(
            manifest, {"workspace_schema": "7", "catalog_schema": "2"}
        )

        self.assertEqual(len(problems), 1)
        self.assertIn("not a", problems[0])

    def test_missing_version_information_does_not_block_a_restore(self) -> None:
        """An archive from a build that could not read its ledgers still restores."""
        manifest = self._manifest()
        manifest["versions"] = {}
        self.assertEqual(prism_backup.compare_versions(manifest, {}), [])


class ChecksumGateTests(unittest.TestCase):
    """Restore runs this before it removes anything it cannot put back."""

    def _staging(self, tmp: str, payload: bytes) -> tuple[Path, dict]:
        staging = Path(tmp)
        (staging / "postgres.dump").write_bytes(payload)
        manifest = {"checksums": {"postgres.dump": prism_backup.sha256_file(staging / "postgres.dump")}}
        return staging, manifest

    def test_an_intact_payload_reports_nothing(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            staging, manifest = self._staging(tmp, b"dump-contents")
            self.assertEqual(prism_backup.checksum_problems(manifest, staging), [])

    def test_a_truncated_payload_is_caught(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            staging, manifest = self._staging(tmp, b"dump-contents")
            (staging / "postgres.dump").write_bytes(b"dump-cont")

            problems = prism_backup.checksum_problems(manifest, staging)

            self.assertEqual([name for name, _ in problems], ["postgres.dump"])

    def test_a_missing_payload_is_caught(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            staging, manifest = self._staging(tmp, b"dump-contents")
            (staging / "postgres.dump").unlink()

            problems = prism_backup.checksum_problems(manifest, staging)

            self.assertEqual(problems, [("postgres.dump", "missing from the archive")])


class DeploymentDiscoveryTests(unittest.TestCase):
    def test_release_bundle_layout(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "compose.yml").write_text("services: {}", encoding="utf-8")
            (root / ".env").write_text("POSTGRES_DB=kicad_prism\n", encoding="utf-8")

            self.assertEqual(prism_backup.compose_files(root), ["compose.yml"])
            self.assertEqual(prism_backup.env_file_for(root), ".env")

    def test_source_layout_picks_up_generated_overlays(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "docker-compose.yml").write_text("services: {}", encoding="utf-8")
            (root / "docker-compose.proxy.yml").write_text("services: {}", encoding="utf-8")
            (root / "generated").mkdir()
            (root / "generated/docker-compose.generated.yml").write_text("services: {}", encoding="utf-8")
            (root / "generated/.env").write_text("POSTGRES_DB=kicad_prism\n", encoding="utf-8")

            self.assertEqual(
                prism_backup.compose_files(root),
                ["docker-compose.yml", "docker-compose.proxy.yml", "generated/docker-compose.generated.yml"],
            )
            # The installer's environment wins over a stale root .env.
            self.assertEqual(prism_backup.env_file_for(root), "generated/.env")

    def test_a_directory_that_is_not_a_deployment_is_named_as_such(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            with self.assertRaises(prism_backup.BackupError):
                prism_backup.compose_files(Path(tmp))

    def test_env_parsing_keeps_values_literal(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / ".env"
            path.write_text(
                "# comment\n\nPOSTGRES_DB=kicad_prism\nSESSION_SECRET=a=b=c\nBLANK=\n",
                encoding="utf-8",
            )
            values = prism_backup.read_env(path)
            self.assertEqual(values["POSTGRES_DB"], "kicad_prism")
            self.assertEqual(values["SESSION_SECRET"], "a=b=c")
            self.assertEqual(values["BLANK"], "")
            self.assertNotIn("# comment", values)


def compose_config_json(root: Path, *, projects: str = "data/projects", ssh: str = "data/ssh", extra=None) -> bytes:
    """What `docker compose config --format json` reports for the backend's mounts."""
    volumes = [
        {"type": "bind", "source": str(root / projects), "target": "/app/projects", "bind": {}},
        {"type": "bind", "source": str(root / ssh), "target": "/root/.ssh", "bind": {}},
    ]
    if extra is not None:
        volumes = extra
    return json.dumps({"services": {"backend": {"volumes": volumes}, "postgres": {}}}).encode("utf-8")


class PayloadResolutionTests(unittest.TestCase):
    """Backup archives what the running services actually mount."""

    def _resolve(self, root: Path, stdout: bytes, returncode: int = 0):
        def fake_run(command, cwd, *, capture=False):
            return subprocess.CompletedProcess(command, returncode, stdout=stdout, stderr=b"boom")

        with patch.object(prism_backup, "run", fake_run):
            return prism_backup.resolve_payloads(["docker", "compose"], root)

    def test_default_layout_resolves_to_the_default_directories(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.assertEqual(
                self._resolve(root, compose_config_json(root)),
                [("projects", "data/projects"), ("ssh", "data/ssh")],
            )

    def test_an_overlay_that_moves_storage_is_honoured(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.assertEqual(
                self._resolve(root, compose_config_json(root, projects="storage/projects", ssh="secrets/ssh")),
                [("projects", "storage/projects"), ("ssh", "secrets/ssh")],
            )

    def test_a_named_volume_is_refused(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            volumes = [
                {"type": "volume", "source": "prism-projects", "target": "/app/projects"},
                {"type": "bind", "source": str(root / "data/ssh"), "target": "/root/.ssh"},
            ]
            with self.assertRaisesRegex(prism_backup.BackupError, "volume mount"):
                self._resolve(root, compose_config_json(root, extra=volumes))

    def test_nested_mounts_are_refused_in_either_order(self) -> None:
        # Restore swaps projects first; SSH staged under it would be deleted.
        for projects, ssh in (("data/projects", "data/projects/ssh"), ("data/keys/projects", "data/keys")):
            with self.subTest(projects=projects, ssh=ssh), tempfile.TemporaryDirectory() as tmp:
                root = Path(tmp)
                with self.assertRaisesRegex(prism_backup.BackupError, "overlap"):
                    self._resolve(root, compose_config_json(root, projects=projects, ssh=ssh))

    def test_identical_mounts_are_refused(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            with self.assertRaisesRegex(prism_backup.BackupError, "overlap"):
                self._resolve(root, compose_config_json(root, projects="data/shared", ssh="data/shared"))

    def test_the_deployment_root_is_refused(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            with self.assertRaisesRegex(prism_backup.BackupError, "deployment directory itself"):
                self._resolve(root, compose_config_json(root, projects=".", ssh="data/ssh"))

    def test_disjoint_relocated_mounts_with_a_shared_prefix_are_accepted(self) -> None:
        # "data/projects" vs "data/projects-ssh" share a string prefix, not a directory.
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.assertEqual(
                self._resolve(root, compose_config_json(root, projects="data/projects", ssh="data/projects-ssh")),
                [("projects", "data/projects"), ("ssh", "data/projects-ssh")],
            )

    def test_a_mount_outside_the_deployment_is_refused(self) -> None:
        with tempfile.TemporaryDirectory() as tmp, tempfile.TemporaryDirectory() as elsewhere:
            root = Path(tmp)
            volumes = [
                {"type": "bind", "source": str(Path(elsewhere) / "projects"), "target": "/app/projects"},
                {"type": "bind", "source": str(root / "data/ssh"), "target": "/root/.ssh"},
            ]
            with self.assertRaisesRegex(prism_backup.BackupError, "outside"):
                self._resolve(root, compose_config_json(root, extra=volumes))

    def test_a_missing_mount_is_refused(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            volumes = [{"type": "bind", "source": str(root / "data/projects"), "target": "/app/projects"}]
            with self.assertRaisesRegex(prism_backup.BackupError, "mounts nothing at /root/.ssh"):
                self._resolve(root, compose_config_json(root, extra=volumes))

    def test_an_unreadable_configuration_is_an_error_not_a_default(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            with self.assertRaisesRegex(prism_backup.BackupError, "Could not read the Compose configuration"):
                self._resolve(Path(tmp), b"", returncode=1)

    def test_manifest_records_where_each_payload_came_from(self) -> None:
        manifest = prism_backup.build_manifest(
            created_at="now", root=Path("/deploy"), env={}, versions={}, entries={}, hot=False,
            payloads=[("projects", "storage/projects"), ("ssh", "data/ssh")],
        )
        self.assertEqual(
            manifest["payloads"],
            {
                "projects": {"source": "storage/projects", "target": "/app/projects"},
                "ssh": {"source": "data/ssh", "target": "/root/.ssh"},
            },
        )


class RestoreStageTests(unittest.TestCase):
    """Restore drives Docker through `run` and `subprocess.run`; both are faked here.

    The fake records every Compose command so a test can assert which stages
    ran, and returns the exit code configured for a command's verb.
    """

    def _deployment(self, tmp: str) -> tuple[Path, Path]:
        root = Path(tmp) / "deploy"
        root.mkdir()
        (root / "compose.yml").write_text("services: {}", encoding="utf-8")
        (root / ".env").write_text("POSTGRES_DB=kicad_prism\nPOSTGRES_USER=kicad_prism\n", encoding="utf-8")
        (root / "data/projects").mkdir(parents=True)
        (root / "data/projects/live.txt").write_text("live", encoding="utf-8")
        (root / "data/ssh").mkdir()
        (root / "data/ssh/id_ed25519").write_text("live-key", encoding="utf-8")

        staging = Path(tmp) / "staging"
        staging.mkdir()
        (staging / "postgres.dump").write_bytes(b"dump")
        for name in ("projects", "ssh"):
            source = Path(tmp) / f"src-{name}"
            source.mkdir()
            (source / "restored.txt").write_text("restored", encoding="utf-8")
            prism_backup.archive_directory(source, staging / f"{name}.tar.gz")
        (staging / "env").write_text("POSTGRES_DB=kicad_prism\n", encoding="utf-8")
        checksums = {path.name: prism_backup.sha256_file(path) for path in staging.iterdir()}
        manifest = {"schema": prism_backup.MANIFEST_SCHEMA, "created_at": "now", "checksums": checksums}
        (staging / prism_backup.MANIFEST_NAME).write_text(json.dumps(manifest), encoding="utf-8")
        archive = Path(tmp) / "backup.tar.gz"
        with tarfile.open(archive, "w:gz") as handle:
            for path in sorted(staging.iterdir()):
                handle.add(path, arcname=path.name)
        return root, archive

    def _restore(self, root: Path, archive: Path, *, failing: set[str]) -> tuple[int, list[list[str]], list[list[str]], str]:
        compose_calls: list[list[str]] = []
        pg_calls: list[list[str]] = []

        def fake_run(command, cwd, *, capture=False):
            verb = command[command.index("-f") + 2] if "-f" in command else command[-1]
            compose_calls.append(command)
            if verb == "config" and "--format" in command:
                return subprocess.CompletedProcess(command, 0, stdout=compose_config_json(root), stderr=b"")
            if verb == "config":
                return subprocess.CompletedProcess(command, 0, stdout=b"backend\nfrontend\npostgres\n", stderr=b"")
            if verb == "exec":
                return subprocess.CompletedProcess(command, 1, stdout=b"", stderr=b"")
            if verb == "up" and command[-1] == "postgres":
                return subprocess.CompletedProcess(command, 1 if "up_postgres" in failing else 0)
            return subprocess.CompletedProcess(command, 1 if verb in failing else 0)

        def fake_subprocess_run(command, **kwargs):
            pg_calls.append(command)
            return subprocess.CompletedProcess(command, 1 if "pg_restore" in failing else 0)

        args = argparse.Namespace(root=root, archive=archive, env_file=None, compose_file=None, yes=True)
        output = io.StringIO()
        with patch.object(prism_backup, "run", fake_run), patch.object(
            prism_backup.subprocess, "run", fake_subprocess_run
        ), contextlib.redirect_stdout(output), contextlib.redirect_stderr(output):
            code = prism_backup.restore(args)
        return code, compose_calls, pg_calls, output.getvalue()

    def _damaging(self, times: int, name: str = "Board.kicad_pcb"):
        """Flip one bit of ``name`` after each of the first ``times`` extractions."""
        real, left = prism_backup.extract_all, [times]

        def extract(handle, target, members=None):
            real(handle, target, members)
            for path in Path(target).rglob(name):
                if left[0]:
                    left[0] -= 1
                    content = bytearray(path.read_bytes())
                    content[0] ^= 1
                    path.write_bytes(bytes(content))

        return patch.object(prism_backup, "extract_all", extract)

    def test_a_file_damaged_while_it_is_unpacked_is_written_again(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            source, unpacked = Path(tmp) / "source", Path(tmp) / "unpacked"
            for name in ("Board.kicad_pcb", "other", "empty"):
                source.mkdir(exist_ok=True)
                (source / name).write_text("" if name == "empty" else name, encoding="utf-8")
            prism_backup.archive_directory(source, Path(tmp) / "payload")
            with self._damaging(2), contextlib.redirect_stdout(io.StringIO()) as out:
                prism_backup.unpack_checked(Path(tmp) / "payload", unpacked)
            self.assertEqual({p.name: p.read_text() for p in unpacked.iterdir()},
                             {"Board.kicad_pcb": "Board.kicad_pcb", "other": "other", "empty": ""})
            self.assertIn("Board.kicad_pcb is not what the archive holds", out.getvalue())
            self.assertNotIn("other is not", out.getvalue())

    def _payload(self, tmp: str, files: list[tuple[str, str]], links: dict[str, str] | None = None) -> Path:
        payload = Path(tmp) / "payload"
        with tarfile.open(payload, "w:gz") as archive:
            for name, text in files:
                info = tarfile.TarInfo(name)
                info.size = len(text)
                archive.addfile(info, io.BytesIO(text.encode()))
            for name, target in (links or {}).items():
                info = tarfile.TarInfo(name)
                info.type, info.linkname = tarfile.LNKTYPE, target
                archive.addfile(info)
        return payload

    def test_a_damaged_file_with_hard_links_is_repaired_under_every_name(self) -> None:
        """Archives by v5.4.0-alpha and older hold them."""
        with tempfile.TemporaryDirectory() as tmp:
            payload = self._payload(tmp, [("./a", "hello"), ("./z", "z")], {"./b": "./a"})
            with self._damaging(1, "a"), contextlib.redirect_stdout(io.StringIO()):
                prism_backup.unpack_checked(payload, Path(tmp) / "out")
            self.assertEqual({p.name: p.read_text() for p in (Path(tmp) / "out").iterdir()},
                             {"a": "hello", "b": "hello", "z": "z"})

    def test_names_that_differ_only_in_case_do_not_stop_a_restore(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            payload = self._payload(tmp, [("./README", "one"), ("./other", "x"), ("./readme", "three")])
            with contextlib.redirect_stdout(io.StringIO()) as out:
                prism_backup.unpack_checked(payload, Path(tmp) / "out")
            found = {p.name: p.read_text() for p in (Path(tmp) / "out").iterdir()}
            if len(found) == 2:  # a disk that ignores case
                self.assertIn("are one file on this disk", out.getvalue())
                self.assertIn("three", found.values())
            else:
                self.assertEqual(found, {"README": "one", "readme": "three", "other": "x"})
                # Damage is damage there.
                (Path(tmp) / "out/README").write_text("bad", encoding="utf-8")
                self.assertEqual(prism_backup.damaged_files(payload, Path(tmp) / "out"), ["./README"])

    def test_a_file_held_twice_is_compared_with_the_last_one(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            payload = self._payload(tmp, [("a", "old"), ("b", "b"), ("a", "new")])
            with self._damaging(1, "a"), contextlib.redirect_stdout(io.StringIO()):
                prism_backup.unpack_checked(payload, Path(tmp) / "out")
            self.assertEqual((Path(tmp) / "out/a").read_text(), "new")

    def test_names_that_are_not_utf8_can_be_shown(self) -> None:
        prism_backup._shown(b"caf\xe9".decode("utf-8", "surrogateescape")).encode("utf-8")

    def test_read_only_files_do_not_stop_a_swap_or_a_second_attempt(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            live, incoming = Path(tmp) / "live", Path(tmp) / ".live.incoming"
            for folder in (live, prism_backup.previous_directory(live), incoming):
                folder.mkdir()
                (folder / "object").write_text(folder.name, encoding="utf-8")
                (folder / "object").chmod(0o444)
            prism_backup.swap_directory(incoming, live)
            self.assertEqual((live / "object").read_text(), ".live.incoming")
            self.assertEqual([p.name for p in Path(tmp).iterdir()], ["live"])
            (live / "object").chmod(0o666)  # so that Windows can remove the test's folder

    def test_truncated_longer_and_missing_files_are_all_noticed(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            source = Path(tmp) / "source"
            source.mkdir()
            for name in ("short", "long", "missing", "fine"):
                (source / name).write_text("content", encoding="utf-8")
            prism_backup.archive_directory(source, Path(tmp) / "payload")
            (source / "short").write_text("conten", encoding="utf-8")
            (source / "long").write_text("content!", encoding="utf-8")
            (source / "missing").unlink()
            self.assertEqual(prism_backup.damaged_files(Path(tmp) / "payload", source), ["./long", "./missing", "./short"])

    def test_a_restore_that_cannot_write_a_file_right_replaces_nothing(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root, archive = self._deployment(tmp)
            live = {p: p.read_bytes() for p in (root / "data").rglob("*") if p.is_file()}
            name = next(iter(tarfile.open(fileobj=io.BytesIO(
                tarfile.open(archive).extractfile("projects.tar.gz").read())).getnames()[-1:])).rpartition("/")[2]
            with self._damaging(99, name), self.assertRaisesRegex(prism_backup.BackupError, "nothing was replaced"):
                self._restore(root, archive, failing=set())
            self.assertEqual({p: p.read_bytes() for p in live}, live)

    def test_a_project_name_of_another_installation_is_refused_before_anything_runs(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root, archive = self._deployment(tmp)
            live = Path(tmp) / "live"
            live.mkdir()

            def started_from(folder: Path) -> list[dict]:
                return [{"Config": {"Labels": {"com.docker.compose.project.working_dir": str(folder)}}}]

            with patch.object(prism_backup, "inspect_containers", return_value=started_from(live)), \
                    self.assertRaisesRegex(prism_backup.BackupError, "replace its database"):
                self._restore(root, archive, failing=set())
            for folder in (root, Path(tmp) / "no-longer-there"):
                self.assertEqual(prism_backup.other_installation(started_from(folder), root), "")
            self.assertEqual(prism_backup.other_installation([{}, {"Config": None}], root), "")
            with patch.object(Path, "is_dir", side_effect=PermissionError(13, "denied")):
                self.assertEqual(prism_backup.other_installation(started_from(live), root), str(live))

    def test_moved_skips_the_lookup_and_a_compose_file_in_a_subfolder_is_this_installation(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root, archive = self._deployment(tmp)
            (root / "deploy").mkdir()
            (root / "deploy/compose.yml").write_text("services: {}", encoding="utf-8")
            labelled = [{"Config": {"Labels": {"com.docker.compose.project.working_dir": str(root / "deploy")}}}]
            base = {"root": root, "archive": archive, "env_file": None, "yes": False, "with_config": False}
            for extra in ({"compose_file": None, "moved": True}, {"compose_file": ["deploy/compose.yml"]}):
                with self.subTest(extra=extra), \
                        patch.object(prism_backup, "inspect_containers", return_value=labelled), \
                        patch.object(prism_backup, "compose_config", return_value=json.loads(full_config_json(root))), \
                        patch.object(prism_backup, "run", return_value=subprocess.CompletedProcess([], 1, b"", b"")), \
                        contextlib.redirect_stdout(io.StringIO()) as out:
                    # It gets past the guard, to the PostgreSQL that does not start here.
                    self.assertEqual(prism_backup.restore(argparse.Namespace(**base, **extra)), 1)
                    self.assertIn("Could not start PostgreSQL", out.getvalue())

    def test_a_database_without_containers_is_pointed_out(self) -> None:
        config = {"services": {"postgres": {"volumes": [
            {"type": "volume", "source": "data", "target": "/var/lib/postgresql/data"}]}},
            "volumes": {"data": {"name": "kicad-prism_data"}}}
        for code, expected in ((0, "kicad-prism_data"), (1, "")):
            with patch.object(prism_backup, "run", return_value=subprocess.CompletedProcess([], code)):
                self.assertEqual(prism_backup.database_volume(config, Path(".")), expected)
        with tempfile.TemporaryDirectory() as tmp:
            root, archive = self._deployment(tmp)
            with patch.object(prism_backup, "database_volume", return_value="kicad-prism_data"):
                self.assertIn("in the volume kicad-prism_data", self._restore(root, archive, failing=set())[3])

    def test_a_failed_stop_does_nothing_destructive(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root, archive = self._deployment(tmp)
            code, compose_calls, pg_calls, output = self._restore(root, archive, failing={"stop"})

            self.assertEqual(code, 1)
            self.assertEqual(pg_calls, [], "pg_restore must not run after a failed stop")
            self.assertEqual((root / "data/projects/live.txt").read_text(encoding="utf-8"), "live")
            self.assertEqual((root / "data/ssh/id_ed25519").read_text(encoding="utf-8"), "live-key")
            self.assertFalse((root / "data/.projects.incoming").exists())
            self.assertNotIn("Restore complete", output)
            self.assertIn("Nothing was changed", output)
            self.assertFalse(
                any(call[-3:] == ["up", "-d", "--wait"] for call in compose_calls),
                "no full startup after an aborted restore",
            )

    def test_a_failed_startup_is_a_failure_after_the_data_was_replaced(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root, archive = self._deployment(tmp)
            code, compose_calls, pg_calls, output = self._restore(root, archive, failing={"up"})

            self.assertEqual(code, 1)
            self.assertEqual(len(pg_calls), 1)
            self.assertEqual((root / "data/projects/restored.txt").read_text(encoding="utf-8"), "restored")
            self.assertFalse((root / "data/projects/live.txt").exists())
            self.assertNotIn("Restore complete", output)
            self.assertIn("did not start healthy", output)

    def test_database_restore_is_one_transaction_and_a_failure_leaves_files_alone(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root, archive = self._deployment(tmp)
            code, _, pg_calls, output = self._restore(root, archive, failing={"pg_restore"})

            self.assertEqual(code, 1)
            self.assertIn("--single-transaction", prism_backup.RESTORE_SCRIPT)
            self.assertIn("ON_ERROR_STOP=1", prism_backup.RESTORE_SCRIPT)
            self.assertIn(prism_backup.RESTORE_SCRIPT, pg_calls[0])
            self.assertIn(prism_backup.DROP_SCHEMAS_QUERY, pg_calls[0])
            self.assertEqual((root / "data/projects/live.txt").read_text(encoding="utf-8"), "live")
            self.assertFalse((root / "data/.projects.incoming").exists())
            self.assertIn("rolled back", output)
            self.assertNotIn("Restore complete", output)

    def test_a_failed_file_swap_reports_the_half_applied_state(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root, archive = self._deployment(tmp)
            real_replace = Path.replace

            def failing_replace(self_path, target):
                if self_path.name == ".ssh.incoming":
                    raise OSError("device busy")
                return real_replace(self_path, target)

            with patch.object(Path, "replace", failing_replace):
                code, _, pg_calls, output = self._restore(root, archive, failing=set())

            self.assertEqual(code, 1)
            self.assertEqual(len(pg_calls), 1)
            self.assertEqual((root / "data/projects/restored.txt").read_text(encoding="utf-8"), "restored")
            self.assertEqual((root / "data/ssh/id_ed25519").read_text(encoding="utf-8"), "live-key")
            self.assertTrue((root / "data/.ssh.incoming/restored.txt").is_file(), "staged copy retained")
            self.assertIn("data/ssh not replaced", output)
            self.assertNotIn("Restore complete", output)

    RELEASED = prism_backup.ARTIFACT_STORE + "/objects/sha256/ab/cd/abcd"

    def _released(self, root: Path) -> Path:
        path = root / "data/projects" / self.RELEASED
        path.parent.mkdir(parents=True)
        path.write_text("released", encoding="utf-8")
        return path

    def test_an_older_archive_keeps_the_live_stores_it_lacks(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root, archive = self._deployment(tmp)
            released = self._released(root)
            report = root / "data/projects/.kicad-prism/validation/klc/run-3/report.html"
            report.parent.mkdir(parents=True)
            report.write_text("report", encoding="utf-8")
            code, _, _, _ = self._restore(root, archive, failing=set())

            self.assertEqual(code, 0)
            self.assertEqual(released.read_text(encoding="utf-8"), "released")
            self.assertEqual(report.read_text(encoding="utf-8"), "report")
            self.assertFalse((root / "data/projects/live.txt").exists())
            self.assertFalse((root / "data/.projects.previous").exists())
            self.assertFalse((root / "data/.projects.kept").exists())

    def test_released_files_survive_an_interrupted_swap_and_a_retry(self) -> None:
        """Cut short between its two renames, a swap leaves the live tree only in
        ``.previous``, and starting Prism then creates an empty store in its place."""
        for restarted in (False, True):
            with self.subTest(restarted=restarted), tempfile.TemporaryDirectory() as tmp:
                root, archive = self._deployment(tmp)
                released = self._released(root)
                (root / "data/projects").rename(root / "data/.projects.previous")
                if restarted:
                    (root / "data/projects" / prism_backup.ARTIFACT_STORE / "objects/sha256").mkdir(parents=True)
                code, _, _, _ = self._restore(root, archive, failing=set())

                self.assertEqual(code, 0)
                self.assertEqual(released.read_text(encoding="utf-8"), "released")

    def test_released_files_survive_any_number_of_failed_swaps(self) -> None:
        """Each failure also fails to put the live tree back, and the retry discards
        ``.incoming`` and ``.previous``. Checked with and without hard links."""
        real_replace = Path.replace

        def failing_replace(self_path, target):
            if Path(target).name == "projects":
                raise OSError("in use")
            return real_replace(self_path, target)

        for links in (True, False):
            with self.subTest(links=links), tempfile.TemporaryDirectory() as tmp:
                root, archive = self._deployment(tmp)
                released = self._released(root)
                no_links = contextlib.nullcontext() if links else patch.object(
                    prism_backup.os, "link", side_effect=OSError("not supported"))
                with no_links:
                    for _ in range(3):
                        with patch.object(Path, "replace", failing_replace):
                            code, _, _, _ = self._restore(root, archive, failing=set())
                        self.assertEqual(code, 1)
                    code, _, _, _ = self._restore(root, archive, failing=set())

                self.assertEqual(code, 0)
                self.assertEqual(released.read_text(encoding="utf-8"), "released")
                self.assertEqual(sorted(p.name for p in (root / "data").iterdir()), ["projects", "ssh"])

    def test_a_repaired_live_file_wins_over_an_earlier_attempts_copy(self) -> None:
        """The object store replaces an object whose bytes went bad."""
        for links in (True, False):
            with self.subTest(links=links), tempfile.TemporaryDirectory() as tmp:
                root, archive = self._deployment(tmp)
                released = self._released(root)
                released.write_text("corrupt", encoding="utf-8")
                no_links = contextlib.nullcontext() if links else patch.object(
                    prism_backup.os, "link", side_effect=OSError("not supported"))
                with no_links:
                    self._restore(root, archive, failing={"pg_restore"})
                    repaired = released.with_name("repaired")
                    repaired.write_text("released", encoding="utf-8")
                    repaired.replace(released)
                    leftover = root / "data/.projects.kept" / prism_backup.ARTIFACT_STORE / ("x" + prism_backup.PARTIAL_SUFFIX)
                    leftover.write_text("half", encoding="utf-8")
                    code, _, _, _ = self._restore(root, archive, failing=set())

                self.assertEqual(code, 0)
                self.assertEqual(released.read_text(encoding="utf-8"), "released")
                self.assertEqual(list(root.rglob("*" + prism_backup.PARTIAL_SUFFIX)), [])

    def test_a_copy_cut_short_is_made_again(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            source, target = Path(tmp) / "source", Path(tmp) / "target"
            source.write_text("whole", encoding="utf-8")

            def cut_short(_source, partial):
                Path(partial).write_text("wh", encoding="utf-8")
                raise OSError("disk full")

            with patch.object(prism_backup.os, "link", side_effect=OSError("not supported")):
                with patch.object(prism_backup.shutil, "copy2", cut_short), self.assertRaises(OSError):
                    prism_backup._put(str(source), str(target))
                self.assertEqual([path.name for path in Path(tmp).iterdir()], ["source"])
                prism_backup._put(str(source), str(target))
            self.assertEqual(target.read_text(encoding="utf-8"), "whole")

    def test_released_files_survive_a_failed_database_restore(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root, archive = self._deployment(tmp)
            released = self._released(root)
            code, _, _, _ = self._restore(root, archive, failing={"pg_restore"})

            self.assertEqual(code, 1)
            self.assertEqual(released.read_text(encoding="utf-8"), "released")

    def test_artifacts_are_copied_where_hard_links_are_not_supported(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root, archive = self._deployment(tmp)
            released = self._released(root)
            with patch.object(prism_backup.os, "link", side_effect=OSError("not supported")):
                code, _, _, _ = self._restore(root, archive, failing=set())

            self.assertEqual(code, 0)
            self.assertEqual(released.read_text(encoding="utf-8"), "released")

    def test_archived_artifacts_win_over_the_live_ones(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            destination, incoming = Path(tmp) / "projects", Path(tmp) / ".projects.incoming"
            for root, content in ((destination, "live"), (incoming, "archived")):
                path = root / self.RELEASED
                path.parent.mkdir(parents=True)
                path.write_text(content, encoding="utf-8")
            prism_backup.keep_live_stores(incoming, destination)
            self.assertEqual((incoming / self.RELEASED).read_text(encoding="utf-8"), "archived")

    def test_a_clean_run_reports_completion(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root, archive = self._deployment(tmp)
            code, _, pg_calls, output = self._restore(root, archive, failing=set())

            self.assertEqual(code, 0)
            self.assertEqual(len(pg_calls), 1)
            self.assertIn("Restore complete", output)
            self.assertEqual((root / "data/ssh/restored.txt").read_text(encoding="utf-8"), "restored")

    def test_restore_waits_for_postgres_health_before_reading_schema_versions(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root, archive = self._deployment(tmp)
            code, compose_calls, _, _ = self._restore(root, archive, failing=set())

            self.assertEqual(code, 0)
            up_pg_idx = next(
                i for i, call in enumerate(compose_calls) if call[-4:] == ["up", "-d", "--wait", "postgres"]
            )
            exec_idx = next(
                i for i, call in enumerate(compose_calls) if compose_verb(call) == "exec"
            )
            self.assertLess(up_pg_idx, exec_idx)

    def test_a_failed_postgres_prestart_aborts_before_stopping_or_touching_data(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root, archive = self._deployment(tmp)
            code, compose_calls, pg_calls, output = self._restore(root, archive, failing={"up_postgres"})

            self.assertEqual(code, 1)
            self.assertEqual(pg_calls, [], "pg_restore must not run when postgres fails to start")
            verbs = [compose_verb(call) for call in compose_calls]
            self.assertNotIn("exec", verbs, "schema_versions must not run after failed postgres pre-start")
            self.assertNotIn("stop", verbs, "application services must not be stopped after failed postgres pre-start")
            self.assertEqual((root / "data/projects/live.txt").read_text(encoding="utf-8"), "live")
            self.assertEqual((root / "data/ssh/id_ed25519").read_text(encoding="utf-8"), "live-key")
            self.assertFalse((root / "data/.projects.incoming").exists())
            self.assertIn("Nothing was changed", output)
            self.assertNotIn("Restore complete", output)



def compose_verb(command: list[str]) -> str:
    if command[:2] == ["docker", "inspect"]:
        return "inspect"
    last = max(index for index, part in enumerate(command) if part == "-f")
    return command[last + 2]


def full_config_json(root: Path, *, secrets: bool = True, caddy: bool = True) -> bytes:
    volumes = [
        {"type": "bind", "source": str(root / "data/projects"), "target": "/app/projects"},
        {"type": "bind", "source": str(root / "data/ssh"), "target": "/root/.ssh"},
    ]
    if secrets:
        volumes.append({"type": "bind", "source": str(root / "data/secrets"), "target": "/run/secrets/prism"})
    services: dict = {"backend": {"volumes": volumes}, "postgres": {}}
    if caddy:
        services["caddy"] = {
            "volumes": [
                {"type": "bind", "source": str(root / "generated/Caddyfile"), "target": "/etc/caddy/Caddyfile"},
                {"type": "volume", "source": "caddy_data", "target": "/data"},
            ]
        }
    return json.dumps({"services": services}).encode("utf-8")


INSPECTED = [
    {
        "Name": "/kicad-prism-backend",
        "Image": "sha256:backendid",
        "Config": {
            "Image": "kicad-prism-backend",
            "Env": [
                "PRISM_RELEASE=v5.0.0-alpha",
                "PRISM_REVISION=0123456789abcdef",
                "SESSION_SECRET=must-not-appear",
            ],
            "Labels": {"com.docker.compose.service": "backend"},
        },
    },
    {
        "Name": "/kicad-prism-frontend",
        "Image": "sha256:frontendid",
        "Config": {
            "Image": "kicad-prism-frontend",
            "Env": ["POSTGRES_PASSWORD=also-secret"],
            "Labels": {
                "com.docker.compose.service": "frontend",
                "org.opencontainers.image.version": "v5.0.0-alpha",
            },
        },
    },
]


class IdentityTests(unittest.TestCase):
    def test_running_images_and_build_are_recorded_without_secrets(self) -> None:
        containers, build = prism_backup.deployment_identity(INSPECTED, {"PRISM_CADDY_IMAGE": "caddy:2"})

        self.assertEqual(containers["backend"]["image_id"], "sha256:backendid")
        self.assertEqual(containers["frontend"]["image"], "kicad-prism-frontend")
        self.assertEqual(containers["backend"]["container"], "kicad-prism-backend")
        self.assertEqual(build["PRISM_RELEASE"], "v5.0.0-alpha")
        self.assertEqual(build["PRISM_REVISION"], "0123456789abcdef")
        self.assertEqual(build["PRISM_REVISION_source"], "container")
        manifest = prism_backup.build_manifest(
            created_at="now", root=Path("/deploy"), env={"SESSION_SECRET": "must-not-appear"},
            versions={}, entries={}, hot=False, containers=containers, build=build,
        )
        serialised = json.dumps(manifest)
        self.assertNotIn("must-not-appear", serialised)
        self.assertNotIn("also-secret", serialised)
        self.assertEqual(manifest["containers"]["backend"]["image_id"], "sha256:backendid")

    def test_placeholder_identity_falls_back_to_labels_then_the_env_file(self) -> None:
        inspected = [
            {
                "Name": "/b",
                "Image": "sha256:x",
                "Config": {"Env": ["PRISM_RELEASE=development", "PRISM_REVISION=unknown"],
                           "Labels": {"com.docker.compose.service": "backend",
                                      "org.opencontainers.image.version": "v5.0.0"}},
            }
        ]
        _, build = prism_backup.deployment_identity(inspected, {"PRISM_REVISION": "feedface"})
        self.assertEqual(build["PRISM_RELEASE"], "v5.0.0")
        self.assertEqual(build["PRISM_RELEASE_source"], "image label")
        self.assertEqual(build["PRISM_REVISION"], "feedface")
        self.assertEqual(build["PRISM_REVISION_source"], "env file")

    def test_nothing_known_records_nothing(self) -> None:
        self.assertEqual(prism_backup.deployment_identity([], {}), ({}, {}))


class OptionalPayloadTests(unittest.TestCase):
    def test_the_signing_key_directory_is_found_when_mounted(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            config = json.loads(full_config_json(root))
            required = prism_backup.resolve_payloads([], root, config)
            found, notes = prism_backup.resolve_optional_payloads(config, root, required)
            self.assertEqual(found, [("secrets", "data/secrets")])
            self.assertEqual(notes, [])

    def test_an_older_deployment_without_the_mount_is_skipped_with_a_note(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            config = json.loads(full_config_json(root, secrets=False))
            found, notes = prism_backup.resolve_optional_payloads(config, root, [])
            self.assertEqual(found, [])
            self.assertIn("secrets", notes[0])

    def test_an_unsupported_layout_is_skipped_not_fatal(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            config = {"services": {"backend": {"volumes": [
                {"type": "volume", "source": "keys", "target": "/run/secrets/prism"},
            ]}}}
            found, notes = prism_backup.resolve_optional_payloads(config, root, [])
            self.assertEqual(found, [])
            self.assertIn("volume mount", notes[0])

    def test_caddy_data_needs_a_volume_at_data(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.assertTrue(prism_backup.has_caddy_data(json.loads(full_config_json(root))))
            self.assertFalse(prism_backup.has_caddy_data(json.loads(full_config_json(root, caddy=False))))

    def test_config_files_lists_what_exists(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "generated").mkdir()
            (root / "generated/Caddyfile").write_text("x", encoding="utf-8")
            (root / "generated/.env").write_text("SECRET=1", encoding="utf-8")
            (root / "sites").mkdir()
            (root / "sites/wiki.caddy").write_text("wiki {}", encoding="utf-8")
            self.assertEqual(
                prism_backup.config_files(root), ["generated/Caddyfile", "sites/wiki.caddy"]
            )


def make_deployment(tmp: str) -> Path:
    root = Path(tmp) / "deploy"
    for relative, content in (
        ("data/projects/Board/Board.kicad_pcb", "board"),
        ("data/projects/.kicad-prism/bundles/job/out.glb", "derived"),
        ("data/ssh/id_ed25519", "key"),
        ("data/secrets/release-signing.key", "signing"),
        ("generated/Caddyfile", "prism.example.com {}\nimport /etc/caddy/sites/*.caddy\n"),
        ("generated/docker-compose.generated.yml", "services: {}\n"),
        ("sites/wiki.caddy", "wiki.example.com {}\n"),
    ):
        path = root / relative
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(content, encoding="utf-8")
    (root / "compose.yml").write_text("services: {}", encoding="utf-8")
    (root / ".env").write_text(
        "POSTGRES_DB=kicad_prism\nPRISM_CADDY_IMAGE=caddy:2\nSESSION_SECRET=must-not-appear\n",
        encoding="utf-8",
    )
    return root


class CreateTests(unittest.TestCase):
    def _create(self, root: Path, output: Path, *, failing: set[str] | None = None, quick: bool = False,
                during_dump=lambda: None, before_stop=lambda: None, hot: bool = False, database: int = 0):
        failing_verbs = failing or set()
        calls: list[list[str]] = []
        staging_dirs: list[str] = []
        real_temporary_directory = prism_backup.tempfile.TemporaryDirectory

        def recording_temporary_directory(*args, **kwargs):
            staging_dirs.append(kwargs.get("dir"))
            return real_temporary_directory(*args, **kwargs)

        def fake_run(command, cwd, *, capture=False, shielded=False):
            calls.append(command)
            verb = compose_verb(command)
            stdout = b""
            if verb == "start":
                self.assertTrue(capture and shielded, "nothing may end the start")
            if verb == "stop":
                before_stop()
            if verb == "config" and "--format" in command:
                stdout = full_config_json(root)
            elif verb == "config":
                stdout = b"backend\nfrontend\npostgres\ncaddy\n"
            elif verb == "ps":
                stdout = b"c1\nc2\n"
            elif verb == "inspect":
                stdout = json.dumps(INSPECTED).encode("utf-8")
            elif verb == "exec":
                stdout = b"%d\n" % database if "pg_database_size" in command[-1] else b"7 2\n"
            return subprocess.CompletedProcess(
                command, 1 if verb in failing_verbs else 0, stdout=stdout,
                stderr=b"docker says why" if verb in failing_verbs else b""
            )

        def fake_subprocess_run(command, **kwargs):
            calls.append(command)
            if "pg_dump" in command:
                during_dump()
                kwargs["stdout"].write(b"dump")
            elif "--entrypoint" in command:
                kwargs["stdout"].write(CADDY_VOLUME)
            return subprocess.CompletedProcess(command, 0, stderr=b"")

        args = argparse.Namespace(root=root, env_file=None, compose_file=None, output=output, hot=hot, quick=quick)
        out = io.StringIO()
        with patch.object(prism_backup, "run", fake_run), patch.object(
            prism_backup.subprocess, "run", fake_subprocess_run
        ), patch.object(prism_backup.tempfile, "TemporaryDirectory", recording_temporary_directory), \
                contextlib.redirect_stdout(out), contextlib.redirect_stderr(out):
            code = prism_backup.create(args)
        return code, calls, staging_dirs, out.getvalue()

    def test_archive_holds_identity_and_every_payload_and_stages_beside_the_output(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = make_deployment(tmp)
            output = Path(tmp) / "backups" / "out.tar.gz"
            code, calls, staging_dirs, _ = self._create(root, output)

            self.assertEqual(code, 0)
            self.assertEqual(staging_dirs, [output.parent.resolve()])
            self.assertEqual([p.name for p in output.parent.iterdir()], ["out.tar.gz"], "no staging left over")
            with tarfile.open(output, "r:gz") as handle:
                names = set(handle.getnames())
                manifest = json.loads(handle.extractfile("manifest.json").read())
            self.assertTrue(
                {"postgres.dump", "projects.tar.gz", "ssh.tar.gz", "secrets.tar.gz",
                 "caddy_data.tar.gz", "config.tar.gz", "env", "manifest.json"} <= names
            )
            self.assertEqual(manifest["build"]["PRISM_RELEASE"], "v5.0.0-alpha")
            self.assertEqual(manifest["containers"]["backend"]["image_id"], "sha256:backendid")
            self.assertEqual(manifest["images"], {"PRISM_CADDY_IMAGE": "caddy:2"})
            self.assertEqual(manifest["payloads"]["secrets"]["target"], "/run/secrets/prism")
            self.assertEqual(
                manifest["extras"]["config"]["files"],
                ["generated/Caddyfile", "generated/docker-compose.generated.yml", "sites/wiki.caddy"],
            )
            self.assertNotIn("must-not-appear", json.dumps(manifest))

            verbs = [compose_verb(call) for call in calls]
            # The pause ends before the Caddy volume and the outer archive.
            self.assertLess(verbs.index("stop"), verbs.index("start"))
            caddy_call = next(i for i, call in enumerate(calls) if "--entrypoint" in call)
            self.assertLess(verbs.index("start"), caddy_call)

            verify_args = argparse.Namespace(archive=output)
            with contextlib.redirect_stdout(io.StringIO()):
                self.assertEqual(prism_backup.verify(verify_args), 0)

    def test_a_failed_restart_writes_the_archive_but_returns_nonzero(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = make_deployment(tmp)
            output = Path(tmp) / "backups" / "out.tar.gz"
            code, calls, _, out = self._create(root, output, failing={"start"})

            self.assertEqual(code, 1)
            self.assertTrue(output.is_file(), "archive must still be written when restart fails")
            self.assertIn("did not restart", out)
            self.assertIn("docker says why", out)
            self.assertIn("start frontend backend", out)
            self.assertTrue(any(compose_verb(call) == "start" for call in calls))

            verify_args = argparse.Namespace(archive=output)
            with contextlib.redirect_stdout(io.StringIO()):
                self.assertEqual(prism_backup.verify(verify_args), 0)


class ShortPauseTests(unittest.TestCase):
    """Files are copied while Prism runs; the archive must still be what is there once it has stopped."""

    _create = CreateTests._create

    def _write(self, root: Path, relative: str, text: str, *, age: float = 3600) -> Path:
        path = root / "data/projects" / relative
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding="utf-8")
        stamp = time.time() - age
        os.utime(path, (stamp, stamp))
        return path

    def _unpack(self, output: Path, tmp: str) -> Path:
        unpacked = Path(tmp) / "unpacked"
        with tarfile.open(output, "r:gz") as outer:
            prism_backup.extract_all(outer, unpacked / "outer")
        with tarfile.open(unpacked / "outer/projects.tar.gz", "r:gz") as inner:
            names = inner.getnames()
            self.assertEqual(len(names), len(set(names)), "each name is archived once")
            prism_backup.extract_all(inner, unpacked / "projects")
        return unpacked / "projects"

    def _tree(self, folder: Path) -> dict[str, str | None]:
        return {
            path.relative_to(folder).as_posix(): (
                f"-> {os.readlink(path)}" if path.is_symlink() else None if path.is_dir() else path.read_text()
            )
            for path in folder.rglob("*")
            if not prism_backup.is_regenerable(path.relative_to(folder).as_posix())
        }

    def test_the_archive_is_what_is_there_once_prism_has_stopped(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root, output = make_deployment(tmp), Path(tmp) / "out.tar.gz"
            projects = root / "data/projects"
            for name in ("same", "edited", "removed", "becomes-a-folder", "folder/inside", "gone/all/of/it"):
                self._write(root, f"Board/{name}", "one")
            self._write(root, "Board/.git/index.lock", "")
            (projects / "Board/empty").mkdir()
            (projects / "Board/link").symlink_to("same")

            def prism_works() -> None:
                self._write(root, "Board/edited", "a longer text", age=0)
                self._write(root, "Board/added/deep", "new", age=0)
                (projects / "Board/removed").unlink()
                (projects / "Board/.git/index.lock").unlink()
                shutil.rmtree(projects / "Board/gone")
                (projects / "Board/becomes-a-folder").unlink()
                self._write(root, "Board/becomes-a-folder/x", "x")
                shutil.rmtree(projects / "Board/folder")
                self._write(root, "Board/folder", "now a file")
                (projects / "Board/link").unlink()
                (projects / "Board/link").symlink_to("edited")

            code, calls, _, _ = self._create(root, output, before_stop=prism_works)
            self.assertEqual(code, 0)
            expected = self._tree(projects)
            self.assertIn("Board/added/deep", expected)
            self.assertEqual(self._tree(self._unpack(output, tmp)), expected)
            verbs = [compose_verb(call) for call in calls]
            dumped = next(i for i, call in enumerate(calls) if "pg_dump" in call)
            self.assertLess(verbs.index("stop"), dumped)
            self.assertLess(dumped, verbs.index("start"))

    def test_only_changes_are_read_during_the_pause(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root, output = make_deployment(tmp), Path(tmp) / "out.tar.gz"
            for path in [*(root / "data/projects").rglob("*")]:
                os.utime(path, (1, 1))
            for number in range(20):
                self._write(root, f"Board/{number}", "x")
            paused, read = [], []
            real_read = prism_backup.ProjectCopy._read

            def recording(copy, name):
                if paused:
                    read.append(name)
                return real_read(copy, name)

            def stopping() -> None:
                paused.append(True)
                self._write(root, "Board/7", "changed")

            # A file's change time cannot be set back, so let these count as settled.
            with patch.object(prism_backup, "SETTLED_SECONDS", -1), \
                    patch.object(prism_backup.ProjectCopy, "_read", recording):
                self._create(root, output, before_stop=stopping)
            self.assertEqual(read, ["./Board/7"])

    def test_a_swap_that_keeps_size_and_time_is_noticed(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root, output = make_deployment(tmp), Path(tmp) / "out.tar.gz"
            path = self._write(root, "Board/a", "one")
            stamp = path.stat().st_mtime_ns

            def swap() -> None:
                other = self._write(root, "Board/b", "two")
                os.utime(other, ns=(stamp, stamp))
                other.replace(path)

            with patch.object(prism_backup, "SETTLED_SECONDS", -1):
                self._create(root, output, before_stop=swap)
            self.assertEqual((self._unpack(output, tmp) / "Board/a").read_text(), "two")

    def test_a_rewrite_within_the_clocks_resolution_is_read_again(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root, output = make_deployment(tmp), Path(tmp) / "out.tar.gz"
            path = self._write(root, "Board/a", "one", age=0)
            coarse = staticmethod(lambda found: (found.st_size, int(found.st_mtime) * 10**9, 0))

            def rewrite() -> None:
                stamp = path.stat().st_mtime_ns
                path.write_text("two", encoding="utf-8")
                os.utime(path, ns=(stamp, stamp))

            with patch.object(prism_backup.ProjectCopy, "_version", coarse):
                self._create(root, output, before_stop=rewrite)
            self.assertEqual((self._unpack(output, tmp) / "Board/a").read_text(), "two")

    def test_a_locked_file_waits_for_the_last_pass_and_is_an_error_only_there(self) -> None:
        real_open = prism_backup._open_shared
        for released in (True, False):
            with self.subTest(released=released), tempfile.TemporaryDirectory() as tmp:
                root, output = make_deployment(tmp), Path(tmp) / "out.tar.gz"
                self._write(root, "Board/locked", "content")
                stopped: list[bool] = []

                def open_(path, released=released, stopped=stopped):
                    if path.name == "locked" and not (stopped and released):
                        raise PermissionError(13, "in use", str(path))
                    return real_open(path)

                with patch.object(prism_backup, "_open_shared", open_):
                    if released:
                        self._create(root, output, before_stop=lambda s=stopped: s.append(True))
                    else:
                        with self.assertRaises(PermissionError):
                            self._create(root, output)
                        self.assertEqual([p.name for p in Path(tmp).iterdir()], ["deploy"], "nothing left over")
                if released:
                    self.assertEqual((self._unpack(output, tmp) / "Board/locked").read_text(), "content")

    def test_prism_is_started_again_whatever_fails_during_the_pause(self) -> None:
        def broken() -> None:
            raise prism_backup.BackupError("dump failed")

        for failing in ({"stop"}, set()):
            with self.subTest(failing=failing), tempfile.TemporaryDirectory() as tmp:
                seen: list[list[str]] = []
                real = subprocess.CompletedProcess

                def recording(command, *args, seen=seen, real=real, **kwargs):
                    seen.append(command)
                    return real(command, *args, **kwargs)

                with patch.object(subprocess, "CompletedProcess", recording), \
                        self.assertRaises(prism_backup.BackupError):
                    self._create(make_deployment(tmp), Path(tmp) / "out.tar.gz", failing=failing, during_dump=broken)
                self.assertEqual(compose_verb(seen[-1]), "start")

    def test_a_full_staging_disk_fails_before_prism_is_stopped(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = make_deployment(tmp)
            stopped: list[bool] = []
            real_init = prism_backup.ProjectCopy.__init__

            def init(copy, *args):
                real_init(copy, *args)

                class Full(io.RawIOBase):
                    def writable(self):
                        return True

                    def write(self, _chunk):
                        raise OSError(28, "No space left on device")

                # Buffered, so small files only meet the full disk when it is flushed.
                copy.spool.close()
                copy.spool = io.BufferedWriter(Full())

            with patch.object(prism_backup.ProjectCopy, "__init__", init), \
                    self.assertRaisesRegex(prism_backup.BackupError, "No space left"):
                self._create(root, Path(tmp) / "out.tar.gz", before_stop=lambda: stopped.append(True))
            self.assertFalse(stopped)

    def test_too_little_free_space_is_refused_before_anything_is_copied(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = make_deployment(tmp)
            self._write(root, "Board/a", "x" * 1000)
            free = unittest.mock.Mock(free=prism_backup.SPARE_BYTES + 1500)
            with patch.object(prism_backup.shutil, "disk_usage", return_value=free), \
                    self.assertRaisesRegex(prism_backup.BackupError, "--output"):
                self._create(root, Path(tmp) / "out.tar.gz", before_stop=self.fail)

    def test_an_archive_inside_what_it_backs_up_is_refused(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = make_deployment(tmp)
            for folder in ("data/projects", "data/projects/Board", "data/ssh"):
                with self.subTest(folder=folder), self.assertRaisesRegex(prism_backup.BackupError, "elsewhere"):
                    self._create(root, root / folder / "out.tar.gz", before_stop=self.fail)
            if (root / "DATA").exists():  # a disk that ignores case
                with self.assertRaisesRegex(prism_backup.BackupError, "elsewhere"):
                    self._create(root, root / "DATA/Projects/out.tar.gz", before_stop=self.fail)

    def test_the_staging_folder_met_under_another_name_ends_the_copy(self) -> None:
        """As through a bind mount or a junction, which no comparison of paths can see."""
        with self._folder() as tmp:
            root, _ = self._copy(tmp)
            staging = root / "staging"
            staging.mkdir()
            copy = prism_backup.ProjectCopy(root, staging / "spool")
            self.addCleanup(copy.close)
            with self.assertRaisesRegex(prism_backup.BackupError, "being written"):
                copy.update()

    def test_a_folder_that_leads_back_to_its_parent_is_refused_by_the_first_pass(self) -> None:
        with self._folder() as tmp:
            root, copy = self._copy(tmp)
            (root / "a/b").mkdir(parents=True)
            if os.name == "nt":
                subprocess.run(["cmd", "/c", "mklink", "/J", str(root / "a/b/loop"), str(root / "a")],
                               check=True, capture_output=True)
                with self.assertRaisesRegex(prism_backup.BackupError, "leads back"):
                    copy.update()
                return
            identity = prism_backup.ProjectCopy._identity
            above = identity(root / "a", os.lstat(root / "a"))
            fake = staticmethod(lambda path, found: above if path.name == "b" else identity(path, found))
            with patch.object(prism_backup.ProjectCopy, "_identity", fake), \
                    self.assertRaisesRegex(prism_backup.BackupError, "leads back"):
                copy.update()

    def test_free_space_covers_the_dump_and_is_checked_again_before_the_pause(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = make_deployment(tmp)
            plenty, little = unittest.mock.Mock(free=10**15), unittest.mock.Mock(free=prism_backup.SPARE_BYTES + 5000)
            for name, sizes, database in (("dump", [little], 3000), ("later", [plenty, unittest.mock.Mock(free=0)], 0)):
                with self.subTest(name=name), patch.object(prism_backup.shutil, "disk_usage", side_effect=sizes), \
                        self.assertRaisesRegex(prism_backup.BackupError, "--output"):
                    self._create(root, Path(tmp) / "out.tar.gz", before_stop=self.fail, database=database)

    def test_only_files_count_towards_the_space_needed(self) -> None:
        with self._folder() as tmp:
            root, copy = self._copy(tmp)
            (root / "folder").mkdir()
            (root / "folder/a").write_text("four", encoding="utf-8")
            self.assertEqual(copy.size(), (1, 4))

    @unittest.skipIf(os.name == "nt", "sends a POSIX signal")
    def test_ctrl_c_does_not_end_a_shielded_command(self) -> None:
        script = "import os,signal,time; os.killpg(os.getpgid(os.getppid()), signal.SIGINT); time.sleep(.3); print('done')"
        outer = (
            "import sys,prism_backup,pathlib\n"
            f"r=prism_backup.run([sys.executable,'-c',{script!r}],pathlib.Path('.'),capture=True,shielded=True)\n"
            "print(r.stdout.decode().strip(), r.returncode)\n"
            "try:\n  import os,signal,time; os.kill(os.getpid(),signal.SIGINT); time.sleep(5)\n"
            "except KeyboardInterrupt: print('ctrl-c works again')"
        )
        result = subprocess.run([sys.executable, "-c", outer], cwd=Path(prism_backup.__file__).parent,
                                capture_output=True, text=True, start_new_session=True, check=False)
        self.assertEqual(result.stdout.splitlines(), ["done 0", "ctrl-c works again"], result.stderr)

    def test_a_file_that_cannot_be_opened_is_named(self) -> None:
        with tempfile.TemporaryDirectory() as tmp, self.assertRaises(FileNotFoundError) as caught:
            prism_backup._open_shared(Path(tmp) / "missing")
        self.assertIn("missing", str(caught.exception))

    @unittest.skipIf(os.name == "nt", "Windows reports no change time")
    def test_a_recent_change_with_an_old_date_is_read_again(self) -> None:
        with self._folder() as tmp:
            root, copy = self._copy(tmp)
            (root / "a").write_text("x", encoding="utf-8")
            os.utime(root / "a", (1, 1))
            self.assertEqual((copy.update(), copy.update()), (1, 1))

    def test_ctrl_c_while_prism_stops_waits_for_that_before_the_start(self) -> None:
        """Otherwise the start finds it still running, and it goes down afterwards."""
        with tempfile.TemporaryDirectory() as tmp:
            verbs: list[str] = []

            def stopping() -> None:
                verbs.append("stop")
                if len(verbs) == 1:
                    raise KeyboardInterrupt

            real = subprocess.CompletedProcess

            def recording(command, *args, **kwargs):
                if compose_verb(command) == "start":
                    verbs.append("start")
                return real(command, *args, **kwargs)

            with patch.object(subprocess, "CompletedProcess", recording), self.assertRaises(KeyboardInterrupt):
                self._create(make_deployment(tmp), Path(tmp) / "out.tar.gz", before_stop=stopping)
            self.assertEqual(verbs, ["stop", "stop", "start"])

    def test_a_file_that_is_gone_does_not_count_towards_the_space_needed(self) -> None:
        with self._folder() as tmp:
            root, copy = self._copy(tmp)
            (root / "old").write_text("12345", encoding="utf-8")
            copy.update()
            (root / "old").rename(root / "new")
            for final in (False, True):
                copy.update(final=final)
                self.assertEqual(copy.kept, 5)

    def test_prism_is_started_even_when_nothing_can_be_printed(self) -> None:
        """Ctrl-C on ``create | tee log`` ends tee as well."""
        with self._folder() as tmp:
            verbs: list[str] = []
            real = subprocess.CompletedProcess

            def recording(command, *args, **kwargs):
                verbs.append(compose_verb(command))
                return real(command, *args, **kwargs)

            def closed(*_args, **_kwargs):
                raise BrokenPipeError

            def interrupt() -> None:
                for name in ("write", "note", "ok", "fail", "hint", "info"):
                    patcher = patch.object(prism_backup.tui, name, closed)
                    patcher.start()
                    self.addCleanup(patcher.stop)
                raise KeyboardInterrupt

            with patch.object(subprocess, "CompletedProcess", recording), self.assertRaises(BrokenPipeError):
                self._create(make_deployment(tmp), Path(tmp) / "out.tar.gz", during_dump=interrupt)
            self.assertEqual(verbs[-1], "start")

    @contextlib.contextmanager
    def _folder(self):
        """A temporary folder whose open files are closed first: Windows cannot remove them."""
        with tempfile.TemporaryDirectory() as tmp:
            try:
                yield tmp
            finally:
                self.doCleanups()

    def _copy(self, tmp: str) -> tuple[Path, prism_backup.ProjectCopy]:
        root = Path(tmp) / "projects"
        root.mkdir()
        copy = prism_backup.ProjectCopy(root, Path(tmp) / "spool")
        self.addCleanup(copy.close)
        return root, copy

    def _pack(self, tmp: str, copy: prism_backup.ProjectCopy) -> tarfile.TarFile:
        copy.write(Path(tmp) / "packed", Path(tmp) / "list")
        archive = tarfile.open(Path(tmp) / "packed")
        self.addCleanup(archive.close)
        return archive

    def _writing_while_reading(self, writes: list[str]):
        """Replace the file's text with the next of ``writes`` whenever it has just been opened."""
        real_open = prism_backup._open_shared

        def open_(path):
            handle = real_open(path)
            if writes:
                path.write_text(writes.pop(0), encoding="utf-8")
            return handle

        return patch.object(prism_backup, "_open_shared", open_)

    def test_a_file_that_changes_while_it_is_read_is_read_again(self) -> None:
        with self._folder() as tmp:
            root, copy = self._copy(tmp)
            (root / "a").write_text("first", encoding="utf-8")
            real_read = prism_backup.ProjectCopy._read
            reads: list[bool] = []

            def read(copy, name):
                same = real_read(copy, name)
                if not reads:  # it changed right after the first read
                    (root / "a").write_text("the second text", encoding="utf-8")
                    same = False
                reads.append(same)
                return same

            with patch.object(prism_backup.ProjectCopy, "_read", read):
                copy.update(final=True)
            self.assertEqual((reads, copy.unsettled), ([False, True], []))
            self.assertEqual(self._pack(tmp, copy).extractfile("./a").read(), b"the second text")

    def test_a_file_that_grows_while_it_is_read_keeps_the_archive_whole_and_is_named(self) -> None:
        with self._folder() as tmp:
            root, copy = self._copy(tmp)
            (root / "a").write_text("1", encoding="utf-8")
            (root / "b").write_text("after", encoding="utf-8")
            with self._writing_while_reading(["22", "333", "4444"]):
                copy.update(final=True)
            self.assertEqual(copy.unsettled, ["./a"])
            archive = self._pack(tmp, copy)
            self.assertEqual(archive.extractfile("./a").read(), b"4444")
            self.assertEqual(archive.extractfile("./b").read(), b"after")

    def test_the_second_live_pass_leaves_only_later_changes_for_the_pause(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root, passes = make_deployment(tmp), []
            real_update = prism_backup.ProjectCopy.update

            def update(copy, *, final=False, total=0):
                count = real_update(copy, final=final, total=total)
                passes.append((count, final))
                if len(passes) == 1:
                    self._write(root, "Board/during-the-first", "x")
                return count

            with patch.object(prism_backup, "SETTLED_SECONDS", -1), \
                    patch.object(prism_backup.ProjectCopy, "update", update):
                self._create(root, Path(tmp) / "out.tar.gz")
            self.assertEqual(passes, [(1, False), (1, False), (0, True)])

    def test_a_file_dated_in_the_future_is_not_read_again(self) -> None:
        with self._folder() as tmp:
            root, copy = self._copy(tmp)
            (root / "a").write_text("x", encoding="utf-8")
            # Only the modification time can be set; leave the change time out.
            version = staticmethod(lambda found: (found.st_size, found.st_mtime_ns, 0))
            os.utime(root / "a", (time.time() + 9999,) * 2)
            with patch.object(prism_backup.ProjectCopy, "_version", version):
                self.assertEqual((copy.update(), copy.update(final=True)), (1, 0))

    @unittest.skipIf(os.name == "nt", "Windows reports no change time")
    def test_a_rewrite_in_place_that_keeps_size_and_time_is_noticed(self) -> None:
        with self._folder() as tmp, patch.object(prism_backup, "SETTLED_SECONDS", -1):
            root, copy = self._copy(tmp)
            (root / "a").write_text("one", encoding="utf-8")
            stamp = (root / "a").stat().st_mtime_ns
            copy.update()
            (root / "a").write_text("two", encoding="utf-8")
            os.utime(root / "a", ns=(stamp, stamp))
            copy.update(final=True)
            self.assertEqual(self._pack(tmp, copy).extractfile("./a").read(), b"two")

    def test_a_changed_mode_is_archived(self) -> None:
        if os.name == "nt":
            self.skipTest("Windows has no such modes")
        with self._folder() as tmp, patch.object(prism_backup, "SETTLED_SECONDS", -1):
            root, copy = self._copy(tmp)
            (root / "a").write_text("x", encoding="utf-8")
            (root / "a").chmod(0o600)
            copy.update()
            (root / "a").chmod(0o755)
            copy.update(final=True)
            self.assertEqual(self._pack(tmp, copy).getmember("./a").mode, 0o755)

    def test_what_the_last_pass_cannot_list_is_an_error(self) -> None:
        with self._folder() as tmp:
            root, copy = self._copy(tmp)
            (root / "folder").mkdir()
            (root / "folder/a").write_text("x", encoding="utf-8")
            real_listdir, real_lstat = os.listdir, os.lstat

            def unreadable(path):
                if Path(path).name == "folder":
                    raise PermissionError(13, "denied", str(path))
                return real_listdir(path)

            def too_long(path):
                if Path(path).name == "a":  # as Windows reports it
                    raise FileNotFoundError(2, "not found", str(path))
                return real_lstat(path)

            for name, fake, error in (("listdir", unreadable, PermissionError), ("lstat", too_long, FileNotFoundError)):
                with self.subTest(name=name), patch.object(prism_backup.os, name, fake):
                    copy.update()
                    with self.assertRaises(error):
                        copy.update(final=True)

    def test_a_running_prism_can_delete_or_rename_a_file_that_is_being_read(self) -> None:
        """Replacing one still fails on Windows, which the documentation says."""
        with tempfile.TemporaryDirectory() as tmp:
            for name, act in (("deleted", Path.unlink), ("renamed", lambda path: path.rename(path.with_suffix(".old")))):
                with self.subTest(name=name):
                    path = Path(tmp) / name
                    path.write_text("old", encoding="utf-8")
                    with prism_backup._open_shared(path) as source:
                        act(path)
                        path.write_text("new", encoding="utf-8")
                        self.assertEqual(source.read(), b"old")

    @unittest.skipUnless(os.name == "nt", "junctions exist on Windows")
    def test_a_junction_is_archived_with_its_contents(self) -> None:
        with self._folder() as tmp:
            root, copy = self._copy(tmp)
            outside = Path(tmp) / "outside"
            outside.mkdir()
            (outside / "a").write_text("x", encoding="utf-8")
            subprocess.run(["cmd", "/c", "mklink", "/J", str(root / "joined"), str(outside)], check=True, capture_output=True)
            copy.update(final=True)
            self.assertEqual(self._pack(tmp, copy).extractfile("./joined/a").read(), b"x")

    def test_long_steps_say_how_far_they_are(self) -> None:
        for quick, steps in ((False, 2), (True, 1)):  # a full one also packs
            with self.subTest(quick=quick), tempfile.TemporaryDirectory() as tmp:
                root = make_deployment(tmp)
                shutil.rmtree(root / "data/projects")
                for number in range(3):
                    self._write(root, f".kicad-prism/components/{number}", "x")
                with patch.object(prism_backup, "PROGRESS_SECONDS", 0):
                    _, _, _, out = self._create(root, Path(tmp) / "out.tar.gz", quick=quick)
                for line in ("1 of 3 files", "3 of 3 files"):
                    self.assertGreaterEqual(out.count(line), steps, out)

    def test_progress_that_cannot_be_printed_loses_no_file(self) -> None:
        with self._folder() as tmp, patch.object(prism_backup, "PROGRESS_SECONDS", 0), \
                patch.object(prism_backup.tui, "hint", side_effect=BrokenPipeError):
            root, copy = self._copy(tmp)
            (root / "a").write_text("x", encoding="utf-8")
            copy.update(final=True)
            self.assertEqual(self._pack(tmp, copy).extractfile("./a").read(), b"x")

    def test_a_file_error_is_one_line(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out = io.StringIO()
            with contextlib.redirect_stdout(out), contextlib.redirect_stderr(out):
                self.assertEqual(prism_backup.main(["verify", str(Path(tmp) / "missing.tar.gz")]), 1)
            self.assertIn("missing.tar.gz", out.getvalue())

    def test_damage_in_the_staging_folder_is_noticed(self) -> None:
        with self._folder() as tmp:
            root = Path(tmp) / "projects"
            root.mkdir()
            (root / "a").write_text("content", encoding="utf-8")
            copy = prism_backup.ProjectCopy(root, Path(tmp) / "spool")
            self.addCleanup(copy.close)
            copy.update(final=True)
            copy.spool.seek(3)
            copy.spool.write(b"X")
            with self.assertRaisesRegex(prism_backup.BackupError, "memory and disk"):
                copy.write(Path(tmp) / "out", Path(tmp) / "list")

    def test_every_file_has_its_checksum_and_hard_links_are_whole_files(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root, output = make_deployment(tmp), Path(tmp) / "out.tar.gz"
            os.link(self._write(root, "Board/a", "shared"), root / "data/projects/Board/b")
            self._write(root, "Board/c", "after the link")
            self._create(root, output)
            projects = self._unpack(output, tmp)
            lines = (projects.parent / "outer" / prism_backup.FILE_LIST_NAME).read_text().splitlines()
            listed = {name: digest for digest, name in (line.split("  ", 1) for line in lines)}
            self.assertEqual(
                listed,
                {f"./{p.relative_to(projects).as_posix()}": prism_backup.sha256_file(p)
                 for p in projects.rglob("*") if p.is_file()},
            )
            self.assertEqual(set(self._tree(root / "data/projects")), set(self._tree(projects)))
            self.assertIn("./Board/c", listed)

    def test_hot_never_stops_prism_and_has_what_the_dump_lists(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root, output = make_deployment(tmp), Path(tmp) / "out.tar.gz"
            _, calls, _, _ = self._create(
                root, output, hot=True, during_dump=lambda: self._write(root, "Board/late", "late", age=0))
            self.assertFalse({"stop", "start"} & {compose_verb(call) for call in calls})
            self.assertEqual((self._unpack(output, tmp) / "Board/late").read_text(), "late")


class QuickBackupTests(unittest.TestCase):
    STORE = "data/projects/.kicad-prism/"
    _create = CreateTests._create
    _restore = RestoreStageTests._restore

    def _write(self, root: Path, relative: str, text: str) -> Path:
        path = root / self.STORE / relative
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding="utf-8")
        return path

    def _stores(self, output: Path) -> dict[str, str]:
        """The files as an extraction leaves them: the last copy of a name wins."""
        with tarfile.open(output, "r:gz") as outer, tarfile.open(
            fileobj=outer.extractfile(prism_backup.QUICK_NAME), mode="r:gz"
        ) as inner:
            return {m.name.removeprefix(".kicad-prism/"): inner.extractfile(m).read().decode() for m in inner}

    def test_prism_keeps_running_and_every_store_is_archived(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root, output = make_deployment(tmp), Path(tmp) / "quick.tar.gz"
            kept = ["artifacts/objects/a", "comment-attachments/b", "components/c", "derived/thumbnails/d",
                    "sim/models/e", "sim/runs/f", "validation/g"]
            for relative in [*kept, "sim/meshes/x", "refill-cache/x", "git/prj.git/HEAD"]:
                self._write(root, relative, relative)
            code, calls, _, _ = self._create(root, output, quick=True)

            self.assertEqual(code, 0)
            self.assertFalse({"stop", "start", "run"} & {compose_verb(call) for call in calls})
            self.assertEqual(self._stores(output), {relative: relative for relative in kept})
            with tarfile.open(output, "r:gz") as handle:
                self.assertEqual(
                    set(handle.getnames()),
                    {"postgres.dump", prism_backup.QUICK_NAME, "config.tar.gz", "env", "manifest.json"})
            with contextlib.redirect_stdout(io.StringIO()):
                self.assertEqual(prism_backup.verify(argparse.Namespace(archive=output)), 0)

    def test_files_that_change_before_the_dump_are_archived_as_the_dump_knows_them(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root, output = make_deployment(tmp), Path(tmp) / "quick.tar.gz"
            old = time.time() - 3600
            for name in ("same", "rewritten", "removed"):
                os.utime(self._write(root, f"artifacts/{name}", "one"), (old, old))

            def prism_works() -> None:
                self._write(root, "artifacts/added", "new")
                self._write(root, "artifacts/rewritten", "two")
                (root / self.STORE / "artifacts/removed").unlink()

            self._create(root, output, quick=True, during_dump=prism_works)
            stores = self._stores(output)
            self.assertEqual({k: v for k, v in stores.items() if k != "artifacts/removed"},
                             {"artifacts/same": "one", "artifacts/rewritten": "two", "artifacts/added": "new"})

    def test_a_file_that_vanishes_while_it_is_read_is_skipped_and_an_unreadable_one_is_an_error(self) -> None:
        real_open = prism_backup._open_shared
        for error, expected in ((FileNotFoundError, None), (PermissionError, PermissionError)):
            with self.subTest(error=error.__name__), tempfile.TemporaryDirectory() as tmp:
                root, output = make_deployment(tmp), Path(tmp) / "quick.tar.gz"
                self._write(root, "artifacts/a", "a")
                self._write(root, "artifacts/gone", "x")

                def open_(path, error=error):
                    if path.name == "gone":
                        if error is FileNotFoundError:
                            path.unlink()
                        raise error()
                    return real_open(path)

                with patch.object(prism_backup, "_open_shared", open_):
                    if expected:
                        with self.assertRaises(expected):
                            self._create(root, output, quick=True)
                        self.assertFalse(output.exists())
                    else:
                        self._create(root, output, quick=True)
                        self.assertEqual(self._stores(output), {"artifacts/a": "a"})

    def test_a_file_that_is_there_but_cannot_be_found_is_an_error(self) -> None:
        """As Windows reports a path that is too long, and any system a dangling link."""
        with tempfile.TemporaryDirectory() as tmp:
            root, output = make_deployment(tmp), Path(tmp) / "quick.tar.gz"
            self._write(root, "artifacts/a", "a")
            (root / self.STORE / "artifacts/dangling").symlink_to("nowhere")
            with self.assertRaises(FileNotFoundError):
                self._create(root, output, quick=True)

    def test_a_linked_folder_is_refused(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root, output = make_deployment(tmp), Path(tmp) / "quick.tar.gz"
            self._write(root, "artifacts/a", "a")
            (root / self.STORE / "artifacts/linked").symlink_to(tmp, target_is_directory=True)
            with self.assertRaisesRegex(prism_backup.BackupError, "symbolic link"):
                self._create(root, output, quick=True)

    def test_a_rewrite_within_the_clocks_resolution_is_read_again(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root, output = make_deployment(tmp), Path(tmp) / "quick.tar.gz"
            path = self._write(root, "artifacts/a", "one")
            stamp = path.stat().st_mtime_ns

            def rewrite() -> None:
                path.write_text("two", encoding="utf-8")
                os.utime(path, ns=(stamp, stamp))

            self._create(root, output, quick=True, during_dump=rewrite)
            self.assertEqual(self._stores(output), {"artifacts/a": "two"})

    def test_a_store_that_a_setting_moved_is_refused_from_any_service(self) -> None:
        for service, name in (("backend", "COMMENT_ATTACHMENT_ROOT"), ("prism-worker", "PRISM_JOB_ARTIFACT_ROOT")):
            config = {"services": {service: {"environment": {name: "/app/projects/elsewhere"}}}}
            with self.subTest(name=name), self.assertRaisesRegex(prism_backup.BackupError, name):
                prism_backup.refuse_moved_stores(config)
        defaults: dict = {**prism_backup.STORE_SETTINGS, "COMMENT_ATTACHMENT_ROOT": None}
        prism_backup.refuse_moved_stores({"services": {"backend": {"environment": defaults}, "postgres": {}}})

    def test_repositories_lists_checkouts_and_hosted_ones(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            for path in ("a/.git", "type1/b/.git", "a/sub/.git", "empty", ".kicad-prism/git/prj_1.git", ".kicad-prism/x/.git"):
                (Path(tmp) / path).mkdir(parents=True)
            self.assertEqual(prism_backup.repositories(Path(tmp)), [".kicad-prism/git/prj_1.git", "a", "type1/b"])

    def _quick_archive(self, tmp: str) -> tuple[Path, Path]:
        root, output = make_deployment(tmp), Path(tmp) / "quick.tar.gz"
        (root / "data/projects/Board/.git").mkdir()
        self._write(root, "artifacts/lost", "released")
        self._write(root, "artifacts/repaired", "corrupt")
        self._create(root, output, quick=True)
        return root, output

    def test_restore_adds_what_is_missing_and_replaces_nothing(self) -> None:
        for failing in (set(), {"pg_restore"}):
            with self.subTest(failing=failing), tempfile.TemporaryDirectory() as tmp:
                root, archive = self._quick_archive(tmp)
                lost = root / self.STORE / "artifacts/lost"
                lost.unlink()
                repaired = self._write(root, "artifacts/repaired", "good")
                later = self._write(root, "comment-attachments/later", "later")
                code, _, pg_calls, output = self._restore(root, archive, failing=failing)

                self.assertEqual((code, len(pg_calls)), (1 if failing else 0, 1))
                self.assertIn("1 file(s) differ in size", output)
                self.assertIn(".kicad-prism/artifacts/repaired", output)
                self.assertEqual([p.read_text(encoding="utf-8") for p in (lost, repaired, later)],
                                 ["released", "good", "later"])
                self.assertTrue((root / "data/projects/Board/Board.kicad_pcb").is_file())
                self.assertEqual((root / "data/ssh/id_ed25519").read_text(encoding="utf-8"), "key")
                self.assertEqual(sorted(p.name for p in (root / "data").iterdir()), ["projects", "secrets", "ssh"])

    def test_restore_refuses_an_empty_installation_before_it_touches_anything(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root, archive = self._quick_archive(tmp)
            shutil.rmtree(root / "data/projects")
            self._write(root, "artifacts/staging/made-by-the-first-start", "x")
            with self.assertRaisesRegex(prism_backup.BackupError, "Restore a full backup first"):
                self._restore(root, archive, failing=set())


class VerifyTests(unittest.TestCase):
    def _archive(self, tmp: str, manifest: dict, members: dict[str, bytes]) -> Path:
        archive = Path(tmp) / "old.tar.gz"
        with tarfile.open(archive, "w:gz") as handle:
            for name, data in {**members, "manifest.json": json.dumps(manifest).encode()}.items():
                info = tarfile.TarInfo(name)
                info.size = len(data)
                handle.addfile(info, io.BytesIO(data))
        return archive

    def test_an_archive_from_before_identity_was_recorded_still_verifies(self) -> None:
        import hashlib

        with tempfile.TemporaryDirectory() as tmp:
            dump = b"dump"
            manifest = {
                "schema": prism_backup.MANIFEST_SCHEMA,
                "created_at": "20260727T101500Z",
                "hot": False,
                "postgres": {"database": "kicad_prism"},
                "images": {"PRISM_CADDY_IMAGE": "caddy:2"},
                "versions": {},
                "checksums": {"postgres.dump": hashlib.sha256(dump).hexdigest()},
            }
            archive = self._archive(tmp, manifest, {"postgres.dump": dump})
            with contextlib.redirect_stdout(io.StringIO()):
                self.assertEqual(prism_backup.verify(argparse.Namespace(archive=archive)), 0)

            damaged = self._archive(tmp, manifest, {"postgres.dump": b"dumq"})
            problems, _ = prism_backup.archive_checksum_problems(manifest, damaged)
            self.assertEqual(problems, [("postgres.dump", "checksum does not match the manifest")])

    def test_a_payload_packed_wrongly_is_found_though_its_recorded_checksum_matches(self) -> None:
        import hashlib

        content = os.urandom(300_000) + bytes(40_000_000)
        good = gzip.compress(content, 1)
        flipped = bytearray(good)
        flipped[1000] ^= 2
        cases = {"good": (good, ""), "flipped": (bytes(flipped), "damaged when it was packed"), "short": (good[:-20], "ends too early")}
        for label, (payload, reason) in cases.items():
            with self.subTest(label), tempfile.TemporaryDirectory() as tmp:
                manifest = {"schema": prism_backup.MANIFEST_SCHEMA, "checksums": {"stores.tar.gz": hashlib.sha256(payload).hexdigest()}}
                archive = self._archive(tmp, manifest, {"stores.tar.gz": payload})
                with contextlib.redirect_stdout(io.StringIO()) as shown:
                    self.assertEqual(prism_backup.verify(argparse.Namespace(archive=archive)), 1 if reason else 0)
                self.assertIn(reason, shown.getvalue())

    def test_runs_standalone_without_prism_deploy(self) -> None:
        """`git show <tag>:scripts/prism_backup.py` must be enough to verify."""
        import hashlib

        with tempfile.TemporaryDirectory() as tmp:
            alone = Path(tmp) / "tool"
            alone.mkdir()
            shutil.copy2(Path(prism_backup.__file__), alone / "prism_backup.py")
            dump = b"dump"
            manifest = {
                "schema": prism_backup.MANIFEST_SCHEMA,
                "checksums": {"postgres.dump": hashlib.sha256(dump).hexdigest()},
            }
            archive = self._archive(tmp, manifest, {"postgres.dump": dump})
            result = subprocess.run(
                [sys.executable, "-I", str(alone / "prism_backup.py"), "verify", str(archive)],
                capture_output=True,
                text=True,
                cwd=tmp,
                env={"PYTHONIOENCODING": "ascii"},
                check=False,
            )
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertIn("Archive is intact", result.stdout)


class RestoreExtrasTests(unittest.TestCase):
    def test_signing_key_caddy_data_and_config_are_restored(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            source = make_deployment(tmp)
            output = Path(tmp) / "out.tar.gz"
            CreateTests()._create(source, output)

            target = Path(tmp) / "target"
            shutil.copytree(source, target)
            (target / "data/secrets/release-signing.key").write_text("replaced", encoding="utf-8")
            (target / "sites/wiki.caddy").write_text("changed", encoding="utf-8")
            shutil.rmtree(target / "data/projects")
            (target / "data/projects").mkdir()

            calls: list[list[str]] = []
            caddy_stdin: list[bytes] = []

            def fake_run(command, cwd, *, capture=False):
                calls.append(command)
                verb = compose_verb(command)
                if verb == "config" and "--format" in command:
                    return subprocess.CompletedProcess(command, 0, stdout=full_config_json(target), stderr=b"")
                if verb == "config":
                    return subprocess.CompletedProcess(command, 0, stdout=b"backend\nfrontend\ncaddy\n", stderr=b"")
                if verb == "exec":
                    return subprocess.CompletedProcess(command, 0, stdout=b"7 2\n", stderr=b"")
                return subprocess.CompletedProcess(command, 0, stdout=b"", stderr=b"")

            def fake_subprocess_run(command, **kwargs):
                calls.append(command)
                if "--entrypoint" in command:
                    caddy_stdin.append(kwargs["stdin"].read())
                return subprocess.CompletedProcess(command, 0)

            args = argparse.Namespace(
                root=target, archive=output, env_file=None, compose_file=None, yes=True, with_config=True
            )
            with patch.object(prism_backup, "run", fake_run), patch.object(
                prism_backup.subprocess, "run", fake_subprocess_run
            ), contextlib.redirect_stdout(io.StringIO()) as out:
                code = prism_backup.restore(args)

            self.assertEqual(code, 0, out.getvalue())
            self.assertEqual((target / "data/secrets/release-signing.key").read_text(encoding="utf-8"), "signing")
            self.assertEqual((target / "data/projects/Board/Board.kicad_pcb").read_text(encoding="utf-8"), "board")
            self.assertEqual((target / "sites/wiki.caddy").read_text(encoding="utf-8"), "wiki.example.com {}\n")
            self.assertEqual(caddy_stdin, [CADDY_VOLUME])
            stop = next(call for call in calls if compose_verb(call) == "stop")
            self.assertIn("caddy", stop)
            self.assertEqual([p.name for p in target.iterdir() if p.name.startswith(".prism-")], [])

    def test_config_is_kept_unless_asked(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            source = make_deployment(tmp)
            output = Path(tmp) / "out.tar.gz"
            CreateTests()._create(source, output)
            (source / "sites/wiki.caddy").write_text("changed", encoding="utf-8")

            def fake_run(command, cwd, *, capture=False):
                verb = compose_verb(command)
                if verb == "config" and "--format" in command:
                    return subprocess.CompletedProcess(command, 0, stdout=full_config_json(source, caddy=False), stderr=b"")
                return subprocess.CompletedProcess(command, 0, stdout=b"", stderr=b"")

            args = argparse.Namespace(root=source, archive=output, env_file=None, compose_file=None, yes=True)
            with patch.object(prism_backup, "run", fake_run), patch.object(
                prism_backup.subprocess, "run", lambda command, **kw: subprocess.CompletedProcess(command, 0)
            ), contextlib.redirect_stdout(io.StringIO()) as out:
                code = prism_backup.restore(args)

            self.assertEqual(code, 0, out.getvalue())
            self.assertEqual((source / "sites/wiki.caddy").read_text(encoding="utf-8"), "changed")
            self.assertIn("--with-config", out.getvalue())


if __name__ == "__main__":
    unittest.main()
