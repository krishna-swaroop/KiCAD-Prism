# Contracts

This folder stores stable, machine-readable contract files used by public
release signoff.

Current contracts:

- `kicad_plotter_ir_a0.schema.json`: JSON Schema for the
  `kicad.plotter_ir.a0` rendering IR emitted by schematic, symbol, footprint,
  and PCB converters.
- `pcb_svg_enrichment_a0.schema.json`: document-level metadata embedded in
  enriched PCB SVG output.
- `schematic_svg_enrichment_a0.schema.json`: document-level metadata embedded
  in enriched schematic SVG output.
- `svg.md`: human-readable SVG enrichment and linkage contract.

New stable JSON outputs, configuration files, corpus manifest formats, or
downstream cruncher-facing data contracts should be added here with matching
conformance tests before release.
