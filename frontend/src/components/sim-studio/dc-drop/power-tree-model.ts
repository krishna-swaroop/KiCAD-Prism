import type { Converter, Efficiency, Load, LoadStep, PartFacts, Provenance, Rail, SimSetup, Source, Terminal } from "../types";

import { BOARD_ID, type BoardIndex, compareNatural, netLeaf, railVoltage } from "./board-index";
import { efficiencyProblem } from "./efficiency";
import { dcAnalysis, editDcAnalysis } from "./settings";
import { factAt, provenanceUnder, putFact, putProvenance, withoutFacts } from "./tree-facts";

/**
 * The power tree on the setup canvas, and every edit it allows, as pure
 * functions over (setup, layout). The canvas and `window.prismSimStudio` both
 * go through these, so a script can build exactly what a click builds.
 *
 * Complete elements live in the setup document (rails, sources, converters,
 * loads and their terminals). An element that is still missing its part, net
 * or rail cannot be written there, so it waits in the layout as `pending`
 * and moves into the setup as soon as it is complete.
 */

export type ElementKind = "source" | "rail" | "converter" | "load";
export const ELEMENT_KINDS: readonly ElementKind[] = ["source", "rail", "converter", "load"];

export interface ElementValues {
    voltage_v?: number;
    tolerance_pct?: number;
    dc_drop_pct?: number;
    ripple_pct?: number;
    min_v?: number;
    max_v?: number;
    current_a?: number;
    step?: LoadStep;
    converter_kind?: "switching" | "linear";
    efficiency?: Efficiency;
    quiescent_current_a?: number;
    max_output_current_a?: number;
    switching_hz?: number;
    max_loop_inductance_h?: number;
    output_inductance_h?: number;
    control_bandwidth_hz?: number;
    input_step?: LoadStep;
}

/** Where each value of an element lives under it, as the end of its fact key. */
const VALUE_FIELDS: Record<ElementKind, Partial<Record<keyof ElementValues, string>>> = {
    source: {},
    rail: {
        voltage_v: "voltage_v", tolerance_pct: "tolerance_pct", dc_drop_pct: "limits/dc_drop_pct", ripple_pct: "limits/ripple_pct",
        min_v: "limits/min_v", max_v: "limits/max_v",
    },
    load: { current_a: "current_a", step: "step" },
    converter: {
        converter_kind: "kind", efficiency: "efficiency", quiescent_current_a: "quiescent_current_a", max_output_current_a: "max_output_current_a", switching_hz: "switching_hz", max_loop_inductance_h: "max_loop_inductance_h", output_inductance_h: "output_inductance_h", control_bandwidth_hz: "control_bandwidth_hz", input_step: "input_step",
    },
};

const COLLECTIONS = { source: "sources", rail: "rails", load: "loads", converter: "converters" } as const;

/** The key of an element's fact: its value's provenance key. */
export const factKey = (kind: ElementKind, id: string, field: string) => `${COLLECTIONS[kind]}/${id}/${field}`;

/** What a user sets on an element; rails are named by rail id. */
export interface ElementPatch {
    component?: string;
    net?: string;
    rail?: string;
    input_rail?: string;
    output_rail?: string;
    values?: ElementValues;
    /** Where the values came from; `user` when left out. */
    source?: Provenance["source"];
    note?: string;
}

export interface PendingElement extends ElementPatch {
    id: string;
    kind: ElementKind;
    /** Where values it had in the setup came from, by field, until it is back there. */
    provenance?: Record<string, Provenance>;
}

export interface Point {
    x: number;
    y: number;
}

export interface InferenceNote {
    severity: "warning" | "error";
    code: string;
    message: string;
    refs: string[];
}

export interface CanvasLayout {
    version: 1;
    positions: Record<string, Point>;
    pending: PendingElement[];
    notes?: InferenceNote[];
}

export interface TreeState {
    setup: SimSetup;
    layout: CanvasLayout;
}

export type Need = "component" | "net" | "voltage" | "rail" | "input" | "output" | "current" | "efficiency" | "pads";

export interface TreeElement {
    /** `kind:id`, the canvas node id. */
    node: string;
    kind: ElementKind;
    id: string;
    pending: boolean;
    /** Refdes for parts, net for rails. */
    component?: string;
    net?: string;
    rail?: string;
    input_rail?: string;
    output_rail?: string;
    values: ElementValues;
    needs: Need[];
    /** Pads the element's terminal uses (supply side). */
    pins: string[];
    /** Rail in the analysis's solved set. */
    solved?: boolean;
    inferred?: boolean;
}

export interface TreeEdge {
    id: string;
    source: string;
    target: string;
}

export interface InferredTree {
    rails: Rail[];
    terminals: Terminal[];
    sources: Source[];
    loads: Load[];
    converters: Converter[];
    part_facts?: Record<string, PartFacts>;
    provenance?: Record<string, Provenance>;
    analysis_rails: string[];
    notes: InferenceNote[];
}

