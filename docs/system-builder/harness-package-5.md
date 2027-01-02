# Package 5: variants, and connectors that mate more than once

Status: **variants are parked** (2027-01-02) until the harness workflow has settled. Connectors that mate
more than once: stacking is built, several parts in one connector is proposed.

It answers the last two points of issue #1520 and follows
[the harness plan](harness-plan.md).

## Variants (parked)

Kept as a starting point for when this is taken up again. Nothing here is agreed.

A variant is one way to build the system: another cable length, a sensor left out. Today that
takes a copy of the system, and the copies drift apart.

### Decisions

1. **One list of variants, on the system.** A harness has no list of its own. Where several
   variants build a harness the same way, they share its part number, drawing and files.
2. **One design with differences.** The document stays as it is now and is the first variant,
   **Standard**. Every other variant stores only what differs from it. A change to the design reaches
   every variant that does not differ there.
3. **You always look at one variant.** There is no view of all at once: two cards for one slot, or two
   wires for one pin, would read as errors there. **Compare variants** shows the differences side by side.
4. **Edits change every variant unless you say otherwise.** In a variant other than Standard, a
   switch offers **All variants** or that one only. It starts at **All variants** each time.
5. **No option codes or rules.** A variant is a name and its differences. Up to 20 per system.

### What can differ

| Differs | How |
| --- | --- |
| Boards, devices, mates, links, harnesses | fitted or left out |
| Wires, cables, harness connectors, splices | fitted or left out |
| Wire: size, part, colour, typed length | own value |
| Bundle: length, coverings | own value |
| Harness connector: housing, contacts, seals, other parts | own value |
| Harness: part number, revision text | own value |

What needs a left-out item goes with it: without the sensor, its link, its harness connector, the
wires to it and the bundle that led only there are left out too.

The rest is the same in every variant: names, designators, pin mappings, sheet and harness layout, 3D
positions, notes and pictures. An edit to one of these with the switch on one variant is refused, and the message says
why. `W12` is the same wire in every variant, so a variant's numbers can have gaps. A note about a
left-out item is not printed.

### How it is stored and derived

```json
"variants": [
  { "id": "v1", "name": "Long cable",
    "without": [],
    "set": { "h1/b3": { "lengthMm": 900 }, "h1": { "partNumber": "CBL-100-02" } } },
  { "id": "v2", "name": "No sensor", "without": ["sen"], "set": {} }
]
```

- An item that is only in one variant is in the document, and in `without` of each of the others. Standard
  needs such a list too, so it gets an entry in `variants` once it lacks something.
- One new engine step, `for_variant(document, id)`, leaves items out and puts values in. The result is an
  ordinary document, so nets, lengths, checks, parts and drawings need no change.
- A document without variants is stored byte for byte as it is now.
- An op takes an optional `variant`. Without it, it changes the design as now.
- Deleting an item from the design also removes it from every variant. Undo puts both back.

### Checks, revisions and files

- Every variant is checked. A problem is listed once, with the variants it is in; no variants are named
  when it is in all of them. Accepting it covers the variants named then. If it later turns up in
  another one, it is open again.
- A revision holds all variants, and an error in any of them stops the export.
- A system placed in another as a package names the variant it uses. If that variant is gone in a newer
  revision, **Updates** asks for another one.
- Each download is for one variant and has its name in the file name. Two more cover all of them: a ZIP
  with a folder for each different build, and a parts list with a quantity column per variant.
- Two variants that build a harness differently under one part number are a warning.

### Left for later

- KiCad's own design variants on a placed board. It is a separate question whether **No sensor** should
  pick a board's variant too.
- 3D positions per variant.

## Connectors that mate more than once

Most connectors take one mate, and a second one is refused on the sheet. Two kinds take more.

A backplane whose slots are separate connectors already works, because each slot has one mate. So
does a board with separate connectors on its top and bottom.

### Stacking connectors (PC/104)

Built in H5.1. One connector takes a board above and one below, and its pins go straight through.

**Which connectors are stack-through.** A footprint does not tell one from an ordinary header, so Prism
never guesses. It is, in order of preference:

1. the catalog part's **Connector mount**, `stack-through`, so every board that uses the part has it;
2. the KiCad symbol's `Prism.Connector` field, `stack-through`;
3. the **Stack-through** switch on the connector, for this system only.

Any other connector still takes one mate.

- A mate has `faces`: the side, `top` or `bottom`, it takes at each end. A connector can have one mate on each.
- A new mate takes the free side, and keeps it if another mate is removed. **Top** and **Bottom** in the mate's
  side panel turn it over, where the other side is free.
- Known gap: sides are stored when a mate is added or a connector is marked. A stack drawn before its catalog
  part was marked, or before an ordinary connector on it had its pins joined, keeps none until the next
  such edit. Removing a mate before that can turn the rest over.
- Pins join by number when both connectors are stack-through and the catalog says nothing else. Nets
  go through without new code, because it is one connector with one set of pins.
- The sides say which board is above in 3D. **Board gap** sets the space between the two boards, else 10 mm as before.
- A wired link on a stacked connector is fine while one side is free.
- A package that uses one side of a connector and exports it offers only the other.
- Prism does not suggest the mates of a stack: nothing says in which order the boards go.

### Several parts in one connector

One long connector takes two or more parts, each on some of its pins.

- A mate can end on a sub-port, as a link can. The sub-port is the group of pins that part takes.
- Two mates on one connector are fine if they share no pin. If they do, the error names the pins.
- Each group has its own row on the sheet.
- The pin count check compares the group with the part.
- Two parts on the **same** pins stay an error. Showing them as alternatives needs variants.

## Order of work

| Id | What | Needs |
| --- | --- | --- |
| H5.1 (built) | Stack-through connectors: their mark, sides and board gap | – |
| H5.2 | Mates on sub-ports | – |
| H5.3 (parked) | Variants in the engine: the stored form, `for_variant`, ops, checks per variant | – |
| H5.4 (parked) | Variants on screen: picker, edit switch, differences, **Compare variants** | H5.3 |
| H5.5 (parked) | Files per variant, revisions, packages, command line and MCP | H5.3 |

H5.1 and H5.2 do not depend on variants.

## Risks of variants

- **Editing the wrong scope.** The switch is always visible in a variant, starts at **All variants**,
  and everything that differs is marked with its Standard value and **Reset**.
- **Speed.** Checking 20 variants derives the system 20 times. Measure it on the largest test system in
  H5.3, before any UI. If it is too slow, derive the open variant at once and check the others in the background.
- **Missed copies.** Every place that reads a document must ask for a variant. H5.3 gives the engine no
  way to derive one without naming it.
