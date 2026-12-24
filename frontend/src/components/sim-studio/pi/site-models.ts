import type { ComponentAssignment, SimSetup } from "../types";

/**
 * Part models for decoupling sites. The capacitance comes from the part's
 * board value when it states one; ESR and ESL are only ever given or taken as typical by someone.
 */

const PREFIX: Record<string, number> = { p: 1e-12, n: 1e-9, u: 1e-6, U: 1e-6, "µ": 1e-6, m: 1e-3 };

/** Capacitance a value field states ("100nF", "4.7uF", "10u", "4u7", "0.1µF/16V"), else null. */
export function parseCapacitance(value: string): number | null {
    const text = value.trim().replace(/\s+/g, "");
    // "4u7": the prefix as the decimal point
    // case matters: "M" is mega (a resistor), "m" is milli only as "mF"
    const inner = /^(\d+)([pnuUµ])(\d+)F?(?![A-Za-z])/.exec(text);
    if (inner) return Number(`${inner[1]}.${inner[3]}`) * PREFIX[inner[2]];
    const plain = /^(\d+(?:\.\d+)?)(?:([pnuUµ])F?|(m)F)(?![A-Za-z])/.exec(text);
    if (plain) return Number(plain[1]) * PREFIX[plain[2] ?? plain[3]];
    return null;
}

export interface RlcInput {
    capacitance_f: number;
    esr_ohm: number;
    esl_h: number;
    dielectric?: string;
}

/** The setup component of a capacitor with an RLC model, keeping any derating it had. */
export function rlcComponent(input: RlcInput, previous?: ComponentAssignment | null): ComponentAssignment {
    const ac: Record<string, unknown> = {
        kind: "rlc", capacitance_f: input.capacitance_f, esr_ohm: input.esr_ohm, esl_h: input.esl_h,
    };
    if (input.dielectric) ac.dielectric = input.dielectric;
    const derating = previous?.model?.derating;
    return { source: "override", model: { kind: "capacitor", ac, ...(derating ? { derating } : {}) } };
}

/** The parts that only join two rails, by the letters of their reference, and what the contract calls them. */
const JOINING: Record<string, string> = { R: "shunt", F: "resistor", FB: "ferrite-bead", L: "inductor", NT: "jumper", JP: "jumper" };

export interface SeriesInput {
    resistance_ohm: number;
    inductance_h: number;
}

/** What a part between two rails is, or nothing for one that is no such part ("main:R42" is a shunt). */
export function joiningKind(component: string): string | undefined {
    return JOINING[/^[A-Za-z]+/.exec(component.slice(component.indexOf(":") + 1))?.[0].toUpperCase() ?? ""];
}

/** The inductance taken for such a part when nobody gives one; a coil's has to be given (backend `rail_links.body_h`). */
export function bodyInductance(component: string): number | undefined {
    const kind = joiningKind(component);
    return kind === "ferrite-bead" || kind === "inductor" ? undefined : 5e-10;
}

/** The setup component of a part that joins two rails. */
export function seriesComponent(component: string, input: SeriesInput): ComponentAssignment {
    return { source: "override", model: { kind: joiningKind(component) ?? "resistor", ac: { kind: "series", ...input } } };
}

/** A model read from a stored file: Touchstone (`.sNp`) or a SPICE R/L/C subcircuit. */
export interface FileInput {
    name: string;
    sha256: string;
    /** How a two-port Touchstone file was measured. */
    mount?: "series-through" | "shunt-through";
    /** The subcircuit to read from a SPICE file, else its first. */
    subcircuit?: string;
}

/** Whether `name` is a Touchstone file (by extension), else a SPICE netlist. */
export function isTouchstone(name: string): boolean {
    return /\.(s\dp|ts)$/i.test(name);
}

/** The setup component of a capacitor read from a stored file, its hash pinned. */
export function fileComponent(input: FileInput): ComponentAssignment {
    const ac = isTouchstone(input.name)
        ? { kind: "touchstone", file: input.name, ...(input.mount ? { mount: input.mount } : {}) }
        : { kind: "spice", file: input.name, ...(input.subcircuit ? { subcircuit: input.subcircuit } : {}) };
    return { source: "override", model: { kind: "capacitor", file_sha256: { [input.name]: input.sha256 }, ac } };
}

/** A regulator's output impedance (sim contract `NetworkRegulatorModel`, one phase). */
export interface NetworkInput {
    r0_ohm: number;
    l_out_h: number;
    r_flat_ohm: number;
    l_skew_h: number;
}