export const emptyLayout = (): CanvasLayout => ({ version: 1, positions: {}, pending: [] });

export function asLayout(value: unknown): CanvasLayout {
    const raw = (value ?? {}) as Partial<CanvasLayout>;
    return {
        version: 1,
        positions: raw.positions && typeof raw.positions === "object" ? raw.positions : {},
        pending: Array.isArray(raw.pending) ? raw.pending : [],
        ...(Array.isArray(raw.notes) ? { notes: raw.notes } : {}),
    };
}

export const nodeId = (kind: ElementKind, id: string) => `${kind}:${id}`;

export function parseNode(node: string): { kind: ElementKind; id: string } {
    const index = node.indexOf(":");
    const kind = node.slice(0, index) as ElementKind;
    if (index < 1 || !ELEMENT_KINDS.includes(kind)) throw new Error(`Not a power-tree element: ${node}`);
    return { kind, id: node.slice(index + 1) };
}

const refOf = (component?: string) => (component ? component.slice(component.indexOf(":") + 1) : undefined);
/** A net or part reference without its board. */
export const netOf = (net: string) => net.slice(net.indexOf(":") + 1);
const clone = <T>(value: T): T => structuredClone(value);

export function slug(text: string, taken: Iterable<string>): string {
    const used = new Set(taken);
    const base = (text.toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^[-._]+|[-._]+$/g, "") || "item").slice(0, 72);
    let candidate = base;
    for (let counter = 2; used.has(candidate); counter += 1) candidate = `${base}-${counter}`;
    return candidate;
}

/** An element's values as the setup holds them. */
function valuesOf(setup: SimSetup, kind: ElementKind, id: string): ElementValues {
    return Object.fromEntries(Object.entries(VALUE_FIELDS[kind]).flatMap(([name, field]) => {
        const value = factAt(setup, factKey(kind, id, field));
        return value === undefined ? [] : [[name, value]];
    }));
}

/** Set an element's values with where they came from. */
function applyValues(setup: SimSetup, kind: ElementKind, id: string, values: ElementValues | undefined, from: (field: string) => Provenance) {
    checkValues(values);
    for (const [name, field] of Object.entries(VALUE_FIELDS[kind])) {
        if (values && name in values) putFact(setup, factKey(kind, id, field), values[name as keyof ElementValues], from(field));
    }
}

function checkValues(values: ElementValues = {}) {
    const { voltage_v, current_a, efficiency, step, min_v, max_v } = values;
    if ("voltage_v" in values && !(voltage_v! > 0)) throw new Error("A rail's voltage must be above 0 V.");
    if ("current_a" in values && !(current_a! >= 0)) throw new Error("A load's current cannot be negative.");
    const wrong = efficiency !== undefined && efficiencyProblem(efficiency);
    if (wrong) throw new Error(wrong);
    if (step && !(step.amplitude_a > 0 && step.rise_time_s > 0)) throw new Error("A current step needs an amplitude and a rise time above 0.");
    if (min_v !== undefined && max_v !== undefined && min_v >= max_v) throw new Error("The lowest voltage must be below the highest.");
}

const givenBy = (patch: ElementPatch): Provenance => ({ source: patch.source ?? "user", ...(patch.note ? { note: patch.note } : {}) });

// --- reading -------------------------------------------------------------------

