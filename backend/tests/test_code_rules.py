"""Repository rules that used to live as prose in AGENTS.md files.

Each test is one rule. Where the tree already breaks a rule, the known sites are
listed exactly: fixing one means deleting it from the list, and a new site fails.
Standard library only, so the Catalog architecture job runs it without a venv.
"""

from __future__ import annotations

import ast
import io
import re
import tokenize
import unittest
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
APP = REPO / "backend" / "app"


def _py(root: Path) -> list[Path]:
    return sorted(p for p in root.rglob("*.py") if "__pycache__" not in p.parts)


def _rel(path: Path) -> str:
    return path.relative_to(REPO).as_posix()


def _tree(path: Path) -> ast.AST:
    return ast.parse(path.read_text(encoding="utf-8"), filename=str(path))


def _code_without_comments(path: Path) -> str:
    """The source with comments and docstring-like strings dropped."""
    out: list[str] = []
    tokens = tokenize.generate_tokens(io.StringIO(path.read_text(encoding="utf-8")).readline)
    for tok in tokens:
        if tok.type in (tokenize.COMMENT, tokenize.STRING):
            continue
        out.append(tok.string)
    return " ".join(out)


def _imports(tree: ast.AST) -> set[str]:
    names: set[str] = set()
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            names.update(alias.name for alias in node.names)
        elif isinstance(node, ast.ImportFrom) and node.module:
            names.add(node.module)
            names.update(f"{node.module}.{alias.name}" for alias in node.names)
    return names


class ErrorResponseRules(unittest.TestCase):
    # Exception text can carry credentials (database URLs, tokens). Services raise
    # typed errors that app/core/errors.py renders; routes never echo `str(exc)`.
    KNOWN = {
        "backend/app/api/remote_provider.py",
        "backend/app/api/supply_release.py",
    }

    def test_no_route_puts_exception_text_in_a_response(self) -> None:
        found: set[str] = set()
        for path in _py(APP / "api"):
            for node in ast.walk(_tree(path)):
                if not isinstance(node, ast.Call):
                    continue
                for kw in node.keywords:
                    if kw.arg != "detail":
                        continue
                    value = kw.value
                    if isinstance(value, ast.Call) and getattr(value.func, "id", "") in {"str", "repr"} and value.args:
                        if isinstance(value.args[0], ast.Name):
                            found.add(_rel(path))
                    if isinstance(value, ast.JoinedStr) and any(
                        isinstance(part, ast.FormattedValue) and isinstance(part.value, ast.Name)
                        and part.value.id in {"e", "exc", "err", "error", "exception"}
                        for part in value.values
                    ):
                        found.add(_rel(path))
        self.assertEqual(found, self.KNOWN)


class AccessControlRules(unittest.TestCase):
    # Who may do what is decided in app/core/policy.py; routes ask it instead of
    # comparing roles or emails inline.
    KNOWN = {
        "backend/app/api/remote_provider.py",
        "backend/app/api/search_parts.py",
        "backend/app/api/supply_bom_comments.py",
        "backend/app/api/supply_connectors.py",
    }

    def test_routes_do_not_compare_roles_or_emails_inline(self) -> None:
        found: set[str] = set()
        for path in _py(APP / "api"):
            for node in ast.walk(_tree(path)):
                if not isinstance(node, ast.Compare):
                    continue
                for side in [node.left, *node.comparators]:
                    if isinstance(side, ast.Attribute) and side.attr in {"role", "email"}:
                        found.add(_rel(path))
        self.assertEqual(found, self.KNOWN)

    def test_git_host_keys_are_never_accepted_on_first_use(self) -> None:
        for path in _py(APP):
            tree = _tree(path)
            docstrings = {
                id(node.value) for node in ast.walk(tree)
                if isinstance(node, ast.Expr) and isinstance(node.value, ast.Constant)
            }
            with self.subTest(path=_rel(path)):
                self.assertFalse([
                    node.lineno for node in ast.walk(tree)
                    if isinstance(node, ast.Constant) and isinstance(node.value, str)
                    and "accept-new" in node.value and id(node) not in docstrings
                ])


class BoundaryRules(unittest.TestCase):
    def test_supply_reaches_the_network_only_through_its_http_client(self) -> None:
        network = {"requests", "httpx", "urllib3", "urllib.request", "aiohttp"}
        allowed = {"backend/app/services/supply/http_client.py"}
        for path in _py(APP / "services" / "supply"):
            if _rel(path) in allowed:
                continue
            with self.subTest(path=_rel(path)):
                hits = {name for name in _imports(_tree(path)) if name.split(".")[0] in network or name in network}
                self.assertEqual(hits, set())

    def test_catalog_never_imports_supply(self) -> None:
        for path in _py(APP / "services" / "catalog"):
            with self.subTest(path=_rel(path)):
                self.assertFalse(
                    [name for name in _imports(_tree(path)) if name.startswith("app.services.supply")]
                )

    def test_kicad_cli_is_located_only_by_kicad_tools(self) -> None:
        allowed = {
            "backend/app/services/kicad_tools.py",
            "backend/app/core/config.py",
            "backend/app/api/health.py",
        }
        pattern = re.compile(r"which\s*\(\s*['\"]kicad-cli|KICAD_CLI_PATH")
        found = {_rel(p) for p in _py(APP) if pattern.search(p.read_text(encoding="utf-8"))}
        self.assertLessEqual(found, allowed)

    def test_only_known_modules_write_the_process_environment(self) -> None:
        allowed = {"backend/app/release_studio/documents/artwork.py"}
        # Tokens come back space-separated, so `os . environ [ k ] = v`.
        pattern = re.compile(
            r"os\s*\.\s*environ\s*\[[^\]]*\]\s*=(?!\s*=)|os\s*\.\s*environ\s*\.\s*(update|setdefault)\s*\(|os\s*\.\s*putenv\s*\("
        )
        found = {_rel(p) for p in _py(APP) if pattern.search(_code_without_comments(p))}
        self.assertLessEqual(found, allowed)


class SharedConstantRules(unittest.TestCase):
    def test_fabrication_package_depth_matches_the_frontend(self) -> None:
        backend = re.search(r"^_MAX_DEPTH\s*=\s*(\d+)", (APP / "api" / "fabrication_view.py").read_text(), re.M)
        frontend = re.search(
            r"export const PACKAGE_DEPTH\s*=\s*(\d+)",
            (REPO / "frontend" / "src" / "components" / "fabrication-viewer" / "sources.ts").read_text(),
        )
        self.assertIsNotNone(backend)
        self.assertIsNotNone(frontend)
        self.assertEqual(backend.group(1), frontend.group(1))


class FrontendLayoutRules(unittest.TestCase):
    SRC = REPO / "frontend" / "src"

    def test_suppressions_without_a_reason_only_shrink(self) -> None:
        # `react-doctor-disable-next-line <rule> - <reason>`: the reason states the invariant.
        bare = 0
        for path in self.SRC.rglob("*.ts*"):
            for line in path.read_text(encoding="utf-8").splitlines():
                if "react-doctor-disable" in line and " - " not in line:
                    bare += 1
        self.assertLessEqual(bare, 30)

    def test_new_components_go_in_a_feature_directory(self) -> None:
        loose = [p for p in (self.SRC / "components").glob("*.tsx") if ".test." not in p.name]
        self.assertLessEqual(len(loose), 40)


if __name__ == "__main__":
    unittest.main()
