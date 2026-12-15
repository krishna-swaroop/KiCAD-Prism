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

from app.services import kicad_project_locator, path_config_service, project_service  # noqa: E402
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


if __name__ == "__main__":
    unittest.main()