export function treeOf({ setup, layout }: TreeState): { elements: TreeElement[]; edges: TreeEdge[] } {
    const elements: TreeElement[] = [];
    const terminal = (id: string) => setup.terminals.find((item) => item.id === id);
    const solved = new Set(dcAnalysis(setup)?.rails ?? []);
    const outputs = new Set(setup.converters.map((item) => item.output_source));
    const sourceById = new Map(setup.sources.map((item) => [item.id, item]));

    for (const rail of setup.rails) {
        elements.push({
            node: nodeId("rail", rail.id), kind: "rail", id: rail.id, pending: false,
            net: netOf(rail.net), values: valuesOf(setup, "rail", rail.id),
            needs: [], pins: [], solved: solved.has(rail.id), inferred: rail.inferred,
        });
    }
    for (const source of setup.sources) {
        if (outputs.has(source.id)) continue;
        elements.push({
            node: nodeId("source", source.id), kind: "source", id: source.id, pending: false,
            component: refOf(source.component), rail: source.rail, values: {},
            needs: [], pins: terminal(source.terminal)?.positive ?? [],
        });
    }
    for (const converter of setup.converters) {
        const output = sourceById.get(converter.output_source);
        const kind = converter.kind ?? "switching";
        elements.push({
            node: nodeId("converter", converter.id), kind: "converter", id: converter.id, pending: false,
            component: refOf(converter.component), input_rail: converter.input_rail, output_rail: output?.rail,
            values: { converter_kind: kind, ...valuesOf(setup, "converter", converter.id) },
            needs: kind === "switching" && converter.efficiency === undefined ? ["efficiency"] : [],
            pins: terminal(converter.input_terminal)?.positive ?? [],
        });
    }
    for (const load of setup.loads) {
        elements.push({
            node: nodeId("load", load.id), kind: "load", id: load.id, pending: false,
            component: refOf(load.component), rail: load.rail, values: valuesOf(setup, "load", load.id),
            // 0 A is a placeholder until someone says it is so.
            needs: load.current_a > 0 || setup.provenance?.[factKey("load", load.id, "current_a")] ? [] : ["current"], pins: terminal(load.terminal)?.positive ?? [],
        });
    }
    for (const item of layout.pending) {
        elements.push({
            node: nodeId(item.kind, item.id), kind: item.kind, id: item.id, pending: true,
            component: item.component, net: item.net, rail: item.rail,
            input_rail: item.input_rail, output_rail: item.output_rail, values: { ...item.values },
            needs: pendingNeeds(item), pins: [],
        });
    }

    const edges: TreeEdge[] = [];
    const rails = new Set(setup.rails.map((rail) => rail.id));
    const link = (source: string, target: string) => edges.push({ id: `${source}->${target}`, source, target });
    for (const element of elements) {
        if ((element.kind === "source") && element.rail && rails.has(element.rail)) link(element.node, nodeId("rail", element.rail));
        if (element.kind === "load" && element.rail && rails.has(element.rail)) link(nodeId("rail", element.rail), element.node);
        if (element.kind === "converter") {
            if (element.input_rail && rails.has(element.input_rail)) link(nodeId("rail", element.input_rail), element.node);
            if (element.output_rail && rails.has(element.output_rail)) link(element.node, nodeId("rail", element.output_rail));
        }
    }
    return { elements, edges };
}

function pendingNeeds(item: PendingElement): Need[] {
    const needs: Need[] = [];
    if (item.kind === "rail") {
        if (!item.net) needs.push("net");
        if (!(item.values?.voltage_v && item.values.voltage_v > 0) && !(item.net && railVoltage(item.net))) needs.push("voltage");
        return needs;
    }
    if (!item.component) needs.push("component");
    if (item.kind === "converter") {
        if (!item.input_rail) needs.push("input");
        if (!item.output_rail) needs.push("output");
    } else if (!item.rail) {
        needs.push("rail");
    }
    if (needs.length === 0) needs.push("pads");
    return needs;
}

export const NEED_LABELS: Record<Need, string> = {
    component: "Assign a part",
    net: "Assign a net",
    voltage: "Set the voltage",
    rail: "Connect a rail",
    input: "Connect the input rail",
    output: "Connect the output rail",
    current: "Set the current",
    efficiency: "Set the efficiency",
    pads: "The part has no pads on that rail",
};

// --- editing -------------------------------------------------------------------

export function addElement(
    state: TreeState, board: BoardIndex, kind: ElementKind, init: ElementPatch = {}, position?: Point,
): { state: TreeState; node: string } {
    const next = clone(state);
    const taken = [...next.layout.pending.map((item) => item.id), ...idsOf(next.setup, kind)];
    const id = slug(`new-${kind}`, taken);
    next.layout.pending.push({ id, kind, ...clone(init), values: { ...init.values } });
    if (position) next.layout.positions[nodeId(kind, id)] = position;
    return settle(next, board, nodeId(kind, id));
}

/** What a pick list puts on the canvas (see `candidates.ts`): a kind, its part or net, and its rails by net. */
export interface PlacedPick {
    kind: ElementKind;
    component?: string;
    net?: string;
    voltage_v?: number;
    rail_net?: string;
    input_net?: string;
    output_net?: string;
    converter_kind?: "switching" | "linear";
}

/**
 * Place a picked element filled in: its rails by net become the canvas's
 * rails, added first when missing (a rail whose voltage cannot be read waits
 * pending, and the element with it). `at` places the element; a rail it adds
 * goes beside it.
 */
export function addPicked(state: TreeState, board: BoardIndex, pick: PlacedPick, at?: Point): { state: TreeState; node: string } {
    let current = state;
    const railFor = (net: string | undefined, beside: Point | undefined): string | undefined => {
        if (!net) return undefined;
        const existing = current.setup.rails.find((rail) => netOf(rail.net) === net);
        if (existing) return existing.id;
        const added = addElement(current, board, "rail", { net }, beside);
        current = added.state;
        const { id } = parseNode(added.node);
        return current.setup.rails.some((rail) => rail.id === id) ? id : undefined;
    };
    const offset = (dx: number) => (at ? { x: at.x + dx, y: at.y } : undefined);
    if (pick.kind === "rail") {
        if (!pick.net) return addElement(current, board, "rail", {}, at);
        const existing = current.setup.rails.find((rail) => netOf(rail.net) === pick.net);
        if (existing) return { state: current, node: nodeId("rail", existing.id) };
        return addElement(current, board, "rail", { net: pick.net, values: pick.voltage_v ? { voltage_v: pick.voltage_v } : {} }, at);
    }
    if (pick.kind === "converter") {
        const input_rail = railFor(pick.input_net, offset(-300));
        const output_rail = railFor(pick.output_net, offset(300));
        return addElement(current, board, "converter", {
            ...(pick.component ? { component: pick.component } : {}),
            ...(input_rail ? { input_rail } : {}),
            ...(output_rail ? { output_rail } : {}),
            values: pick.converter_kind ? { converter_kind: pick.converter_kind } : {},
        }, at);
    }
    const rail = railFor(pick.rail_net, offset(pick.kind === "source" ? 300 : -300));
    return addElement(current, board, pick.kind, {
        ...(pick.component ? { component: pick.component } : {}),
        ...(rail ? { rail } : {}),
    }, at);
}

