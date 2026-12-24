---
title: Check power integrity (experimental)
description: Set up a board's power tree in Simulation Studio, run its checks, and read the voltage drop, impedance, decoupling, droop and temperature of each load and part against its limits, and the hot loop of each switching converter.
sidebar:
  order: 11
---

Simulation Studio runs board-level simulations on a revision of your project.
Its **Power Integrity** workspace holds one power tree (sources, converters,
rails and loads) and answers these questions from it:

- **DC drop**: does each load get enough voltage, and which copper carries too
  much current?
- **Impedance**: does each load see a low enough impedance, and which
  capacitors or planes are behind its peaks?
- **Decoupling**: which capacitors matter, and which set would do?
- **Droop**: how far does the voltage move when a load's current comes and goes?
- **Thermal**: how hot do the parts and the board get?
- **Converter layout**: how tight is each switching converter's hot loop, and
  which capacitor carries its current?

Each tab shows the verdicts and the findings, with the curves and the board
behind them. A finding can hold fixes with their predicted effect. They are
proposals: Prism never changes the board.

![The Overview tab on the Cynthion board: the power tree from the 5 V input through its regulators to the loads, and the Sign-off panel with four failed checks and their findings](../../../assets/screenshots/simulation-studio.jpg)

:::note
Simulation Studio is experimental and off by default. If you don't see
**Simulation Studio** in a project's navigation, your administrator has not
turned it on. The settings are in
[Configuration](/KiCAD-Prism/admin/configuration/).
:::

## Who can do what

Viewers can open setups and results. Designers and admins can create and edit
setups and start runs.

## Create a setup

A setup holds one power tree, its loads and its solver settings. You can keep
several setups per project, for example one per operating mode.

1. Open the project and choose **Simulation Studio**.
2. Select **New setup**. When the project already has setups, it is in the list
   beside **Power integrity**.
3. Give it a **Setup name**, or keep the one there.
4. In **Start from**, choose **Inferred power tree** to begin with the power
   tree Prism reads from the netlist, or **Blank canvas** to build it
   yourself.
5. Select **Create**.

The setup uses the project's current revision. That revision's
[design data](/KiCAD-Prism/use/design-data/) must be ready before you can
run it.

## Build the power tree

The **Overview** tab shows the power tree as a canvas, from the inputs on the
left to the loads on the right.

