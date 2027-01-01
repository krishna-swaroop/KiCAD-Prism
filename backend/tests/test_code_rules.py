"""Repository security and boundary rules enforced by fast static checks.

Each test is one invariant. Where the tree still has legacy sites, they are
listed explicitly: fixing one removes it from the list, and any new site fails.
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

    def test_a_bundle_board_is_opened_only_inside_its_project(self) -> None:
        # KiCad prints ${VARIABLES} as written when a board has no project
        # beside it (#1452): stage it with design_bundle.board_project.
        allowed = {
            "backend/app/services/design_bundle/board_project.py",
            "backend/app/services/design_bundle/manifest.py",
        }
        pattern = re.compile(r"['\"]refilled/")
        found = {_rel(p) for p in _py(APP) if pattern.search(p.read_text(encoding="utf-8"))}
        self.assertEqual(found, allowed)

    def test_only_known_modules_write_the_process_environment(self) -> None:
        allowed = {"backend/app/release_studio/documents/artwork.py"}
        # Tokens come back space-separated, so `os . environ [ k ] = v`.
        pattern = re.compile(
            r"os\s*\.\s*environ\s*\[[^\]]*\]\s*=(?!\s*=)|os\s*\.\s*environ\s*\.\s*(update|setdefault)\s*\(|os\s*\.\s*putenv\s*\("
        )
        found = {_rel(p) for p in _py(APP) if pattern.search(_code_without_comments(p))}
        self.assertLessEqual(found, allowed)


class EventLoopRules(unittest.TestCase):
    """A synchronous database lookup called straight from an ``async def`` route runs on the event loop.

    It stalls every other request in the process for the length of a pool
    checkout. Offload it (``await asyncio.to_thread(lookup, ...)``) or make the
    route a plain ``def``. What this checks, in ``backend/app/api``: a call, in
    the body of an ``async def`` itself, to one of :attr:`LOOKUPS`, whether
    called by its own name, as an attribute (``module.lookup(...)``), or through
    an import alias (``import m as x`` then ``x.lookup(...)``, or
    ``from m import lookup as other`` then ``other(...)``). Call sites inside a
    nested function or a lambda pass: that is how a worker thread receives them,
    and the helpers a route offloads as a whole. What it does not follow: a
    lookup reached through another function of the route module, a callable
    stored in a variable or an attribute, and any blocking call not listed here.
    """

    LOOKUPS = frozenset({
        "get_project_for_role_or_404", "authorized_project", "get_project_for_role",
        "get_project_by_id", "get_all_projects", "get_build",
    })
    KNOWN: frozenset[tuple[str, str]] = frozenset()

    @classmethod
    def _aliases(cls, tree: ast.AST) -> set[str]:
        """Local names that stand for a lookup: its own name, and any ``from m import lookup as other``."""

        names = set(cls.LOOKUPS)
        for node in ast.walk(tree):
            if isinstance(node, ast.ImportFrom):
                names.update(alias.asname for alias in node.names if alias.asname and alias.name in cls.LOOKUPS)
        return names

    @classmethod
    def _direct_lookups(cls, tree: ast.AST) -> list[tuple[str, int]]:
        names = cls._aliases(tree)
        found: list[tuple[str, int]] = []
        for fn in ast.walk(tree):
            if not isinstance(fn, ast.AsyncFunctionDef):
                continue
            stack: list[ast.AST] = list(fn.body)
            while stack:
                node = stack.pop()
                if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef, ast.Lambda)):
                    continue
                if isinstance(node, ast.Call):
                    func = node.func
                    called = func.id if isinstance(func, ast.Name) else func.attr if isinstance(func, ast.Attribute) else ""
                    if called in names:
                        found.append((fn.name, node.lineno))
                stack.extend(ast.iter_child_nodes(node))
        return found

    def test_async_routes_do_not_look_up_projects_on_the_event_loop(self) -> None:
        found = {
            (_rel(path), f"{name}:{line}")
            for path in _py(APP / "api")
            for name, line in self._direct_lookups(_tree(path))
        }
        self.assertEqual(found, set(self.KNOWN), "offload with asyncio.to_thread or make the route a plain def")

    def test_the_rule_sees_direct_attribute_and_aliased_calls_and_ignores_offloaded_ones(self) -> None:
        def seen(source: str) -> list[tuple[str, int]]:
            return self._direct_lookups(ast.parse(source))

        self.assertEqual(seen("async def route(p, u):\n    get_project_for_role_or_404(p, u.role)\n"), [("route", 2)])
        self.assertEqual(seen("async def route(p):\n    helpers.get_build(p)\n"), [("route", 2)])
        self.assertEqual(seen("async def route(p):\n    workspace.get_project_by_id(p)\n"), [("route", 2)])
        self.assertEqual(
            seen("from app.api._helpers import get_project_for_role_or_404 as lookup\n"
                 "async def route(p, u):\n    return lookup(p, u.role)\n"),
            [("route", 3)],
        )
        self.assertEqual(
            seen("import app.api._helpers as helpers\nasync def route(p, u):\n    return helpers.authorized_project(u, p)\n"),
            [("route", 3)],
        )
        self.assertEqual(
            seen("async def route(p, u):\n"
                 "    await asyncio.to_thread(get_project_for_role_or_404, p, u.role)\n"
                 "    def inner():\n        return get_project_for_role_or_404(p, u.role)\n"
                 "    return await run(lambda: get_build(p))\n"),
            [],
        )


if __name__ == "__main__":
    unittest.main()