/** Change an element's part, net, rails or values; the result may move it into the setup. */
export function updateElement(state: TreeState, board: BoardIndex, node: string, patch: ElementPatch): { state: TreeState; node: string } {
    const next = clone(state);
    const { kind, id } = parseNode(node);
    const pending = next.layout.pending.find((item) => item.kind === kind && item.id === id);
    if (pending) {
        const { source: _source, note: _note, values, ...fields } = patch;
        checkValues(values);
        const provenance = { ...pending.provenance };
        for (const [name, field] of Object.entries(VALUE_FIELDS[kind])) if (values && name in values) provenance[field] = givenBy(patch);
        Object.assign(pending, { ...fields, values: { ...pending.values, ...values }, ...(Object.keys(provenance).length ? { provenance } : {}) });
        return settle(next, board, node);
    }
    const setup = next.setup;
    if (kind === "rail") {
        const rail = must(setup.rails.find((item) => item.id === id), node);
        if (patch.net !== undefined) rail.net = board.netRef(patch.net);
        if (patch.values?.voltage_v !== undefined) delete rail.inferred;
    } else if (kind === "source") {
        const source = must(setup.sources.find((item) => item.id === id), node);
        const component = patch.component ?? refOf(source.component);
        const rail = patch.rail ?? source.rail;
        if (patch.component !== undefined || patch.rail !== undefined) {
            setTerminal(setup, source.terminal, pinsFor(board, setup, must(component, node), rail, "supply"), board.groundPins(component!));
            source.rail = rail;
            source.component = `${BOARD_ID}:${component}`;
            putProvenance(setup, factKey(kind, id, "terminal"), givenBy(patch));
        }
    } else if (kind === "load") {
        const load = must(setup.loads.find((item) => item.id === id), node);
        const component = patch.component ?? refOf(load.component);
        const rail = patch.rail ?? load.rail;
        if (patch.component !== undefined || patch.rail !== undefined) {
            setTerminal(setup, load.terminal, pinsFor(board, setup, must(component, node), rail, "supply"), board.groundPins(component!));
            load.rail = rail;
            load.component = `${BOARD_ID}:${component}`;
            putProvenance(setup, factKey(kind, id, "terminal"), givenBy(patch));
        }
    } else {
        const converter = must(setup.converters.find((item) => item.id === id), node);
        const output = must(setup.sources.find((item) => item.id === converter.output_source), node);
        const component = must(patch.component ?? refOf(converter.component), node);
        const inputRail = patch.input_rail ?? converter.input_rail;
        const outputRail = patch.output_rail ?? output.rail;
        if (patch.component !== undefined || patch.input_rail !== undefined || patch.output_rail !== undefined) {
            const ground = board.groundPins(component);
            setTerminal(setup, converter.input_terminal, pinsFor(board, setup, component, inputRail, "supply"), ground);
            setTerminal(setup, output.terminal, pinsFor(board, setup, component, outputRail, "output"), ground);
            converter.component = output.component = `${BOARD_ID}:${component}`;
            converter.input_rail = inputRail;
            output.rail = outputRail;
            putProvenance(setup, factKey("source", output.id, "terminal"), givenBy(patch));
        }
    }
    applyValues(setup, kind, id, patch.values, () => givenBy(patch));
    if (kind === "converter") dropUnusedValues(setup, id);
    return { state: next, node };
}

/** Draw an edge: source→rail, rail→converter (its input), converter→rail (its output), rail→load. */
export function connect(state: TreeState, board: BoardIndex, from: string, to: string): { state: TreeState; node: string } {
    const a = parseNode(from);
    const b = parseNode(to);
    if (a.kind === "source" && b.kind === "rail") return updateElement(state, board, from, { rail: committedRail(state, b.id) });
    if (a.kind === "rail" && b.kind === "converter") return updateElement(state, board, to, { input_rail: committedRail(state, a.id) });
    if (a.kind === "converter" && b.kind === "rail") return updateElement(state, board, from, { output_rail: committedRail(state, b.id) });
    if (a.kind === "rail" && b.kind === "load") return updateElement(state, board, to, { rail: committedRail(state, a.id) });
    if (b.kind === "rail" && (a.kind === "load" || a.kind === "converter")) return connect(state, board, to, from);
    throw new Error(`A ${a.kind} cannot feed a ${b.kind}.`);
}