![The power tree of the Cynthion board with the +3V3 rail selected: its supply path marked, and the inspector with the rail's voltage, limits and capacitors](../../../assets/screenshots/sim-setup.jpg)

- A rail is an upright bar with its name, voltage and total current above it. A
  converter shows its type and the power it loses, a load its part and its
  current.
- A wire is thicker the more current it carries. It is dashed while a current
  it depends on is missing.
- A rail with many loads names its ICs, the largest current first, and puts
  connectors and small parts in one row. Select that row to list them.
- A part that supplies several rails appears once for each, with the output pin
  beside its name.
- A converter that feeds a rail on another branch names the rail beside it.
  Select the name to go there.
- Drag an element to move it, a rail by its name. Drag from an element's edge, or
  from a rail's bar, to connect it.

To enter the tree's facts:

- **Add elements** adds a **Source**, **Converter**, **Rail** or **Load**.
  Pick the part or net it belongs to from the board.
- Select an element to edit it in the inspector. Every fact about the board's
  power is entered there, on the element it belongs to:
  - a rail: its voltage, tolerance, ripple limit and allowed drop, and the
    models and ratings of its **Capacitors**;
  - a load: its **Steady** current, its fastest current step and rise time, its
    heat and its highest temperatures. Enter a step of 0 A for a load that
    draws steadily. A load with a steady current of 0 A and no step is left out
    of the droop check;
  - a converter: its rails, type (**Switching (efficiency)** or **Linear
    (passes its current)**), efficiency (see
    [Enter an efficiency curve](#enter-an-efficiency-curve)), current rating, heat, and under
    **Regulation** its switching frequency, output inductor, control bandwidth
    and where it senses its output (see
    [Describe a step-down converter](#describe-a-step-down-converter));
  - a source: its output impedance and current rating.
- The word beside a value says where it came from: **User**, **Datasheet**,
  **Measured**, **Vendor tool**, **Project** or **Assumed**. Select it to change the source or
  add a note, such as the datasheet page.
- **Infer** fills an empty canvas from the netlist (`Shift+I`). On a canvas
  that already has elements, choose **Add missing** to keep your elements and
  values, or **Replace tree**, which discards the currents and efficiencies
  you set.
- **Inference notes** lists what the inference could not work out on its own.
- **Arrange** puts every element you moved back in its place (`A`).
- **Sign-off** shows whether the board passes; see
  [Sign off the board](#sign-off-the-board).
- **Missing** lists each question (DC drop, impedance, decoupling, droop,
  thermal, converter layout and sign-off), whether the tree can answer it, and
  the facts it still needs. See [Fill in what is missing](#fill-in-what-is-missing).
- **Board** holds the limits of the whole board, the capacitors a decoupling
  proposal may use, and how the board loses heat: air or vacuum, the ambient
  temperature, the cooling of each face, the screws and other mounts that hold
  it, heatsinks, and power over time.
- **Settings** holds the solver settings, such as **Accuracy** (**Draft · 5
  %**, **Standard · 3 %** or **Fine · 1 %**) and the rails to solve. Settings
  you change from the default are marked.

You can also search the board from the header and jump to a part or net in
the tree.

Prism saves each edit as a new revision of the setup. If someone else saved
the setup since you opened it, your edit is refused instead of overwriting
theirs; reload and try again.

### Fill in what is missing

The **Missing** list puts the facts that ask the same thing together, those that
stop a question first. Select a question at the top to see only its facts.

- Type a value beside each part or rail. `Tab` goes to the next one.
- **Same for all** gives every part in the group the value you type.
- **Use typical values** fills in what such a part or surface usually has: the ESR
  and ESL of a ceramic capacitor of that value and case, or the emissivity of solder
  mask. They are marked **Assumed**, and Sign-off lists them. Replace them with
  datasheet values where the margin is small.
- **Accept** takes a value the netlist proposes.
- Select the name of a part to open it on the canvas, for a fact that needs more
  than a number.

A dot on an element of the canvas means that it lacks facts. Hover it for how many.
A warning names
each regulator or connector whose loads already draw more than its rating.

### Enter an efficiency curve

One efficiency holds for one load. A converter that runs at light load, or whose
load changes, loses something else, and its input current and heat follow. Give
it the curve from its datasheet, a measurement or the maker's design tool:

1. Select the converter, and choose **Add efficiency curve**.
2. Set the **Input voltage** the curve was taken at.
3. Enter the points, or copy the two columns from a spreadsheet and paste them
   into any of the fields: output current in amperes, then efficiency in percent.
4. Choose **Save**, then set where the curve came from beside **Efficiency**.

Add a curve for each input voltage you have. Between points Prism interpolates
the loss. When the converter gives more than its curve reaches, or runs from
another input voltage, the DC drop and thermal answers say so.

### Describe a step-down converter

Prism models a switching step-down converter by its control loop, so that the
impedance and droop answers include how fast it reacts. It needs:

- **Output inductor**, read from the board where its value states one.
- **Switching** frequency, from the datasheet.
- **Control bandwidth**, the frequency up to which the loop holds the voltage.
  Left empty, a tenth of the switching frequency is used and shown as
  **Assumed**. It decides how deep a slow droop goes, so take it from the
  datasheet or your compensation network when you can.
- **Senses at**, the pads where the converter measures its output. Prism
  reads them from the netlist: it follows the converter's feedback pin through
  its divider to the rail, or takes the pin's own pad when it sits on the rail.
  A converter without a feedback pin has no proposal, and its output pads are
  used. Check the proposal and change it when the board differs. The converter
  holds the voltage right there, so copper before that point costs the load
  nothing.

The model leaves out output ripple, light-load modes, phase shedding, the current
limit, and converters that cannot take current back from the rail. If you
have a measured output impedance, enter it under **Measured output impedance**;
it is used instead.

### Rails joined by a shunt, a fuse or a 0 Ω resistor

A current-sense shunt, a fuse, a 0 Ω resistor, a net tie or a ferrite bead that
joins two rails stands on the tree as a converter that passes its current on.
Prism needs its **Resistance**:

- A shunt's or a 0 Ω resistor's is read from its value, such as `0R01` or
  `10m`, and marked **Assumed** together with 0.5 nH for its body. Correct
  either on the element.
- A fuse's, a bead's or an inductor's is asked for under **Missing**. Until you
  enter it, the rail behind the part counts as held at its own voltage, and the
  part as giving off no heat.

The rails it joins are then one supply. The voltage behind the part, its heat,
and the impedance and droop of the loads there all include its resistance, and
the regulator and capacitors of both rails count for both. The rails share one
impedance check, named after the rail the supply feeds.

## Check and run

Prism checks the setup after each save. **Checks** in the header lists what is
wrong or doubtful; select an item to go to the element it concerns. **Check
again** repeats the check.

- **Run DC drop** in the header freezes this revision of the setup and queues that
  run. It is available once the checks find no error.
- The other tabs have their own **Run**.
- **Run all** in the **Sign-off** panel starts everything that is ready.

If the revision's design data is still being prepared, the run fails with a
message asking you to run again when it is ready.

## Sign off the board

**Overview** also shows where the board stands. A tick on an element of the tree means
that every check on it passes; hover it for the list. A check that fails is named:
**DC** (DC drop), **Z** (impedance), **Caps** (decoupling), **Droop**, **Heat**
(thermal) or **Loop** (converter layout). Hover it for its worst margin and the
reason, or select it to open that question's tab at the rail. The inspector of a
selected element lists all its checks.

| State | Meaning |
|---|---|
| Pass | The latest run meets every limit, and no limit or fact is missing |
| Fail | The latest run breaks a limit |
| Not judged | A limit or fact is missing, or the run gave no verdict |
| Not run | There is no run yet |
| Does not apply | The question has nothing to judge here, such as the impedance of a rail that only feeds a regulator |
| Out of date | Something this check reads has changed since the run |
| Running | A run is queued or in progress |
| Run failed | The latest run did not finish |

A result goes out of date only when a value it reads changes, or when the
board's copper does. Renaming the setup, or editing a capacitor of another
rail, leaves it standing. A change to the copper puts every result out of date.

The **Sign-off** panel holds the rest:

- The overall state and the number of checks in each state. The board passes
  only when every check does. A converter's solved loop does not count here: its
  inductance has no limit to pass.
- **Findings** from all the runs, the worst first. Select one to open it. **Show
  notes** adds those that need no action.
  Findings of a run that is out of date say so.
- **Assumed values**: every value the results use whose source is
  **Assumed**. Like parts with the same value are one row. Select one to open its field.
- **Run all** starts each analysis that is ready and has no current result.
  **Skipped** then lists the ones it left out, and why. Designers and admins
  can use it.
- **Compare** sets these results against another revision of the board or
  another setup: the change in margin per rail and part, and the findings that
  are new or resolved. A row on one side only says **Added** or **Removed**.
- **Report** opens the sign-off report. Select **Print** to print it or save
  it as a PDF.

Sign-off also compares each part's voltage rating with the highest voltage of
its rail. The DC drop and thermal analyses compare the current each converter
has to give with its **Current rating**, and the DC drop analysis does the same
for connectors and output inductors. Nothing checks fault currents, fabrication
tolerances or assembly variants. The report says so.

## Read the results

- **Pass** and **Fail** compare the result with a limit from the power tree.
- **Not judged** means a fact is missing. The link beside it opens the field on
  the power tree that holds the fact.
- **On the board** in a finding points at the place or part it is about.
- **Assumed or left out** lists what the solver had to assume, such as a typical
  laminate, and what it could not include.

Every tab has the same layout: the board or plot on the left, and on the right one
list of loads, parts or converters with the details of the selected row under it.

### Measure with cursors

Plots and boards have two cursors:

- Click to place cursor **A**. Hold `Shift` and click, or select **Cursor B**, to
  place **B**.
- Drag a cursor, or move it with the arrow keys. On a plot it snaps to a peak or
  limit close by.
- The table below reads every line at both cursors, and the difference
  between them. On a board it gives the value, the layer and the place.
- `Esc` removes both.

### Change how the board looks

**Look** on a board sets its colours, whether marked parts show their names, and,
with **Arrows** on, how the arrows are drawn. The choice holds for every tab and is
kept in this browser.

### DC drop

Open the **DC drop** tab. It shows a spinner while a run is queued or
running. With more than one run, pick the one to show from the run list.

![The DC drop tab on the same board: the +3V3 copper coloured by voltage, each load's drop against its limit, and where the drop of IC1 is lost](../../../assets/screenshots/sim-results.jpg)

- The board shows the copper of one net from above, coloured by **Voltage**,
  **Current** density or **Power** density. **Arrows** adds the direction of the
  current.
- The list gives each load's drop, its limit and what is left, by rail. Select a
  load to see how much it loses on the supply and on the return, and
  **Where it is lost**: the copper of each layer, the vias and the series parts.
- **Hot spots** lists where the current density is highest, with the copper
  width there. Select one to see it on the board.
- The strip below the board opens tables and plots of the whole run: **Rails**,
  **Converters**, **Power flow**, **Vias**, **A to B** (the voltage or
  current along the line between the two cursors), **Current density** (how much
  copper carries more than a given density) and **Mesh**.
- **Back to setup** returns to the setup that produced the run.

<div class="prism-pair">

![Current density on the +3V3 copper around U4, with arrows along the current](../../../assets/screenshots/sim-results-current.jpg)

![The Rails tab: each rail's voltage, current, copper loss, peak density and largest drop against its limit](../../../assets/screenshots/sim-results-rails.jpg)

</div>

## Check impedance

The **Impedance** tab checks each rail with loads. The first time, select
**Impedance checks from the tree**; afterwards the refresh button rebuilds
them. Prism also keeps the checks in step with the tree at every save, and
keeps the targets you set.

Prism solves the bare board once per supply, with a port at each load, at the
regulator and at every two-pin footprint between the rail and ground, fitted
or not. Each part's model is then attached to that solution, so changing a
part reruns in seconds.

![The Impedance tab on the +1V1 rail: IC1's impedance against its target, its peaks named on the curve, and the margin of every load](../../../assets/screenshots/sim-impedance.jpg)

- The list gives, by rail, the frequency at which each load comes closest to its
  target, and the margin there.
- The plot shows the selected load's impedance against its target, with the
  peaks named and the part over the target shaded. **Without derating** and
  **Bare board** add those curves to compare with.
- **Peaks** lists each peak. Select one to mark it on the plot.
- **Board at** shows the voltage between the planes for 1 A into the load, at the
  marked frequency. The board opens on the rail's plane; pick another
  layer in its corner.
- **Resonances of the planes** lists the frequencies at which the planes
  themselves ring, and the load where each is strongest. Select one to see
  its voltage on the board.
- **Capacitors and regulator** lists every two-pin part between the rail and
  ground, with its value and model, and after a run, how much the margin drops
  if each is removed.
- **Target** shows what the load is judged against: the rail's ripple limit
  divided by the load's current step, up to the frequency its rise time
  reaches. To judge a load against another impedance, set its **Own target** on
  the power tree.

### Give parts a model

A part without a model is **open**: the check leaves its footprint empty.
Select the rail on the **Overview** tab and open the part under **Capacitors**
to give it a capacitance, ESR and ESL, and optionally its dielectric and how
its capacitance falls with voltage and temperature. The capacitance starts
from the part's value when the value states one; ESR and ESL come from the part's datasheet and
are never filled in for you. Parts with the same value and footprint are
listed together and share a model; **Applies to** picks one of them. In
**Capacitors and regulator**, a model whose capacitance is more than a factor of two from the
part's value is marked.

The rail's regulator is listed above the parts; a rail fed straight from the
board's input lists the part where the supply enters as its **source**. A
step-down converter is modelled from its facts on the tree, as described
[above](#describe-a-step-down-converter). Any other regulator or source needs an
output impedance: a **Network** model (R0, L out, R flat and L skew) or an
**AVP** model (the droop resistance inside the control loop's band, and the
loop's band), from its datasheet or a measurement. Without one its port is left
open. The load is then judged from 100 kHz up, where the capacitors decide. If
it misses its target only below that, it is **Not judged** instead of failed.

A part can also take its model from the vendor's file: in its editor choose
**File** and pick a Touchstone file (`.s2p`, with how it was measured,
series-through or shunt-through) or a SPICE netlist of R, L and C elements
(`.cir`, `.lib`, `.mod`, with its subcircuit when the file holds several).
Prism stores the file with the project and the setup pins its exact
contents, so a later run reads the same file. A file model holds its own
DC-bias behaviour: use the vendor's file for the rail's voltage.

## Improve the decoupling

The **Decoupling** tab shows what each capacitor of a rail is worth. It uses
the rail's impedance check and needs the same facts.

![The Decoupling tab: a load's impedance as fitted against its target, and the capacitors ranked by what removing each costs](../../../assets/screenshots/sim-decoupling.jpg)

- The plot compares the load's impedance as fitted with its target, and with
  the changed set when you try one.
- **Capacitors** lists them, the one that costs most to remove first. Select one
  for the band it works in, its capacitance at the rail's voltage and its
  loop to the load's pins. **Idle** marks one that can be removed alone without
  losing margin. Several idle capacitors together may still matter, so try that
  first. **Try without it** does so.
- Under **What-if**, remove or swap capacitors on the sites you pick, then
  run it. This scores the changed set beside the fitted one, without changing the
  setup. **Single changes** lists those that help most.
- **Search** looks for a set that meets the target with the fewest parts, part
  types, area or cost, or for the best margin with a set number of parts. It
  uses the capacitors listed under **Board** on the **Overview** tab. It plots
  each set it kept, by what it takes against its worst margin. Select a
  point to load its changes.

## Check the droop

The **Droop** tab shows each load's voltage when its current steps up and later
drops again, and in the worst pattern of steps the rail can meet.

![The Droop tab: a load's voltage dipping when its current steps up and rising when it drops, over the current itself](../../../assets/screenshots/sim-droop.jpg)

- The list gives each load's dip on the step, its rise on the release, the worst
  case, and the margin to the rail's limits.
- **Load pulse** plots the voltage over the load's current, with the step at time
  zero. **Step** and **Release** show the stretch around each. **Worst case**
  plots the pattern that moves the voltage furthest, and **Worst point** the
  stretch around it. Drag on a plot to zoom in further.
- The current changes over the rise time you give, with rounded corners as a real
  load's do. The voltage settles lower while the load draws current because of the
  resistance between the point the converter senses and the load.
- For a step-down converter the lower plot also shows its inductor's current. A
  converter can only change that current as fast as its input and output
  voltage allow. **Inductor at its limit** gives how long it could not keep up,
  which is often what makes a release overshoot.
- **Control bandwidth** and **Phase margin** describe the converter's loop on
  this board's capacitors. A loop that would oscillate is a finding.
- **Resonances behind it** lists what rings after the step. Select a
  frequency to open it in the **Impedance** tab.
- **Ripple current of the capacitors** compares each capacitor's current with its
  rating.
- **Fit quality** says how closely the model behind the waveforms follows the
  impedance.

## Check the temperature

The **Thermal** tab shows how hot each part and the board get.

![The Thermal tab: the board coloured by temperature with its heated parts marked, the parts by margin, and what heats the regulator U3](../../../assets/screenshots/sim-thermal.jpg)

- The board shows the temperature of the copper on all layers or on one, with
  the heated parts marked on it.
- The list has the parts nearest their limits first, then the board. Select a
  row or a mark for that part's junction, case and board temperatures.
- **Heated by** splits the selected part's rise into its own heat, its
  neighbours', the copper's and the mounts'.
- **Heat leaves by** gives the watts that go to the air, by radiation, and out
  through each mount and heatsink.
- **Findings** appears when the run found something else, such as a converter
  over its current rating.
- **Assumed or left out** lists what the run took for granted. **Details** shows
  the cooling of each face and whether the heat that goes in comes out again.

It needs the board's surroundings, entered under **Board** on the **Overview**
tab. A part's heat comes from the tree: its load's current, its converter's loss
or the heat you give it. Without a thermal model, only the board under the part is
known, so the part is **Not judged** unless that alone is over its limit. The
size of a part's case comes from its 3D model; enter it yourself when the part
has none.

### Hold the board or a part at a temperature

Under **Board**:

- **Add mount** holds the board at a temperature. Choose **Screws** and name
  the mounting holes, or **Parts or pads**. **Resistance** is that from the
  board to what holds it.
- **Add heatsink** puts a heatsink on a part and holds it at a temperature.

In **Vacuum** no heat goes to the air. The board then cools only by radiation and
through its mounts and heatsinks.

### Follow the temperature over time

**Power over time**, under **Board**, holds a list of phases, such as an overload
and the rest after it. Each phase has a length and the currents, heat or
temperatures that differ from the power tree. The phases can start from a cold
or a settled board and repeat.

**Over time** in the **Thermal** tab then shows how hot each part gets and when it
first passes its limit. The plot follows the selected part and the board under it
through the phases, with the time over the limit shaded. Click the plot to see the
board at the nearest saved time. Sign-off uses the hottest moment.

In a phase shorter than 0.1 s the junction depends on what is inside the part,
which is not modelled: it reads too hot, and the run says so.

### How close it is

On 22 boards with published bench measurements, a part's rise above still air is
13 % off on average, and 29 % at worst. Much of that is the still air: on the
five boards also measured with a fan, the difference is 5 % on average.

## Check the converter layout

The **Converter layout** tab shows the hot loop of each switching converter: the
path the current jumps between when the switches change over. A smaller loop
rings less and radiates less.

- The list gives each converter's loop inductance, the largest first. Give the
  converter a **Loop limit** on the power tree to have it judged.
- The board shows the loop's path and the current density for 1 A in the loop,
  per net and layer. **Arrows** adds the direction of the current.
- **Capacitors** gives each one's share of the current. Select one for the loop
  through it alone and the loop without it. The plot shows how the shares move
  with frequency.
- **Findings** names a change that makes the loop at least 5 % smaller, with the
  predicted inductance: a capacitor on a free footprint, two capacitors
  exchanged, more vias at the return pads, or a return plane on the next layer.
- **Copper over frequency** gives the loop's inductance and resistance, and
  **On the same nets, not in the loop** the capacitors that do not take part.

It needs each converter's return pins and switching frequency. Without models of
the capacitors, the shares follow from the copper alone and exchanging
capacitors is not tried.

## Script the studio from the browser

While Simulation Studio is open, the browser console has a
`window.prismSimStudio` object that performs the same operations as the
interface, as the signed-in user. For example:

```js
const s = await prismSimStudio.newSetup("Max load", { seed: "inferred" });
await prismSimStudio.updateElement(s.setup_id, "load:u1-0v9", { values: { current_a: 3 } });
await prismSimStudio.validate(s.setup_id);
await prismSimStudio.preflight(s.setup_id);
await prismSimStudio.submit(s.setup_id);
```

`readiness(setupId)` returns what the tree still lacks, each fact with its key
and why it is needed. `setFact(setupId, key, value, provenance)` enters one:

```js
await prismSimStudio.setFact(s.setup_id, "loads/u1-0v9/step", { amplitude_a: 2, rise_time_s: 1e-8 });
await prismSimStudio.setFact(s.setup_id, "part_facts/main:U1/max_junction_c", 105, { source: "datasheet" });
```

`runAll(setupId)` starts every analysis that is ready and has no current
result, and `signoff(setupId)` returns the sign-off report.

For the impedance checks, `prismSimStudio.refreshImpedance(setupId)` builds
one check per rail (`z-<rail>`), `submit(setupId, "z-3v3")` runs one,
`results(runId)` and `findings(runId)` read it, and
`whatIf(runId, operations)` reruns it with a change to its parts without
saving the change.

Elements are named `kind:id`, such as `rail:3v3`, `converter:u3-3v3`,
`load:u1-0v9` or `source:j1-20v0`. `prismSimStudio.tree(setupId)` shows the
names in a setup.

## Limits

- The impedance sweep starts at 1 kHz.
- Decoupling, Droop, Thermal and Converter layout need a simulation engine that
  has them. With an older engine their runs fail.
- Converter layout looks at buck and boost converters.
- Prism keeps a limited number of runs per setup and deletes older ones
  automatically. Ask your administrator if you need runs kept longer.
