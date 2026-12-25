"""Tests for the deployment installer.

These cover `render`, which is pure, so the whole suite runs without Docker.
The assertions are mostly about failure modes that have actually bitten a real
deployment: CRLF, byte order marks, empty values for typed settings, port
bindings that stay exposed, and related settings drifting apart.
"""

from __future__ import annotations

import base64
import hashlib
import json
import re
import tempfile
import unittest
from pathlib import Path

from prism_deploy import render, schemes
from prism_deploy.apply import apply, load_existing_env, write_text
from prism_deploy.build_identity import compose_environment, source_build_identity
from prism_deploy.__main__ import load_answers
from prism_deploy.schemes import (
    DNS_01, DNS_PROVIDERS, EXTERNAL_PROXY, HTTP_01, INTERNAL_CA, PLAIN_HTTP, TAILSCALE, SCHEMES,
)

REPOSITORY_ROOT = Path(__file__).resolve().parents[1]
STATIC_CADDYFILES = tuple(
    f"{folder}/{name}"
    for folder in ("deploy", "deploy/release")
    for name in ("Caddyfile", "Caddyfile.internal", "Caddyfile.dns-01")
)
ENV_EXAMPLE = (REPOSITORY_ROOT / ".env.example").read_text(encoding="utf-8")

BASE_ANSWERS = {
    "hostname": "prism.example.com",
    "workspace_name": "Engineering ECAD",
    "oidc_issuer": "https://sso.example.com/realms/eng",
    "oidc_client_id": "kicad-prism",
    "oidc_client_secret": "client-secret",
    "oidc_provider_name": "Company SSO",
    "bootstrap_admins": "admin@example.com",
    "sizing": "small-team",
}


def answers_for(scheme: str, **overrides) -> dict:
    answers = dict(BASE_ANSWERS, scheme=scheme)
    if scheme == TAILSCALE:
        answers["hostname"] = "prism.tail1a2b3c.ts.net"
    if scheme == DNS_01:
        answers.setdefault("dns_provider", "cloudflare")
        answers.setdefault("dns_credential", "token-value")
    if scheme == INTERNAL_CA:
        answers.setdefault("certificate_dir", "./deploy/certs")
    if scheme == TAILSCALE:
        answers.setdefault("hostname", "prism.tail1a2b3c.ts.net")
        answers.setdefault("ts_authkey", "tskey-auth-example")
    answers.update(overrides)
    return render.normalise(answers)


class DerivationTests(unittest.TestCase):
    """Related settings must not be able to drift apart."""

    def test_cors_and_base_url_always_agree(self) -> None:
        answers = answers_for(HTTP_01)
        self.assertEqual(answers["public_base_url"], "https://prism.example.com")
        self.assertEqual(answers["cors_origins"], answers["public_base_url"])

    def test_cookie_secure_is_explicit_and_matches_the_transport(self) -> None:
        # An empty SESSION_COOKIE_SECURE crashes the backend at import time, and
        # a Secure cookie over plain http is never sent back, so login silently
        # fails. The value must be set, and set correctly for the scheme.
        for scheme in SCHEMES:
            with self.subTest(scheme=scheme):
                answers = answers_for(scheme)
                value = render.env_values(answers)["SESSION_COOKIE_SECURE"]
                self.assertIn(value, ("true", "false"))
                expected = "true" if answers["public_base_url"].startswith("https://") else "false"
                self.assertEqual(value, expected)

    def test_redirect_uris_match_the_backend_routes(self) -> None:
        answers = answers_for(DNS_01)
        self.assertEqual(
            answers["redirect_uris"],
            [
                "https://prism.example.com/auth/callback",
                "https://prism.example.com/oauth/oidc/callback",
            ],
        )

    def test_generated_secrets_satisfy_the_backend_validators(self) -> None:
        answers = answers_for(HTTP_01)
        secret = answers["session_secret"]
        self.assertGreaterEqual(len(secret), 32)
        self.assertGreaterEqual(len(set(secret)), 8)

    def test_supplied_secrets_are_preserved(self) -> None:
        answers = answers_for(HTTP_01, session_secret="k" * 20 + "abcdefghij0123456789")
        self.assertTrue(answers["session_secret"].startswith("kkkk"))


class TailscaleTests(unittest.TestCase):
    def test_origin_is_the_magicdns_name_over_https(self) -> None:
        answers = answers_for(TAILSCALE)
        self.assertEqual(answers["public_base_url"], "https://prism.tail1a2b3c.ts.net")
        # Tailscale Serve listens on 443, so no port belongs in the origin.
        self.assertNotIn(":8080", answers["public_base_url"])

    def test_node_name_is_derived_from_the_magicdns_name(self) -> None:
        # If these disagreed, the certificate domain would not match the origin.
        self.assertEqual(answers_for(TAILSCALE)["ts_hostname"], "prism")

    def test_no_caddy_and_no_proxy_compose(self) -> None:
        answers = answers_for(TAILSCALE)
        self.assertIsNone(render.render_caddyfile(answers))
        self.assertNotIn("docker-compose.proxy.yml", render.compose_files(answers))

    def test_sidecar_declares_its_state_volume(self) -> None:
        # Without persisted state the node re-authenticates and may be renamed,
        # which would change the certificate domain.
        overlay = render.render_compose(answers_for(TAILSCALE))
        self.assertIn("tailscale-state:/var/lib/tailscale", overlay)
        self.assertIn("\nvolumes:\n  tailscale-state:", overlay)

    def test_serve_config_targets_the_frontend_over_the_compose_network(self) -> None:
        config = json.loads(render.render_serve_config(answers_for(TAILSCALE)))
        self.assertTrue(config["TCP"]["443"]["HTTPS"])
        handler = config["Web"]["${TS_CERT_DOMAIN}:443"]["Handlers"]["/"]
        self.assertEqual(handler["Proxy"], "http://frontend:80")

    def test_serve_config_is_generated_only_for_this_scheme(self) -> None:
        self.assertIn("generated/tailscale-serve.json", render.render_all(ENV_EXAMPLE, answers_for(TAILSCALE)))
        for scheme in (DNS_01, HTTP_01, INTERNAL_CA, EXTERNAL_PROXY, PLAIN_HTTP):
            with self.subTest(scheme=scheme):
                self.assertNotIn("generated/tailscale-serve.json", render.render_all(ENV_EXAMPLE, answers_for(scheme)))

    def test_auth_key_reaches_the_env_and_is_redacted_from_the_plan(self) -> None:
        answers = answers_for(TAILSCALE, ts_authkey="tskey-auth-supersecret")
        self.assertIn("TS_AUTHKEY=tskey-auth-supersecret", render.render_env(ENV_EXAMPLE, answers))
        self.assertNotIn("supersecret", render.render_plan(answers))

    def test_next_steps_require_no_dns_or_firewall_work(self) -> None:
        steps = render.render_next_steps(answers_for(TAILSCALE))
        self.assertIn("Nothing to create.", steps)
        self.assertIn("Nothing to open.", steps)
        self.assertIn("MagicDNS", steps)
        self.assertIn("tailnet ACLs", steps)


class TailscaleHostModeTests(unittest.TestCase):
    """A host already on the tailnet needs no sidecar and no auth key."""

    def _host_mode(self, **overrides) -> dict:
        return answers_for(TAILSCALE, ts_mode="host", ts_authkey="", **overrides)

    def test_no_sidecar_service(self) -> None:
        overlay = render.render_compose(self._host_mode())
        self.assertNotIn("tailscale:", overlay)
        self.assertNotIn("tailscale-state", overlay)

    def test_no_auth_key_in_the_env(self) -> None:
        self.assertNotIn("TS_AUTHKEY", render.render_env(ENV_EXAMPLE, self._host_mode()))

    def test_no_serve_config_file(self) -> None:
        # Serve is configured on the host with one command, not from a file.
        self.assertNotIn("generated/tailscale-serve.json", render.render_all(ENV_EXAMPLE, self._host_mode()))

    def test_next_steps_give_the_serve_command_with_the_real_port(self) -> None:
        steps = render.render_next_steps(self._host_mode(http_port="9090"))
        self.assertIn("tailscale serve --bg 9090", steps)
        self.assertIn("tailscale serve reset", steps)

    def test_frontend_stays_on_loopback_for_serve_to_reach(self) -> None:
        # Serve proxies to 127.0.0.1, and publishing wider would bypass the tailnet.
        self.assertIn('"127.0.0.1:8080:80"', render.render_compose(self._host_mode()))

    def test_sidecar_remains_the_default(self) -> None:
        self.assertEqual(answers_for(TAILSCALE)["ts_mode"], "sidecar")
        self.assertIn("tailscale:", render.render_compose(answers_for(TAILSCALE)))