/** Adaptive voltage positioning (sim contract `AvpRegulatorModel`). */
export interface AvpInput {
    f_loop_lo_hz: number;
    f_loop_hi_hz: number;
    r_droop_ohm: number;
    l_out_h: number;
    l_skew_h: number;
}

/** The setup component of a regulator with a one-phase network or an AVP model. */
export function regulatorComponent(input: { network: NetworkInput } | { avp: AvpInput }): ComponentAssignment {
    const ac = "network" in input
        ? { kind: "vrm", phases: [{ percent: 100, ...input.network }] }
        : { kind: "vrm-avp", ...input.avp };
    return { source: "override", model: { kind: "regulator", ac } };
}

type DeviceModel = NonNullable<ComponentAssignment["model"]>;
export type Derating = NonNullable<DeviceModel["derating"]>;

/** The setup with one model for every part in `refs` (null removes it); each keeps its own derating. */
export function withModel(setup: SimSetup, refs: string[], model: DeviceModel | null): SimSetup {
    const components = { ...setup.components };
    for (const ref of refs) {
        const derating = components[ref]?.model?.derating;
        if (model) components[ref] = { source: "override", model: { ...model, ...(derating ? { derating } : {}) } };
        else delete components[ref];
    }
    return { ...setup, components };
}

/** The setup with where the parts' models came from; `ignored` leaves a part open in the run. */
export function withModelSource(setup: SimSetup, refs: string[], source: ComponentAssignment["source"]): SimSetup {
    const components = { ...setup.components };
    for (const ref of refs) if (components[ref] || source === "ignored") components[ref] = { ...components[ref], source };
    return { ...setup, components };
}

/** The setup with one list of derating points for the parts that have a model; an empty list removes it. */
export function withDerating(setup: SimSetup, refs: string[], change: Derating): SimSetup {
    const components = { ...setup.components };
    for (const ref of refs) {
        const item = components[ref];
        if (!item?.model) continue;
        const { derating: before, ...model } = item.model;
        const derating = Object.fromEntries(Object.entries({ ...before, ...change }).filter(([, points]) => points?.length)) as Derating;
        components[ref] = { ...item, model: { ...model, kind: item.model.kind, ...(Object.keys(derating).length ? { derating } : {}) } };
    }
    return { ...setup, components };
}

const fmt = (v: number, units: [number, string][]) => {
    const [scale, unit] = units.find(([s]) => v >= s) ?? units[units.length - 1];
    return `${Number((v / scale).toPrecision(3))} ${unit}`;
};
const OHM: [number, string][] = [[1, "Ω"], [1e-3, "mΩ"], [1e-6, "µΩ"]];
const HENRY: [number, string][] = [[1e-6, "µH"], [1e-9, "nH"], [1e-12, "pH"]];

/** A short label of a model ("100 nF · 20 mΩ · 400 pH", "network · 2 mΩ · 5 nH"); other kinds by their name. */
export function modelLabel(model: { ac?: Record<string, unknown> } | null | undefined): string {
    const ac = model?.ac;
    if (!ac) return "—";
    if (ac.kind === "vrm") {
        const phases = (ac.phases as Record<string, number>[] | undefined) ?? [];
        const one = phases[0];
        return one ? `network · ${fmt(one.r0_ohm, OHM)} · ${fmt(one.l_out_h, HENRY)}${phases.length > 1 ? ` · ${phases.length} phases` : ""}` : "network";
    }
    if (ac.kind === "vrm-avp") return `AVP · ${fmt(Number(ac.r_droop_ohm), OHM)} droop`;
    if (ac.kind === "touchstone" || ac.kind === "spice") return `${ac.kind === "spice" ? "SPICE" : "Touchstone"} · ${String(ac.file)}`;
    if (ac.kind === "series") return [fmt(Number(ac.resistance_ohm), OHM), fmt(Number(ac.inductance_h), HENRY)].join(" · ");
    if (ac.kind !== "rlc") return String(ac.kind);
    return [
        fmt(Number(ac.capacitance_f), [[1e-6, "µF"], [1e-9, "nF"], [1e-12, "pF"]]),
        fmt(Number(ac.esr_ohm), OHM),
        fmt(Number(ac.esl_h), [[1e-9, "nH"], [1e-12, "pH"]]),
    ].join(" · ");
}
