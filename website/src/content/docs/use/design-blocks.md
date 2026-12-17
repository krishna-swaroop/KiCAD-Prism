---
title: Design blocks
description: Keep reviewed KiCad design blocks in Prism, release them with the same workflow as parts, install them in KiCad and see where projects use them.
sidebar:
  order: 11
---

A KiCad design block is a reusable circuit: a schematic and, if you want,
its board layout. Prism keeps design blocks in
[Library Manager](/KiCAD-Prism/use/library-manager/) with the same review and
release workflow as parts. The Prism desktop agent installs the released
blocks in KiCad, and Prism shows which projects place each block.

## Before you start

- You need KiCad 10. Design blocks in Prism use the KiCad 10 file format.
- To install blocks in KiCad, you need the Prism desktop agent and the Prism
  KiCad plugin on your computer. The agent must point at your Prism server.
- Any Prism account can see design blocks. To import or edit them, you need
  the designer or admin role. To approve them, you need the QA or admin role.

## Import design blocks

1. In KiCad, save the blocks in a design block library. KiCad writes a
   `<library>.kicad_blocks` folder with one `<name>.kicad_block` folder for
   each block.
2. Compress the library folder, or one or more block folders, to a ZIP file.
3. In Prism, open **Library Manager** → **Design Blocks** and select
   **Import**.
4. Select the ZIP file and type the Prism library name, for example `power`.
5. Select **Import**.

Prism imports all blocks in the file or none of them. It refuses a file with
a block that already exists in the library, a block without a schematic, or a
file that is not a KiCad schematic or board. Prism keeps the files byte for
byte.

Each block starts in the **Open** stage at revision v1.

## Review a block

![A design block in Library Manager: the board of an ECC83 preamplifier in the viewer, with its library, description, fields, manifest hash, file downloads and the catalog parts of its symbols](../../../assets/screenshots/design-block-page.jpg)

Open a block to see:

- **Overview**: the schematic and the board in the viewer, the description,
  keywords and fields, and the download links for each file.
- **Catalog parts**: each symbol of the block and the catalog part it
  matches. A part that is not in the catalog, or not released, shows a
  warning.
- **Revisions**: each sealed revision with its manifest hash.
- **Where used**: the projects that place the block.
- **Audit**: each change, with who did it and when.

**Edit** changes the description, keywords and fields. **Replace files**
loads a new schematic or board. Each change makes a new revision. A change
after QA approval moves the block back to **In progress**: the approval names
the old revision, so the new one needs its own review. A change to a released
block starts a new draft in **Open**.

## Release a block

A block moves through the same stages as a part: Open, In progress, QA
review, Approved, Released and Archived.

1. The designer moves the block to **QA review**.
2. A QA reviewer selects **Move to Approved**, or **Request changes** with a
   note. The reviewer cannot be the person who made the revision. An admin
   can approve their own revision with a written reason.
3. The designer selects **Move to Released**. Prism releases only the
   revision that QA approved.

When you move a released block back to **Open**, Prism starts a new draft
revision. KiCad keeps the released revision until you release the new one.
**Archived** withdraws the block from KiCad.

## Install the blocks in KiCad

1. In KiCad, open the Prism plugin and select **Settings**.
2. Under **Design blocks**, select **Sync design blocks**.
3. If Prism tells you to restart KiCad, close KiCad and open it again.

The agent copies the released revisions to your computer and adds one KiCad
design block library for each Prism library. The KiCad library name is
`Prism_<library>`, for example `Prism_power`. The agent does not change the
libraries that you added yourself.

![KiCad's Design Blocks panel with the Prism_audio library installed by the agent, showing the block's description, keywords, fields and preview](../../../assets/screenshots/design-block-kicad-panel.jpg)

Sync again to get new releases. KiCad shows new blocks in a library that it
already knows after **Preferences** → **Manage Design Block Libraries** →
**OK**. A new library needs a KiCad restart.

If you already have a KiCad library with the same name as a Prism library,
the sync stops and tells you which library it is. Rename or remove that
library in **Preferences** → **Manage Design Block Libraries**, then sync
again.

## Place a block

Place the block from KiCad's design block chooser. Keep **Place as group**
selected: KiCad then records the block name in the project, and Prism can
find it.

## See where a block is used

When Prism scans a project for catalog usage, it also reads the design block
groups in the schematic and the board. Open the block's **Where used** tab to
see each project, the documents that place the block, the number of
placements and the commit that Prism scanned. **Open project** opens that
commit.

A part page also lists the design blocks that use the part.

KiCad does not copy the block revision into the project. Prism shows which
block a project places, but not which revision of it.