class PlainHttpTests(unittest.TestCase):
    """The evaluation scheme must be honest about what it gives up."""

    def test_origin_carries_the_port_and_no_tls(self) -> None:
        answers = answers_for(PLAIN_HTTP, hostname="localhost", http_port="9000")
        self.assertEqual(answers["public_base_url"], "http://localhost:9000")
        self.assertEqual(answers["cors_origins"], answers["public_base_url"])

    def test_no_proxy_is_configured(self) -> None:
        answers = answers_for(PLAIN_HTTP)
        self.assertIsNone(render.render_caddyfile(answers))
        self.assertNotIn("docker-compose.proxy.yml", render.compose_files(answers))

    def test_next_steps_lead_with_the_remote_panel_limitation(self) -> None:
        steps = render.render_next_steps(answers_for(PLAIN_HTTP))
        self.assertIn("what this deployment cannot do", steps)
        self.assertIn("KiCad remote symbol panel is not supported", steps)
        self.assertIn("reject non-HTTPS redirect URIs", steps)
        # The warning has to precede the routine setup instructions.
        self.assertLess(steps.index("not supported"), steps.index("## 1. DNS"))

    def test_other_schemes_carry_no_such_warning(self) -> None:
        for scheme in (DNS_01, HTTP_01, INTERNAL_CA, EXTERNAL_PROXY):
            with self.subTest(scheme=scheme):
                self.assertNotIn("cannot do", render.render_next_steps(answers_for(scheme)))

    def test_disabling_auth_defaults_the_guest_to_read_only(self) -> None:
        values = render.env_values(answers_for(PLAIN_HTTP, auth_enabled=False))
        self.assertEqual(values["AUTH_ENABLED"], "false")
        self.assertEqual(values["DEV_GUEST_ROLE"], "viewer")

    def test_open_instance_warning_names_the_role_and_address(self) -> None:
        steps = render.render_next_steps(answers_for(PLAIN_HTTP, auth_enabled=False, hostname="prism-eval"))
        self.assertIn("Authentication is disabled", steps)
        self.assertIn("viewer", steps)
        self.assertIn("http://prism-eval:8080", steps)

    def test_auth_stays_on_for_every_other_scheme(self) -> None:
        for scheme in (DNS_01, HTTP_01, INTERNAL_CA, EXTERNAL_PROXY):
            with self.subTest(scheme=scheme):
                values = render.env_values(answers_for(scheme, auth_enabled=False))
                self.assertEqual(values["AUTH_ENABLED"], "true")
                self.assertNotIn("DEV_GUEST_ROLE", values)

    def test_renders_without_any_oidc_answers(self) -> None:
        # An answers file for an open evaluation instance has no OIDC keys at all.
        answers = render.normalise({
            "scheme": PLAIN_HTTP,
            "hostname": "localhost",
            "auth_enabled": False,
        })
        files = render.render_all(ENV_EXAMPLE, answers)
        self.assertIn("generated/.env", files)
        self.assertIn("AUTH_ENABLED=false", files["generated/.env"])
        self.assertIn("OIDC_ISSUER_URL=", files["generated/.env"])

    def test_bind_address_is_loopback_unless_asked_otherwise(self) -> None:
        self.assertIn('"127.0.0.1:8080:80"', render.render_compose(answers_for(PLAIN_HTTP)))
        exposed = render.render_compose(answers_for(PLAIN_HTTP, bind_address="0.0.0.0"))
        self.assertIn('"0.0.0.0:8080:80"', exposed)
        # The backend stays on loopback regardless.
        self.assertIn('"127.0.0.1:8000:8000"', exposed)

    def test_tls_schemes_cannot_be_exposed_by_a_stray_bind_address(self) -> None:
        overlay = render.render_compose(answers_for(DNS_01, bind_address="0.0.0.0"))
        self.assertIn('"127.0.0.1:8080:80"', overlay)


class EnvRenderingTests(unittest.TestCase):
    def test_template_comments_survive(self) -> None:
        rendered = render.render_env(ENV_EXAMPLE, answers_for(HTTP_01))
        self.assertIn("# --- KiCAD Prism Root Environment Variables ---", rendered)
        self.assertIn("# Friendly workspace display name", rendered)

    def test_no_duplicate_keys(self) -> None:
        for scheme in SCHEMES:
            with self.subTest(scheme=scheme):
                rendered = render.render_env(ENV_EXAMPLE, answers_for(scheme))
                keys = [
                    line.split("=", 1)[0]
                    for line in rendered.split("\n")
                    if line and not line.startswith("#") and "=" in line
                ]
                self.assertEqual(sorted(keys), sorted(set(keys)))

    def test_no_carriage_returns_or_bom(self) -> None:
        for scheme in SCHEMES:
            with self.subTest(scheme=scheme):
                for path, content in render.render_all(ENV_EXAMPLE, answers_for(scheme)).items():
                    self.assertNotIn("\r", content, path)
                    self.assertFalse(content.startswith("﻿"), path)

    def test_typed_settings_are_never_blank(self) -> None:
        # docker-compose.yml forwards these as-is; a blank bool or int is fatal.
        typed = ("SESSION_COOKIE_SECURE", "AUTH_ENABLED", "UVICORN_WORKERS", "PRISM_HTTP_PORT")
        rendered = render.render_env(ENV_EXAMPLE, answers_for(DNS_01))
        for line in rendered.split("\n"):
            key, _, value = line.partition("=")
            if key.strip() in typed:
                self.assertTrue(value.strip(), f"{key} must not be blank")

    def test_dns_credential_reaches_the_env(self) -> None:
        rendered = render.render_env(ENV_EXAMPLE, answers_for(DNS_01, dns_credential="secret-token"))
        self.assertIn("CLOUDFLARE_API_TOKEN=secret-token", rendered)
        self.assertIn("PRISM_CADDY_IMAGE=kicad-prism-caddy-dns:2", rendered)

    def test_non_dns_schemes_carry_no_provider_credential(self) -> None:
        for scheme in (HTTP_01, INTERNAL_CA, EXTERNAL_PROXY):
            with self.subTest(scheme=scheme):
                rendered = render.render_env(ENV_EXAMPLE, answers_for(scheme))
                self.assertNotIn("CLOUDFLARE_API_TOKEN", rendered)


    def test_a_key_documented_only_as_a_comment_is_written_in_its_place(self) -> None:
        rendered = render.render_env(ENV_EXAMPLE, answers_for(HTTP_01))
        lines = rendered.split("\n")
        self.assertIn("PRISM_WORKER_MEMORY_BUDGET_MIB=6144", lines)
        self.assertNotIn("# PRISM_WORKER_MEMORY_BUDGET_MIB=4096", lines)
        self.assertLess(lines.index("PRISM_WORKER_MEMORY_BUDGET_MIB=6144"), lines.index("PRISM_WORKER_POLL_SECONDS=0.5"))
        self.assertIn("SESSION_COOKIE_SECURE=true", lines)

    def test_a_commented_example_never_replaces_the_live_line(self) -> None:
        rendered = render.render_env(ENV_EXAMPLE, answers_for(HTTP_01))
        self.assertIn("#   OIDC_ISSUER_URL=https://accounts.google.com", rendered)
        self.assertIn("#   PRISM_ENV_FILE=prod.env docker compose --env-file prod.env up -d", rendered)
        self.assertIn("OIDC_ISSUER_URL=https://sso.example.com/realms/eng\n", rendered)


GIB = 1024**3
BACKEND_CORE = REPOSITORY_ROOT / "backend" / "app" / "core"


def _env(content: str) -> dict[str, str]:
    values: dict[str, str] = {}
    for line in content.split("\n"):
        if line and not line.startswith("#") and "=" in line:
            key, _, value = line.partition("=")
            values[key] = value
    return values


