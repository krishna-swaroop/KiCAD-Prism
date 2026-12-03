"""Settings for System Builder (systems of boards, devices and packages).

`Settings` in `app.core.config` inherits this group.
"""
from __future__ import annotations

from pydantic import Field
from pydantic_settings import BaseSettings


class SystemsSettings(BaseSettings):
    PRISM_SYSTEMS_ENABLED: bool = Field(
        default=False,
        description=(
            "System Builder: its pages, its /api/systems routes and its MCP tools. Off by default while it is "
            "being built; off, Prism behaves as if it were not installed and its tables stay empty."
        ),
    )
