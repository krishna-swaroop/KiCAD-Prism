# Field map: `projections/design-block-groups.json` (`prism.design_block_groups.a0`)

Root model `DesignBlockGroupsA0` in `tsp/prism/design-block-groups-a0.tsp`. Example `examples/DesignBlockGroupsA0.example.json`.
Written by: `native/src/rs/prism-projections/src/design_block_groups.rs`. Stage: parse.

KiCad 10 places a design block as a group by default ("Place as group" in the Design Blocks panel) and writes the block's library identifier on the group, in the schematic sheet and in the board:

```text
(group "synth"
	(uuid "df76331b-26ae-407e-8c27-faad259b9316")
	(lib_id "Prism_proto:synth")
	(members "55555555-5555-4555-8555-555555555555" "77777777-7777-4777-8777-777777777777")
)
```

KiCad: `EDA_GROUP::m_designBlockLibId` (`common/eda_group.h`), written by `SCH_IO_KICAD_SEXPR::saveGroup` and `PCB_IO_KICAD_SEXPR::format(PCB_GROUP*)`, set when a block is placed (`eeschema/tools/sch_drawing_tools.cpp`, `pcbnew/pcb_design_block_utils.cpp`). Verified on KiCad 10.0.8. A group the user makes by hand has no `lib_id`.

Library Manager's design blocks (issue #1374) read the member to list the projects that placed a block. Today nothing else reads groups' `lib_id`; `board-objects` lists board groups without it.

## Fields

| Field (JSON pointer) | Type | Order / nullability | Source | Consumers | Parity note |
|---|---|---|---|---|---|
| `/schema` | const `"prism.design_block_groups.a0"` | required | — | `backend/app/services/design_bundle/` reader | — |
| `/groups` | `DesignBlockGroup[]` | required, may be empty; sorted by `document`, `documentPath`, `uuid` (code point) | every top-level `(group …)` form with a non-empty `lib_id` and a canonical uuid, in the board (`config.board`) and in each schematic file of the source bundle (each file once) | the catalog's project usage scan | new; no golden |
| `/groups/*/document` | `board` \| `schematic` | required | the file kind | as above | — |
| `/groups/*/documentPath` | `RepoPath` | required | the file's repository path | as above | — |
| `/groups/*/uuid` | `KiCadUuid` | required | `(uuid …)`, or `(id …)` in boards from KiCad 6 to 8; a group without a canonical one is left out | as above | — |
| `/groups/*/name` | string | required, may be empty | the string after `group` | display only | — |
| `/groups/*/libId` | `LibId` | required, non-empty | `(lib_id …)` as written | maps the group to a library block | — |
| `/groups/*/memberUuids` | `KiCadUuid[]` | required, may be empty; file order | `(members …)`; a value that is not a canonical uuid is left out | — | — |

No field is nullable or optional. The producer writes no warnings.

## Rules

- **R1, scope.** Only top-level `group` forms (depth 1). A group inside another form is not one KiCad writes for a design block.
- **R2, files.** The board is read when `config.board` is set; schematic files are the source bundle's `schematic` sources, so a sheet file used by several sheet instances is read once. Without a board and a root schematic the member is the empty form.
- **R3, no revision.** The block's `.json` fields are not copied into the project, so the member cannot say which block revision was placed.
