"""The sign-in limit counts attempts per real client, whatever the caller sends."""

from __future__ import annotations

import unittest
from unittest.mock import patch

from starlette.requests import Request

from app.core.config import Settings
from app.services import rate_limit_service


def fingerprint(forwarded: str | None, **config: object) -> str:
    headers = [(b"x-forwarded-for", forwarded.encode())] if forwarded is not None else []
    request = Request({"type": "http", "headers": headers, "client": ("127.0.0.9", 1)})
    with patch.object(rate_limit_service, "settings", Settings(_env_file=None, **config)):
        return rate_limit_service.client_fingerprint(request)


HTTP = {"PUBLIC_BASE_URL": "http://prism.local:8080", "SESSION_COOKIE_SECURE": None, "TRUSTED_PROXY_COUNT": None}
HTTPS = {**HTTP, "PUBLIC_BASE_URL": "https://prism.example.com"}


class ClientFingerprintTests(unittest.TestCase):
    def test_a_forged_address_does_not_change_the_client(self) -> None:
        self.assertEqual(fingerprint("203.0.113.5", **HTTP), "203.0.113.5")
        self.assertEqual(fingerprint("1.2.3.4, 203.0.113.5", **HTTP), "203.0.113.5")
        self.assertEqual(fingerprint("1.2.3.4, 203.0.113.5, 172.18.0.7", **HTTPS), "203.0.113.5")

    def test_users_behind_an_https_proxy_keep_separate_limits(self) -> None:
        self.assertEqual(fingerprint("203.0.113.5, 172.18.0.7", **HTTPS), "203.0.113.5")
        self.assertEqual(fingerprint("203.0.113.6, 172.18.0.7", **HTTPS), "203.0.113.6")

    def test_a_longer_proxy_chain_is_configurable(self) -> None:
        chain = "1.2.3.4, 203.0.113.5, 10.0.0.2, 172.18.0.7"
        self.assertEqual(fingerprint(chain, **{**HTTPS, "TRUSTED_PROXY_COUNT": 3}), "203.0.113.5")

    def test_without_the_header_the_peer_is_the_client(self) -> None:
        self.assertEqual(fingerprint(None, **HTTP), "127.0.0.9")


if __name__ == "__main__":
    unittest.main()