function committedRail(state: TreeState, id: string): string {
    if (!state.setup.rails.some((rail) => rail.id === id)) throw new Error("Give the rail a net and voltage before connecting it.");
    return id;
}

/** Remove an element; anything that hung off a removed rail waits as pending, unconnected. */
export function removeElement(state: TreeState, node: string): TreeState {
    const next = clone(state);
    const { kind, id } = parseNode(node);
    const setup = next.setup;
    delete next.layout.positions[node];
    const before = next.layout.pending.length;
    next.layout.pending = next.layout.pending.filter((item) => !(item.kind === kind && item.id === id));
    if (next.layout.pending.length !== before) return next;

    if (kind === "rail") {
        for (const element of treeOf(next).elements) {
            if (element.pending) continue;
            const touches = element.rail === id || element.input_rail === id || element.output_rail === id;
            if (!touches || element.kind === "rail") continue;
            demote(next, element, id);
        }
        // demote() replaced next.setup; edit the current one.
        next.setup.rails = next.setup.rails.filter((rail) => rail.id !== id);
        dropRailFromAnalyses(next.setup, id);
    } else if (kind === "source") {
        const source = must(setup.sources.find((item) => item.id === id), node);
        setup.sources = setup.sources.filter((item) => item.id !== id);
        dropTerminals(setup, source.terminal, source.sense_terminal);
    } else if (kind === "load") {
        const load = must(setup.loads.find((item) => item.id === id), node);
        setup.loads = setup.loads.filter((item) => item.id !== id);
        dropTerminals(setup, load.terminal);
    } else {
        const converter = must(setup.converters.find((item) => item.id === id), node);
        const output = setup.sources.find((item) => item.id === converter.output_source);
        setup.converters = setup.converters.filter((item) => item.id !== id);
        setup.sources = setup.sources.filter((item) => item.id !== converter.output_source);
        dropTerminals(setup, converter.input_terminal, output?.terminal, output?.sense_terminal);
        next.setup = withoutFacts(next.setup, factKey("source", converter.output_source, ""));
    }
    next.setup = withoutFacts(next.setup, factKey(kind, id, ""));
    return next;
}

/** Remove those of `ids` that nothing uses. */
function dropTerminals(setup: SimSetup, ...ids: (string | undefined)[]) {
    const used = new Set([
        ...setup.sources.flatMap((s) => [s.terminal, s.sense_terminal]), ...setup.loads.map((l) => l.terminal),
        ...setup.converters.map((c) => c.input_terminal), ...setup.probes.map((p) => p.terminal),
    ]);
    setup.terminals = setup.terminals.filter((t) => !ids.includes(t.id) || used.has(t.id));
}

/** The setup with a source regulating between these pins, or at its output again. */
export function withSense(setup: SimSetup, sourceId: string, pins: { positive: string[]; reference: string[] } | null): SimSetup {
    const next = clone(setup);
    const source = must(next.sources.find((item) => item.id === sourceId), sourceId);
    const before = source.sense_terminal;
    delete source.sense_terminal;
    dropTerminals(next, before);
    if (pins) source.sense_terminal = addTerminal(next, `${sourceId.replace(/-out$/, "")}-sense`, pins.positive, pins.reference);
    putProvenance(next, factKey("source", sourceId, "sense_terminal"), pins ? { source: "user" } : undefined);
    return next;
}

/** Take a rail out of every analysis; one that asked only about it goes, and what worked on that one. */
function dropRailFromAnalyses(setup: SimSetup, railId: string) {
    const gone = new Set<string>();
    for (const item of setup.analyses) {
        if (!("rails" in item) || !item.rails) continue;
        const rails = (item.rails as string[]).filter((rail) => rail !== railId);
        if (item.kind === "pi-ac") {
            if (!rails.length) gone.add(item.id);
            item.loads = item.loads.filter((load) => load.rail !== railId);
        }
        item.rails = rails;
    }
    setup.analyses = setup.analyses.filter((item) => !gone.has(item.id) && !("impedance" in item && gone.has(item.impedance as string)));
}

/** Move a committed element back to pending, without the given rail. */
function demote(state: TreeState, element: TreeElement, rail: string) {
    const position = state.layout.positions[element.node];
    const provenance = provenanceUnder(state.setup, factKey(element.kind, element.id, ""));
    const removed = removeElement(state, element.node);
    state.setup = removed.setup;
    state.layout.pending = removed.layout.pending;
    const clear = (value?: string) => (value === rail ? undefined : value);
    const pendingIds = [...state.layout.pending.map((item) => item.id), ...idsOf(state.setup, element.kind)];
    const id = pendingIds.includes(element.id) ? slug(element.id, pendingIds) : element.id;
    state.layout.pending.push({
        id, kind: element.kind, component: element.component,
        rail: clear(element.rail), input_rail: clear(element.input_rail), output_rail: clear(element.output_rail),
        values: element.values, ...(Object.keys(provenance).length ? { provenance } : {}),
    });
    delete state.layout.positions[element.node];
    if (position) state.layout.positions[nodeId(element.kind, id)] = position;
}

