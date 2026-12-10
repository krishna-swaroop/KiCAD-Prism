"""Security invariants checked statically over backend/app.

Each test enforces one security boundary. Where the tree already breaks a rule,
the known sites are listed exactly: fixing one means deleting it from the list,
and a new site fails.
"""

from __future__ import annotations

import ast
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


if __name__ == "__main__":
    unittest.main()
