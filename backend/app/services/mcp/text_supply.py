"""Compact text for the Supply and power-integrity tools.

Part ids (``part_id``), run ids (``run_id``), ``setup_id`` and the power tree
``revision`` are the handles the next call takes. A part is identified by its
manufacturer part number; the viewer link appears once.
"""

from __future__ import annotations

from app.services.mcp import compact
from app.services.mcp.compact import Spec

compact.present_auto("get_project_supply", Spec(first=("tag", "status")))
compact.present_auto("get_component_supply", Spec(first=("part_id", "mpn", "manufacturer"), drop=frozenset({"component_id"})))
compact.present_auto("find_part_alternatives", Spec(first=("part_id", "mpn", "manufacturer")))
compact.present_auto("watch_component", Spec(first=("component_id",)))
compact.present_auto("refresh_component_supply", Spec(first=("part_id", "mpn")))

compact.present_auto("pi_power_tree", Spec(first=("id", "key", "component", "rail", "net")))
compact.present_auto("pi_results", Spec(first=("id", "run_id", "a", "hz")))
compact.present_auto("pi_readiness", Spec(first=("key", "question", "status")))
compact.present_auto("pi_signoff", Spec(first=("row", "question", "state", "key")))
compact.present_auto("pi_findings", Spec(first=("id", "severity", "question"), more_cut="narrow with rail, check, load or severity"))
compact.present_auto("pi_finding", Spec(first=("id", "severity", "text")))
compact.present_auto("pi_run", Spec(first=("run_id", "analysis_id", "question")))
compact.present_auto("pi_set_fact")
compact.present_auto("pi_try_capacitors", Spec(first=("run_id", "status")))
compact.present_auto("pi_what_if", Spec(first=("run_id", "status")))
compact.present_auto("pi_update_power_tree")