/** Include or leave out a rail from the analysis. */
export function setSolved(state: TreeState, railId: string, solved: boolean): TreeState {
    const next = clone(state);
    const target = editDcAnalysis(next.setup);
    target.rails = solved
        ? [...new Set([...target.rails, railId])]
        : target.rails.filter((rail) => rail !== railId);
    return next;
}

/** Turn every complete pending element into setup entries. */
function settle(state: TreeState, board: BoardIndex, focus: string): { state: TreeState; node: string } {
    let node = focus;
    for (const kind of ELEMENT_KINDS) {
        for (const item of [...state.layout.pending.filter((entry) => entry.kind === kind)]) {
            const committed = commit(state, board, item);
            if (!committed) continue;
            state.layout.pending = state.layout.pending.filter((entry) => entry !== item);
            const from = nodeId(item.kind, item.id);
            const to = nodeId(item.kind, committed);
            if (state.layout.positions[from]) {
                state.layout.positions[to] = state.layout.positions[from];
                if (from !== to) delete state.layout.positions[from];
            }
            if (from === focus) node = to;
        }
    }
    return { state, node };
}

function commit(state: TreeState, board: BoardIndex, item: PendingElement): string | null {
    const setup = state.setup;
    const values = item.values ?? {};
    const from = (field: string): Provenance => item.provenance?.[field] ?? givenBy(item);
    if (item.kind === "rail") {
        const voltage = values.voltage_v ?? (item.net ? railVoltage(item.net) : null);
        if (!item.net || !voltage) return null;
        if (setup.rails.some((rail) => netOf(rail.net) === item.net)) throw new Error(`${item.net} is already a rail.`);
        const id = slug(netLeaf(item.net).replace(/^\+/, ""), setup.rails.map((rail) => rail.id));
        setup.rails.push({ id, net: board.netRef(item.net), voltage_v: voltage });
        if (values.voltage_v === undefined) putProvenance(setup, factKey("rail", id, "voltage_v"), { source: "project", note: `Net name ${item.net}` });
        applyValues(setup, "rail", id, values, from);
        editDcAnalysis(setup).rails.push(id);
        return id;
    }
    if (!item.component) return null;
    const ground = board.groundPins(item.component);
    if (item.kind === "converter") {
        if (!item.input_rail || !item.output_rail) return null;
        const input = pinsFor(board, setup, item.component, item.input_rail, "supply", false);
        const output = pinsFor(board, setup, item.component, item.output_rail, "output", false);
        if (!input.length || !output.length) return null;
        const id = slug(`${item.component}-${item.output_rail}`, setup.converters.map((c) => c.id));
        const sourceId = slug(`${id}-out`, setup.sources.map((s) => s.id));
        const component = `${BOARD_ID}:${item.component}`;
        const inTerminal = addTerminal(setup, `${id}-in`, input, ground);
        const outTerminal = addTerminal(setup, `${id}-out`, output, ground);
        setup.sources.push({ id: sourceId, rail: item.output_rail, terminal: outTerminal, component });
        const converter: Converter = {
            id, component, input_rail: item.input_rail, input_terminal: inTerminal, output_source: sourceId,
            kind: values.converter_kind ?? "switching",
        };
        setup.converters.push(converter);
        applyValues(setup, "converter", id, values, from);
        dropUnusedValues(setup, id);
        return id;
    }
    if (!item.rail) return null;
    const pins = pinsFor(board, setup, item.component, item.rail, "supply", false);
    if (!pins.length) return null;
    const component = `${BOARD_ID}:${item.component}`;
    if (item.kind === "source") {
        const id = slug(`${item.component}-${item.rail}`, setup.sources.map((s) => s.id));
        setup.sources.push({ id, rail: item.rail, terminal: addTerminal(setup, `${id}-in`, pins, ground), component });
        return id;
    }
    const id = slug(`${item.component}-${item.rail}`, setup.loads.map((l) => l.id));
    setup.loads.push({
        id, rail: item.rail, terminal: addTerminal(setup, `${id}-t`, pins, ground),
        current_a: 0, distribution: "uniform", component,
    });
    applyValues(setup, "load", id, values, from);
    return id;
}

/** A linear regulator passes its output current: it has no efficiency, inductor, switching frequency or hot loop. */
function dropUnusedValues(setup: SimSetup, converterId: string) {
    if (setup.converters.find((item) => item.id === converterId)?.kind !== "linear") return;
    for (const field of ["efficiency", "switching_hz", "max_loop_inductance_h", "output_inductance_h", "control_bandwidth_hz"]) putFact(setup, factKey("converter", converterId, field), undefined);
}

