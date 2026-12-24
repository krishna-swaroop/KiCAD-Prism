"""TR-09: provider protocols and frozen tracker DTOs (F3, F4, F7).

The tests import only ``app.services.trackers`` — not FastAPI routers or the UI.
"""

from __future__ import annotations

import ast
import json
import os
import subprocess
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from pydantic import ValidationError  # noqa: E402

from app.services.trackers.capabilities import (  # noqa: E402
    ProviderCapabilities,
    github_com_capabilities,
    redact_secret,
    require_capability,
)
from app.services.trackers.contracts import (  # noqa: E402
    PROTOCOL_CONFORMANCE_CASES,
    Container,
    Destination,
    IdentityToken,
    IssueDraft,
    RemoteComment,
    RemoteEvent,
    RemoteIssue,
    assert_no_owner_repo,
)
from app.services.trackers.errors import (  # noqa: E402
    PROVIDER_ERROR_CLASSES,
    ProviderError,
    classify_read_status,
)

DOCS = Path(__file__).resolve().parents[2] / "docs" / "tracker-integration"
EXAMPLES = json.loads((DOCS / "dto-examples.json").read_text(encoding="utf-8"))
TRACKER = EXAMPLES["tracker"]


def _destination() -> Destination:
    return Destination.model_validate(TRACKER["Destination"])


def _issue(**overrides) -> RemoteIssue:
    payload = dict(TRACKER["RemoteIssue"])
    payload.update(overrides)
    return RemoteIssue.model_validate(payload)


def _comment(**overrides) -> RemoteComment:
    payload = dict(TRACKER["RemoteComment"])
    payload.update(overrides)
    return RemoteComment.model_validate(payload)


class FrozenDtoTests(unittest.TestCase):
    def test_destination_matches_the_frozen_example_and_forbids_owner_repo(self) -> None:
        dest = _destination()
        self.assertEqual(dest.model_dump(), TRACKER["Destination"])
        assert_no_owner_repo(dest)
        self.assertNotIn("owner", Destination.model_fields)
        self.assertNotIn("repo", Destination.model_fields)
        with self.assertRaises(ValidationError):
            Destination.model_validate({**TRACKER["Destination"], "owner": "acme", "repo": "openswitch"})

    def test_capabilities_and_error_classes_match_the_packet(self) -> None:
        caps = ProviderCapabilities.model_validate(TRACKER["ProviderCapabilities"])
        self.assertEqual(caps.to_dto(), TRACKER["ProviderCapabilities"])
        self.assertEqual(list(PROVIDER_ERROR_CLASSES), TRACKER["ProviderError_classes"])
        error = ProviderError(
            TRACKER["ProviderError"]["class"],
            TRACKER["ProviderError"]["message"],
            resume_at=TRACKER["ProviderError"]["resumeAt"],
            status=TRACKER["ProviderError"]["status"],
        )
        self.assertEqual(error.to_dto()["class"], "rate_limited")
        self.assertTrue(error.retryable)
        self.assertEqual(error.to_dto()["resumeAt"], TRACKER["ProviderError"]["resumeAt"])

    def test_remote_issue_and_comment_round_trip(self) -> None:
        issue = _issue()
        comment = _comment()
        self.assertEqual(issue.author.login, "prism[bot]")
        self.assertTrue(issue.author.isBot)
        self.assertIsNone(issue.actor)
        self.assertEqual(comment.author.login, "arjun-gh")
        self.assertFalse(comment.author.isBot)
        assert_no_owner_repo(issue)
        assert_no_owner_repo(comment)

    def test_issue_draft_keeps_the_opaque_marker(self) -> None:
        draft = IssueDraft.model_validate(TRACKER["IssueDraft"])
        self.assertIn("prism:v1", draft.marker)
        self.assertEqual(draft.contextBlock.commit, "3f2c9a1b7e4d5c6a8b9f0e1d2c3b4a5968778695")


