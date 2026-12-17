# ADR amendment DB: design-block groups projection

- **Status:** Proposed (2026-12-17), for maintainer review with issue #1374.
- **Adds:** the parent ADR §6 row `projections/design-block-groups.json`, schema `prism.design_block_groups.a0`.
- **Parent:** [`adr-native-design-bundle.md`](adr-native-design-bundle.md) §6. It keeps [amendment K2](adr-native-design-bundle-amendment-k2.md)'s identity rules.

## 1. Context

Library Manager manages KiCad design blocks (issue #1374). Its "where used" lists the projects that placed a block. KiCad 10 places a block as a group by default and writes the block's library identifier on the group, in the schematic sheet and in the board: `(group "<name>" (uuid …) (lib_id "<nickname>:<block>") (members …))`. Verified on KiCad 10.0.8.

No member has this today. `board-objects` lists board groups without `lib_id`, and no projection reads schematic groups. The catalog's usage scan reads the bundle and never scans KiCad files in Python (`project_catalog_usage_service.py`, R1), so the fact needs a projection.

## 2. Decision

A new projection, written at stage parse like the others: `projections/design-block-groups.json` (`prism.design_block_groups.a0`, `native/src/tsp/prism/design-block-groups-a0.tsp`, field map `native/contracts/prism/field-maps/design-block-groups.md`).

- One entry per top-level `group` form with a non-empty `lib_id`, in the board and in each schematic file of the source bundle: `document`, `documentPath`, `uuid`, `name`, `libId`, `memberUuids`.
- The empty form when no group carries a `lib_id` or the project has neither schematic nor board.
- No parity golden: there is no earlier implementation to compare with.

A separate member, not a field in `occurrences` or `board-objects`: their readers stay on a0, and the scan reads one small document.

## 3. Consequences

- The generator's `member_schemas` gains one entry, so the generator id changes and every stored bundle is rebuilt on next read. `prism-kicad` moves to 0.17.0; the generator pin table and the cli-spec §5.1.5 vectors are regenerated.
- The member does not say which block revision was placed: KiCad does not copy the block's metadata into the project.