function pinsFor(
    board: BoardIndex, setup: SimSetup, component: string, railId: string, side: "supply" | "output", strict = true,
): string[] {
    const rail = setup.rails.find((item) => item.id === railId);
    if (!rail) {
        if (strict) throw new Error(`No rail ${railId}.`);
        return [];
    }
    const net = netOf(rail.net);
    const pins = side === "output" ? board.outputPins(component, net) : board.pinsOn(component, net);
    if (!pins.length && strict) throw new Error(`${component} has no pads on ${net}.`);
    return pins;
}

function addTerminal(setup: SimSetup, name: string, positive: string[], reference: string[]): string {
    const id = slug(name, setup.terminals.map((t) => t.id));
    setup.terminals.push({ id, positive, reference });
    return id;
}

function setTerminal(setup: SimSetup, id: string, positive: string[], reference: string[]) {
    const terminal = must(setup.terminals.find((item) => item.id === id), id);
    terminal.positive = positive;
    terminal.reference = reference;
}

function idsOf(setup: SimSetup, kind: ElementKind): string[] {
    if (kind === "rail") return setup.rails.map((item) => item.id);
    if (kind === "source") return setup.sources.map((item) => item.id);
    if (kind === "load") return setup.loads.map((item) => item.id);
    return setup.converters.map((item) => item.id);
}

function must<T>(value: T | undefined | null, what: string): T {
    if (value === undefined || value === null) throw new Error(`Nothing called ${what} in this setup.`);
    return value;
}

// --- the inferred tree ------------------------------------------------------------

/**
 * Bring the inferred tree into a setup. `replace` swaps the power tree for it
 * (settings stay); `add` keeps everything and adds what is missing, matching
 * rails by net and parts by (part, rail net).
 */
export function mergeInferred(state: TreeState, tree: InferredTree, mode: "replace" | "add"): TreeState {
    const next = clone(state);
    const setup = next.setup;
    next.layout.notes = tree.notes;
    if (mode === "replace") {
        setup.rails = clone(tree.rails);
        setup.terminals = clone(tree.terminals);
        setup.sources = clone(tree.sources);
        setup.loads = clone(tree.loads);
        setup.converters = clone(tree.converters);
        setup.probes = [];
        editDcAnalysis(setup).rails = [...tree.analysis_rails];
        next.layout = { version: 1, positions: {}, pending: [], notes: tree.notes };
        for (const collection of Object.values(COLLECTIONS)) next.setup = withoutFacts(next.setup, `${collection}/`);
        takeFacts(next.setup, tree, (_collection, id) => id);
        return next;
    }

    /** Inferred ids of what this adds -> their ids here, per collection. */
    const added = new Map<string, string>();
    const railByNet = new Map(setup.rails.map((rail) => [rail.net, rail.id]));
    const railMap = new Map<string, string>();
    const analysed = new Set(tree.analysis_rails);
    for (const rail of tree.rails) {
        const existing = railByNet.get(rail.net);
        if (existing) {
            railMap.set(rail.id, existing);
            continue;
        }
        const id = slug(rail.id, setup.rails.map((item) => item.id));
        railMap.set(rail.id, id);
        setup.rails.push({ ...clone(rail), id });
        added.set(`rails/${rail.id}`, id);
        if (analysed.has(rail.id)) editDcAnalysis(setup).rails.push(id);
    }
    const netOfRail = (id: string) => setup.rails.find((rail) => rail.id === id)?.net;
    const key = (component: string | undefined, rail: string) => `${component ?? ""}@${netOfRail(rail) ?? rail}`;
    const terminalMap = new Map<string, string>();
    const takeTerminal = (id: string) => {
        if (!terminalMap.has(id)) {
            const terminal = must(tree.terminals.find((item) => item.id === id), id);
            terminalMap.set(id, addTerminal(setup, id, [...terminal.positive], [...terminal.reference]));
        }
        return terminalMap.get(id)!;
    };
    const terminalsOf = ({ terminal, sense_terminal: sense }: Source) => ({ terminal: takeTerminal(terminal), ...(sense ? { sense_terminal: takeTerminal(sense) } : {}) });

    const outputs = new Set(tree.converters.map((item) => item.output_source));
    const haveSources = new Set(setup.sources.map((s) => key(s.component, s.rail)));
    for (const source of tree.sources) {
        if (outputs.has(source.id)) continue;
        const rail = railMap.get(source.rail)!;
        if (haveSources.has(key(source.component, rail))) continue;
        const id = slug(source.id, setup.sources.map((s) => s.id));
        setup.sources.push({ ...clone(source), id, rail, ...terminalsOf(source) });
        added.set(`sources/${source.id}`, id);
    }
    const haveConverters = new Set(setup.converters.map((c) => {
        const output = setup.sources.find((s) => s.id === c.output_source);
        return key(c.component, output?.rail ?? "");
    }));
    const treeSources = new Map(tree.sources.map((s) => [s.id, s]));
    for (const converter of tree.converters) {
        const output = must(treeSources.get(converter.output_source), converter.output_source);
        const outRail = railMap.get(output.rail)!;
        if (haveConverters.has(key(converter.component, outRail))) continue;
        const sourceId = slug(output.id, setup.sources.map((s) => s.id));
        setup.sources.push({ ...clone(output), id: sourceId, rail: outRail, ...terminalsOf(output) });
        const id = slug(converter.id, setup.converters.map((c) => c.id));
        added.set(`sources/${output.id}`, sourceId).set(`converters/${converter.id}`, id);
        setup.converters.push({
            ...clone(converter), id,
            input_rail: railMap.get(converter.input_rail)!, input_terminal: takeTerminal(converter.input_terminal), output_source: sourceId,
        });
    }
    const haveLoads = new Set(setup.loads.map((l) => key(l.component, l.rail)));
    for (const load of tree.loads) {
        const rail = railMap.get(load.rail)!;
        if (haveLoads.has(key(load.component, rail))) continue;
        const id = slug(load.id, setup.loads.map((l) => l.id));
        setup.loads.push({ ...clone(load), id, rail, terminal: takeTerminal(load.terminal) });
        added.set(`loads/${load.id}`, id);
    }
    takeFacts(setup, tree, (collection, id) => added.get(`${collection}/${id}`));
    return next;
}

