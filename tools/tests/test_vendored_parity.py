"""The modules the agent and plugin both need are vendored, byte for byte.

The plugin is installed into KiCad's plugin directory on its own and cannot
import the agent package, so the few modules both sides depend on exist in both
packages: the profile registry (how they find each other), the compatibility
rules (version.py), and the loopback client. A copy that drifted would have the
plugin compute a different config dir than the agent, or the two disagree on
which versions work together. These tests fail the moment any copy diverges.
"""

from __future__ import annotations

import sys
from pathlib import Path

TOOLS = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(TOOLS))

from prism_agent import profiles as agent_profiles  # noqa: E402

# Every module that exists in both packages. Each copy must be identical: edit one,
# copy it over the other.
VENDORED = ("profiles.py", "version.py", "loopback.py")


def test_every_vendored_module_is_byte_identical():
    for name in VENDORED:
        agent = (TOOLS / "prism_agent" / name).read_bytes()
        plugin = (TOOLS / "kicad_plugin" / name).read_bytes()
        assert agent == plugin, f"{name} differs between prism_agent and kicad_plugin"


def test_the_vendored_modules_are_standalone():
    """The plugin copies run inside KiCad's Python, beside nothing of the agent's.
    A project import in one of them would work in the agent and fail in the plugin."""
    import re

    for name in VENDORED:
        text = (TOOLS / "prism_agent" / name).read_text(encoding="utf-8")
        assert not re.search(r"^\s*from \.", text, re.M), name
        assert not re.search(r"^\s*import (prism_agent|kicad_plugin)", text, re.M), name


def test_release_keeps_the_historical_unsuffixed_config():
    # An existing install's discovery file and settings live in the unsuffixed
    # config dir; changing release's suffix would orphan them.
    assert agent_profiles.PROFILES["release"].config_suffix == ""


def test_ports_are_distinct_so_dev_and_release_do_not_fight():
    ports = [p.preferred_port for p in agent_profiles.PROFILES.values()]
    assert len(ports) == len(set(ports))


def test_install_names_are_distinct_so_kicad_shows_both():
    names = [p.install_name for p in agent_profiles.PROFILES.values()]
    assert len(names) == len(set(names))


def test_an_unknown_profile_falls_back_to_the_default():
    resolved = agent_profiles.resolve("does-not-exist")
    assert resolved.name == agent_profiles.DEFAULT_PROFILE