class ClassificationTests(unittest.TestCase):
    def test_conformance_cases_do_not_collapse(self) -> None:
        seen = {}
        for case in PROTOCOL_CONFORMANCE_CASES:
            kind = classify_read_status(case["status"], retry_after=case["retry_after"])
            self.assertEqual(kind, case["expect_kind"], case["id"])
            seen[case["id"]] = kind
        self.assertNotEqual(seen["F7.conditional_304"], "ok")
        self.assertNotEqual(seen["F7.private_404"], "gone_confirmed")
        self.assertNotEqual(seen["F7.gone_410"], "not_found_uncertain")
        self.assertNotEqual(seen["F7.throttling"], "forbidden")
        self.assertNotEqual(seen["F7.transfer_to_approved_container"], "ok")

    def test_provider_error_redacts_length_and_rejects_unknown_class(self) -> None:
        long = ProviderError("transient", "token=ghs_live " + ("x" * 400), status=502)
        self.assertLessEqual(len(long.message), 300)
        self.assertNotIn("ghs_live", repr(long))
        with self.assertRaises(ValueError):
            ProviderError("not_found", "nope")  # not a frozen class; would collapse 404

    def test_identity_token_never_prints_the_secret(self) -> None:
        token = IdentityToken(accessToken="gho_secret", refreshToken="ghr_secret")
        self.assertNotIn("gho_secret", repr(token))
        self.assertNotIn("ghr_secret", str(token))
        self.assertEqual(redact_secret(token.accessToken), "<redacted>")


class AdapterContractTests(unittest.TestCase):
    """Adapters can implement the protocols without API/UI imports (acceptance)."""

    def test_trackers_do_not_import_api_or_frontend(self) -> None:
        # Full-suite discover imports API tests first, so this process's
        # sys.modules is not the tracker import graph. Inspect sources and
        # re-import tracker packages in an isolated interpreter.
        backend_root = Path(__file__).resolve().parents[1]
        forbidden_prefixes = ("app.api", "frontend", "fastapi", "starlette")
        sources = list((backend_root / "app" / "services" / "trackers").glob("*.py"))
        for path in sources:
            tree = ast.parse(path.read_text(encoding="utf-8"), filename=str(path))
            names: list[str] = []
            for node in ast.walk(tree):
                if isinstance(node, ast.Import):
                    names.extend(alias.name for alias in node.names)
                elif isinstance(node, ast.ImportFrom) and node.module:
                    names.append(node.module)
            leaked = [
                name
                for name in names
                if any(
                    name == prefix or name.startswith(prefix + ".")
                    for prefix in forbidden_prefixes
                )
            ]
            self.assertEqual(leaked, [], msg=str(path))

        env = os.environ.copy()
        existing = env.get("PYTHONPATH", "")
        env["PYTHONPATH"] = str(backend_root) + (os.pathsep + existing if existing else "")
        probe = (
            "import sys\n"
            "from app.services.trackers import capabilities, contracts, errors\n"
            "imported = [n for n in sys.modules if n.startswith('app.api') or n.startswith('frontend')]\n"
            "raise SystemExit(1 if imported else 0)\n"
        )
        completed = subprocess.run(
            [sys.executable, "-c", probe],
            env=env,
            cwd=str(backend_root.parent),
            capture_output=True,
            text=True,
            check=False,
        )
        self.assertEqual(completed.returncode, 0, completed.stderr or completed.stdout)

    def test_unknown_event_actor_stays_none(self) -> None:
        event = RemoteEvent.model_validate({**TRACKER["RemoteEvent"], "eventId": "no-actor", "actor": None})
        self.assertIsNone(event.actor)

    def test_get_container_visibility_is_explicit(self) -> None:
        dest = _destination()
        container = Container(
            remoteContainerId=dest.remoteContainerId, path=dest.containerPath, visibility="unknown"
        )
        self.assertEqual(container.visibility, "unknown")

    def test_capability_missing_does_not_look_like_success(self) -> None:
        caps = github_com_capabilities().model_copy(update={"canEditIssueBody": False})
        with self.assertRaises(ProviderError) as ctx:
            require_capability(caps, "canEditIssueBody")
        self.assertEqual(ctx.exception.class_, "capability_missing")


if __name__ == "__main__":
    unittest.main()
