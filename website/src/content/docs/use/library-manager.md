---
title: Manage components in Library Manager
description: Create, import, review and release reusable KiCad components so designers can place them in KiCad.
sidebar:
  order: 8
---

Library Manager is your team's shared component library. You create or import
a component, attach its symbol, footprint and models, send it through QA
review, and release it. Released components can then be placed in desktop
KiCad through the [Remote Symbol Provider](/KiCAD-Prism/use/remote-symbols/).

Open it from **Library Manager** in the left sidebar.

![Library Manager Catalog: a filtered component list with CAD, workflow and validation status, and a quick view of one part's metadata, symbol and footprint](../../../assets/screenshots/library-manager.jpg)

<video autoplay loop muted playsinline poster="/KiCAD-Prism/media/component-database-poster.jpg">
  <source src="/KiCAD-Prism/media/component-database.webm" type="video/webm" />
  <source src="/KiCAD-Prism/media/component-database.mp4" type="video/mp4" />
</video>

## Who can do what

| Role | In Library Manager |
| --- | --- |
| Viewer | Browse the catalog, component details, previews, the metadata grid and the release queue. No changes. |
| Designer | Create, import and edit components, send them to QA review, and release them after QA approves. |
| QA | Approve components in QA review, or send them back with a note. |
| Admin | Everything above, plus overriding the two-person rule with a written justification. |

The **Import Center** and validation runs are not available to viewers.

## The sections

The tabs along the top are:

- **Components**: search and filter components, and open one.
- **Devices**: bought-out units such as power supplies and motors. Shown while the
  System Builder is on.
- **Harness parts**: housings, contacts, wire, cables and everything else a harness is
  made of. Shown while the System Builder is on.
- **Bulk Edit**: edit metadata for many components in a spreadsheet.
- **Import Center**: bring components in from KiCad libraries or projects.
- **Release Queue**: components waiting for QA or ready to release.

Supply's review queue and its distributor and inventory sources are in
[Supply](/KiCAD-Prism/use/supply/), under **Review** and **Sources**.

## How a component moves to release

Each component has a revision that moves through these stages:

| Stage | Meaning |
| --- | --- |
| Open | A new draft. |
| In progress | Being authored. |
| QA review | Waiting for a QA reviewer. |
| Approved | QA approved this exact revision. |
| Released | Available to place in KiCad. |
| Archived | Withdrawn. |

A QA reviewer who sends a component back moves it to **In progress** and must
leave a note saying what to change. A released revision never changes: to
change a released component, move it back to **Open**, which starts a new draft
revision. The released revision stays available until the new one is
released. Archiving the draft withdraws the released revision too, so the part
leaves KiCad.

## Create a component

1. In **Components**, select **New**.
2. Fill in **Value**, **Manufacturer**, **Manufacturer part number**,
   **Description**, **Datasheet URL** and **Change summary**. **Category** and
   **Package** are optional.
3. Select **Create revision**.
4. Open the component and go to **Assets**. Attach a symbol and a footprint,
   and optionally 3D models and SPICE models.
5. Under **Representations**, check that the symbol is paired with the right
   footprint. Add another pairing if the part comes in more than one variant.

### Create a component from another one

Parts in a series, such as 0603 resistors, use the same symbol, footprint and
3D model. To add a value to a series:

1. Open a released component of the series and select **Create from**.
2. The form shows the released revision's fields. **Manufacturer part number**
   and **Datasheet URL** are empty: enter the values of the new part, and change
   **Value** and **Description**. The source's custom fields are below the form:
   change or clear any that belong to one part only.
3. Select **Create revision**.

The new component links the same files as the released revision: symbol,
footprint, 3D models, SPICE models and representations. Prism does not copy the
files, and later changes to the source component do not change the new one. The
new component also keeps the source's vendor, thermal, temperature and power
fields, and the custom fields as the form leaves them, but not its vendor part
number or SAP code. A 3D model keeps the source's alignment. It starts in
**Open**, and it goes through review and release like any other component.

**Create from** is available only when the component has a released revision.

## Add a bought-out device

A device is a unit you buy whole, such as a power supply or a motor. It has no
symbol or footprint. Its maker's interface control document (ICD) says which
connectors it has, and a [system](/KiCAD-Prism/use/system-builder/) uses that to wire it.

1. Open **Devices** and select **New**. Enter the manufacturer, part number and a
   description, then select **Create**.
2. Select **Attach model** and choose the device's STEP file.
3. Select **Connector**, then click the model where a connector sits. Prism marks the
   spot and the way it faces. You can also select **+** and type the position from the
   ICD. Positions are in millimetres in the STEP file's own axes.
4. Select **Pins** and paste the pin table from a spreadsheet, or choose a CSV file. A
   table with a connector column fills in every connector at once. Under **Joined to**,
   pick the pins the device connects inside, so a trace goes on through it. Mark a pin the
   maker says to leave open with **Do not connect**; pins named `DNC` or `Do not connect`
   are marked when you paste them. Prism then warns if a link or wire uses one.
5. Under **On the harness**, enter the mating part, the contacts it takes and its
   backshell. The numbers do not have to be in the catalog.
6. Select **Save**. All the changes since the last save become one new revision.

A device goes through the same review and release as a component. It cannot be
approved without connectors, or with a connector that has no pins. Anything else that
is missing is listed under **Problems** and does not block it.

Once released, a device can be added to a system. Its harness is then offered
the mating part, contacts and backshell from the device. Prism does not read an ICD
that is a PDF, and it keeps a link to the ICD, not the file.

## Add a harness part

A harness part is a housing, contact, seal, backshell, wire, cable or covering, a part
bought with its wires, or anything else on a harness, such as a fuse holder or a ferrite. It needs no
symbol or footprint, and [harnesses](/KiCAD-Prism/use/harnesses/) take its sizes and lengths
from the catalog.

1. Open **Harness parts** and select **New**.
2. Choose the **Type**, and enter the manufacturer, part number and a description. The
   fields below follow the type. Enter a wire size as a range, such as `28–22 AWG` or
   `0.08–0.33 mm²`, or both with a comma between.
3. Select **Create**.

The list marks what System Builder needs and the part does not say, such as **No wire size**. Filter
it by type, contact family, or a wire size the part takes or has.

A contact's page shows the housings it goes in, and a housing's page the contacts and seals it
takes. They are the parts with the same **Contact family**.

For a **Pre-wired connector** or a **Ready-made cable**, also enter its
[pinout](/KiCAD-Prism/use/harnesses/#parts-bought-with-wires).

A harness part goes through the same review and release as a component. It is not offered in
KiCad unless it has a symbol and a footprint. One that has either is listed under **Components** too.

## Import components

Open **Import Center**. It offers three sources:

- **Scan** reads the components used in the selected **Project**. **All
  projects** scans every project.
- **Local folder** uploads KiCad libraries from a folder on your computer.
- **Server folder** reads KiCad libraries from a folder on the Prism server.
  Pick a **Server root** and, optionally, a **Subfolder**. This only appears
  when your administrator has set up server roots
  ([Configuration](/KiCAD-Prism/admin/configuration/)).

Each scan creates an import session in the **Sessions** list. Then:

1. Select the session and review its candidates and **Findings**.
2. For a library import, use **Review discovered components** to choose which
   components to capture. Only the selected components' files are captured.
3. For each candidate, select **Accept** to open the review form, fix any
   missing metadata or footprint mapping, and accept it as a draft revision.
   Select **Reject** to drop it.

A candidate can be accepted only when:

- it has a value, manufacturer, manufacturer part number, description, and a
  datasheet link starting with `http://` or `https://`;
- it has one symbol and one footprint, either imported or linked to an
  existing library asset;
- no other blocking finding remains.

A manufacturer part number that belongs to a retired component cannot be
imported again. Discovery marks those parts **Retired**.

Symbols and footprints from a project are not approved library assets just
because a project uses them. Review each one before you accept it.

Each candidate says what accepting does. **New part** creates a component.
**Adds 3D model** (or another asset type) names the library component with the same
manufacturer part number: accepting adds only the asset types that component
lacks, on a new draft revision, and keeps its metadata and its existing symbol
and footprint. The released revision is served unchanged until the draft is
released. **In library** means the component already has every asset type the
candidate offers, so accepting adds nothing.

## Check a part from a project

Select a component in a project's schematic or board viewer. In the
inspector, **Library & sourcing → Library** shows whether the part is in the
component library. Three icons, the same as the **Schematic**, **PCB** and
**3D** viewer tabs, show whether the released revision has a symbol, a
footprint and a 3D model: green when it does, red when it does not. The row
also shows the released version and any newer draft. Prism matches
the part by its library stamp, its library symbol name, then its manufacturer
and manufacturer part number. It reports which files exist, never whether they
match the project's files.

Designers and administrators can then propose the part:

- **Propose part** when the library does not have it;
- **Propose missing** when the library part lacks a symbol, footprint or 3D
  model.

Either one opens an import session in **Import Center**. Nothing changes in
the library until the candidate is accepted, and the new revision goes through
review and release like any other change.

A project import keeps the fields that describe the part and leaves out the
ones that describe one placement: the reference designator, the sheet and
sheet file, UUIDs, the DNP, BOM and board flags, and the library the schematic
copied the symbol from. The same part placed on several sheets is one
candidate.

A symbol that keeps its part number as **MPN** or **Part Number**, its maker as
**MFR**, or its datasheet as **Datasheet URL** has the value moved into the
standard **Manufacturer Part Number**, **Manufacturer** or **Datasheet** field.
The other field is dropped when it only repeated the value, and kept when it
says something else.

When you no longer need a finished session, delete it from its row. Its open
candidates and staged files go; components you already accepted stay.

## Edit components

- **One component**: open it and select **Edit metadata**. Only required
  fields are checked, so old values you did not touch never block a save.
- **Many components**: in **Bulk Edit**, change cells, then select **Review**,
  enter a **Required change summary**, and apply. Each edited component gets a
  new metadata revision in QA review. Bulk Edit also checks that numbers, URLs,
  yes/no values and list options are valid. You can import and export the grid
  as CSV.

<video autoplay loop muted playsinline poster="/KiCAD-Prism/media/library-bulk-edit-poster.jpg">
  <source src="/KiCAD-Prism/media/library-bulk-edit.webm" type="video/webm" />
  <source src="/KiCAD-Prism/media/library-bulk-edit.mp4" type="video/mp4" />
</video>

Provisional parts (no manufacturer part number yet) can be drafted, but cannot
be approved, released or placed until you add a real part number.

If someone else changed the component while you were editing, Prism reports a
conflict instead of overwriting their work. Reload the component and try again.

## Inspect symbols and footprints

The catalog's quick view and the component's **Assets** tab render the
symbol and footprint directly. Choose a representation to see its symbol and footprint
together. Select a pin in the symbol or a pad in the footprint to highlight
the matching item in the other. Pan and zoom inside the preview.

A preview is for inspection only. It is not approval evidence.

The other tabs are **Revisions / Compare** (earlier revisions and what
changed), **Release Review** (workflow and evidence), **Where Used** (projects
that use the part) and **Audit**.

## Review and release

QA reviewers work from **Release Queue**, which lists components that are
**QA review** or **Approved**. Filter by stage, then open a component.

1. Open the component's **Release Review** tab.
2. Check the evidence: required CAD assets, KLC validation, visual evidence,
   sourcing identity and the revision manifest.
3. Select **Move to Approved**, or **Request changes** to send it back.
4. Write a review note. A note is required for both approving and requesting
   changes from QA review.
5. Select **Confirm decision**.

After QA approves, the designer selects **Move to Released** on the same tab.

Release is refused unless:

- the revision has one complete default representation (a symbol and a
  footprint);
- a QA approval exists for this exact revision;
- the person who approved did not write this revision or change the part since its last release;
- the part has a real manufacturer part number;
- KLC validation passes, when your administrator has made KLC a release
  blocker.

An admin who changed the part can approve it themselves only by writing an
**Override justification**. It is recorded as an emergency override in the
audit trail.

## KLC validation

When your administrator has turned on KiCad Library Convention (KLC) checks,
Prism checks each symbol and footprint and shows the result in the catalog's
validation column and on the **Release Review** tab. Depending on the server
setting, failures are ignored, shown as warnings, or block release. Prism
reports problems but never changes your files to fix them.

The settings are described in [Configuration](/KiCAD-Prism/admin/configuration/).

## What KiCad users can place

A component appears in KiCad's Remote Symbols panel only when it is released,
not archived, and its released revision has a complete default symbol and
footprint. Drafts, components in review, archived components and incomplete
components do not appear.

## Export a KiCad database library

For teams that use KiCad database libraries instead of the Remote Symbol
Provider, Prism can export released components as a KiCad DBL bundle: an
SQLite database, the `.kicad_dbl` file, and the symbol, footprint and 3D model
libraries. A designer or admin runs the export through the API
(`POST /api/catalog/exports/kicad-dbl`); there is no button for it in Library
Manager. See [API and tokens](/KiCAD-Prism/automate/api-and-tokens/).

What to know about the bundle:

- It is written to a directory on the server
  ([Configuration](/KiCAD-Prism/admin/configuration/)). Copy the whole
  directory to users, not only the database file.
- It contains only each component's default representation. To pick another
  representation, use the Remote Symbol Provider.
- Symbols and footprints are the latest released revision. KiCad's **Update
  Symbols from Library** moves a design to the newest release, as with any
  library.
- 3D models of every released revision are kept, so a board placed from an
  earlier release keeps its model.
- Each part's key is its manufacturer part number (or its value when it has
  none), with colons and spaces replaced by `_`. Parts that would share a key
  get a suffix from their component ID. Existing keys never change when you
  add parts.
- A failed export leaves the previous bundle in place.

## Do not edit stored files

Don't change files inside the `.kicad-prism` folder on the server by hand.
Prism records a hash of every stored file, and an edited file breaks previews,
audit evidence and placement.
