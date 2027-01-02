---
title: Design a harness
description: Wire the links of a system, choose housings, contacts, twists and coverings, lay out the bundles with their lengths, and download what the workshop needs to build it.
sidebar:
  order: 13
---

A harness carries one or more links of a [system](/KiCAD-Prism/use/system-builder/).
You design every wire in it, lay out its bundles, and download the drawings and
lists needed to build and test it.

The **Harness** tab has three views of the same harness:

| View | Use it to |
| --- | --- |
| **Wiring** | connect pins, and choose housings, contacts, colors, twists and cables |
| **Layout** | decide where bundles branch, how long they are and what covers them |
| **Parts** | see everything to buy or cut, with quantities |

## Create a harness

1. On the system's **Sheet**, select the links the harness will carry. Hold
   <kbd>Shift</kbd> to select more than one.
2. Select **Create harness**, or **Create from 2 links** when several are selected.
   The harness opens in **Wiring**, with a card for each connector.
3. Enter a name for it in the side panel.

You can also select **New harness** in the **Harness** tab, then tick links from the sheet
or choose the connectors to join.

To make the same harness again between other connectors, select **Copy harness** at the
top of its side panel and choose a connector in place of each one. The copy has its own
links, wires, parts, lengths and layout, and changing it leaves the first one alone. Wires
keep their pin numbers, so check the pins listed as being on other nets before you copy. Prism
names any wire it left out because the new connector has no such pin, or its board keeps
the pin unconnected. A harness that ends on a patch connector cannot be copied.

The bars in the side panel show what is left to do: pins wired, housings, contacts and
lengths. Select a bar to go to the first thing missing.

## Wire it

![The Wiring view: tables of pins for each connector, four straight wires to the fan, and a cable with one twisted pair to the temperature sensor](../../../assets/screenshots/harness-wiring.jpg)

**Autowire** lists the wires that the links ask for. Check the list, then add them.
To add a wire yourself, drag from one pin to another, or choose a connector under **To**
and a pin under **Pin** in the connector's table.

Then set the details:

- **Housing and contacts.** Prism offers the mating parts the catalog or the device
  lists. You can also search the catalog or enter a part number.
- **Wires with no housing.** Where wires go straight to a board or device, such as to studs
  or a screw terminal block, select the connector and set its **Finish** to ring terminals,
  spade terminals, ferrules or soldered. To finish one pin differently, select the pin or
  its wire.
- **Size and wire part.** Set them once under **Wire defaults**. A wire can have its
  own. Type a size in either unit, such as `22 AWG` or `0.5 mm²`.
- **Color.** Select **Table** (<kbd>D</kbd>) to edit wires in rows.
- **Twist.** Select two or more wires, then **Twist**.
- **Cable.** Select the wires that are its cores, then **Cable**. A cable can have a
  shield.
- **Splice, resistor, diode or fuse.** Select a wire, open **Insert** and choose one. A fuse
  takes the part number of the fuse and, if it has one, of its holder.