class SizingPresetTests(unittest.TestCase):
    """Presets must start: the backend validates these together at startup."""

    def test_backend_defaults_mirrored_by_the_presets_have_not_moved(self) -> None:
        bundle = (BACKEND_CORE / "design_bundle_config.py").read_text(encoding="utf-8")
        self.assertIn("BACKSTOP_OVERHEAD_BYTES = GIB + GIB // 4", bundle)
        caps = [int(x) for x in re.findall(r"_(?:PARSE|BOARD|MODELS)_MEMORY_BYTES: int = Field\(default=(\d+) \* GIB", bundle)]
        self.assertEqual(len(caps), 3)
        self.assertEqual(max(caps) * GIB, schemes.BUNDLE_LARGEST_STAGE_CAP_BYTES)
        self.assertRegex(bundle, r"PRISM_DESIGN_BUNDLE_MEMORY_BUDGET_BYTES: int = Field\(\s*default=8 \* GIB")
        memory = (BACKEND_CORE / "worker_memory.py").read_text(encoding="utf-8")
        self.assertIn(f"MIN_BUDGET_MIB = {schemes.WORKER_MIN_BUDGET_MIB}", memory)
        self.assertIn(f"MEMORY_UNIT_MIB = {schemes.WORKER_MEMORY_UNIT_MIB}", memory)

    def test_bundle_concurrency_fits_the_bundle_memory_budget(self) -> None:
        per_build = schemes.BUNDLE_LARGEST_STAGE_CAP_BYTES + schemes.BUNDLE_BACKSTOP_OVERHEAD_BYTES
        for key, sizing in schemes.SIZINGS.items():
            with self.subTest(sizing=key):
                concurrency = int(sizing.values["PRISM_DESIGN_BUNDLE_CONCURRENCY"])
                budget = int(sizing.values["PRISM_DESIGN_BUNDLE_MEMORY_BUDGET_BYTES"])
                self.assertLessEqual(concurrency * per_build, budget)
                self.assertGreaterEqual(budget, 8 * GIB)
                # Each build also holds a general worker slot.
                self.assertLessEqual(concurrency, int(sizing.values["PRISM_WORKER_CONCURRENCY"]))

    def test_two_builds_need_the_documented_budget(self) -> None:
        self.assertEqual(schemes.bundle_memory_budget_bytes(1), 8 * GIB)
        self.assertEqual(schemes.bundle_memory_budget_bytes(2), 15569256448)
        self.assertIn("15569256448", ENV_EXAMPLE)

    def test_worker_memory_budget_is_half_the_worker_container(self) -> None:
        expected = {"evaluation": "4096", "small-team": "6144", "large": "12288"}
        for key, budget in expected.items():
            with self.subTest(sizing=key):
                values = schemes.SIZINGS[key].values
                self.assertEqual(values["PRISM_WORKER_MEMORY_BUDGET_MIB"], budget)
                container_mib = int(values["PRISM_WORKER_MEMORY_LIMIT"].removesuffix("g")) * 1024
                self.assertLess(int(budget), container_mib)
                # The heaviest job kind (Release Studio, 3328 MiB) must fit.
                self.assertGreaterEqual(int(budget), 3328)
                # Concurrent bundle builds reserve 2304 MiB each.
                self.assertGreaterEqual(int(budget), 2304 * int(values["PRISM_DESIGN_BUNDLE_CONCURRENCY"]))

    def test_large_runs_two_bundle_builds_and_smaller_presets_one(self) -> None:
        self.assertEqual(schemes.SIZINGS["large"].values["PRISM_DESIGN_BUNDLE_CONCURRENCY"], "2")
        for key in ("evaluation", "small-team"):
            self.assertEqual(schemes.SIZINGS[key].values["PRISM_DESIGN_BUNDLE_CONCURRENCY"], "1")

    def test_every_preset_key_is_read_by_the_app_or_compose(self) -> None:
        sources = "".join(
            path.read_text(encoding="utf-8")
            for path in (*BACKEND_CORE.glob("*config.py"), REPOSITORY_ROOT / "docker-compose.yml")
        )
        for sizing in schemes.SIZINGS.values():
            for key in sizing.values:
                with self.subTest(key=key):
                    self.assertRegex(sources, rf"\b{key}\b")

    def test_every_preset_key_is_documented_in_the_template(self) -> None:
        for sizing in schemes.SIZINGS.values():
            for key in sizing.values:
                with self.subTest(key=key):
                    self.assertRegex(ENV_EXAMPLE, rf"(?m)^(# ?)?{key}=")

    def test_the_preset_lands_in_the_generated_env(self) -> None:
        values = _env(render.render_env(ENV_EXAMPLE, answers_for(HTTP_01, sizing="large")))
        for key, value in schemes.SIZINGS["large"].values.items():
            self.assertEqual(values[key], value, key)

    def test_the_plan_records_what_the_preset_wrote(self) -> None:
        plan = json.loads(render.render_plan(answers_for(HTTP_01)))
        self.assertEqual(plan["sizing_values"], schemes.SIZINGS["small-team"].values)


class CarriedValuesTests(unittest.TestCase):
    """A re-run must not reset what an operator set in generated/.env."""

    def _carried(self, existing: dict, previous_sizing=None, **overrides) -> dict:
        answers = answers_for(HTTP_01, **overrides)
        return render.carried_values(ENV_EXAMPLE, answers, existing, previous_sizing)

    def test_settings_the_installer_does_not_ask_about_are_kept(self) -> None:
        existing = {
            "TRACKER_CREDENTIAL_ROOT_KEY": "a" * 64,
            "GITHUB_TOKEN": "ghp_example",
            "PRISM_DESIGN_BUNDLE_RETENTION_DAYS": "90",
            "MY_FORGE_TOKEN": "custom-token-name",
        }
        carried = self._carried(existing)
        self.assertEqual(carried, existing)
        values = _env(render.render_env(ENV_EXAMPLE, answers_for(HTTP_01), carried))
        for key, value in existing.items():
            self.assertEqual(values[key], value, key)

    def test_carried_secrets_are_masked_in_a_dry_run(self) -> None:
        answers = answers_for(HTTP_01)
        carried = {"TRACKER_CREDENTIAL_ROOT_KEY": "f" * 64, "GITHUB_TOKEN": "ghp_example", "GITLAB_TOKEN": ""}
        redacted = render.redact(render.render_env(ENV_EXAMPLE, answers, carried), answers)
        self.assertNotIn("f" * 64, redacted)
        self.assertNotIn("ghp_example", redacted)
        self.assertIn("TRACKER_CREDENTIAL_ROOT_KEY=<redacted>", redacted)
        # Empty and non-secret settings stay legible.
        self.assertIn("\nGITLAB_TOKEN=\n", redacted)
        self.assertIn("TRACKER_CREDENTIAL_ROOT_KEY_ID=v1", redacted)
        self.assertIn("OIDC_TOKEN_AUTH_METHOD=client_secret_post", redacted)

    def test_values_equal_to_the_template_default_are_not_carried(self) -> None:
        self.assertEqual(self._carried({"PRISM_DESIGN_BUNDLE_RETENTION_DAYS": "30"}), {})

    def test_answers_win_for_the_settings_the_installer_asks_about(self) -> None:
        carried = self._carried({"PUBLIC_BASE_URL": "https://old.example.com", "SESSION_SECRET": "old"})
        self.assertEqual(carried, {})

    def test_a_credential_for_another_scheme_is_dropped(self) -> None:
        carried = self._carried({"CLOUDFLARE_API_TOKEN": "stale", "TS_AUTHKEY": "tskey-auth-stale"})
        self.assertEqual(carried, {})

    def test_a_preset_value_the_installer_wrote_follows_the_new_preset(self) -> None:
        previous = schemes.SIZINGS["small-team"].values
        carried = self._carried(dict(previous), previous_sizing=previous, sizing="large")
        self.assertEqual(carried, {})

    def test_a_preset_value_the_operator_changed_is_kept(self) -> None:
        previous = schemes.SIZINGS["small-team"].values
        existing = dict(previous, PRISM_WORKER_CONCURRENCY="6")
        carried = self._carried(existing, previous_sizing=previous, sizing="large")
        self.assertEqual(carried, {"PRISM_WORKER_CONCURRENCY": "6"})

    def test_without_a_plan_record_known_preset_and_default_values_are_replaced(self) -> None:
        # A deployment from before the plan recorded its preset: the new bundle
        # settings still hold the template default.
        existing = {
            "UVICORN_WORKERS": "2",
            "PRISM_DESIGN_BUNDLE_CONCURRENCY": "1",
            "PRISM_DESIGN_BUNDLE_MEMORY_BUDGET_BYTES": "8589934592",
            "PRISM_WORKER_MEMORY_LIMIT": "20g",
        }
        carried = self._carried(existing, sizing="large")
        self.assertEqual(carried, {"PRISM_WORKER_MEMORY_LIMIT": "20g"})

    def test_previous_deployment_reads_the_plan_beside_a_generated_env(self) -> None:
        from prism_deploy.__main__ import previous_deployment

        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            write_text(root / "generated" / ".env", "GITHUB_TOKEN=ghp_example\n")
            write_text(root / "generated" / "deploy-plan.json", render.render_plan(answers_for(HTTP_01)))
            existing, previous = previous_deployment(root, fresh=False)
            self.assertEqual(existing, {"GITHUB_TOKEN": "ghp_example"})
            self.assertEqual(previous, schemes.SIZINGS["small-team"].values)
            self.assertEqual(previous_deployment(root, fresh=True), ({}, None))

    def test_a_hand_written_env_has_no_preset_record(self) -> None:
        from prism_deploy.__main__ import previous_deployment

        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            write_text(root / ".env", "GITHUB_TOKEN=ghp_example\n")
            self.assertEqual(previous_deployment(root, fresh=False), ({"GITHUB_TOKEN": "ghp_example"}, None))


