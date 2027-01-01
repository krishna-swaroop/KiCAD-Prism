"""The real application mounts every API router and boots every subsystem."""

from __future__ import annotations

import importlib
import os
import pkgutil
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi import APIRouter
from fastapi.routing import APIRoute, APIWebSocketRoute

import app.api
from app.core.config import settings

#: Routers mounted only while their switch is on (off by default). The SDK export turns
#: each on, so test_sdk_drift checks them mounted.
GATED = dict.fromkeys(("catalog_devices", "catalog_harness_parts", "systems", "systems_assembly", "systems_uploads"), "PRISM_SYSTEMS_ENABLED")

APP = Path(__file__).resolve().parents[1] / "app"


def _endpoints(routes) -> set:
    found = set()
    for route in routes:
        if isinstance(route, (APIRoute, APIWebSocketRoute)):
            found.add(route.endpoint)
        elif (included := getattr(route, "original_router", None)) is not None:
            # FastAPI 0.141 keeps an included router as one lazy entry.
            found |= _endpoints(included.routes)
    return found


class AppWiringTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        with patch.dict(os.environ, {"AUTH_ENABLED": "false"}), patch.object(
            settings, "AUTH_ENABLED_OVERRIDE", False
        ):
            from app.main import app
        cls.mounted = _endpoints(app.routes)

    def test_every_api_router_is_mounted(self) -> None:
        unmounted = []
        for info in pkgutil.iter_modules(app.api.__path__):
            if info.name in GATED and not getattr(settings, GATED[info.name]):
                continue
            module = importlib.import_module(f"app.api.{info.name}")
            for name, value in vars(module).items():
                if isinstance(value, APIRouter):
                    for endpoint in _endpoints(value.routes) - self.mounted:
                        unmounted.append(f"app.api.{info.name}.{name}: {endpoint.__name__}")
        self.assertEqual(unmounted, [])


if __name__ == "__main__":
    unittest.main()
