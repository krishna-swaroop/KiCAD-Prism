#!/usr/bin/env python3
"""Run fast, change-scoped lint and test checks for humans and coding agents.

Maps changed files (working tree by default, or ``--base <ref>``) to the
narrowest relevant Rust crates, frontend tests, backend tests, and script
tests so local and agentic inner loops finish in seconds instead of running
the entire monorepo.

Usage:
    python3 scripts/check_changed.py [--base origin/dev] [--dry-run] [--skip-lint]
"""

from __future__ import annotations

import argparse
import os
import shlex
import shutil
import subprocess
import sys
from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
NATIVE_WORKSPACE_TRIGGERS = (
    "native/Cargo.toml",
    "native/Cargo.lock",
    "native/rust-toolchain.toml",
    "native/third_party/",
)


@dataclass(frozen=True)
class CommandStep:
    label: str
    cwd: Path
    argv: tuple[str, ...]
    env: tuple[tuple[str, str], ...] = ()

    def format_shell(self) -> str:
        rel = self.cwd.relative_to(ROOT) if self.cwd != ROOT else Path(".")
        prefix = f"(cd {rel} && " if rel != Path(".") else ""
        suffix = ")" if prefix else ""
        env_prefix = "".join(f"{k}={shlex.quote(v)} " for k, v in self.env)
        return f"{prefix}{env_prefix}{shlex.join(self.argv)}{suffix}"


def _git_changed_files(root: Path, base: str | None) -> list[str]:
    paths: set[str] = set()
    diff_cmd = ["git", "diff", "--name-only", base, "HEAD"] if base else ["git", "diff", "--name-only", "HEAD"]
    res = subprocess.run(diff_cmd, cwd=root, capture_output=True, text=True, check=False)
    if res.returncode != 0:
        detail = res.stderr.strip() or res.stdout.strip() or f"exit {res.returncode}"
        raise RuntimeError(f"git diff failed: {detail}")
    paths.update(line.strip() for line in res.stdout.splitlines() if line.strip())
    if not base:
        untracked = subprocess.run(
            ["git", "ls-files", "--others", "--exclude-standard"],
            cwd=root,
            capture_output=True,
            text=True,
            check=False,
        )
        if untracked.returncode != 0:
            detail = untracked.stderr.strip() or untracked.stdout.strip() or f"exit {untracked.returncode}"
            raise RuntimeError(f"git ls-files failed: {detail}")
        paths.update(line.strip() for line in untracked.stdout.splitlines() if line.strip())
    return sorted(paths)


def _rust_crates_for(files: list[str]) -> tuple[bool, list[str]]:
    """Return ``(full_workspace, crate_names)`` for changed ``native/`` files."""
    native_files = [f for f in files if f.startswith("native/")]
    if not native_files:
        return False, []
    if any(
        f in NATIVE_WORKSPACE_TRIGGERS or any(f.startswith(t) for t in NATIVE_WORKSPACE_TRIGGERS if t.endswith("/"))
        for f in native_files
    ):
        return True, []
    crates: set[str] = set()
    for path in native_files:
        parts = Path(path).parts
        if len(parts) >= 4 and parts[1] == "src" and parts[2] == "rs":
            crates.add(parts[3])
    if not crates:
        return True, []
    return False, sorted(crates)


def _backend_test_targets(root: Path, files: list[str]) -> tuple[bool, list[str]]:
    """Map changed backend files to matching pytest targets (or full suite)."""
    backend_py = [f for f in files if f.startswith("backend/") and f.endswith(".py")]
    if not backend_py:
        return False, []
    targets: set[str] = set()
    tests_dir = root / "backend" / "tests"
    all_tests = sorted(p.relative_to(root / "backend").as_posix() for p in tests_dir.rglob("test_*.py")) if tests_dir.is_dir() else []
    unmatched = False
    for path in backend_py:
        rel = path[len("backend/"):]
        if rel.startswith("tests/") and Path(rel).name.startswith("test_"):
            if (root / path).exists():
                targets.add(rel)
            continue
        stem = Path(rel).stem
        if stem in {"__init__", "conftest", "main", "config", "deps", "models", "database"}:
            unmatched = True
            continue
        matched = [t for t in all_tests if stem in Path(t).stem]
        if matched:
            targets.update(matched)
        else:
            unmatched = True
    return unmatched, sorted(t for t in targets if (root / "backend" / t).exists())


def _script_test_targets(root: Path, files: list[str]) -> list[str]:
    script_py = [f for f in files if f.startswith("scripts/") and f.endswith(".py")]
    if not script_py:
        return []
    targets: set[str] = set()
    scripts_dir = root / "scripts"
    all_tests = sorted(p.name for p in scripts_dir.glob("test_*.py")) if scripts_dir.is_dir() else []
    for path in script_py:
        name = Path(path).name
        if name.startswith("test_"):
            if (root / path).exists():
                targets.add(path)
        else:
            stem = Path(path).stem
            matched = [f"scripts/{t}" for t in all_tests if stem in t]
            if matched:
                targets.update(matched)
            else:
                targets.update(f"scripts/{t}" for t in all_tests)
    return sorted(t for t in targets if (root / t).exists())