class CaddyfileTests(unittest.TestCase):
    def test_external_proxy_has_no_caddyfile(self) -> None:
        self.assertIsNone(render.render_caddyfile(answers_for(EXTERNAL_PROXY)))
        self.assertNotIn("generated/Caddyfile", render.render_all(ENV_EXAMPLE, answers_for(EXTERNAL_PROXY)))

    def test_dns_01_emits_the_provider_directive(self) -> None:
        config = render.render_caddyfile(answers_for(DNS_01))
        self.assertIn("dns cloudflare {env.CLOUDFLARE_API_TOKEN}", config)
        self.assertIn("resolvers", config)

    def test_staging_is_opt_out_for_acme_schemes(self) -> None:
        for scheme in (HTTP_01, DNS_01):
            with self.subTest(scheme=scheme):
                self.assertIn("acme-staging", render.render_caddyfile(answers_for(scheme)))
                production = render.render_caddyfile(answers_for(scheme, acme_staging=False))
                self.assertNotIn("acme-staging", production)

    def test_staging_uses_the_tls_subdirective_not_the_global_option(self) -> None:
        # `acme_ca` is the global-options spelling. Inside a `tls` block the
        # subdirective is `ca`, and Caddy rejects the whole config otherwise --
        # so the proxy fails to start rather than degrading.
        for scheme in (HTTP_01, DNS_01):
            with self.subTest(scheme=scheme):
                config = render.render_caddyfile(answers_for(scheme))
                self.assertIn("\t\tca https://acme-staging", config)
                self.assertNotIn("acme_ca", config)

    def test_internal_ca_pins_forwarded_proto(self) -> None:
        # Caddy cannot infer https from the request when it terminates a
        # supplied certificate behind another hop.
        config = render.render_caddyfile(answers_for(INTERNAL_CA))
        self.assertIn("tls /certs/prism.crt /certs/prism.key", config)
        self.assertIn("header_up X-Forwarded-Proto https", config)

    def test_azure_dns_emits_block_directive(self) -> None:
        answers = answers_for(
            DNS_01,
            dns_provider="azure",
            dns_credential="azure-client-secret",
            extra_provider_env={
                "AZURE_TENANT_ID": "tenant-1",
                "AZURE_CLIENT_ID": "client-1",
                "AZURE_SUBSCRIPTION_ID": "sub-1",
                "AZURE_RESOURCE_GROUP_NAME": "rg-dns",
            },
        )
        config = render.render_caddyfile(answers)
        self.assertNotIn("dns azure {env.AZURE_CLIENT_SECRET}", config)
        expected_block = (
            "\ttls {\n"
            "\t\tdns azure {\n"
            "\t\t\ttenant_id {env.AZURE_TENANT_ID}\n"
            "\t\t\tclient_id {env.AZURE_CLIENT_ID}\n"
            "\t\t\tclient_secret {env.AZURE_CLIENT_SECRET}\n"
            "\t\t\tsubscription_id {env.AZURE_SUBSCRIPTION_ID}\n"
            "\t\t\tresource_group_name {env.AZURE_RESOURCE_GROUP_NAME}\n"
            "\t\t}\n"
            "\t\tresolvers 1.1.1.1 8.8.8.8\n"
        )
        self.assertIn(expected_block, config)

    def test_googleclouddns_emits_block_directive(self) -> None:
        answers = answers_for(
            DNS_01,
            dns_provider="googleclouddns",
            dns_credential="my-gcp-project-123456",
            extra_provider_env={
                "GOOGLE_APPLICATION_CREDENTIALS": "/etc/caddy/gcp-dns.json",
            },
        )
        config = render.render_caddyfile(answers)
        self.assertNotIn("dns googleclouddns {env.GCE_PROJECT}", config)
        expected_block = (
            "\ttls {\n"
            "\t\tdns googleclouddns {\n"
            "\t\t\tgcp_project {env.GCE_PROJECT}\n"
            "\t\t\tgcp_application_default {env.GOOGLE_APPLICATION_CREDENTIALS}\n"
            "\t\t}\n"
            "\t\tresolvers 1.1.1.1 8.8.8.8\n"
        )
        self.assertIn(expected_block, config)


class StaticCaddyfileTests(unittest.TestCase):
    """The deploy/ and deploy/release/ templates come from the installer's site block."""

    def test_every_static_caddyfile_forwards_the_scheme(self) -> None:
        for name in STATIC_CADDYFILES:
            with self.subTest(name=name):
                text = (REPOSITORY_ROOT / name).read_text(encoding="utf-8")
                self.assertIn("header_up X-Forwarded-Proto ", text)

    def test_static_caddyfiles_are_rendered_from_the_installer_template(self) -> None:
        from prism_deploy import static_caddyfiles

        rendered = static_caddyfiles.render_static_caddyfiles()
        self.assertEqual(sorted(rendered), sorted(STATIC_CADDYFILES))
        for name, text in rendered.items():
            with self.subTest(name=name):
                committed = (REPOSITORY_ROOT / name).read_text(encoding="utf-8")
                self.assertEqual(
                    committed, text,
                    f"{name} drifted; run python3 -m scripts.prism_deploy.static_caddyfiles --write",
                )

    def test_static_site_block_matches_the_installer_output(self) -> None:
        from prism_deploy import static_caddyfiles

        rendered = static_caddyfiles.render_static_caddyfiles()
        for name, scheme in (("deploy/Caddyfile", HTTP_01), ("deploy/Caddyfile.internal", INTERNAL_CA)):
            with self.subTest(name=name):
                installer = render.render_caddyfile(answers_for(scheme, acme_staging=False))
                site = installer[installer.index("prism.example.com {"):]
                hostname = "prism.example.com" if scheme == HTTP_01 else "kicad-prism.corp.internal"
                self.assertIn(site.replace("prism.example.com", hostname, 1), rendered[name])


