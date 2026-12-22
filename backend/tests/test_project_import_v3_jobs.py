from __future__ import annotations

import asyncio
import hashlib
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest import mock

from app.services import job_service
from app.services import catalog_worker_tasks, project_import_followups, project_import_service
from app.services.design_bundle.errors import DesignDataPending
from app.services.git_failures import GitAccessError, describe_git_failure
from app.services.job_runtime import JobCancelled, PermanentJobError
from app.services.git_remote_url import RemoteUrlError
from in_memory_jobs import InMemoryJobService, run_attempt


class ProjectImportV3JobTests(unittest.TestCase):
    def test_cached_thumbnail_metadata_uses_content_digest(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            thumbnail_dir = root / "assets" / "thumbnail"
            thumbnail_dir.mkdir(parents=True)
            thumbnail = thumbnail_dir / "thumbnail.abc.webp"
            thumbnail.write_bytes(b"webp-payload")
            resolved = SimpleNamespace(
                schematic=None,
                pcb=None,
                thumbnail_dir=str(thumbnail_dir),
                jobset_path=None,
                design_outputs_dir=None,
            )
            with mock.patch.object(
                project_import_service.path_config_service,
                "resolve_paths",
                return_value=resolved,
            ):
                cached = project_import_service.resolve_cached_paths(str(root))

        self.assertEqual(
            cached["thumbnail_digest"],
            hashlib.sha256(b"webp-payload").hexdigest(),
        )
        self.assertEqual(cached["thumbnail_media_type"], "image/webp")
        self.assertEqual(cached["thumbnail_size_bytes"], len(b"webp-payload"))
        self.assertEqual(
            cached["thumbnail_rel"],
            "assets/thumbnail/thumbnail.abc.webp",
        )

    def test_sync_enqueue_uses_repository_write_lock(self) -> None:
        with (
            mock.patch.object(
                project_import_service.workspace,
                "get_project_by_id",
                return_value={"id": "project-1", "repo_id": "repo-1"},
            ),
            mock.patch.object(
                job_service.jobs,
                "enqueue",
                return_value={"job_id": "job-sync"},
            ) as enqueue,
        ):
            job_id = project_import_service.start_sync_job(
                "project-1",
                requested_by="designer@example.com",
            )

        self.assertEqual(job_id, "job-sync")
        call = enqueue.call_args
        self.assertEqual(call.args[0], "project_sync")
        self.assertEqual(
            call.kwargs["locks"],
            [{"key": "repository:repo-1", "mode": "write"}],
        )

    def test_import_enqueue_uses_import_slot_and_repository_write_lock(self) -> None:
        with mock.patch.object(
            job_service.jobs,
            "enqueue",
            return_value={"job_id": "job-import"},
        ) as enqueue:
            job_id = project_import_service.start_import_job(
                "https://example.com/boards.git",
                "type2",
                ["boards/a", "boards/b"],
                requested_by="designer@example.com",
            )

        self.assertEqual(job_id, "job-import")
        call = enqueue.call_args
        self.assertEqual(call.args[0], "project_import")
        self.assertEqual(call.kwargs["resources"]["import"], 1)
        self.assertEqual(call.kwargs["locks"][0]["mode"], "write")
        self.assertEqual(call.kwargs["max_attempts"], 1)
        self.assertEqual(call.kwargs["requested_by"], "designer@example.com")

    def test_private_github_https_falls_back_to_workspace_ssh(self) -> None:
        https = project_import_service.parse_remote_url(
            "https://github.com/example/private-board"
        )
        credential_error = GitAccessError(
            "HTTPS credentials required", reason="credentials-required"
        )
        with mock.patch.object(
            project_import_service.git_remote_access,
            "list_remote_branches",
            side_effect=[credential_error, (["main"], "main")],
        ) as list_branches:
            resolved, branches, default_branch = (
                project_import_service.git_remote_access.resolve_remote_access(https)
            )

        self.assertEqual(resolved.url, "git@github.com:example/private-board.git")
        self.assertEqual(branches, ["main"])
        self.assertEqual(default_branch, "main")
        self.assertEqual(
            [call.args[0].url for call in list_branches.call_args_list],
            [
                "https://github.com/example/private-board",
                "git@github.com:example/private-board.git",
            ],
        )

    def test_successful_https_access_does_not_switch_transport(self) -> None:
        https = project_import_service.parse_remote_url(
            "https://github.com/example/public-board.git"
        )
        with mock.patch.object(
            project_import_service.git_remote_access,
            "list_remote_branches",
            return_value=(["main"], "main"),
        ) as list_branches:
            resolved, _branches, _default_branch = (
                project_import_service.git_remote_access.resolve_remote_access(https)
            )

        self.assertIs(resolved, https)
        list_branches.assert_called_once_with(https)

    def test_ssh_diagnostic_replaces_generic_https_credential_error(self) -> None:
        https = project_import_service.parse_remote_url(
            "https://github.com/example/private-board"
        )
        with mock.patch.object(
            project_import_service.git_remote_access,
            "list_remote_branches",
            side_effect=[
                GitAccessError("HTTPS credentials required", reason="credentials-required"),
                GitAccessError("SSH key refused", reason="ssh-key-not-authorized"),
            ],
        ):
            with self.assertRaises(GitAccessError) as caught:
                project_import_service.git_remote_access.resolve_remote_access(https)

        self.assertEqual(caught.exception.reason, "ssh-key-not-authorized")

    def test_analyze_handler_returns_legacy_compatible_result_shape(self) -> None:
        progress_updates: list[dict[str, object]] = []
        context = SimpleNamespace(
            payload={"repo_url": "https://example.com/boards.git"},
            check_cancelled=mock.Mock(),
            progress=lambda **values: progress_updates.append(values),
        )
        repository = mock.Mock()
        projects = [
            project_import_service.DiscoveredProject(
                name="board",
                relative_path=".",
                full_path="",
                has_schematic=True,
                has_pcb=True,
            )
        ]
        with (
            mock.patch.object(
                project_import_service.Repo,
                "clone_from",
                return_value=repository,
            ),
            mock.patch.object(
                project_import_service,
                "discover_projects_from_repo",
                return_value=projects,
            ),
            mock.patch.object(
                project_import_service.git_remote_access,
                "list_remote_branches",
                return_value=(["main", "release/v2"], "main"),
            ),
            mock.patch.object(
                project_import_service, "find_existing_repository", return_value=None
            ),
        ):
            result = project_import_service.run_project_analyze_job_v3(context)

        self.assertEqual(result.details["result"]["import_type"], "type1")
        self.assertEqual(result.details["result"]["projects"][0]["name"], "board")
        self.assertEqual(result.details["result"]["default_branch"], "main")
        self.assertEqual(progress_updates[-1]["stage"], "discover-projects")

    def test_import_handler_registers_type1_project_in_worker(self) -> None:
        progress_updates: list[dict[str, object]] = []
        with tempfile.TemporaryDirectory() as temporary:
            project_root = Path(temporary)
            context = SimpleNamespace(
                payload={
                    "repo_url": "https://example.com/boards.git",
                    "import_type": "type1",
                    "selected_paths": [],
                },
                check_cancelled=mock.Mock(),
                progress=lambda **values: progress_updates.append(values),
            )

            def clone(_url: str, target: str, **_kwargs: object) -> object:
                Path(target).mkdir(parents=True)
                return mock.Mock()

            discovered = [
                project_import_service.DiscoveredProject(
                    name="boards",
                    relative_path=".",
                    full_path="",
                    has_schematic=True,
                    has_pcb=True,
                )
            ]

            with (
                mock.patch.object(
                    project_import_service.project_service,
                    "PROJECTS_ROOT",
                    str(project_root),
                ),
                mock.patch.object(
                    project_import_service,
                    "find_existing_repository",
                    return_value=None,
                ),
                mock.patch.object(
                    project_import_service,
                    "discover_projects_from_repo",
                    return_value=discovered,
                ),
                mock.patch.object(
                    project_import_service.Repo,
                    "clone_from",
                    side_effect=clone,
                ),
                mock.patch.object(
                    project_import_service, "start_thumbnail_job", return_value=None
                ),
                mock.patch.object(
                    project_import_service,
                    "resolve_cached_paths",
                    return_value={"schematic_rel": "board.kicad_sch"},
                ),
                mock.patch.object(
                    project_import_service.workspace,
                    "register_repository",
                    return_value="repo-1",
                ) as register_repository,
                mock.patch.object(
                    project_import_service.workspace,
                    "register_project",
                    return_value="project-1",
                ) as register_project,
            ):
                result = project_import_service.run_project_import_job_v3(context)

        self.assertEqual(result.details["project_ids"], ["project-1"])
        register_repository.assert_called_once()
        register_project.assert_called_once()
        # Renders are queued after registration, so that is the closing stage.
        self.assertEqual(progress_updates[-1]["stage"], "queue-thumbnails")

    def test_a_cancel_during_registration_keeps_the_registered_checkout(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            projects_root = Path(temporary) / "projects"
            projects_root.mkdir()
            cancel = {"requested": False}

            def check_cancelled() -> None:
                if cancel["requested"]:
                    raise JobCancelled("Cancellation requested")

            context = SimpleNamespace(
                payload={
                    "repo_url": "https://example.com/boards.git",
                    "import_type": "type2",
                    "selected_paths": ["hardware/a", "hardware/b"],
                },
                check_cancelled=check_cancelled,
                progress=lambda **values: None,
            )
            discovered = [
                project_import_service.DiscoveredProject(
                    name="a",
                    relative_path="hardware/a",
                    full_path="",
                    has_schematic=True,
                    has_pcb=True,
                ),
                project_import_service.DiscoveredProject(
                    name="b",
                    relative_path="hardware/b",
                    full_path="",
                    has_schematic=True,
                    has_pcb=True,
                ),
            ]
            target = projects_root / "type2" / "boards"
            project_ids = iter(["project-1", "project-2"])

            def clone(_url: str, target_path: str, **_kwargs: object) -> object:
                Path(target_path).mkdir(parents=True)
                return mock.Mock()

            def register_project(**_kwargs: object) -> str:
                project_id = next(project_ids)
                # The user cancels after the first row exists; the second
                # project must still be registered rather than abandoning a
                # half-registered checkout.
                cancel["requested"] = True
                return project_id

            with (
                mock.patch.object(
                    project_import_service.project_service,
                    "PROJECTS_ROOT",
                    str(projects_root),
                ),
                mock.patch.object(
                    project_import_service,
                    "find_existing_repository",
                    return_value=None,
                ),
                mock.patch.object(
                    project_import_service,
                    "discover_projects_from_repo",
                    return_value=discovered,
                ),
                mock.patch.object(
                    project_import_service.Repo,
                    "clone_from",
                    side_effect=clone,
                ),
                mock.patch.object(
                    project_import_service.repo_hydration, "hydrate", return_value={}
                ),
                mock.patch.object(
                    project_import_service,
                    "resolve_cached_paths",
                    return_value={},
                ),
                mock.patch.object(
                    project_import_service.workspace,
                    "register_repository",
                    return_value="repo-1",
                ),
                mock.patch.object(
                    project_import_service.workspace,
                    "register_project",
                    side_effect=register_project,
                ) as register,
                mock.patch.object(
                    project_import_service,
                    "schedule_import_follow_ups",
                    return_value=[],
                ),
            ):
                result = project_import_service.run_project_import_job_v3(context)

                self.assertEqual(
                    result.details["project_ids"], ["project-1", "project-2"]
                )
                self.assertEqual(register.call_count, 2)
                self.assertTrue(target.is_dir())


class ImportHandlerReDerivesClientClaims(unittest.TestCase):
    """The import job trusts the repository, not the request body."""

    def _run(self, payload: dict[str, object], discovered: list[object]) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            context = SimpleNamespace(
                payload=payload,
                check_cancelled=mock.Mock(),
                progress=lambda **values: None,
            )

            def clone(_url: str, target: str, **_kwargs: object) -> object:
                Path(target).mkdir(parents=True, exist_ok=True)
                return mock.Mock()

            with (
                mock.patch.object(
                    project_import_service.project_service,
                    "PROJECTS_ROOT",
                    temporary,
                ),
                mock.patch.object(
                    project_import_service,
                    "find_existing_repository",
                    return_value=None,
                ),
                mock.patch.object(
                    project_import_service,
                    "discover_projects_from_repo",
                    return_value=discovered,
                ),
                mock.patch.object(
                    project_import_service.Repo, "clone_from", side_effect=clone
                ),
            ):
                project_import_service.run_project_import_job_v3(context)

    def test_rejects_selected_paths_that_are_not_discovered_projects(self) -> None:
        # A crafted request must not be able to register a directory outside the
        # checkout, or any directory that is not actually a KiCad project.
        discovered = [
            project_import_service.DiscoveredProject(
                name="board-a",
                relative_path="hardware/board-a",
                full_path="",
                has_schematic=True,
                has_pcb=True,
            ),
            project_import_service.DiscoveredProject(
                name="board-b",
                relative_path="hardware/board-b",
                full_path="",
                has_schematic=True,
                has_pcb=True,
            ),
        ]
        with self.assertRaises(ValueError) as caught:
            self._run(
                {
                    "repo_url": "https://example.com/boards.git",
                    "import_type": "type2",
                    "selected_paths": ["../../../etc"],
                },
                discovered,
            )
        self.assertIn("not KiCad projects", str(caught.exception))

    def test_rejects_a_repository_with_no_kicad_projects(self) -> None:
        with self.assertRaises(ValueError) as caught:
            self._run(
                {
                    "repo_url": "https://example.com/boards.git",
                    "import_type": "type1",
                    "selected_paths": [],
                },
                [],
            )
        self.assertIn("No KiCad projects found", str(caught.exception))

    def test_rejects_a_clone_url_that_would_reach_a_remote_helper(self) -> None:
        # Defence in depth: the payload is re-validated in the worker, not only
        # at the point the job was enqueued.
        with self.assertRaises(RemoteUrlError):
            self._run(
                {
                    "repo_url": "ext::sh -c 'id'",
                    "import_type": "type1",
                    "selected_paths": [],
                },
                [],
            )


class EnqueueValidatesRemoteUrls(unittest.TestCase):
    def test_analyze_rejects_a_dangerous_url_before_queueing(self) -> None:
        with mock.patch.object(job_service.jobs, "enqueue") as enqueue:
            with self.assertRaises(RemoteUrlError):
                project_import_service.start_analyze_job("ext::sh -c 'id'")
        enqueue.assert_not_called()

    def test_import_rejects_a_dangerous_url_before_queueing(self) -> None:
        with mock.patch.object(job_service.jobs, "enqueue") as enqueue:
            with self.assertRaises(RemoteUrlError):
                project_import_service.start_import_job(
                    "file:///etc", "type1", None
                )
        enqueue.assert_not_called()

    def test_equivalent_urls_take_the_same_repository_lock(self) -> None:
        # Otherwise two spellings of one remote could clone concurrently into
        # the same target directory.
        with mock.patch.object(
            job_service.jobs,
            "enqueue",
            return_value={"job_id": "job-1"},
        ) as enqueue:
            project_import_service.start_analyze_job("git@github.com:org/repo.git")
            project_import_service.start_analyze_job("https://github.com/org/repo")

        first, second = enqueue.call_args_list
        self.assertEqual(
            first.kwargs["locks"][0]["key"], second.kwargs["locks"][0]["key"]
        )

    def test_analyze_enqueue_records_authenticated_requester(self) -> None:
        with mock.patch.object(
            job_service.jobs,
            "enqueue",
            return_value={"job_id": "job-1"},
        ) as enqueue:
            project_import_service.start_analyze_job(
                "git@github.com:org/repo.git",
                requested_by="rhythm@pixxel.co.in",
            )

        self.assertEqual(
            enqueue.call_args.kwargs["requested_by"], "rhythm@pixxel.co.in"
        )


class WaitForDesignDataTests(unittest.TestCase):
    """A job that needs the design bundle outlasts a build longer than its attempts."""

    def _attempts(self, kind: str, handler, worker_pool: str = "prism") -> InMemoryJobService:
        service = InMemoryJobService()
        job_id = service.enqueue(kind, {"project_id": "p1"}, worker_pool=worker_pool, max_attempts=2)["job_id"]
        with tempfile.TemporaryDirectory() as root:
            for _ in range(5):
                self.assertIsNotNone(service.claim("w", worker_pool=worker_pool), service.rows[job_id])
                run_attempt(service, job_id, "w", handler, state_root=Path(root))
        self.assertEqual(service.rows[job_id]["status"], "retry_wait")
        self.assertEqual(service.rows[job_id]["error_code"], "design-data-pending")
        return service

    def test_metadata_waits_for_the_import_s_design_bundle(self) -> None:
        with tempfile.TemporaryDirectory() as project, mock.patch.object(
            project_import_service.workspace,
            "get_project_by_id",
            return_value={"id": "p1", "path": project, "project_file_rel": "p.kicad_pro"},
        ), mock.patch(
            "app.services.project_metadata_service.refresh_project_metadata",
            side_effect=DesignDataPending(["board"]),
        ):
            self._attempts("project_metadata", project_import_service.run_project_metadata_job_v3)

    def test_a_catalog_scan_waits_for_the_design_bundle(self) -> None:
        with mock.patch.dict(
            catalog_worker_tasks.HANDLERS, {"scan": mock.Mock(side_effect=DesignDataPending(["board"]))}
        ), mock.patch.object(catalog_worker_tasks, "catalog_service"), mock.patch.object(
            catalog_worker_tasks, "artifact_store"
        ), mock.patch.object(catalog_worker_tasks, "_adopt_queued_envelope"):
            self._attempts("scan", catalog_worker_tasks.run_catalog_job_v3, worker_pool="catalog")


class RetryImportFollowUpsTests(unittest.TestCase):
    def _retry(self, *, project: object, bundle_job: str | None, other_job: str | None = "job"):
        from app.api import project_import_followups as route

        with (
            mock.patch.object(project_import_followups.workspace, "get_project_by_id", return_value=project),
            mock.patch("app.core.config.settings.PRISM_DESIGN_BUNDLE_AUTO_BUILD", True),
            mock.patch("app.services.design_bundle.jobs.start_design_bundle_job", return_value=bundle_job) as start,
            mock.patch.object(project_import_service, "start_project_metadata_job", return_value=other_job),
            mock.patch.object(project_import_service, "start_thumbnail_job", return_value=other_job),
            mock.patch.object(route, "get_project_for_role_or_404"),
        ):
            user = SimpleNamespace(role="designer", email="")
            return asyncio.run(route.retry_project_import_follow_ups("p1", user)), start

    def test_design_data_that_is_already_built_is_not_an_error(self) -> None:
        answer, start = self._retry(project={"id": "p1"}, bundle_job=None)
        self.assertEqual((answer["status"], answer["message"]), ("queued", "Import follow-ups queued"))
        self.assertEqual(
            answer["follow_ups"][0], {"project_id": "p1", "operation": "design_bundle", "status": "skipped"}
        )
        # Asking again is a deliberate retry of a build that failed.
        self.assertTrue(start.call_args.kwargs["retry_failed"])

    def test_a_missing_project_is_still_reported(self) -> None:
        answer, _ = self._retry(project=None, bundle_job=None, other_job=None)
        self.assertEqual(answer["status"], "failed")
        self.assertEqual({item["error"] for item in answer["follow_ups"]}, {"Project not found"})


if __name__ == "__main__":
    unittest.main()


class _FakeGitError(Exception):
    def __init__(self, stderr: str) -> None:
        super().__init__(stderr)
        self.stderr = stderr


class AccessFailureErrorCodeTests(unittest.TestCase):
    """The job status carries the access-failure flag as its error code."""

    def _analyze_failing_with(self, error: BaseException) -> BaseException:
        context = SimpleNamespace(
            payload={"repo_url": "https://example.com/boards.git"},
            check_cancelled=mock.Mock(),
            progress=lambda **values: None,
        )
        with mock.patch.object(
            project_import_service.git_remote_access, "resolve_remote_access", side_effect=error
        ):
            with self.assertRaises(BaseException) as caught:
                project_import_service.run_project_analyze_job_v3(context)
        return caught.exception

    def test_access_failure_fails_the_job_with_the_git_access_code(self) -> None:
        reason, message = describe_git_failure(_FakeGitError("remote: Repository not found."))
        raised = self._analyze_failing_with(GitAccessError(message, reason=reason))

        self.assertIsInstance(raised, PermanentJobError)
        self.assertEqual(raised.code, project_import_service.GIT_ACCESS_ERROR_CODE)
        self.assertEqual(str(raised), message)

    def test_other_failures_keep_their_own_error(self) -> None:
        raised = self._analyze_failing_with(ValueError("Branch 'x' does not exist on this remote"))

        self.assertIsInstance(raised, ValueError)
        self.assertNotIsInstance(raised, PermanentJobError)

    def test_import_handler_is_classified_too(self) -> None:
        reason, message = describe_git_failure(_FakeGitError("Host key verification failed."))
        context = SimpleNamespace(
            payload={"repo_url": "https://example.com/boards.git"},
            check_cancelled=mock.Mock(),
            progress=lambda **values: None,
        )
        with mock.patch.object(
            project_import_service,
            "parse_remote_url",
            side_effect=GitAccessError(message, reason=reason),
        ):
            with self.assertRaises(PermanentJobError) as caught:
                project_import_service.run_project_import_job_v3(context)
        self.assertEqual(caught.exception.code, "git_access")

