# Harness designer: plan to make it workshop-ready

Source: the feedback in issue #1520 and a comparison with RapidHarness's public
documentation (read 2026-12-31). The work stacks on `feature/system-builder-v5`
(PR #1460), one pull request per item below.

## Decisions

1. **Order.** Packages 1 and 2 first: a wrong length or a part that does not fit costs
   a scrapped harness.
2. **Part data lives in the Component Database.** Strip length, insertion depth and
   ratings are entered once per part. A harness can override a value and always shows the
   part's own beside it.
3. **Harnesses stay inside System Builder.** Prism does not become a standalone harness
   tool. A harness with no board at one end uses a device with typed connectors.
4. **The cut length is always shown as a sum.** A manufacturer can check every term.
5. **No drawing editor.** Notes and pictures go on pages with a fixed layout.

## Package 1: fix and check what is there

| Id | What changes | Done when |
| --- | --- | --- |
| H1.1 | 3D view: leaving a board's 3D view frees its GPU device. **not routed** and **not placed** open a list of what is missing and why, and each row goes to where it is put right. The right-click menu works in the system view. | Opening and closing board views repeatedly leaves no device behind. |
| H1.2 | A schematic and PCB net mismatch is one short line; the pins open in a table. | 30 wrong pins read as "30 pins have different nets in schematic and PCB". |
| H1.3 | Copy a harness onto other connectors, with its wires, parts and layout. | The copy is a harness of its own; changing one leaves the other alone. |
| H1.4 | Fit checks for terminals, splices and coverings, from data the catalog already has. | A sleeve that is too small, or a ring terminal for another gauge, is a finding. |

## Package 2: manufacturing data

Mockups of the length breakdown and of terminations come before their UI.

| Id | What changes |
| --- | --- |
| H2.1 | **Wire sizes in mm².** A wire is sized in AWG or mm², never both. Checks compare conductor areas, so a 0.5 mm² wire is checked against a contact rated 20–24 AWG. |
| H2.2 | **Catalog fields:** strip length and insertion depth (contacts, terminals, splices), entry length (backshells), wall thickness (coverings), and for wire and cable the jacket material, rated voltage, temperature range, mass per metre, least bend radius and UL/CE marking. New roles: backshell, terminal, splice. |
| H2.3 | **Lengths.** Cut length = bundles + insertion depth and entry length at each end + extra at each end. Every term can be overridden per end or cavity. **Extra per end** stays as the harness's default extra. Strip length is printed and never added, since it lies within the insertion depth. |
| H2.4 | **Terminations on a board or device:** ring, spade, ferrule or soldered wire on a connector's pin, in place of a housing with contacts. Each has its own strip length and parts, and no "no housing" finding. |
| H2.5 | **Ratings and bends.** Warn when a net's voltage is above the wire's rating, and when a path shaped in CAD bends tighter than the bundle allows. Coverings add to a bundle's diameter once their wall thickness is known. |

## Package 3: reusable parts

| Id | What changes |
| --- | --- |
| H3.1 | Part sets on a connector's catalog part: housing, contacts, seals, backshell, with one as the default. |
| H3.2 | Connectors with wires attached, and ready-made cables bought as one part, each checked against a pinout in the catalog. |
| H3.3 | Any catalog part on a harness, such as a ferrite or a fuse holder. |
| H3.4 | Harness part number and revision text, and custom names beside the fixed `H1` and `W1`. The fixed ids stay, since links, findings and history use them. |

## Harness parts in the Library Manager

Built before package 4. The Library Manager has three views of one catalog: Components, Devices and
Harness parts.

- A part is a harness part when its harness role is set. One that also has a symbol or
  footprint is under Components too.
- **Pre-wired connector**, **Ready-made cable** and **Other** are roles. A pinout is part of a revision, as a
  device's connectors are, and saving one gives the revision the role it stands for.
- Each page shows the fields of its type. **Part sets** stay on connectors under Components.
- Harness parts are released without a symbol, footprint or datasheet.

## Package 4: documents and shop output

Before it, approving a catalog part was closed to anyone who changed the part since its last release.

| Id | What changes |
| --- | --- |
| H4.1 | Notes and pictures on the harness drawing. |
| H4.2 | One download with every file of a harness, named the same way each time. |
| H4.3 | Wire list import from a spreadsheet or paste, with a preview; the exported CSV reads back unchanged. |
| H4.4 | Files for cable testers and cut-and-strip machines. |

## Package 5: changes to the system model

Each needs its own design before any code.

- **Variants** of a harness or system that differ in a few wires or lengths.
- **Mates with more than two connectors:** stacking pass-through connectors (PC/104),
  and one connector that takes several parts (backplanes).

## Where each point of #1520 goes

| Feedback | Item |
| --- | --- |
| "No WebGPU adapter", 3D toolbar, 3D right-click menu | H1.1 |
| Net mismatch messages too long | H1.2 |
| Copy a harness | H1.3 |
| Gauge and diameter checks | H1.4, H2.5 |
| Sizes in mm and outer diameter | H2.1 (the outer diameter is there as **Diameter**) |
| Strip length, length inside connectors and backshells | H2.2, H2.3 |
| Soldered wires; ring, spade and ferrule terminals | H2.4 |
| Jacket, voltage, temperature, weight, bend radius, UL/CE | H2.2 |
| Linked library parts for reuse | H3.1 |
| Connectors with wires, ready-made cables | H3.2 |
| Other parts inside a harness | H3.3 |
| Harness part numbers and custom ids | H3.4 |
| Notes and pictures | H4.1 |
| Alternative configurations, stacking and backplane mates | Package 5 |
