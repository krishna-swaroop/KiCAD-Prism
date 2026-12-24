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
- **Impedance** and **Plane noise**: does each load see a low enough impedance,
  and which plane resonances are behind it?
- **Decoupling**: which capacitors matter, and which set would do?
- **Droop**: how far does the voltage dip when a load's current steps?
- **Thermal**: how hot do the parts and the board get?
- **Converter layout**: how tight is each switching converter's hot loop, and
  which capacitor carries its current?

Each tab shows the verdicts and the findings, with the curves and the board
behind them. A finding can hold fixes with their predicted effect. They are
proposals: Prism never changes the board.

![Simulation Studio: Power integrity available, with Decoupling and Thermal with DC marked Planned](../../../assets/screenshots/simulation-studio.jpg)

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
2. Select **Power integrity**. Analyses marked **Planned** are not available yet.
3. Select **New setup**.
4. Enter a **Setup name**.
5. In **Start from**, choose **Inferred power tree** to begin with the power
   tree Prism reads from the netlist, or **Blank canvas** to build it
   yourself.
6. Select **Create**.

The setup uses the project's current revision. That revision's
[design data](/KiCAD-Prism/use/design-data/) must be ready before you can
run it.

## Build the power tree

The **Overview** tab shows the power tree as a canvas.

![The Overview tab of an OpenSwitch LAN969x setup: the power tree canvas from the 20 V input through its converters to the loads, and the Settings panel listing the rails to solve and the accuracy](../../../assets/screenshots/sim-setup.jpg)

- **Add elements** adds a **Source**, **Converter**, **Rail** or **Load**.
  Pick the part or net it belongs to from the board.
- Select an element to edit it in the inspector. Every fact about the board's
  power is entered there, on the element it belongs to:
  - a rail: its voltage, tolerance, ripple limit and allowed drop, and the
    models and ratings of its **Capacitors**;
  - a load: its **Steady** current, its fastest current step and rise time, its
    heat and its highest temperatures;
  - a converter: its rails, type (**Switching (efficiency)** or **Linear
    (passes its current)**), efficiency, switching frequency, current rating,
    output impedance and heat;
  - a source: its output impedance and current rating.
- The word beside a value says where it came from: **User**, **Datasheet**,
  **Measured**, **Project** or **Assumed**. Select it to change the source or
  add a note, such as the datasheet page.
- **Infer** fills an empty canvas from the netlist (`Shift+I`). On a canvas
  that already has elements, choose **Add missing** to keep your elements and
  values, or **Replace tree**, which discards the currents and efficiencies
  you set.