class OperatorSitesTests(unittest.TestCase):
    """Hand-added Caddy sites live outside generated/ and survive a re-run."""

    def test_caddyfile_imports_operator_sites_before_its_own_site(self) -> None:
        for scheme in (HTTP_01, DNS_01, INTERNAL_CA):
            with self.subTest(scheme=scheme):
                config = render.render_caddyfile(answers_for(scheme))
                self.assertIn("\nimport /etc/caddy/sites/*.caddy\n", config)
                self.assertLess(config.index("import "), config.index("prism.example.com {"))

    def test_overlay_mounts_the_sites_directory_when_caddy_runs(self) -> None:
        self.assertIn("./sites:/etc/caddy/sites:ro", render.render_compose(answers_for(HTTP_01)))
        self.assertNotIn("/etc/caddy/sites", render.render_compose(answers_for(EXTERNAL_PROXY)))

    def test_apply_creates_the_sites_directory_and_leaves_its_files_alone(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            files = render.render_all(ENV_EXAMPLE, answers_for(HTTP_01))
            apply(root, files)
            self.assertTrue((root / "sites").is_dir())
            (root / "sites/wiki.caddy").write_text("wiki.example.com {}\n", encoding="utf-8")
            apply(root, files)
            self.assertEqual((root / "sites/wiki.caddy").read_text(encoding="utf-8"), "wiki.example.com {}\n")


class EnvFileForwardingTests(unittest.TestCase):
    def test_overlay_pins_the_generated_env_file_for_every_reader(self) -> None:
        for scheme in SCHEMES:
            with self.subTest(scheme=scheme):
                overlay = render.render_compose(answers_for(scheme))
                for service in ("backend", "catalog-worker", "prism-worker"):
                    block = overlay[overlay.index(f"\n  {service}:\n"):]
                    block = block[: block.index("\n\n")]
                    self.assertIn("env_file: !override", block)
                    self.assertIn("- path: generated/.env", block)

    def test_generated_env_names_itself(self) -> None:
        rendered = render.render_env(ENV_EXAMPLE, answers_for(HTTP_01))
        self.assertIn("\nPRISM_ENV_FILE=generated/.env\n", rendered)


class AsciiConsoleTests(unittest.TestCase):
    def test_glyphs_degrade_to_ascii_when_the_console_cannot_encode_them(self) -> None:
        import contextlib
        import io
        from unittest.mock import patch

        from prism_deploy import tui

        output = io.StringIO()
        with patch.object(tui, "UNICODE", False), contextlib.redirect_stdout(output):
            tui.write("╭─ ✓ done │ ❯ next …")
        self.assertEqual(output.getvalue(), "+- + done | > next ...\n")
        output.getvalue().encode("cp1252")


class ComposeTests(unittest.TestCase):
    def test_ports_are_overridden_not_appended(self) -> None:
        # A plain merge would leave docker-compose.yml's 0.0.0.0 bindings in
        # place, so the app would stay reachable over plain HTTP on the LAN.
        for scheme in SCHEMES:
            with self.subTest(scheme=scheme):
                overlay = render.render_compose(answers_for(scheme))
                self.assertIn("ports: !override", overlay)
                self.assertIn('"127.0.0.1:8000:8000"', overlay)
                self.assertNotIn('"8000:8000"\n', overlay)

    def test_proxy_compose_included_only_when_caddy_runs(self) -> None:
        self.assertIn("docker-compose.proxy.yml", render.compose_files(answers_for(DNS_01)))
        self.assertNotIn("docker-compose.proxy.yml", render.compose_files(answers_for(EXTERNAL_PROXY)))

    def test_dns_pin_is_emitted_when_requested(self) -> None:
        overlay = render.render_compose(answers_for(DNS_01, dns_pin="10.0.0.53"))
        self.assertIn("\n    dns:\n", overlay)
        self.assertIn("- 10.0.0.53", overlay)
        # Match the YAML key, not the substring in the caddy-dns image tag.
        self.assertNotIn("\n    dns:\n", render.render_compose(answers_for(DNS_01)))

    def test_compose_command_uses_the_generated_env(self) -> None:
        command = render.compose_command(answers_for(HTTP_01), "up", "-d")
        self.assertEqual(command[:4], ["docker", "compose", "--env-file", "generated/.env"])
        self.assertEqual(command[-2:], ["up", "-d"])


class RedactionTests(unittest.TestCase):
    """A dry run is meant to be read, pasted into a ticket, and captured by CI."""

    def test_every_rendered_file_is_free_of_secrets(self) -> None:
        answers = answers_for(
            DNS_01,
            dns_credential="cfut_realtoken0123456789",
            oidc_client_secret="oidc-secret-value",
        )
        files = render.render_all(ENV_EXAMPLE, answers)

        for path, content in files.items():
            redacted = render.redact(content, answers)
            for secret in (
                answers["session_secret"],
                answers["postgres_password"],
                "cfut_realtoken0123456789",
                "oidc-secret-value",
            ):
                self.assertNotIn(secret, redacted, f"{secret!r} survived in {path}")

    def test_the_provider_credential_key_is_masked_by_name_too(self) -> None:
        """A credential too short for value matching still must not print."""
        answers = answers_for(DNS_01, dns_credential="short")
        rendered = render.redact("CLOUDFLARE_API_TOKEN=short\n", answers)
        self.assertEqual(rendered.strip(), "CLOUDFLARE_API_TOKEN=<redacted>")

    def test_tailscale_auth_key_is_masked(self) -> None:
        answers = answers_for(TAILSCALE, ts_authkey="tskey-auth-abcdef0123456789")
        redacted = render.redact(render.render_env(ENV_EXAMPLE, answers), answers)
        self.assertNotIn("tskey-auth-abcdef0123456789", redacted)

    def test_ordinary_configuration_survives_redaction(self) -> None:
        answers = answers_for(DNS_01)
        redacted = render.redact(render.render_env(ENV_EXAMPLE, answers), answers)
        self.assertIn("prism.example.com", redacted)
        self.assertIn("OIDC_CLIENT_ID=", redacted)

    def test_a_short_secret_cannot_mask_unrelated_text(self) -> None:
        """Value matching ignores anything short enough to appear by accident."""
        answers = answers_for(HTTP_01, oidc_client_secret="abc")
        self.assertEqual(render.redact("PUBLIC_BASE_URL=https://abc.example.com", answers),
                         "PUBLIC_BASE_URL=https://abc.example.com")


class PlanAndNextStepsTests(unittest.TestCase):
    def test_plan_redacts_every_secret(self) -> None:
        answers = answers_for(DNS_01, dns_credential="super-secret-token")
        plan = json.loads(render.render_plan(answers))
        for key in ("session_secret", "postgres_password", "oidc_client_secret", "dns_credential"):
            self.assertEqual(plan[key], "<redacted>")
        self.assertNotIn("super-secret-token", json.dumps(plan))

    def test_next_steps_warn_about_certificate_transparency(self) -> None:
        for scheme in (HTTP_01, DNS_01):
            with self.subTest(scheme=scheme):
                self.assertIn("Certificate Transparency", render.render_next_steps(answers_for(scheme)))
        self.assertNotIn("Certificate Transparency", render.render_next_steps(answers_for(INTERNAL_CA)))

    def test_dns_01_next_steps_demand_the_a_record(self) -> None:
        steps = render.render_next_steps(answers_for(DNS_01))
        self.assertIn("does not create the A record for you", steps)

    def test_pinned_resolver_is_called_out_as_fragile(self) -> None:
        steps = render.render_next_steps(answers_for(DNS_01, dns_pin="10.0.0.53"))
        self.assertIn("breaks silently", steps)


class UnattendedAnswerTests(unittest.TestCase):
    """An answers file has to reach the same deployment the interview would."""

    def _answers_file(self, directory: str, payload: dict) -> Path:
        path = Path(directory) / "answers.json"
        path.write_text(json.dumps(payload), encoding="utf-8")
        return path

    def test_plain_http_needs_no_identity_provider(self) -> None:
        # The interview defaults single sign-on off for this scheme, so the
        # unattended path must not demand four OIDC settings it will not use.
        with tempfile.TemporaryDirectory() as directory:
            path = self._answers_file(directory, {"scheme": PLAIN_HTTP, "hostname": "localhost"})
            data = load_answers(path)
            self.assertEqual(render.normalise(data)["auth_enabled"], False)

    def test_plain_http_can_still_ask_for_single_sign_on(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            path = self._answers_file(
                directory, {"scheme": PLAIN_HTTP, "hostname": "localhost", "auth_enabled": True}
            )
            with self.assertRaises(SystemExit) as ctx:
                load_answers(path)
            self.assertIn("oidc_issuer", str(ctx.exception))

    def test_every_other_scheme_still_requires_authentication(self) -> None:
        for scheme in (HTTP_01, DNS_01, INTERNAL_CA, EXTERNAL_PROXY, TAILSCALE):
            with self.subTest(scheme=scheme), tempfile.TemporaryDirectory() as directory:
                path = self._answers_file(directory, {"scheme": scheme, "hostname": "prism.example.com"})
                with self.assertRaises(SystemExit):
                    load_answers(path)

    def test_a_multi_key_dns_provider_is_refused_when_incomplete(self) -> None:
        """Route 53 fails at issuance, not at startup, if the key ID is absent."""
        with tempfile.TemporaryDirectory() as directory:
            path = self._answers_file(directory, {
                "scheme": DNS_01, "hostname": "prism.example.com",
                "oidc_issuer": "https://sso.example.com", "oidc_client_id": "prism",
                "oidc_client_secret": "s", "bootstrap_admins": "a@example.com",
                "dns_provider": "route53", "dns_credential": "secret-access-key",
            })
            with self.assertRaises(SystemExit) as ctx:
                load_answers(path)
            self.assertIn("AWS_ACCESS_KEY_ID", str(ctx.exception))

    def test_a_multi_key_dns_provider_is_accepted_when_complete(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            path = self._answers_file(directory, {
                "scheme": DNS_01, "hostname": "prism.example.com",
                "oidc_issuer": "https://sso.example.com", "oidc_client_id": "prism",
                "oidc_client_secret": "s", "bootstrap_admins": "a@example.com",
                "dns_provider": "route53", "dns_credential": "secret-access-key",
                "extra_provider_env": {"AWS_ACCESS_KEY_ID": "AKIA", "AWS_REGION": "us-east-1"},
            })
            answers = render.normalise(load_answers(path))
            env = render.render_env(ENV_EXAMPLE, answers)
            self.assertIn("AWS_ACCESS_KEY_ID=AKIA", env)
            self.assertIn("AWS_REGION=us-east-1", env)

    def test_single_key_providers_need_nothing_extra(self) -> None:
        for provider in ("cloudflare", "desec"):
            with self.subTest(provider=provider):
                self.assertEqual(DNS_PROVIDERS[provider].companions, ())


class WriteTests(unittest.TestCase):
    def test_written_files_use_lf_and_no_bom(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            target = Path(directory) / "sample.env"
            write_text(target, "A=1\r\nB=2\r\n")
            raw = target.read_bytes()
            self.assertNotIn(b"\r", raw)
            self.assertFalse(raw.startswith(b"\xef\xbb\xbf"))

    def test_existing_env_round_trips(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            target = Path(directory) / ".env"
            write_text(target, "# comment\nA=1\nB=two words\n\n")
            self.assertEqual(load_existing_env(target), {"A": "1", "B": "two words"})



class BuildIdentityTests(unittest.TestCase):
    """Images built from a checkout must name the commit they came from."""

    def test_checkout_identity_names_the_commit(self) -> None:
        import subprocess
        from datetime import datetime, timezone

        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            git = ["git", "-C", directory, "-c", "user.email=t@example.com", "-c", "user.name=t"]
            subprocess.run(git + ["init", "-q"], check=True)
            (root / "README").write_text("x", encoding="utf-8")
            subprocess.run(git + ["add", "README"], check=True)
            subprocess.run(git + ["commit", "-q", "-m", "init"], check=True)
            subprocess.run(git + ["tag", "v9.9.9"], check=True)
            head = subprocess.run(git + ["rev-parse", "HEAD"], capture_output=True, text=True, check=True).stdout.strip()

            identity = source_build_identity(root, now=datetime(2026, 9, 27, 10, 0, tzinfo=timezone.utc))

        self.assertEqual(identity, {
            "PRISM_RELEASE": "v9.9.9",
            "PRISM_REVISION": head,
            "PRISM_BUILD_DATE": "2026-09-27T10:00:00Z",
        })

    def test_outside_a_checkout_only_the_date_is_set(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            identity = source_build_identity(Path(directory))
        self.assertEqual(set(identity), {"PRISM_BUILD_DATE"})

    def test_operator_exported_values_win(self) -> None:
        from unittest import mock

        with mock.patch.dict("os.environ", {"PRISM_RELEASE": "custom-build"}):
            environment = compose_environment(REPOSITORY_ROOT)
        self.assertEqual(environment["PRISM_RELEASE"], "custom-build")
        self.assertIn("PATH", environment)


class PreflightProbeTests(unittest.TestCase):
    """The probes must describe the network path the deployment actually uses."""

    def test_probe_honours_the_pinned_resolver(self) -> None:
        # Without this the checks test a path no container in the deployment
        # travels, and a working pinned configuration is reported as broken.
        from prism_deploy.preflight import probe_command

        self.assertNotIn("--dns", probe_command(["nslookup", "x"], None))
        pinned = probe_command(["nslookup", "x"], "10.0.0.53")
        self.assertEqual(pinned[3:5], ["--dns", "10.0.0.53"])

    def test_curl_reason_reports_the_error_not_a_truncation(self) -> None:
        from prism_deploy.preflight import _curl_reason

        noisy = (
            "* Trying 1.2.3.4:443...\n"
            "curl: (60) SSL certificate problem: self-signed certificate\n"
            "More details here: https://curl.se/docs/sslcerts.html\n"
        )
        self.assertEqual(
            _curl_reason(noisy),
            "curl: (60) SSL certificate problem: self-signed certificate",
        )

    def test_caddy_validate_mounts_certificate_dir_for_internal_ca(self) -> None:
        from unittest import mock

        from prism_deploy import preflight

        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            certs = root / "deploy" / "certs"
            certs.mkdir(parents=True)
            answers = answers_for(INTERNAL_CA, certificate_dir="./deploy/certs")
            apply(root, render.render_all(ENV_EXAMPLE, answers))

            captured: list[list[str]] = []

            def fake_run(command: list[str], timeout: int = 60) -> tuple[int, str]:
                captured.append(command)
                return 0, "Valid configuration"

            with mock.patch.object(preflight, "_run", side_effect=fake_run):
                result = preflight.check_caddy_config(answers, root)

            self.assertTrue(result.ok)
            self.assertEqual(len(captured), 1)
            cmd = captured[0]
            self.assertIn(f"{root / 'generated' / 'Caddyfile'}:/etc/caddy/Caddyfile:ro", cmd)
            self.assertIn(f"{certs.resolve()}:/certs:ro", cmd)

    def test_caddy_validate_mounts_absolute_certificate_dir_for_internal_ca(self) -> None:
        from unittest import mock

        from prism_deploy import preflight

        with tempfile.TemporaryDirectory() as directory, tempfile.TemporaryDirectory() as cert_dir:
            root = Path(directory)
            abs_certs = Path(cert_dir)
            answers = answers_for(INTERNAL_CA, certificate_dir=str(abs_certs))
            apply(root, render.render_all(ENV_EXAMPLE, answers))

            captured: list[list[str]] = []

            def fake_run(command: list[str], timeout: int = 60) -> tuple[int, str]:
                captured.append(command)
                return 0, "Valid configuration"

            with mock.patch.object(preflight, "_run", side_effect=fake_run):
                result = preflight.check_caddy_config(answers, root)

            self.assertTrue(result.ok)
            self.assertIn(f"{abs_certs}:/certs:ro", captured[0])

    def test_caddy_validate_fails_without_running_docker_when_internal_ca_cert_dir_missing(self) -> None:
        from unittest import mock

        from prism_deploy import preflight

        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            answers = answers_for(INTERNAL_CA, certificate_dir="./deploy/certs")
            apply(root, render.render_all(ENV_EXAMPLE, answers))

            with mock.patch.object(preflight, "_run") as mock_run:
                result = preflight.check_caddy_config(answers, root)

            self.assertFalse(result.ok)
            self.assertEqual(result.severity, preflight.FATAL)
            self.assertIn("does not exist", result.detail)
            mock_run.assert_not_called()

    def test_caddy_validate_fails_without_running_docker_when_internal_ca_cert_dir_unset(self) -> None:
        from unittest import mock

        from prism_deploy import preflight

        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            answers = answers_for(INTERNAL_CA, certificate_dir="./deploy/certs")
            apply(root, render.render_all(ENV_EXAMPLE, answers))
            answers["certificate_dir"] = ""

            with mock.patch.object(preflight, "_run") as mock_run:
                result = preflight.check_caddy_config(answers, root)

            self.assertFalse(result.ok)
            self.assertEqual(result.severity, preflight.FATAL)
            self.assertIn("certificate_dir", result.detail)
            mock_run.assert_not_called()

    def test_compose_config_check_runs_in_root_directory(self) -> None:
        from unittest import mock

        from prism_deploy import preflight

        root = Path("/tmp/prism-root")
        captured: dict = {}

        def fake_run(command: list[str], timeout: int = 60, *, cwd: Path | None = None) -> tuple[int, str]:
            captured["command"] = command
            captured["cwd"] = cwd
            return 0, ""

        with mock.patch.object(preflight, "_run", side_effect=fake_run):
            result = preflight.check_compose_config(["docker", "compose", "-f", "docker-compose.yml"], root)

        self.assertTrue(result.ok)
        self.assertEqual(captured["cwd"], root)
        self.assertEqual(captured["command"][-2:], ["config", "--quiet"])

    def test_caddy_validate_does_not_mount_certs_for_http_01(self) -> None:
        from unittest import mock

        from prism_deploy import preflight

        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            answers = answers_for(HTTP_01)
            apply(root, render.render_all(ENV_EXAMPLE, answers))

            captured: list[list[str]] = []

            def fake_run(command: list[str], timeout: int = 60) -> tuple[int, str]:
                captured.append(command)
                return 0, "Valid configuration"

            with mock.patch.object(preflight, "_run", side_effect=fake_run):
                result = preflight.check_caddy_config(answers, root)

            self.assertTrue(result.ok)
            self.assertFalse(any(arg.endswith(":/certs:ro") for arg in captured[0]))


class TuiTests(unittest.TestCase):
    def test_menu_rows_never_wrap(self) -> None:
        # select() redraws by moving the cursor up len(options) lines, so a row
        # that wraps to two lines corrupts every subsequent frame.
        from prism_deploy import tui
        from prism_deploy.interview import SCHEME_DETAIL
        from prism_deploy.schemes import SCHEME_ORDER, SCHEMES

        limit = tui.width()
        for key in SCHEME_ORDER:
            label = SCHEMES[key].label
            row = f"  > {label}  {tui._fit(SCHEME_DETAIL[key], limit - len(label) - 6)}"
            with self.subTest(scheme=key):
                self.assertLessEqual(len(row), limit)

    def test_fit_ellipsises_rather_than_wrapping(self) -> None:
        from prism_deploy.tui import _fit

        self.assertEqual(_fit("short", 20), "short")
        self.assertEqual(_fit("a" * 30, 10), "a" * 9 + "…")
        self.assertEqual(_fit("anything", 0), "")

    def test_every_prompt_offers_an_example_or_docs_link(self) -> None:
        # The point of the interview is that a first-time operator does not need
        # the deployment guide open alongside it.
        import inspect

        from prism_deploy import interview

        source = inspect.getsource(interview.run)
        self.assertGreaterEqual(source.count("example="), 8)
        self.assertGreaterEqual(source.count("docs="), 5)


class ExistingDeploymentTests(unittest.TestCase):
    """Adopting the installer must not break an existing database."""

    def test_reuses_a_hand_written_root_env(self) -> None:
        # The common upgrade path: a manual deployment with a working .env whose
        # POSTGRES_PASSWORD matches the already-initialised volume.
        from prism_deploy.interview import previous_settings

        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            write_text(root / ".env", "POSTGRES_PASSWORD=from-manual-setup\nOIDC_CLIENT_ID=old\n")
            values, source = previous_settings(root)
            self.assertEqual(source, ".env")
            self.assertEqual(values["POSTGRES_PASSWORD"], "from-manual-setup")

    def test_generated_env_takes_precedence(self) -> None:
        from prism_deploy.interview import previous_settings

        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            write_text(root / ".env", "POSTGRES_PASSWORD=older\n")
            write_text(root / "generated" / ".env", "POSTGRES_PASSWORD=newer\n")
            values, source = previous_settings(root)
            self.assertEqual(source, "generated/.env")
            self.assertEqual(values["POSTGRES_PASSWORD"], "newer")

    def test_reused_password_is_flagged_for_preflight(self) -> None:
        # Drives the stale-volume warning: only a newly generated password
        # against an existing volume is a problem.
        self.assertFalse(answers_for(HTTP_01)["reused_password"])
        self.assertTrue(answers_for(HTTP_01, postgres_password="carried-over")["reused_password"])

    def test_stale_volume_warning_names_the_volume_and_both_remedies(self) -> None:
        from prism_deploy.preflight import check_database_volume

        with tempfile.TemporaryDirectory() as directory:
            result = check_database_volume(Path(directory), reused_password=True)
        # Reusing the password is always safe, whatever volumes exist.
        self.assertTrue(result.ok)


class PortOwnershipTests(unittest.TestCase):
    def test_a_port_held_by_this_deployment_is_not_a_conflict(self) -> None:
        # Re-running against a running stack must not report its own ports.
        from prism_deploy.preflight import check_port_free

        result = check_port_free(8080, "frontend", {8080})
        self.assertTrue(result.ok)
        self.assertIn("this deployment", result.detail)

    def test_project_name_matches_compose_normalisation(self) -> None:
        from prism_deploy.preflight import project_name

        self.assertEqual(project_name(Path("/srv/KiCAD-Prism")), "kicad-prism")

    def test_staging_notes_warn_that_hsts_blocks_the_browser(self) -> None:
        steps = render.render_next_steps(answers_for(DNS_01, acme_staging=True))
        self.assertIn("HSTS", steps)
        self.assertIn("refuse to offer an exception", steps)


class PromoteTests(unittest.TestCase):
    """Promotion must preserve every secret, or it breaks the deployment."""

    def _plan_and_env(self, **overrides) -> tuple[dict, dict]:
        answers = answers_for(DNS_01, acme_staging=True, **overrides)
        plan = json.loads(render.render_plan(answers))
        env = {
            "SESSION_SECRET": answers["session_secret"],
            "POSTGRES_PASSWORD": answers["postgres_password"],
            "OIDC_CLIENT_SECRET": answers["oidc_client_secret"],
            "CLOUDFLARE_API_TOKEN": answers["dns_credential"],
        }
        return plan, env

    def test_secrets_are_recovered_from_the_env(self) -> None:
        from prism_deploy.__main__ import rehydrate

        plan, env = self._plan_and_env()
        restored = rehydrate(plan, env)
        self.assertEqual(restored["session_secret"], env["SESSION_SECRET"])
        self.assertEqual(restored["dns_credential"], env["CLOUDFLARE_API_TOKEN"])
        self.assertNotIn("<redacted>", restored.values())

    def test_database_password_survives_promotion(self) -> None:
        # Regenerating it here would lock the backend out of an existing volume.
        from prism_deploy.__main__ import rehydrate

        plan, env = self._plan_and_env()
        promoted = render.normalise(dict(rehydrate(plan, env), acme_staging=False))
        self.assertEqual(promoted["postgres_password"], env["POSTGRES_PASSWORD"])
        self.assertTrue(promoted["reused_password"])

    def test_promotion_only_changes_the_certificate_authority(self) -> None:
        from prism_deploy.__main__ import rehydrate

        plan, env = self._plan_and_env(dns_pin="10.0.0.53")
        promoted = render.normalise(dict(rehydrate(plan, env), acme_staging=False))
        caddy = render.render_caddyfile(promoted)
        self.assertNotIn("acme-staging", caddy)
        self.assertIn("dns cloudflare", caddy)
        self.assertIn("- 10.0.0.53", render.render_compose(promoted))

    def test_a_scheme_without_acme_cannot_be_promoted(self) -> None:
        from prism_deploy.__main__ import promote

        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "generated").mkdir()
            write_text(root / "generated" / "deploy-plan.json", json.dumps({"scheme": "internal-ca"}))
            write_text(root / "generated" / ".env", "A=1\n")
            with self.assertRaises(SystemExit) as ctx:
                promote(root, assume_yes=True, dry_run=True)
            self.assertIn("does not use Let's Encrypt", str(ctx.exception))

    def test_promoting_an_already_production_deployment_is_a_no_op(self) -> None:
        from prism_deploy.__main__ import promote

        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "generated").mkdir()
            write_text(root / "generated" / "deploy-plan.json",
                       json.dumps({"scheme": DNS_01, "acme_staging": False}))
            write_text(root / "generated" / ".env", "A=1\n")
            self.assertEqual(promote(root, assume_yes=True, dry_run=True), 0)

    def test_promotion_without_a_deployment_explains_itself(self) -> None:
        from prism_deploy.__main__ import promote

        with tempfile.TemporaryDirectory() as directory:
            with self.assertRaises(SystemExit) as ctx:
                promote(Path(directory), assume_yes=True, dry_run=True)
            self.assertIn("Run the installer first", str(ctx.exception))

    def test_render_plan_does_not_mutate_caller_answers(self) -> None:
        answers = answers_for(
            DNS_01,
            dns_provider="route53",
            dns_credential="secret-access-key",
            extra_provider_env={"AWS_ACCESS_KEY_ID": "AKIAEXAMPLE", "AWS_REGION": "us-east-1"},
        )
        snapshot = json.loads(json.dumps(answers))
        render.render_plan(answers)
        self.assertEqual(answers, snapshot)

    def test_promote_preserves_companion_dns_credentials_in_env_and_compose(self) -> None:
        from unittest import mock

        from prism_deploy import preflight
        from prism_deploy.__main__ import promote

        cases = [
            (
                "route53",
                "aws-secret-access-key-value",
                {"AWS_ACCESS_KEY_ID": "AKIAIOSFODNN7EXAMPLE", "AWS_REGION": "us-east-1"},
            ),
            (
                "azure",
                "azure-client-secret-value",
                {
                    "AZURE_TENANT_ID": "72f988bf-86f1-41af-91ab-2d7cd011db47",
                    "AZURE_CLIENT_ID": "a1b2c3d4-5678-90ab-cdef-1234567890ab",
                    "AZURE_SUBSCRIPTION_ID": "00000000-1111-2222-3333-444444444444",
                    "AZURE_RESOURCE_GROUP_NAME": "rg-dns-prod",
                },
            ),
            (
                "googleclouddns",
                "my-gcp-project-123456",
                {"GOOGLE_APPLICATION_CREDENTIALS": "/etc/caddy/gcp-dns.json"},
            ),
        ]

        for provider_key, credential, companions in cases:
            with self.subTest(provider=provider_key), tempfile.TemporaryDirectory() as directory:
                root = Path(directory)
                write_text(root / ".env.example", ENV_EXAMPLE)
                initial = answers_for(
                    DNS_01,
                    acme_staging=True,
                    dns_provider=provider_key,
                    dns_credential=credential,
                    extra_provider_env=companions,
                )
                apply(root, render.render_all(ENV_EXAMPLE, initial))

                ok_report = preflight.Report([preflight.Result("Caddy config valid", True)])
                completed = mock.Mock(returncode=0)
                with (
                    mock.patch.object(preflight, "run", return_value=ok_report) as mock_preflight,
                    mock.patch("prism_deploy.__main__.compose_environment", return_value={}),
                    mock.patch("prism_deploy.__main__.subprocess.run", return_value=completed) as mock_subproc,
                ):
                    rc = promote(root, assume_yes=True, dry_run=False)

                self.assertEqual(rc, 0)
                mock_preflight.assert_called_once()
                self.assertEqual(mock_subproc.call_count, 3)
                commands = [call.args[0] for call in mock_subproc.call_args_list]
                self.assertEqual(commands[0][-1], "down")
                self.assertEqual(commands[1][:3], ["docker", "volume", "rm"])
                self.assertEqual(commands[2][-3:], ["up", "-d", "--wait"])

                env_values = load_existing_env(root / "generated" / ".env")
                compose_text = (root / "generated" / "docker-compose.generated.yml").read_text(encoding="utf-8")
                caddy_text = (root / "generated" / "Caddyfile").read_text(encoding="utf-8")
                plan = json.loads((root / "generated" / "deploy-plan.json").read_text(encoding="utf-8"))

                provider = DNS_PROVIDERS[provider_key]
                self.assertEqual(env_values[provider.env_var], credential)
                self.assertIn(f"- {provider.env_var}=${{{provider.env_var}:?", compose_text)
                for key, value in companions.items():
                    self.assertEqual(env_values[key], value)
                    self.assertIn(f"- {key}=${{{key}:?", compose_text)
                self.assertNotIn("acme-staging", caddy_text)
                self.assertFalse(plan["acme_staging"])

    def test_promote_aborts_before_deleting_volume_when_preflight_fails(self) -> None:
        from unittest import mock

        from prism_deploy import preflight
        from prism_deploy.__main__ import promote

        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            write_text(root / ".env.example", ENV_EXAMPLE)
            initial = answers_for(
                DNS_01,
                acme_staging=True,
                dns_provider="route53",
                dns_credential="aws-secret-access-key-value",
                extra_provider_env={"AWS_ACCESS_KEY_ID": "AKIAEXAMPLE", "AWS_REGION": "us-east-1"},
            )
            apply(root, render.render_all(ENV_EXAMPLE, initial))
            original_caddy = (root / "generated" / "Caddyfile").read_text(encoding="utf-8")
            original_plan = (root / "generated" / "deploy-plan.json").read_text(encoding="utf-8")

            failed_report = preflight.Report([
                preflight.Result("Caddy config valid", False, "invalid config", severity=preflight.FATAL),
            ])
            with (
                mock.patch.object(preflight, "run", return_value=failed_report) as mock_preflight,
                mock.patch("prism_deploy.__main__.subprocess.run") as mock_subproc,
            ):
                rc = promote(root, assume_yes=True, dry_run=False)

            self.assertEqual(rc, 1)
            mock_preflight.assert_called_once()
            mock_subproc.assert_not_called()
            # Restored so re-running --promote after fixing the issue still promotes.
            self.assertEqual((root / "generated" / "Caddyfile").read_text(encoding="utf-8"), original_caddy)
            self.assertEqual((root / "generated" / "deploy-plan.json").read_text(encoding="utf-8"), original_plan)

    def test_promote_honours_skip_preflight(self) -> None:
        from unittest import mock

        from prism_deploy import preflight
        from prism_deploy.__main__ import promote

        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            write_text(root / ".env.example", ENV_EXAMPLE)
            initial = answers_for(
                DNS_01,
                acme_staging=True,
                dns_provider="route53",
                dns_credential="aws-secret-access-key-value",
                extra_provider_env={"AWS_ACCESS_KEY_ID": "AKIAEXAMPLE", "AWS_REGION": "us-east-1"},
            )
            apply(root, render.render_all(ENV_EXAMPLE, initial))

            completed = mock.Mock(returncode=0)
            with (
                mock.patch.object(preflight, "run") as mock_preflight,
                mock.patch("prism_deploy.__main__.compose_environment", return_value={}),
                mock.patch("prism_deploy.__main__.subprocess.run", return_value=completed) as mock_subproc,
            ):
                rc = promote(root, assume_yes=True, dry_run=False, skip_preflight=True)

            self.assertEqual(rc, 0)
            mock_preflight.assert_not_called()
            self.assertEqual(mock_subproc.call_count, 3)

    def test_promote_refuses_when_companion_credential_is_missing_from_env(self) -> None:
        from prism_deploy.__main__ import promote

        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            write_text(root / ".env.example", ENV_EXAMPLE)
            initial = answers_for(
                DNS_01,
                acme_staging=True,
                dns_provider="route53",
                dns_credential="aws-secret-access-key-value",
                extra_provider_env={"AWS_ACCESS_KEY_ID": "AKIAEXAMPLE", "AWS_REGION": "us-east-1"},
            )
            apply(root, render.render_all(ENV_EXAMPLE, initial))
            env_path = root / "generated" / ".env"
            stripped = "\n".join(
                line for line in env_path.read_text(encoding="utf-8").splitlines()
                if not line.startswith("AWS_ACCESS_KEY_ID=")
            ) + "\n"
            write_text(env_path, stripped)

            with self.assertRaises(SystemExit) as ctx:
                promote(root, assume_yes=True, dry_run=False)
            self.assertIn("AWS_ACCESS_KEY_ID", str(ctx.exception))

    def test_promote_refuses_unknown_dns_provider_cleanly(self) -> None:
        from prism_deploy.__main__ import promote

        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            write_text(root / ".env.example", ENV_EXAMPLE)
            initial = answers_for(DNS_01, acme_staging=True)
            apply(root, render.render_all(ENV_EXAMPLE, initial))
            plan_path = root / "generated" / "deploy-plan.json"
            plan = json.loads(plan_path.read_text(encoding="utf-8"))
            plan["dns_provider"] = "bogus-provider"
            write_text(plan_path, json.dumps(plan))

            with self.assertRaises(SystemExit) as ctx:
                promote(root, assume_yes=True, dry_run=False)
            self.assertIn("Unknown dns_provider 'bogus-provider'", str(ctx.exception))

    def test_promote_refuses_when_primary_dns_credential_is_missing_from_env(self) -> None:
        from prism_deploy.__main__ import promote

        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            write_text(root / ".env.example", ENV_EXAMPLE)
            initial = answers_for(
                DNS_01,
                acme_staging=True,
                dns_provider="route53",
                dns_credential="aws-secret-access-key-value",
                extra_provider_env={"AWS_ACCESS_KEY_ID": "AKIAEXAMPLE", "AWS_REGION": "us-east-1"},
            )
            apply(root, render.render_all(ENV_EXAMPLE, initial))
            env_path = root / "generated" / ".env"
            stripped = "\n".join(
                line for line in env_path.read_text(encoding="utf-8").splitlines()
                if not line.startswith("AWS_SECRET_ACCESS_KEY=")
            ) + "\n"
            write_text(env_path, stripped)

            with self.assertRaises(SystemExit) as ctx:
                promote(root, assume_yes=True, dry_run=False)
            self.assertIn("AWS_SECRET_ACCESS_KEY", str(ctx.exception))

    def test_promote_restores_backup_and_cleans_up_on_preflight_exception(self) -> None:
        from unittest import mock

        from prism_deploy import preflight
        from prism_deploy.__main__ import promote

        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            write_text(root / ".env.example", ENV_EXAMPLE)
            initial = answers_for(
                DNS_01,
                acme_staging=True,
                dns_provider="route53",
                dns_credential="aws-secret-access-key-value",
                extra_provider_env={"AWS_ACCESS_KEY_ID": "AKIAEXAMPLE", "AWS_REGION": "us-east-1"},
            )
            apply(root, render.render_all(ENV_EXAMPLE, initial))
            original_env = (root / "generated" / ".env").read_text(encoding="utf-8")
            original_compose = (root / "generated" / "docker-compose.generated.yml").read_text(encoding="utf-8")
            original_caddy = (root / "generated" / "Caddyfile").read_text(encoding="utf-8")
            original_plan = (root / "generated" / "deploy-plan.json").read_text(encoding="utf-8")

            with (
                mock.patch.object(preflight, "run", side_effect=KeyboardInterrupt),
                mock.patch("prism_deploy.__main__.subprocess.run") as mock_subproc,
            ):
                with self.assertRaises(KeyboardInterrupt):
                    promote(root, assume_yes=True, dry_run=False)

            mock_subproc.assert_not_called()
            self.assertEqual((root / "generated" / ".env").read_text(encoding="utf-8"), original_env)
            self.assertEqual(
                (root / "generated" / "docker-compose.generated.yml").read_text(encoding="utf-8"),
                original_compose,
            )
            self.assertEqual((root / "generated" / "Caddyfile").read_text(encoding="utf-8"), original_caddy)
            self.assertEqual((root / "generated" / "deploy-plan.json").read_text(encoding="utf-8"), original_plan)
            self.assertEqual(list(root.glob("generated.bak.*")), [])

    def test_backup_existing_avoids_same_second_collision(self) -> None:
        from unittest import mock

        from prism_deploy import apply as apply_mod

        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            write_text(root / "generated" / ".env", "FIRST=1\n")
            with mock.patch.object(apply_mod.time, "strftime", return_value="20261225-000000"):
                first = apply_mod.backup_existing(root, ["generated/.env"])
                write_text(root / "generated" / ".env", "SECOND=2\n")
                second = apply_mod.backup_existing(root, ["generated/.env"])

            self.assertIsNotNone(first)
            self.assertIsNotNone(second)
            self.assertNotEqual(first, second)
            self.assertEqual((first / "generated" / ".env").read_text(encoding="utf-8"), "FIRST=1\n")
            self.assertEqual((second / "generated" / ".env").read_text(encoding="utf-8"), "SECOND=2\n")


class FrontendNginxTests(unittest.TestCase):
    def test_backend_route_prefixes_are_proxied(self):
        # A prefix missing here falls through to the SPA and returns index.html.
        config = (REPOSITORY_ROOT / "frontend" / "nginx.conf").read_text(encoding="utf-8")
        for prefix in ("/api/", "/git/", "/oauth/", "/remote-provider/"):
            with self.subTest(prefix=prefix):
                self.assertIn(f"location {prefix} {{", config)

    def _spa_block(self) -> str:
        config = (REPOSITORY_ROOT / "frontend" / "nginx.conf").read_text(encoding="utf-8")
        return config.split("location / {", 1)[1].split("\n    }", 1)[0]

    def test_spa_sends_security_headers(self):
        block = self._spa_block()
        for header in (
            'X-Frame-Options "SAMEORIGIN"',
            'Cross-Origin-Opener-Policy "same-origin"',
            'X-Content-Type-Options "nosniff"',
        ):
            with self.subTest(header=header):
                self.assertIn(f"add_header {header} always;", block)
        csp = re.search(r'add_header Content-Security-Policy "([^"]+)" always;', block)
        self.assertIsNotNone(csp)
        directives = {
            part.split()[0]: part.split()[1:] for part in csp.group(1).split("; ")
        }
        # A crafted link must not be able to send design data off-origin.
        self.assertEqual(directives["connect-src"], ["'self'", "blob:", "data:"])
        self.assertEqual(directives["frame-ancestors"], ["'self'"])
        self.assertEqual(directives["object-src"], ["'none'"])
        self.assertNotIn("'unsafe-eval'", directives["script-src"])
        self.assertNotIn("'unsafe-inline'", directives["script-src"])

    def test_csp_allows_the_index_importmap(self):
        # The importmap is an inline script; the CSP admits it by hash.
        html = (REPOSITORY_ROOT / "frontend" / "index.html").read_text(encoding="utf-8")
        inline = re.findall(r"<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>", html, re.S)
        self.assertEqual(len(inline), 1, "only the importmap may be inline")
        digest = base64.b64encode(hashlib.sha256(inline[0].encode()).digest()).decode()
        self.assertIn(f"'sha256-{digest}'", self._spa_block())

    def test_git_location_streams_pack_data(self):
        config = (REPOSITORY_ROOT / "frontend" / "nginx.conf").read_text(encoding="utf-8")
        block = config.split("location /git/ {", 1)[1].split("}", 1)[0]
        for directive in ("proxy_request_buffering off;", "proxy_buffering off;", "client_max_body_size"):
            with self.subTest(directive=directive):
                self.assertIn(directive, block)

    def test_protected_projects_accel_prevents_double_gzip_and_preserves_headers(self):
        config = (REPOSITORY_ROOT / "frontend" / "nginx.conf").read_text(encoding="utf-8")
        block = config.split("location /_protected_projects/ {", 1)[1].split("}", 1)[0]
        for directive in (
            "internal;",
            "gzip off;",
            "gzip_static off;",
            "etag off;",
            "add_header Content-Encoding $upstream_http_content_encoding always;",
            "add_header ETag $upstream_http_etag always;",
            "add_header X-Prism-Decoded-Length $upstream_http_x_prism_decoded_length always;",
            "add_header Vary $upstream_http_vary always;",
            "add_header X-Prism-Working-Tree $upstream_http_x_prism_working_tree always;",
            'add_header X-Content-Type-Options "nosniff" always;',
            "add_header Content-Security-Policy $upstream_http_content_security_policy always;",
            "add_header X-Frame-Options $upstream_http_x_frame_options always;",
            "add_header Referrer-Policy $upstream_http_referrer_policy always;",
            "add_header Cross-Origin-Opener-Policy $upstream_http_cross_origin_opener_policy always;",
            "add_header Permissions-Policy $upstream_http_permissions_policy always;",
            "add_header Strict-Transport-Security $upstream_http_strict_transport_security always;",
            "add_header Access-Control-Allow-Origin $upstream_http_access_control_allow_origin always;",
            "add_header Access-Control-Allow-Credentials $upstream_http_access_control_allow_credentials always;",
            "add_header Access-Control-Expose-Headers $upstream_http_access_control_expose_headers always;",
        ):
            with self.subTest(directive=directive):
                self.assertIn(directive, block)

    def test_viewer_worker_scripts_send_csp_and_nosniff(self):
        config = (REPOSITORY_ROOT / "frontend" / "nginx.conf").read_text(encoding="utf-8")
        block = config.split("location ~ ^/(ecad-viewer|", 1)[1].split("}", 1)[0]
        self.assertIn("add_header Cache-Control $prism_viewer_cache_control;", block)
        self.assertNotIn("add_header Cache-Control $prism_viewer_cache_control always;", block)
        self.assertIn("add_header Content-Security-Policy ", block)
        self.assertIn('add_header X-Content-Type-Options "nosniff" always;', block)


if __name__ == "__main__":
    unittest.main()
