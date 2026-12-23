---
title: View a design
description: Read schematics, boards and the 3D model in the browser, cross-probe between them, highlight and trace nets, measure, and open insets.
sidebar:
  order: 2
---

Open any revision of a project in the browser and review it without KiCad:
browse the schematic, the board and the 3D model, follow a part or a net
between them, and measure the board.

1. Open the project from the workspace.
2. Select **Visualizers** in the project sidebar. The sidebar shrinks to icons
   here; rest the pointer on it to open it.
3. Pick a tab: **Schematic**, **PCB**, **3D**, **BOM**, **Stackup** or
   **Assembly Assistant**. The keys `1` to `6` switch between them in that
   order.

The Visualizers show the branch or commit selected in the project header. To
look at an older revision, open it from **History** (see
[Import and organize projects](/KiCAD-Prism/use/projects/#view-another-branch-or-commit)).

The first time anyone opens a revision, Prism may show **Preparing design
data…** while it reads the files. See [Design data](/KiCAD-Prism/use/design-data/)
for what that means and what to do if it fails.

<video autoplay loop muted playsinline poster="/KiCAD-Prism/media/cross-probe-bom-poster.jpg">
  <source src="/KiCAD-Prism/media/cross-probe-bom.webm" type="video/webm" />
  <source src="/KiCAD-Prism/media/cross-probe-bom.mp4" type="video/mp4" />
</video>

## Navigate the schematic

![The Schematic tab: the Schematic pages panel on the left lists the root sheet and its 19 sub-sheets, and the canvas shows the root sheet's hierarchical blocks](../../../assets/screenshots/schematic.jpg)

The **Schematic pages** panel on the left lists every sheet in hierarchy
order. The canvas draws each visible symbol field, including custom fields
shown on the schematic.

Wires, buses, labels, junctions, sheets and netclass flags look as they do in
KiCad. A colour, width or line style set on an item is kept. An item that sets
none takes its net's netclass from the project's **Net Classes** setup,
including classes assigned by netclass flags and by netclass patterns. For a net
in more than one class, each style setting comes from the highest-priority
class that sets it.

<video autoplay loop muted playsinline poster="/KiCAD-Prism/media/schematic-pages-poster.jpg">
  <source src="/KiCAD-Prism/media/schematic-pages.webm" type="video/webm" />
  <source src="/KiCAD-Prism/media/schematic-pages.mp4" type="video/mp4" />
</video>

- Click a sheet to open it, or type in **Find page…** to filter the list.
- `[` and `]` go to the previous and next sheet.
- **Parent sheet**, or `Alt`+`Backspace`, goes up one level.
- Drag the panel's edge to resize it; the arrow at its top collapses it.

## Change what the board shows

![The PCB tab with the Board display panel open on Layers: a Layer preset menu above the list of copper, technical and user layers, each with a visibility toggle](../../../assets/screenshots/ts-pcb.jpg)

The **Board display** panel on the left of the **PCB** tab has two parts.

**Layers**

- **Top** and **Bottom** show one side of the board with its outline.
- **Presets** switches to a set of layers: **All copper**, **Outer copper**,
  **Inner copper**, **Drawings**, **Show all** or **Hide all**.
- Layers are grouped as on the physical board: **Copper**, **Solder mask**,
  **Solder paste**, **Silkscreen**, **Adhesive**, **Mechanical**,
  **Fabrication** and **Documentation**. Click a group's name to fold it; its
  eye icon shows or hides every layer in the group. **Solder mask**,
  **Fabrication** and **Adhesive** start folded, and so does
  **Documentation** unless it holds a layer you renamed.
- Each layer has a plain name (**Top**, **Inner 2**, **Board outline**) with
  KiCad's name (such as `In2.Cu`) next to it in grey. A layer you renamed in
  KiCad's board setup appears under your name instead.
- The eye icon next to a layer shows or hides it; a visible layer's eye
  appears when you point at the row. Click a layer's name to bring it to the
  front.

<video autoplay loop muted playsinline poster="/KiCAD-Prism/media/layers-poster.jpg">
  <source src="/KiCAD-Prism/media/layers.webm" type="video/webm" />
  <source src="/KiCAD-Prism/media/layers.mp4" type="video/mp4" />
</video>

**Objects & filters**

- **Colour by** colours copper by **Layer** or by **Net**. By net, each net
  keeps its colour across revisions, ground is grey, and copper below the
  front visible layer is dimmed.
- **Object opacity** sliders for **Tracks**, **Vias**, **Pads** and **Zones**.
- **Visibility filters** for **References**, **Values**, **Footprint text**,
  **Hidden text**, **Pad numbers**, **Net names on pads** and **Net names on
  tracks & vias**. **Values** and **Hidden text** start off.
- **Highlight connected track** emphasizes the copper connected to what you
  select.

The board body fills closed `Edge.Cuts` outlines and leaves cutouts open.
Hide `Edge.Cuts` to hide the body. Solder mask and paste openings for standard
pads use the margins from the pad, its footprint, or the board setup.

Net names drawn inside filled zones are not shown.

## Find a part or a net

The search box in the project header searches the open design by reference,
value, footprint or net name.

<video autoplay loop muted playsinline poster="/KiCAD-Prism/media/net-search-poster.jpg">
  <source src="/KiCAD-Prism/media/net-search.webm" type="video/webm" />
  <source src="/KiCAD-Prism/media/net-search.mp4" type="video/mp4" />
</video>

1. Press `/` or `⌘F` (`Ctrl+F` on Windows and Linux), or click the box.
2. Type part of a name. Results are grouped under **Components** and
   **Nets**.
3. Pick a result to select it, in this view and the others.

`⌘K` (`Ctrl+K`) opens the command palette instead, which searches projects,
parts, views and actions across Prism. `?` lists every keyboard shortcut.

## Inspect a selection and cross-probe

Click a symbol, footprint, pin, pad, wire, track or sheet to select it. The
**Selection** panel opens on the right, over the canvas: the drawing stays
where it is, unless the selected object would end up under the panel, in
which case the view moves just enough to keep it in sight. The panel shows:

- **Component data**: value, footprint, DNP and BOM flags, and the other
  fields of the part.
- **Routing** (PCB, nets only): routed length, layers used, and the number of
  tracks and vias.
- **Connectivity**: the net, its net class and the pin and pad it joins.
- **Identity**: references and identifiers, collapsed by default. For a
  hierarchical sheet, its name and file, open by default.

Selecting a part or a net also selects it in the other views: a symbol
selected in the schematic is selected on the board and in the BOM, and the
other way round. When you select a net or a global label, **Instances** lists
every place it appears, with arrows to step through them, including other
labels on the same sheet.

Press `Esc`, or select **Clear** at the bottom of the panel, to clear the
selection.

:::note
Cross-probing and the routing numbers help you navigate and review. They are
read from the board file and do not replace KiCad's ERC, DRC or a routing
sign-off.
:::

## Highlight several nets

![The PCB tab with the CONTROL_VBUS net highlighted: the Highlighted bar at the top with Fit and Clear, and the Selection panel showing its routed length of 10.78 mm on F.Cu and B.Cu, 15 tracks and 6 vias](../../../assets/screenshots/net-highlight-2d.jpg)

Shift-click a pin, pad, wire, track or label to add its net to the
highlighted set. Shift-click it again to remove it. A plain click only
selects.

On the schematic, a highlighted net is lit on every sheet: its wires, pins,
junctions, labels and sheet entries glow in the net's colour, and the rest of
the sheet dims until the set is empty.

- The **Highlighted** bar at the top of the canvas lists the nets. The **×**
  on a net removes it, **Fit** (PCB) frames all of them, and **Clear** (or
  `Esc`) empties the set.
- In the **Selection** panel, **Highlighted nets** lists each net with its
  routed length and copper layers on the PCB tab. Click a net there to
  inspect it.
- The highlighted set carries over between the Schematic, PCB and 3D tabs, and
  stays when you zoom.

A net with no copper on the board shows **No copper on this board**.

## Trace a net across sheets

On the **Schematic** tab, `~` traces the net of a label, hierarchical port,
sheet entry, wire or power symbol. Hold `~` while you click it, or click it
first and then press `~`.

- **A local label** draws lines to the other labels of the same name on its
  sheet. Press `~` on it again to remove them.
- **Anything that leaves the sheet** (a global label, a hierarchical port or
  sheet entry, a power symbol, or a wire carrying one of them) opens the
  **world view**: every sheet the net reaches, laid out on one canvas, with
  curved lines from the label you started at to each of its counterparts.
  The lines carry the net's name, like a net name on a board trace.

![The world view with two chained nets: an orange line joins the CONTROL_VBUS_IN label on the Power Distribution and Monitoring sheet to its counterpart on the CONTROL Port sheet, and a blue line joins AUX_VBUS_IN to the AUX Port sheet, with the Selection panel showing AUX_VBUS_IN and its three instances](../../../assets/screenshots/world-view.jpg)

In the world view:

- Drag to pan and use the wheel to zoom, as on a single sheet. The sheets are
  live: click to select, and Shift-click to highlight.
- `~` and a click on another label chains that net in, in its own colour.
- Double-click a sheet to open it in the normal view.
- `Esc` closes the world view.

A power symbol leads to one symbol of the same rail on each other sheet.
`PWR_FLAG` joins nothing.

## Measure on the board

On the **PCB** tab:

1. Select the ruler icon (**Measure**) in the **Board display** panel, or
   press `⌘⇧M` (`Ctrl+Shift+M`).
2. Click two points. Each point snaps, in this order of preference:
   - to a pad or via, anywhere on its copper (the point is its centre);
   - to a pad, via, track end or board-edge corner within a few pixels;
   - to the nearest point on a track, straight or curved, or on the board
     edge.

   Hold `Shift` to place a free point instead.
3. Read the distance, ΔX, ΔY and the angle in the bar at the bottom of the
   canvas, with what each end snapped to. Switch between `mm` and `mil`
   there; the choice is remembered.

`Esc` clears the points, and a second `Esc` leaves measure mode.

## Open insets

![A schematic with two chained insets: a PCB inset of the area around U1's CC1 pin, joined to the pin by a dashed line, and beside it a schematic inset of R3 opened from one of R3's pads in the PCB inset](../../../assets/screenshots/insets.jpg)

An inset is a small live view of the other document, opened from the one you
are reading: hover a schematic pin to see the board around its pad, or hover
a PCB pad to see the schematic around its pin. A dashed line joins the pin or
pad to its counterpart in the inset.

1. Turn on inset mode: press `I` or select the **Insets** button in the left
   panel of the Schematic or PCB tab. With inset mode off, hold `Alt` (`⌥` on
   macOS) to peek, and release it to close the peek.
2. Hover a pin or pad. A preview opens with a dashed border and closes when
   you move away, unless the pointer is over it.
3. Click the pin or pad to pin its inset. A pinned inset stays until you close
   it.
4. Hover a pin or pad inside an inset to open the next document from there.
   Insets chain (schematic → PCB → schematic …), and each one names its parent
   in its header. Closing an inset also closes the insets opened from it.

Drag an inset's header to move it, its corner to resize it, and its canvas to
pan; the mouse wheel zooms. A footprint on the bottom side opens mirrored with
a **BOT** badge. Insets follow the main view: layer visibility, highlighted
nets, the selection and the design variant all apply to them.

With the pointer over an inset:

| Key | Action |
| --- | --- |
| `R` / `⇧R` | Rotate +15° / −15° (`⇧` + wheel rotates freely) |
| `M` | Mirror |
| `L` | Lens (circular) shape |
| `Home` | Refit |
| `P` | Pin or unpin |
| `T` | Show the board in 3D (PCB insets) |
| `X` | Close |
| `Esc` | Close the preview, then all insets |

At most eight insets stay open; opening another closes the one used least
recently. Insets belong to their tab: switching tabs closes unpinned previews
and keeps pinned insets. The first PCB inset on a large board can take a
moment, because the board view loads the first time inset mode turns on.

## Explore the board in 3D

![The 3D tab: the Board 3D panel on the left with the 3D and 2D modes, Net layers and Isolate, Stackup separation, Layer preset and the copper layer list, and the assembled board in the canvas with Show DNP and Regenerate above it](../../../assets/screenshots/ts-3d.jpg)

The **3D** tab shows the assembled board. The bare board can appear before
the parts; a badge at the top shows the loading stage until everything is in.

- Drag to orbit, and use the wheel to zoom. Drag with the right button, or
  with `Shift`, to pan. A crosshair marks the centre of the view while you pan
  and the point you turn around while you orbit.
- The **Fit** button below the axis gizmo, `Home`, or a double-click on empty
  space brings the whole board back into view.
- **3D** and **2D** switch between the model and a flat layer view. 2D arranges
  the visible layers in the grid that shows them largest.
- **Orbit sensitivity** in **Settings** sets how fast the view turns. Panning
  always follows the pointer.
- **Layers** has **Stackup separation**, to pull the layers apart, a **Layer
  preset**, and a visibility toggle per copper layer.
- **Settings** turns **Board substrate**, **Vias**, **Components**, **Model
  placeholders** and **Realistic colours** on or off. With **Vias** off, a
  highlighted net keeps its own.
- **Board appearance** in **Settings** shows the board in another **Solder
  mask**, **Silkscreen** or **Finish**. The first choice in each list
  is the board's own value from its KiCad stackup. The finish covers the outer
  copper, and shows while **Realistic colours** is on. The preview is for your
  view only: the board file never changes, and it ends when you press
  **Reset**, reload the page or open another project or revision.
- While only some copper layers are visible, the board body steps aside. Turn
  **Board substrate** on to keep it.
- Right-click a part and choose **Hide** or **Show only**. **Show all** puts
  every part back.
- **Show DNP** shows the parts marked do-not-populate, which the 3D view hides
  by default.

Highlighted nets are emphasized in 3D as well, as an X-ray of the board:

- Each net is drawn in its own colour, with an outline, over everything in
  front of it, so a net on an inner layer stays in view.
- The copper of every layer stays, faint, around it.
- Only the parts the net connects to stay, as see-through shells. The board
  body and the other parts return when you clear the net.

A selected part keeps its colours and gets an outline. With a net selected:

- **Net layers** shows only the layers that net runs on. Clearing the
  selection brings the others back, unless you changed the layers since.
- **Isolate**, or `I`, hides everything except that net.

![ThunderScope in the 3D tab with /ADC/D4B_P lit in X-ray: the net in blue on Inner 3, the board's copper faint around it, and the ADC and FPGA it connects as see-through shells](../../../assets/screenshots/net-xray-3d.jpg)

<video autoplay loop muted playsinline poster="/KiCAD-Prism/media/3d-xray-poster.jpg">
  <source src="/KiCAD-Prism/media/3d-xray.webm" type="video/webm" />
  <source src="/KiCAD-Prism/media/3d-xray.mp4" type="video/mp4" />
</video>

If a revision's 3D model has not been built yet, the tab says so. A designer
or admin can select **Generate 3D assets**, or **Regenerate** to rebuild it.

## Other tabs

- **BOM** and the **Variant** menu are covered in
  [Variants and BOM](/KiCAD-Prism/use/variants-and-bom/).
- **Stackup** shows the board's layer stack, fabrication properties and
  design rules.
- **Assembly Assistant** shows the interactive HTML BOM generated for the
  revision, if the project has one.

![The Stackup tab: the board's cross-section profile beside total thickness, copper layer count, dielectric and via counts, copper finish, and a per-layer stackup table](../../../assets/screenshots/stackup.jpg)

![The Assembly Assistant tab: the interactive BOM table with references, values, footprints and quantities, beside the board view with parts highlighted](../../../assets/screenshots/assembly-assistant.jpg)

## Share what you are looking at

The URL of a Visualizers page records the open tab, the selected parts, the
highlighted nets, the schematic sheet and the framed region. Copy it from the
address bar to send someone the same view; open a commit first if the link
must keep pointing at one revision. See
[Links to a view](/KiCAD-Prism/automate/view-links/).