def plan_steps(
    files: list[str],
    *,
    root: Path = ROOT,
    skip_lint: bool = False,
    skip_tests: bool = False,
    has_nextest: bool | None = None,
    has_ruff: bool | None = None,
) -> list[CommandStep]:
    """Compute the minimal ordered list of check commands for ``files``."""
    steps: list[CommandStep] = []
    if has_nextest is None:
        has_nextest = shutil.which("cargo-nextest") is not None
    if has_ruff is None:
        has_ruff = shutil.which("ruff") is not None

    # 1. Python lint (ruff on changed .py files if installed)
    py_files = [f for f in files if f.endswith(".py") and (root / f).exists()]
    if not skip_lint and py_files and has_ruff:
        steps.append(CommandStep("ruff", root, ("ruff", "check", *py_files)))

    # 2. Scripts unit tests
    script_tests = _script_test_targets(root, files)
    if not skip_tests and script_tests:
        steps.append(CommandStep("scripts tests", root, (sys.executable, "-m", "unittest", *script_tests)))

    # 3. Backend tests
    backend_full, backend_targets = _backend_test_targets(root, files)
    if not skip_tests and (backend_full or backend_targets):
        backend_dir = root / "backend"
        backend_env = (("AUTH_ENABLED", "false"), ("DEV_GUEST_ROLE", "admin"))
        venv_py = backend_dir / "venv" / "bin" / "python"
        if shutil.which("uv") and venv_py.exists():
            base_cmd = (
                "uv",
                "run",
                "--no-project",
                "--python",
                "venv/bin/python",
                "--with-requirements",
                "../requirements/test.txt",
                "pytest",
                "-n",
                "auto",
                "-q",
            )
        else:
            base_cmd = ("pytest", "-n", "auto", "-q")
        args = () if backend_full else tuple(backend_targets)
        steps.append(CommandStep("backend tests", backend_dir, (*base_cmd, *args), backend_env))

    # 4. Frontend lint + related vitest
    fe_files = [f[len("frontend/"):] for f in files if f.startswith("frontend/")]
    fe_src = [f for f in fe_files if f.startswith("src/") and Path(f).suffix in {".ts", ".tsx", ".js", ".jsx"}]
    if fe_files:
        fe_dir = root / "frontend"
        if not skip_lint and fe_src:
            existing_fe = [f for f in fe_src if (fe_dir / f).exists()]
            if existing_fe:
                steps.append(CommandStep("frontend eslint", fe_dir, ("npx", "eslint", "--cache", *existing_fe)))
        if not skip_tests and fe_src:
            direct_tests = [f for f in fe_src if ".test." in Path(f).name]
            non_tests = [f for f in fe_src if ".test." not in Path(f).name]
            if non_tests:
                steps.append(
                    CommandStep(
                        "frontend vitest (related)",
                        fe_dir,
                        ("npx", "vitest", "related", "--run", "--passWithNoTests", *non_tests, *direct_tests),
                    )
                )
            elif direct_tests:
                steps.append(CommandStep("frontend vitest", fe_dir, ("npx", "vitest", "run", *direct_tests)))
        elif not skip_tests and any(f.startswith("tsconfig") for f in fe_files):
            steps.append(CommandStep("frontend typecheck", fe_dir, ("npx", "tsc", "-b")))

    # 5. Native Rust (fmt, clippy, scoped tests)
    native_full, crates = _rust_crates_for(files)
    if native_full or crates:
        native_dir = root / "native"
        if native_full:
            scope = ("--workspace", "--exclude", "prism-docs-lab")
        else:
            scope = tuple(arg for crate in crates for arg in ("-p", crate))
        if not skip_lint:
            steps.append(CommandStep("rust fmt", native_dir, ("cargo", "fmt", "--all", "--", "--check")))
            steps.append(
                CommandStep(
                    "rust clippy",
                    native_dir,
                    ("cargo", "clippy", *scope, "--lib", "--bins", "--tests", "--locked", "--", "-D", "warnings"),
                )
            )
        if not skip_tests:
            if has_nextest:
                steps.append(
                    CommandStep(
                        "rust nextest",
                        native_dir,
                        ("cargo", "nextest", "run", *scope, "--locked", "--status-level", "fail"),
                    )
                )
            else:
                steps.append(
                    CommandStep(
                        "rust test",
                        native_dir,
                        ("cargo", "test", *scope, "--lib", "--bins", "--tests", "--locked"),
                    )
                )

    # 6. Tools (KiCad plugin & tray agent)
    if not skip_tests and any(f.startswith("tools/") for f in files):
        steps.append(CommandStep("tools tests", root, ("pytest", "tools/tests", "-n", "auto", "-q")))

    return steps


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--base", help="Compare against a git ref instead of the working tree")
    parser.add_argument("--files-from", help="Read newline-separated changed paths from a file ('-' for stdin)")
    parser.add_argument("--dry-run", action="store_true", help="Print planned commands without executing them")
    parser.add_argument("--skip-lint", action="store_true", help="Skip fmt/clippy/eslint/ruff checks")
    parser.add_argument("--skip-tests", action="store_true", help="Skip test commands")
    args = parser.parse_args(argv)

    if args.files_from:
        raw = sys.stdin.read() if args.files_from == "-" else Path(args.files_from).read_text(encoding="utf-8")
        files = [line.strip() for line in raw.splitlines() if line.strip()]
    else:
        try:
            files = _git_changed_files(ROOT, args.base)
        except RuntimeError as exc:
            print(str(exc), file=sys.stderr)
            return 1

    steps = plan_steps(files, root=ROOT, skip_lint=args.skip_lint, skip_tests=args.skip_tests)
    if not steps:
        print(f"No checks needed for {len(files)} changed file(s).")
        return 0

    print(f"Planned {len(steps)} check(s) for {len(files)} changed file(s):")
    for step in steps:
        print(f"  [{step.label}] {step.format_shell()}")
    if args.dry_run:
        return 0

    for step in steps:
        print(f"\n==> {step.label}: {step.format_shell()}", flush=True)
        env = os.environ.copy()
        env.update(dict(step.env))
        result = subprocess.run(step.argv, cwd=step.cwd, env=env, check=False)
        if result.returncode != 0:
            print(f"FAILED [{step.label}] (exit {result.returncode})", file=sys.stderr)
            return result.returncode
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