- **Inference notes** lists what the inference could not work out on its own.
- **Arrange** lays the tree out again (`A`).
- **Sign-off** shows whether the board passes; see
  [Sign off the board](#sign-off-the-board).
- **Missing** lists each question (DC drop, impedance, decoupling, droop,
  thermal, converter layout and sign-off), whether the tree can answer it, and
  the facts it still needs. Select a question to see only its facts, and a fact to open its field.
  **Accept** takes a value the netlist proposes. A number on an element of the
  canvas counts the facts it lacks.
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

## Check and run

The header has three steps, left to right:

1. **Validate** checks the setup for missing or inconsistent values.
2. **Pre-flight** checks that the solver can run it against this board.
3. **Run** freezes this revision of the setup and queues the DC drop run.
   The other tabs have their own **Run**.

Validate and Pre-flight run by themselves after each save, and you can run
them again from their buttons. **Run** is available once Pre-flight passes.
Any problems from the last check are listed in the issues button; select one
to jump to the element it concerns.

If the revision's design data is still being prepared, the run fails with a
message asking you to run again when it is ready.

## Sign off the board

**Overview** also shows where the board stands. Each rail and part carries a
mark for every question that applies to it: **DC** (DC drop), **Z**
(impedance), **Caps** (decoupling), **Droop**, **Heat** (thermal) and **Loop**
(converter layout). Hover a mark for its worst margin and the reason. Select it
to open that question's tab at the rail.

| State | Meaning |
|---|---|
| Pass | The latest run meets every limit, and no limit or fact is missing |
| Fail | The latest run breaks a limit |
| Not judged | A limit or fact is missing, or the run gave no verdict |
| Not run | There is no run yet |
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
- **Findings** from all the runs, the worst first. Select one to open it.
  Findings of a run that is out of date say so.
- **Assumed values**: every value the results use whose source is
  **Assumed**. Select one to open its field.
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

### DC drop

Open the **DC drop** tab. It shows a spinner while a run is queued or
running. With more than one run, pick the one to show from the run list.

![Results for the same board: the copper coloured by voltage on the +0V9 rail with its scale, a power-flow chart from the input through each rail to the loads and losses, and the Loads table with each load's drop, supply and return share against its budget](../../../assets/screenshots/sim-results.jpg)

- The board view colours the copper by voltage drop, current density or power
  density, with optional current arrows. **Colours and arrows** adjusts how
  they look.
- **Checks** in the side panel lists each load's drop, its limit, its worst pin
  and its verdict, then the findings. Results from before these checks existed
  open without it.
- **Drop budget** in the analysis drawer shows where a rail's millivolts go:
  the copper of each layer, the vias and the series parts, on the supply and
  on the return.
- **Hot spots** lists where the current density is highest, with the copper
  width there. Select a row, or its number on the board, to see it. **Vias**
  lists the current in each via against its limit.
- The analysis drawer also has the power budget (supply, converter loss, copper
  loss), via currents, convergence, and a **Profile**: draw a line on the
  copper to plot the field along it.
- **Back to setup** returns to the setup that produced the run.

<div class="prism-pair">

![Current density on the copper with current arrows, and the arrow scale](../../../assets/screenshots/sim-results-current.jpg)

![The Rails tab: each rail's voltage, current, copper loss, peak density, worst load and worst drop against its budget](../../../assets/screenshots/sim-results-rails.jpg)

</div>

## Check impedance

The **Impedance** tab checks each rail with loads. The first time, select
**Impedance checks from the tree**; afterwards the refresh button rebuilds
them. Prism also keeps the checks in step with the tree at every save, and
keeps the targets you set.

Prism solves the bare board once per rail, with a port at each load, at the
regulator and at every two-pin footprint between the rail and ground, fitted
or not. Each part's model is then attached to that solution, so changing a
part reruns in seconds.

![The Impedance tab on Cynthion's +1V1 rail: IC1's impedance with parts and without derating against a 50 mΩ target from 1 to 100 MHz, findings pinned on the curve, the nine decoupling parts ranked by what removing each costs (models from Samsung's published data for their part numbers), and the plane voltage on In3.Cu at 99.2 MHz](../../../assets/screenshots/sim-impedance.jpg)

- The rail list shows each rail's worst margin to its targets.
- The chart plots a load's impedance **With parts**, **Without derating**, on
  the **Bare board**, and its **Target**, with the findings pinned on it.
  Below the chart, **Board at** shows the plane voltage for 1 A drawn by the
  load, at the worst finding's frequency; select a point on the chart to
  pick another. The board shows one copper layer at a time from above,
  starting on the rail's plane; pick another layer in its corner. Drag to
  turn the board and scroll to zoom; the blue **Z** on the axes returns to
  the view from above.
- **Parts** lists every two-pin part between the rail and ground, with its
  value and model, and after a run, how much the margin drops if each is
  removed. **Findings** lists what the check found, such as a load over its
  target or an anti-resonance between two parts. **Target** shows what the load
  is judged against: the rail's ripple limit divided by the load's current
  step, up to the frequency its rise time reaches. To judge a load against
  another impedance, set its **Own impedance target** on the power tree.

### Give parts a model

A part without a model is **open**: the check leaves its footprint empty.
Select the rail on the **Overview** tab and open the part under **Capacitors**
to give it a capacitance, ESR and ESL, and optionally its dielectric and how
its capacitance falls with voltage and temperature. The capacitance starts
from the part's value when the value states one; ESR and ESL come from the part's datasheet and
are never filled in for you. Parts with the same value and footprint are
listed together and share a model; **Applies to** picks one of them. In
**Parts**, a model whose capacitance is more than a factor of two from the
part's value is marked.

The rail's regulator is listed above the parts; a rail fed straight from the
board's input lists the part where the supply enters as its **source**. A
switching regulator whose output reaches the rail through its inductor has
its port at the inductor's output, against the regulator's ground pins.
Without a model its port is left open, so nothing holds the impedance down
at low frequency. Under **Output impedance** on the converter or source, give
it a **Network** model (R0, L out, R flat and L skew, from its output
impedance) or an **AVP** model (the droop resistance inside the control loop's band,
and the loop's band) from its datasheet or a measurement.

A part can also take its model from the vendor's file: in its editor choose
**File** and pick a Touchstone file (`.s2p`, with how it was measured,
series-through or shunt-through) or a SPICE netlist of R, L and C elements
(`.cir`, `.lib`, `.mod`, with its subcircuit when the file holds several).
Prism stores the file with the project and the setup pins its exact
contents, so a later run reads the same file. A file model holds its own
DC-bias behaviour: use the vendor's file for the rail's voltage.

## Read the plane noise

The **Plane noise** tab lists each rail's plane resonances (modes), with
their frequency, quality factor and the load where each is strongest, and the
coupling between loads. Select a mode to see its voltage on the board.

## Improve the decoupling

The **Decoupling** tab shows what each capacitor of a rail is worth. It uses
the rail's impedance check and needs the same facts.

- The curves compare each load's impedance as fitted with the target, with the
  last what-if, and with the set the search proposes.
- The table lists the capacitors, the one that costs most to remove first:
  the margin lost without it, the band it works in, its loop inductance to the
  load and its capacitance at the rail's voltage. **Idle** marks one that can
  be removed alone without losing margin. Several idle capacitors together may
  still matter, so try them as a what-if first.
- **Findings** ends with single changes that help. **Use** puts one in the
  what-if.
- **What-if** removes or swaps capacitors on the sites you pick. **Run
  what-if** scores the changed set beside the fitted one, without changing the
  setup.
- **Search** looks for a set that meets the target with the fewest parts, part
  types, area or cost, or for the best margin with a set number of parts. It
  uses the capacitors listed under **Board** on the **Overview** tab.
- **Trade-off** plots each set the search kept: how many parts it takes against
  its worst margin. Select a point to load its changes into the what-if.

## Check the droop

The **Droop** tab shows each load's voltage when its current steps, and in the
worst pattern of steps the rail can meet.

- The table gives the droop, overshoot and margin of both cases.
- **Load step** and **Worst case** pick the waveform. **Edge** shows the first
  nanoseconds of a step, and **Deepest dip** the stretch around the lowest point
  of the worst case. **Settle** shows the voltage until it is steady. Drag on a
  chart to zoom in further.
- **Resonances behind it** lists the resonances that make the droop. Select a
  frequency to open it in the **Impedance** tab.
- **Capacitor ripple current** compares each capacitor's current with its
  rating.
- **Fit quality** says how closely the model behind the waveforms follows the
  impedance.

## Check the temperature

The **Thermal** tab shows how hot each part and the board get.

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

- The list on the left gives each converter's loop inductance, the largest
  first. Give the converter a highest loop inductance to have it judged; without
  one it stays **Not judged**.
- **Findings** names a change that makes the loop at least 5 % smaller, with the
  predicted inductance: a capacitor on a free footprint, two capacitors
  exchanged, more vias at the return pads, or a return plane on the next layer.
- The table shows, for each capacitor, its share of the current, the loop
  through it alone, the loop without it, and its distance from the switches. The
  chart shows how the shares move with frequency.
- The board shows the loop's path and the current density for 1 A in the loop,
  per net and layer.
- **Details** shows the inductance and resistance over frequency, and the
  capacitors that sit on the same nets but not in this loop.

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

- The impedance sweep starts at 30 kHz.
- Decoupling, Droop, Thermal and Converter layout need a simulation engine that
  has them. With an older engine their runs fail.
- Converter layout looks at buck and boost converters.
- Prism keeps a limited number of runs per setup and deletes older ones
  automatically. Ask your administrator if you need runs kept longer.