/** Bring in what the project states about its parts, where the setup says nothing, and where the added values came from. */
function takeFacts(setup: SimSetup, tree: InferredTree, idOf: (collection: string, id: string) => string | undefined) {
    for (const [key, provenance] of Object.entries(tree.provenance ?? {})) {
        const [collection, id, ...field] = key.split("/");
        if (collection === "part_facts") {
            const value = tree.part_facts?.[id]?.[field[0] as keyof PartFacts];
            if (value !== undefined && factAt(setup, key) === undefined) putFact(setup, key, clone(value), provenance);
            continue;
        }
        const here = idOf(collection, id);
        if (here) putProvenance(setup, [collection, here, ...field].join("/"), provenance);
    }
}

// --- auto-arrange --------------------------------------------------------------

export const NODE_WIDTH = 220;
const COLUMN = 290;
const ROW = 136;
/** Loads side by side, once a rail feeds more than fit in one column. */
const LOAD_COLUMN = 250;
const loadRows = (count: number) => Math.min(count, Math.max(8, Math.ceil(Math.sqrt(count * 1.6))));

/**
 * Left to right by depth in the tree: sources, their rails, what each rail
 * feeds, the converters' rails, ... Each leaf takes the next row, a rail's
 * loads as a block of columns; a parent sits at the middle of its children.
 */
export function autoArrange(state: TreeState): TreeState {
    const { elements, edges } = treeOf(state);
    const children = new Map<string, string[]>();
    const parents = new Map<string, number>();
    for (const edge of edges) {
        children.set(edge.source, [...(children.get(edge.source) ?? []), edge.target]);
        parents.set(edge.target, (parents.get(edge.target) ?? 0) + 1);
    }
    const byNode = new Map(elements.map((element) => [element.node, element]));
    const order = (nodes: string[]) => [...nodes].sort((a, b) => rank(byNode.get(a)!) - rank(byNode.get(b)!) || compareNatural(a, b));
    const positions: Record<string, Point> = {};
    let row = 0;
    const place = (node: string, depth: number): number => {
        if (positions[node]) return positions[node].y;
        positions[node] = { x: depth * COLUMN, y: 0 };
        const below = order(children.get(node) ?? []).filter((child) => !positions[child]);
        if (below.length === 0) {
            positions[node].y = row * ROW;
            row += 1;
            return positions[node].y;
        }
        const loads = below.filter((child) => byNode.get(child)!.kind === "load");
        const ys = below.filter((child) => byNode.get(child)!.kind !== "load").map((child) => place(child, depth + 1));
        const rows = loadRows(loads.length);
        loads.forEach((child, index) => {
            const y = (row + (index % rows)) * ROW;
            positions[child] = { x: (depth + 1) * COLUMN + Math.floor(index / rows) * LOAD_COLUMN, y };
            ys.push(y);
        });
        row += rows;
        positions[node].y = (Math.min(...ys) + Math.max(...ys)) / 2;
        return positions[node].y;
    };
    const roots = order(elements.flatMap((element) => (!parents.has(element.node) && !element.pending ? [element.node] : [])));
    for (const root of roots) place(root, byNode.get(root)!.kind === "rail" ? 1 : 0);
    row += 1;
    for (const element of elements) if (!positions[element.node]) place(element.node, 0);
    return { setup: state.setup, layout: { ...state.layout, positions } };
}

/** Sources first, then by voltage (high first), converters before loads. */
function rank(element: TreeElement): number {
    const order = { source: 0, rail: 1, converter: 2, load: 3 }[element.kind];
    return order * 1000 - (element.values.voltage_v ?? 0);
}
