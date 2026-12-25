"""Working-tree settings paths may not reach outside the project's repository.

``.prism.json`` is written by whoever commits to an imported repository. Its
paths are resolved against the checkout on the server, so ``"readme":
"/etc/hosts"``, ``"documentation": "/"`` or a committed symlink pointing out
must resolve to nothing rather than to the server's own files. Paths elsewhere
in the same repository (``../README.md`` from a subproject) still work.
"""

from __future__ import annotations

import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

REPO_ROOT = Path(__file__).resolve().parents[1]
if str(REPO_ROOT) not in sys.path:  # pragma: no cover - import bootstrap
    sys.path.insert(0, str(REPO_ROOT))

from fastapi import HTTPException  # noqa: E402

from app.api._helpers import resolve_path_within_root  # noqa: E402
from app.services import file_service, kicad_project_locator, path_config_service, project_service  # noqa: E402
from app.services.path_config_service import PathConfig  # noqa: E402


class SettingsPathsStayInRepoTests(unittest.TestCase):
    def setUp(self) -> None:
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        base = Path(tmp.name).resolve()
        self.outside = base / "server"
        self.repo = base / "repo"
        self.project = self.repo / "kicad"
        for relative, text in {
            "server/secret.env": "SESSION_SECRET=do-not-show\n",
            "server/board.kicad_sch": "(kicad_sch)\n",
            "server/other.kicad_pro": "{}\n",
            "repo/README.md": "# Root readme\n",
            "repo/docs/guide.md": "Guide\n",
            "repo/kicad/board.kicad_pro": "{}\n",
            "repo/kicad/board.kicad_sch": "(kicad_sch)\n",
        }.items():
            path = base / relative
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(text)
        subprocess.run(["git", "init", "-q", str(self.repo)], check=True)
        os.symlink(self.outside / "secret.env", self.project / "linked.md")
        os.symlink(self.outside, self.project / "linked-dir")

    def _resolve(self, **paths: str) -> path_config_service.ResolvedPaths:
        return path_config_service.resolve_paths(str(self.project), PathConfig(**paths))

    def test_paths_elsewhere_in_the_repository_still_resolve(self) -> None:
        resolved = self._resolve(readme="../README.md", documentation="../docs", schematic="*.kicad_sch")
        self.assertEqual(Path(resolved.readme_path).resolve(), self.repo / "README.md")
        self.assertEqual(Path(resolved.documentation_dir).resolve(), self.repo / "docs")
        self.assertEqual(Path(resolved.schematic).resolve(), self.project / "board.kicad_sch")

    def test_an_absolute_path_outside_the_repository_resolves_to_nothing(self) -> None:
        resolved = self._resolve(readme=str(self.outside / "secret.env"), documentation="/")
        self.assertIsNone(resolved.readme_path)
        self.assertIsNone(resolved.documentation_dir)

    def test_a_relative_path_that_climbs_out_resolves_to_nothing(self) -> None:
        resolved = self._resolve(
            readme="../../server/secret.env",
            documentation="../..",
            designOutputs="../../server",
            jobset="../../server/secret.env",
        )
        self.assertIsNone(resolved.readme_path)
        self.assertIsNone(resolved.documentation_dir)
        self.assertIsNone(resolved.design_outputs_dir)
        self.assertIsNone(resolved.jobset_path)

    def test_a_committed_symlink_pointing_out_resolves_to_nothing(self) -> None:
        resolved = self._resolve(readme="linked.md", documentation="linked-dir")
        self.assertIsNone(resolved.readme_path)
        self.assertIsNone(resolved.documentation_dir)

    def test_a_glob_reaching_out_matches_nothing(self) -> None:
        for pattern in ("../../server/*.kicad_sch", str(self.outside / "*.kicad_sch")):
            with self.subTest(pattern=pattern):
                resolved = self._resolve(schematic=pattern, pcb=pattern)
                self.assertIsNone(resolved.schematic)
                self.assertIsNone(resolved.pcb)

    def test_validation_reports_a_path_outside_the_repository(self) -> None:
        result = path_config_service.validate_config(
            str(self.project), PathConfig(readme="../../server/secret.env", documentation="../docs")
        )
        self.assertNotIn("readme", result["resolved"])
        self.assertIn("documentation", result["resolved"])
        self.assertTrue(any(error.startswith("readme:") for error in result["errors"]))
        self.assertNotIn(str(self.outside), " ".join(map(str, result["resolved"].values())))

    def test_a_project_file_outside_the_repository_is_not_chosen(self) -> None:
        config = PathConfig(pcb="../../server/other.kicad_pcb")
        with patch.object(path_config_service, "get_path_config", return_value=config):
            found = kicad_project_locator.find_kicad_project(str(self.project), anchor="../../server/other.kicad_pro")
        self.assertEqual(found.resolve(), self.project / "board.kicad_pro")

    def test_the_recorded_repository_root_is_used_when_given(self) -> None:
        project = SimpleNamespace(path=str(self.project), parent_repo_path=str(self.project), anchor=None)
        with patch.object(project_service, "project_anchor", return_value=None):
            resolved = project_service.resolved_paths_for(project, PathConfig(readme="../README.md"))
        self.assertIsNone(resolved.readme_path)

    def test_without_a_git_checkout_the_project_folder_is_the_limit(self) -> None:
        (self.repo / ".git").rename(self.repo / "not-git")
        self.assertEqual(path_config_service.repository_root(self.project), self.project)
        self.assertIsNone(self._resolve(readme="../README.md").readme_path)


    def test_a_page_that_cannot_resolve_is_refused_not_an_error(self) -> None:
        os.symlink("loop.md", self.project / "loop.md")
        for path in ("loop.md", "loop.md/page.md", "bad\0name.md", "x" * 400, "../../server/secret.env", "linked.md"):
            with self.subTest(path=path), self.assertRaises(HTTPException) as refused:
                resolve_path_within_root(str(self.project), path, invalid_detail="Invalid file path")
            self.assertEqual((refused.exception.status_code, refused.exception.detail), (400, "Invalid file path"))


    def test_a_listing_leaves_out_links_that_cannot_be_opened(self) -> None:
        docs = self.repo / "docs"
        (docs / "part").mkdir()
        (docs / "part" / "one.md").write_text("One\n")
        for name, target in {
            "loop.md": "loop.md", "missing.md": "nowhere.md", "secret.md": self.outside / "secret.env",
            "server": self.outside, "all": ".", "part/up": "..", "same.md": "guide.md", "again": "part",
        }.items():
            os.symlink(target, docs / name)
        listed = {item.path for item in file_service.get_files_recursive(str(docs))}
        self.assertEqual(listed, {"guide.md", "same.md", "part", "part/one.md", "again", "again/one.md"})
        for item in file_service.get_files_recursive(str(docs)):
            resolve_path_within_root(str(docs), item.path, invalid_detail="Invalid file path")

    def test_folders_that_link_to_each_other_do_not_multiply(self) -> None:
        docs = self.repo / "web"
        names = [f"f{index}" for index in range(12)]
        for name in names:
            (docs / name).mkdir(parents=True)
            (docs / name / "page.md").write_text("Page\n")
        for name in names:
            for other in names:
                if other != name:
                    os.symlink(f"../{other}", docs / name / f"to-{other}")
        with patch.object(file_service, "LINKED_ENTRY_LIMIT", 500):
            listed = {item.path for item in file_service.get_files_recursive(str(docs))}
        self.assertLessEqual({f"{name}/page.md" for name in names}, listed)
        self.assertLessEqual(len(listed), 2 * len(names) + 500)

    def test_a_long_chain_of_linked_folders_ends(self) -> None:
        docs = self.repo / "chain"
        for index in range(1500):
            (docs / f"f{index}").mkdir(parents=True)
            os.symlink(f"../f{index + 1}", docs / f"f{index}" / "next")
        with patch.object(file_service, "LINKED_ENTRY_LIMIT", 5000):
            listed = {item.path for item in file_service.get_files_recursive(str(docs))}
        self.assertLessEqual({f"f{index}" for index in range(1500)}, listed)
        self.assertLessEqual(len(listed), 1500 + 5000)

    def test_every_link_to_a_shared_folder_is_listed(self) -> None:
        docs = self.repo / "shared-docs"
        for name in ("shared", "revA", "revB"):
            (docs / name).mkdir(parents=True)
        (docs / "shared" / "one.png").write_text("png")
        for name in ("revA", "revB"):
            os.symlink("../shared", docs / name / "images")
        os.symlink("revB", docs / "latest")
        listed = {item.path for item in file_service.get_files_recursive(str(docs))}
        self.assertLessEqual({f"{name}/images/one.png" for name in ("revA", "revB", "latest")}, listed)

    def test_a_docs_folder_that_is_a_link_still_lists(self) -> None:
        os.symlink("docs", self.repo / "linked-docs")
        self.assertEqual(len(file_service.get_files_recursive(str(self.repo / "linked-docs"))), 1)


if __name__ == "__main__":
    unittest.main()
