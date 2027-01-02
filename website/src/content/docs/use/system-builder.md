---
title: Connect boards into a system
description: Put KiCad boards and bought-out devices on one sheet, join them with board-to-board connectors and harnesses, follow a net across all of them, and see the assembly in 3D.
sidebar:
  order: 12
---

A system shows how several boards connect to each other. You place boards and
devices on a sheet, join their connectors, and Prism checks the pins on both
sides. You can then follow a net from one board to the next and see everything
together in 3D.

![The Sheet of an example system: a switch module mated to a carrier board, and two links from the carrier to a fan and a temperature sensor](../../../assets/screenshots/system-sheet.jpg)

The pictures on this page show the public OpenSwitch 10x10G carrier and LAN969x
module by Quentin Freimanis, with a made-up fan and temperature sensor.

## Before you start

- **Turn it on.** System Builder is off by default. An administrator turns it on
  with [`PRISM_SYSTEMS_ENABLED`](/KiCAD-Prism/admin/configuration/#system-builder).
- **Roles.** A designer or admin can edit a system. Everyone else sees a **View
  only** badge.
- **Boards.** A board is a [project](/KiCAD-Prism/use/projects/) already
  imported into Prism.
- **Devices.** A power supply, motor or other unit you buy whole comes from the
  Library Manager. See [Add a bought-out
  device](/KiCAD-Prism/use/library-manager/#add-a-bought-out-device).

## Create a system

1. In the workspace, open **Systems** and select **New system**.
2. Enter a name, choose a folder and select **Create**. The system opens on its
   **Sheet**.
3. Select **Add** or press <kbd>A</kbd>. Search for a board, device or package,
   press <kbd>Enter</kbd>, then click the sheet to place it.

Each block lists its connectors and how many pins each one has. Prism finds them
in the KiCad project. If it misses one, or lists a part that isn't a connector,
add a field called `Prism.Connector` to the symbol in KiCad, with the value `yes`
or `no`.

Right-click a connector and choose **Show pins** to see its pins and nets on the
sheet.

A connector drawn pale, with an open end, has nothing on it yet. A dashed link is not
in a harness yet, or not all the way.

## Join the connectors

There are two ways to join connectors:

- A **mate** is two connectors plugged straight into each other, such as a
  board-to-board pair.
- A **link** is a connection that wires will make. A link says what connects to
  what. The [harness](/KiCAD-Prism/use/harnesses/) says how it is built.

To draw one:

1. Select **Mate** (<kbd>B</kbd>) or **Link** (<kbd>W</kbd>).
2. Click the first connector, then the second.
3. Join the pins in the side panel. **Join by pin number** joins 1 to 1, 2 to 2
   and so on. **Join by net name** joins pins whose nets have the same name, and says how
   many it found. To join any other pair, pick the pin from the list beside it.

Prism suggests a mate when the catalog says two connectors go together. Right-click a
suggestion on the sheet and choose **Accept** or **Dismiss**.

### Stack boards through one connector

Some connectors, such as PC/104's, have a socket above the board and the same pins below it. A
board plugs into each side, and every pin goes straight through the stack.

Prism can't tell one from an ordinary header by its footprint, so it has to be told once. Use the
first of these that you can:

- **In the catalog:** set the part's **Connector mount** to `stack-through`. Every board that uses
  the part then has it.
- **In KiCad:** give the symbol the field `Prism.Connector` with the value `stack-through`.
- **In this system only:** select the connector and turn on **Stack-through**.

Then draw a mate from each board to the next. Prism takes the free side of the connector and joins
the pins by number. The sheet shows each side on its own row, as **J1 top** (the sockets) and
**J1 bottom** (the pins).

Select a mate to change which side it takes, or to set the **Board gap**. The 3D tab stacks the
boards in that order.

If a board has separate connectors on its top and bottom, they are two ordinary connectors. Mate
each one, and mark neither.

### Split one connector between several links

When a connector's pins go to different places, group them first:

1. Right-click the connector and choose **Show pins**.
2. Click the first pin, hold <kbd>Shift</kbd> and click the last one.
3. Enter a name and select **Group**.

The group is a sub-port. You can link it like a connector of its own. When you select a
connector, the side panel also suggests groups from its net names.

## Check the problems

The bar at the bottom counts errors, warnings and info. Open it to read them,
and select a row to go to what it is about. Prism reports, for example, two
outputs driving each other, a supply joined to ground, or an open-drain net with
no pull-up on any board.

If a warning is expected, select **Accept** and give a reason. Prism keeps the
reason, who accepted it and when. The warning comes back if what it is about
changes.

Prism checks how the pins are declared in KiCad. It does not simulate the
circuit.

## Follow a net

1. Select **Find**, or press <kbd>⌘F</kbd> (<kbd>Ctrl</kbd>+<kbd>F</kbd> on
   Windows and Linux).
2. Enter a net, connector, pin or wire, and press <kbd>Enter</kbd> on the one you
   want.

The panel lists every board and device the net reaches, with the pins it enters
and leaves by, the mate or wire between them, and the parts on it. The icons
beside a board open its schematic or PCB. The Sheet, Harness and 3D tabs all
highlight the same net.

![The 3D tab with the net FAN_TACH_3V3 highlighted: its copper on the carrier board and its wire to the fan stand out, and everything else is faded](../../../assets/screenshots/system-trace.jpg)

A trace stops at a two-pin part in series, such as a resistor or a ferrite bead. Select
**Continue** to go on through it. It never goes through an integrated circuit, because
Prism does not know which input drives which output.

## See it in 3D

Open the **3D** tab. Mated boards line up by themselves from their connector pads.
Anything else is laid out beside them until you place it.

![The 3D tab of the example system: the module seated on the carrier, and a harness running to the fan and the temperature sensor](../../../assets/screenshots/system-3d.jpg)

- **Move something:** select **Move** (<kbd>M</kbd>), then drag the handles, or
  type its **Position** in the side panel.
- **Shape a harness:** turn on **Move**, select a bundle and [drag its
  points](/KiCAD-Prism/use/harnesses/#see-the-path-in-3d).
- **Hide something:** right-click it. You can hide one part of a board or the whole
  board, or show only that board. **Show all** in the toolbar brings everything back.
- **See what is unfinished:** **not placed** and **not routed** in the toolbar list
  what has no position or path, and why. **estimated** lists the bundles whose path
  nobody has shaped, in Prism or in CAD. Select a row to go to it.
- **Bring in an enclosure or bracket:** select **Add model** and choose a GLB or
  STEP file.
- **Take positions from CAD:** select **CAD assembly** and choose the assembly's
  STEP file. Match its parts to your boards and devices, and Prism places them.

To work beside a CAD program, link the system to an open SolidCraft design:

```bash
prism systems link <system>
```

Moving a board in Prism then moves it in SolidCraft. A move in SolidCraft shows in the
**3D** tab for you to accept. The [command
reference](/KiCAD-Prism/automate/sdk-and-cli/) says how to turn the connection on
in SolidCraft.

## Export a revision

Edits save as you make them, and only for the working copy. A revision is a frozen
copy that others can refer to and build from.

1. Select **Export revision**.
2. Enter a label if you want one, then select **Export**.

You can't export while the system has errors. The dialog lists them; select one to go
to what it is about. Fix them, or accept them with a reason. Exporting again
without a change does not make a new revision.

## Keep up with board changes

When a board has a newer commit, or a device or package has a newer revision, the
system shows **Updates** at the top. Open it to see which connectors, pins and nets
changed and which mates and links that affects. Select **Accept** to move to the new
version, or **Not now** to stay where you are.

To use another commit of a board, select the board and pick one under **Commit**.
To stop watching one board, select it and turn off **Watch updates**.

## Use a system inside another

An exported system can be added to another system as one block, called a package.
First choose which of its connectors can be reached from outside:

1. In the inner system, select **Export** (<kbd>E</kbd>), click a connector, enter a
   name and press <kbd>Enter</kbd>. Repeat for each connector.
2. Select **Export revision**.
3. In the outer system, select **Add** and choose it under **Packages**.

The outer system stays on that revision until you accept a newer one. Tracing a net
goes into the package and out again.

## Move around the drawing

The Sheet, Wiring and Layout drawings use KiCad's mouse controls: scroll to zoom,
drag with the right button to pan, and drag with the left button to select. Dragging
from left to right selects what is completely inside the box. Dragging from right to
left selects everything the box touches.

| Key | What it does |
| --- | --- |
| <kbd>F</kbd> | Fits everything on screen |
| <kbd>Shift</kbd>+<kbd>F</kbd> | Zooms to the selection |
| <kbd>⌘Z</kbd>, <kbd>⌘⇧Z</kbd> | Undo, redo |
| <kbd>Delete</kbd> | Deletes the selection |
| <kbd>Esc</kbd> | Cancels, or clears the selection |

On Windows and Linux, use <kbd>Ctrl</kbd> instead of <kbd>⌘</kbd>.

To read or edit systems from a script or an assistant, see [Python SDK and
CLI](/KiCAD-Prism/automate/sdk-and-cli/), [MCP](/KiCAD-Prism/automate/mcp/) and
[System Builder ops](/KiCAD-Prism/automate/system-ops/).