- **Pre-wired connector.** Where you buy a connector with its wires already in it, set the
  connector's **Finish** to **Pre-wired** and choose its part. See
  [Parts bought with wires](#parts-bought-with-wires).
- **Ready-made cable.** Where you buy a cable with both connectors on it, select the cable and
  set **Made** to **Bought finished**.
- **Other parts.** Select a bundle or connector and choose **+** beside **Other parts** to add
  a ferrite, a clip or anything else you buy for it. These only go on the parts list.

Prism checks that every contact, terminal and splice takes its wires, from the sizes in
the catalog. It compares conductor areas, so a wire in mm² is checked against a contact
rated in AWG too. Parts without sizes are not checked.

### Import wires from a list

To bring in wires from a spreadsheet, open **Add** and choose **Import wires**. Choose an Excel or
CSV file, or paste rows with their headings.

1. Prism finds the column for each thing it can read. Change any it got wrong, then select **Next**.
   A new wire needs both ends, as `C1-3`, or as `C1` and `3` in two columns.
2. Each row shows as **New**, **Changed**, **Unchanged** or **Not possible**, with the old value
   beside the new one. Select **Import** to apply the first two.

A row changes the wire it names, or the one between the same two pins. An empty cell leaves the
wire as it is, and importing never deletes a wire. One **Undo** takes the whole import back.

You can edit the exported wire list (CSV) in a spreadsheet and import it again. Rows you did not
touch stay unchanged. Which cable or twist a wire is in is not imported.

To select several wires, hold <kbd>Shift</kbd> or drag a box round them.

## Lay it out

Open **Layout**. If the wires have no bundles yet, **Route wires** draws a
plain bundle between the connectors for you to change.

- **Branch:** select **Branch** (<kbd>J</kbd>) and click a bundle where wires leave it.
- **Bundle:** select **Bundle** (<kbd>B</kbd>), then click the two ends to join.
- **Merge and split:** select two or more bundles and choose **Merge** to run them
  together as one trunk. Select the trunk and choose **Split** to take it apart again.
- **Cover:** select a bundle, open **Cover** and choose braid, heat-shrink, sleeve, tape
  or a boot. Add coverings from the inside out. Give one a part, and Prism warns when it
  does not fit the bundle. When the catalog has the part's wall thickness, the bundle's
  diameter includes it.
- **Length:** enter each bundle's length in the side panel.

Prism adds up the bundles each wire goes through to get its length. It does not choose
the route or the lengths for you.

Turn on **To scale** to draw every bundle at its real length on a grid, for use as a
formboard. **Print 1:1** makes a PDF at full size, on A4 or A3 sheets to tape together
or as one large sheet. Print it at 100%, without scaling to fit the page.

![Layout with To scale on: rulers in millimeters, a braided trunk 180 mm long, and a branch at each end to two connectors](../../../assets/screenshots/harness-to-scale.jpg)

## Break a harness at a patch connector

A patch connector lets a harness come apart, for example where it passes through a
panel or where two sections are assembled separately.

1. In **Layout**, select **Patch connector** (<kbd>P</kbd>) and click the bundle.
2. In the side panel, choose its **Kind** and **Mounting**, and the number of pins.
3. Choose the housing and contacts of each half.

The two halves become separate harnesses, each with its own drawing and parts. The
links and traces still go through from end to end. Several harnesses can meet at one
patch connector.

## See the path in 3D

The [**3D**](/KiCAD-Prism/use/system-builder/#see-it-in-3d) tab draws the harness
between the connectors. Until you shape a path, here or in CAD, it is an estimate: it
leaves each connector the right way and goes round the boards in between and any part that
stands more than 5 mm off one. It doesn't avoid devices or the enclosure. Don't take
lengths from it.

### Shape a path in Prism

1. In the **3D** tab, turn on **Move** and select a bundle. Its points appear.
2. Drag a point, or press the cable anywhere and pull to add one. The selected point also
   has the arrows that boards have, and its **X**, **Y** and **Z** in the side panel.
3. To move a branch, drag its point. Every bundle on it comes along.
4. To remove the selected point, press **Delete**.

The ends stay on their connectors. When you move a board, they go with it and the rest of
the path keeps its shape.

The side panel shows how long the path is under **In 3D**. This doesn't change the length
the wires are cut to: select **Use** to take it. **Reset** drops the shape and goes back
to the estimate.

### Shape a path in CAD

To shape the harness in CAD beside Prism, link it to an open SolidCraft design:

```bash
prism systems link <system> <harness>
prism systems link <system> --harnesses   # every harness of the system
```

Prism draws the harness in the design. Drag its curves to where the harness should run,
then accept the measured lengths in **Layout**. A path you shape in Prism is drawn in the
design again.

If the same bundle was changed in both, Prism says **Path changed here and in SolidCraft**
in the side panel, and the 3D tab shows both paths. Select **Keep mine** to have SolidCraft
draw Prism's path, or **Use SolidCraft's** to take the one from the design. Until you
choose, neither is touched, and a branch stays where it is while a bundle on it needs a
choice.

### Check what it passes through

If a bundle passes through a board or a tall part on it, Prism adds a warning that names
the part, such as "B4 passes through J801 on Carrier". Each part counts as the box round
its 3D model, so check a warning in 3D before you move anything.

## Add notes and pictures

Open **Notes** for what the layout cannot show, such as "Crimp C2 after the boot is on".

- **Add note:** write it, and under **Applies to** choose the connectors, bundles or branches it is
  about. The drawing shows the note's number beside each of them. Select one
  in the list to see it in the harness.
- **Add picture:** choose a PNG, JPEG or WebP, such as a photo of a finished connector, and give it a
  caption. Prism scales large pictures down and removes what the camera stored, such as the place.

The **Drawing** (PDF) lists the notes and shows the pictures after the layout. To change the order, use
the **Move** items in the menu of each one. Notes and pictures are part of the
revision, like wires.

## Build it

Open **Download** and choose what you need:

| Download | What it is for |
| --- | --- |
| **All files** (ZIP) | sending everything below, and the formboard, to whoever builds it |
| **Drawing** (PDF) | the layout, wire list, connector tables and parts on one drawing |
| **Wire list** (CSV) | cutting wires: both ends, size, color and length |
| **Connector tables** (CSV) | which wire goes in which cavity |
| **BOM** (CSV) | ordering parts |
| **Mating list** (CSV) | which connector plugs into which when the system is assembled |
| **Continuity checklist** (PDF, CSV) | testing the finished harness pin by pin |
| **Labels** | labels with a QR code for connectors, bundles and wire ends |
| **Cut and strip list** (CSV) | a wire cutting machine: one row for each cut, with its length, strip lengths and quantity |
| **Tester wire list** (CSV) | a cable tester: what joins, from pin to pin |

File names start with the harness's part number and revision, then the system's revision, such as
`CBL-100_revB_r3_wires.csv`. A harness without a part number uses the system's name and its own.
Prism says so when the ZIP has to go without a file, such as the formboard of a harness with a bundle of
unknown length.

The two lists for machines are plain tables. Import them with your machine's own software and
choose which column is which. In the tester list, splices are left out because a tester cannot reach
them, and a diode conducts from the first pin to the second. In the cut list, a cable is one cut, with the
strip lengths its cores share, and parts bought with their wires are left out.

To file the harness under a number of your own, fill in **Part number** in its panel, then
**Part revision**. Both are in the drawing's title block, on the label sheets and in every CSV
file. The part revision is yours to set: exporting the system does not change it.

`W1` and `C1` stay as they are, since links and labels use them. To give a wire, connector,
cable or splice a name of your own as well, select **+** in its panel, then **Label**.

The menu offers the last exported revision, and a **Draft** when there are later
changes. Build from a revision, so that everyone works from the same version.

**Parts** shows what still has no part number. The drawing and lists download without
them.

### Cut lengths

A wire's panel shows what its **Cut length** is made of:

- the length of each bundle it runs through
- the **Insertion depth** of its contact, terminal or splice, and the **Entry length** of its
  backshell, both from the catalog
- any **Extra** at each end. Set it for the whole harness with **+** beside **Wire defaults**,
  then **Extra per end**.

To change one, type over it. In a wire's panel the new value is for that wire end only. In a
connector's panel, under **Wire ends**, it is for every wire there without its own. Select
**Reset** to go back to the value from the catalog or the harness. A length typed in **Cut to** replaces the whole sum until you reset it.

**Not in the catalog** means that a part has no insertion depth or entry length. Prism counts
it as zero, so check those wires before you cut them. They do not count as done in the
harness's **Lengths** bar. They are marked * on the drawing and listed under
`not_in_catalog` in the wire list.

**Strip** is how much insulation to remove. It is printed but not added to the cut length,
because it is part of the insertion depth.

### Part sets

If you finish a connector the same way each time, save its parts as a set. Open the board's
connector under **Components** in the Library Manager, go to **Part sets** and select **+**. They are
there for a part whose category is a connector, or that mates with another part. A set can have a
housing, contacts, seals, cavity plugs and a backshell.

A harness that mates this connector then shows its sets while it has neither a housing nor
contacts. Select **Use set** to fill in all the parts at once. You can change each of them
afterwards. Changing a set later does not change harnesses that already use it.

### Parts bought with wires

A pre-wired connector and a ready-made cable each count as one part to buy. Prism takes their
wires from a pinout in the catalog, which you enter once per part:

1. Open the part under **Harness parts** in the Library Manager, go to **Pinout** and select **Add**. If it
   is not there yet, [add it](/KiCAD-Prism/use/library-manager/#add-a-harness-part) as a **Pre-wired connector** or a **Ready-made cable**.
2. Enter the length.
3. Add each wire's pin, color and size. A cable's wire also has the pin at its other end. You can
   paste rows from a spreadsheet into a **Pin** field, with the columns in the order shown.
4. Select **Save**. While your draft is **Open** or **In progress**, it keeps your changes. In someone else's
   draft, or once the part was in review or released, your first change starts a new revision.

Choosing the part in a harness gives its wires the part's colors and sizes. It does not draw
wires: connect them as usual.

- The wires of a **pre-wired connector** have no contact or strip length at that connector. Join
  the other end to a splice or a contact. Under **Not used** the connector's panel lists the
  wires you have not connected.
- The connectors of a **ready-made cable** need no housing or contacts, and its wires are not
  cut. Their length is the part's.

Prism warns you when a wire does not match the pinout, has another color or size, or has further
to go than the part is long. Changing a pinout later checks the harnesses that use the part
against the new one. Prism also warns you when two harnesses each bring a part for one connector.

A ready-made cable cannot be cut by a patch connector.

### Ratings and bends

You can add a **Bend radius** under **Wire defaults**, as a multiple of the bundle's diameter.
It is printed on the drawing. Where the wire's part has a least bend radius in the catalog,
the larger of the two counts.

Prism warns you when:

- a path shaped in Prism or in CAD bends tighter than the bundle allows. Slight turns, and turns within a
  few millimetres of a connector, are not checked
- a net's name states a voltage above the rated voltage of its wire, such as `+28V` on a
  wire rated for 20 V

Prism does not apply a workmanship standard such as IPC/WHMA-A-620.
