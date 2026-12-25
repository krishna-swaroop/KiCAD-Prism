"""Load kicad_plugin modules without KiCad."""

import importlib.util
import sys
import types
from pathlib import Path

PLUGIN = Path(__file__).resolve().parents[1] / "kicad_plugin"


def load_plugin_modules(pkg_name, *names):
    """Load ``names`` in order and return them as a tuple.

    kicad_plugin/__init__.py imports pcbnew/wx, neither of which exists off KiCad, so
    the modules go into a bare package called ``pkg_name``. Use a name private to the
    test file: pytest runs every file in one process, and with a shared name
    `from .agent_client import AgentClient` would resolve to whichever copy was loaded
    last, not the one the file monkeypatched.
    """
    pkg = types.ModuleType(pkg_name)
    pkg.__path__ = [str(PLUGIN)]
    sys.modules[pkg_name] = pkg

    for name in names:
        spec = importlib.util.spec_from_file_location(
            f"{pkg_name}.{name}", PLUGIN / f"{name}.py"
        )
        module = importlib.util.module_from_spec(spec)
        module.__package__ = pkg_name
        sys.modules[f"{pkg_name}.{name}"] = module
        spec.loader.exec_module(module)
    return tuple(sys.modules[f"{pkg_name}.{name}"] for name in names)
