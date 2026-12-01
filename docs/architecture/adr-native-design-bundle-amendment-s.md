# ADR amendment S: schematic netclass styling (semantic index a3)

- **Status:** Accepted (2026-12-01). The maintainer took both questions as recommended: Q1 a separate `pinlessNets`, Q2 rule areas through the saved `netclass_assignments`. §6's text changes are applied in the same pull request.
- **Revises:** the parent ADR §6 row `projections/semantic-index.json` (schema `prism.semantic_index.a2` → `prism.semantic_index.a3`) and P1's parity target for `nets[].netClass`.
- **Parent:** [`adr-native-design-bundle.md`](adr-native-design-bundle.md) §6, §7 (as replaced by [amendment U](adr-native-design-bundle-amendment-u.md) §3.1), §9.6 P1 and C1. It keeps [amendment K2](adr-native-design-bundle-amendment-k2.md)'s identity rules.
- **Decided before this draft** (maintainer, 2026-12-01):
  1. The schematic viewer reaches KiCad parity for item colours, widths and line styles, including the ones a net takes from its netclass.
  2. Prism supplies the netclass data through the semantic index, by bumping it to a3, not through a separate projection.

## 1. Context

ecad-viewer now draws a schematic item the way `SCH_PAINTER` does: its own stroke or text colour, else its net's netclass colour, width and line style from the `.kicad_pro`, else the theme. It has no netlist, so the host tells it which wires, buses, bus entries, labels, flags, junctions and sheet pins are in which netclass, per sheet instance (`setSchematicNetClasses`). The semantic index is the only place Prism knows that, and a2 gets it wrong in four ways. Measured on the parity fixture (§4) against `kicad-cli` 10.0.8:

| | KiCad 10.0.8 netlist | a2 |
|---|---|---|
| `/FLAGGED` (a `netclass_flag` says SLOW) | `SLOW,Default` | `Default` |
| `HV_OUT` (pattern `HV*`; class HV sets no clearance) | `HV,Default` | `HV` |

1. **`netClass` is not KiCad's effective netclass.** `resolve_class` (`prism-kicad-core/src/kicad_netlist/build.rs:238-259`) returns the first assigned class, else the first matching pattern, else `Default`. KiCad (`NET_SETTINGS::GetEffectiveNetClass`) takes every assigned class and every matching pattern, makes an implicit class for a name the project does not define, merges them by priority and names the result after its constituents (`"HV,SLOW"`), appending `Default` when it fills a missing parameter. It ignores `priority`, and `netclass_assignments` written in the older string form (`{"net": "Class"}`) are dropped (`project.rs:678`).
2. **Netclass flags and `Netclass` fields are not read.** KiCad assigns the classes named by the `Netclass` field of every label and flag on a net, and passes a bus's classes to its members (`CONNECTION_GRAPH`, `checkNetclassDrivers`). Prism's connectivity skips `netclass_flag` (`schematic_source.rs:380-393`).
3. **Some items are missing.** Bus entries and flags are in no net. Sheet pins are listed but never placed (`semantic_index/sheets.rs:182-212`), so they land in the unplaced entry, which the frontend drops.
4. **Reused sheets are cross-attributed.** A net's items are source uuids, and `accumulate_bucket` (`semantic_index/nets.rs:287-310`) adds one under every placement of that uuid. On a sheet used twice, a net local to one instance lists its wires under both.

Buses carry no class at all. KiCad gives a bus the classes assigned to its name, else the patterns it matches, else its members' class when every member shares one other than Default.

## 2. Rules

### 2.1 `nets[].netClass` is KiCad's

For a schematic net, `netClass` is the string `kicad-cli sch export netlist` writes as the net's `class`:

- **Label assignments:** the `Netclass` fields (shown text, in the net's sheet instance) of every label and `netclass_flag` on the net, and those of a bus the net is a member of, united with the `.kicad_pro` `netclass_assignments` entry for the net in either form. KiCad saves its computed assignments there on every schematic save, so the saved entry also carries what rule areas assign; Prism does not test rule-area geometry (§5 Q2).
- **Patterns:** every `netclass_patterns` entry that matches, not the first.
- **Resolution:** a name the project does not define is an implicit class (priority just above Default). The classes sort by priority, then name. The result is named after them joined with `,`, with `Default` appended when it supplies a wire width, bus width, clearance, track width, via or microvia size or diff-pair width or gap the others leave unset. No class at all is `Default`.

A board-only net keeps a2's rule.

### 2.2 Every styled item, per sheet instance

`SemanticIndexNetSchematicRef` lists only the items of that sheet instance (fixing context 4), and gains two buckets:

- `busEntryUuids`: the net's wire-to-bus entries.
- `flagUuids`: the net's `netclass_flag`s.

Sheet pins are placed on the instance of the sheet that draws them (the parent of the sheet they belong to) and stay in `junctionUuids`.

### 2.3 Bus classes

`SemanticIndexBusWire` gains `netClass`: the effective class of the bus connection it carries on its sheet instance, by §2.1's rules applied to the bus name, then KiCad's shared-member rule. Empty when the bus is unnamed.

### 2.4 Nets with no pins

KiCad's netlist leaves out a net with no pins, and so does `nets` (unchanged). Their items still take a netclass in KiCad's editor. a3 adds `pinlessNets`: one entry per such schematic net with `name`, `netClass` and `schematicRefs` as in §2.2, so the viewer can style them without changing what `nets` means (§5 Q1).

### 2.5 `design.json`

`kicad_monkey.design.a0` nets gain what the producer needs, additively: per graphical id its sheet instance, and `bus_entries` and `flags`. The fork's readers ignore unknown keys.

## 3. Consumers

- Readers move to a3: `semantic_index_bundle.py`, the design-bundle schemas, `frontend/src/types/prism-selection.ts` and its readers, the parity runner, Simulation Studio's board facts (reads `netClass` only, unchanged in meaning for board nets).
- The frontend builds `setSchematicNetClasses` from `nets`, `pinlessNets` and bus wires, and loads an ecad-viewer bundle that has it.
- `netClass` values change on most designs that use classes (`HV` → `HV,Default`). The inspector and search show the string as is. The work package checks that design comparison does not report a class change between two revisions whose sources did not change it, when one side's bundle predates a3.
- The generator id changes, so every stored bundle is rebuilt by K2's prebuild, as for a2.

## 4. Parity

The oracle for §2.1 is `kicad-cli` 10.0.8's netlist (`class`) on the corpus and on `native/parity/fixtures/schematic-netclass` (new: patterns, flags, priority, a composite, an undefined class, a bus, a reused sheet, a pinless net), whose `kicad-cli sch export svg` is also the viewer's visual reference. Divergence S1: a net whose class comes from a rule area added after the last save of the `.kicad_pro`.

## 5. Questions

- **Q1. Pinless nets:** a separate `pinlessNets` array (recommended: `nets` stays equal to KiCad's netlist), or add them to `nets` with no terminals?
- **Q2. Rule areas:** through the saved `netclass_assignments` only (recommended: rule areas are rare and the saved list is KiCad's own result at save time), or by polygon containment in Prism?

## 6. Text changes applied with this amendment

1. Parent ADR §6: the semantic-index row reads `prism.semantic_index.a3`.
2. Parent ADR header: lists this amendment.
3. `native/contracts/prism/field-maps/semantic-index.md`: §2's fields and divergence S1.
