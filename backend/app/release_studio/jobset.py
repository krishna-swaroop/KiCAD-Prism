"""Release Studio jobset constants: workflow output ids and hermetic step types."""

from __future__ import annotations

from types import MappingProxyType
from typing import Mapping


# Stable Prism Workflow output ids from fixtures/release-studio/Outputs.kicad_jobset.  Keep this
# public mapping immutable: project_service intentionally aliases this object.
WORKFLOW_OUTPUT_IDS: Mapping[str, str] = MappingProxyType(
    {
        "design": "28dab1d3-7bf2-4d8a-9723-bcdd14e1d814",
        "manufacturing": "9e5c254b-cb26-4a49-beea-fa7af8a62903",
        "render": "81c80ad4-e8b9-4c9a-8bed-df7864fdefc6",
    }
)


# KiCad 10.0.4's common/jobs REGISTER_JOB and REGISTER_DEPRECATED_JOB entries
# (tag f7414d419cae5df2d00e7eaacb16fc0e803799bc).  These types do not invoke an
# arbitrary external process themselves.  R2b still has to prove that their
# file and library inputs are inside the release closure or pinned toolchain.
HERMETIC_STEP_TYPES: frozenset[str] = frozenset(
    {
        "pcb_drc",
        "pcb_export_3d",
        "pcb_export_drill",
        "pcb_export_dxf",
        "pcb_export_gencad",
        "pcb_export_gerbers",
        "pcb_export_hpgl",
        "pcb_export_ipc2581",
        "pcb_export_ipcd356",
        "pcb_export_odb",
        "pcb_export_pdf",
        "pcb_export_pos",
        "pcb_export_ps",
        "pcb_export_stats",
        "pcb_export_svg",
        "pcb_render",
        "sch_erc",
        "sch_export_bom",
        "sch_export_netlist",
        "sch_export_plot_dxf",
        "sch_export_plot_hpgl",
        "sch_export_plot_pdf",
        "sch_export_plot_ps",
        "sch_export_plot_svg",
    }
)
