/**
 * Part models for decoupling sites. The capacitance comes from the part's
 * board value when it states one; ESR and ESL are never assumed.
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
export function rlcComponent(input: RlcInput, previous?: { model?: { derating?: unknown } } | null) {
    const ac: Record<string, unknown> = {
        kind: "rlc", capacitance_f: input.capacitance_f, esr_ohm: input.esr_ohm, esl_h: input.esl_h,
    };
    if (input.dielectric) ac.dielectric = input.dielectric;
    const derating = previous?.model?.derating;
    return { source: "override", model: { kind: "capacitor", ac, ...(derating ? { derating } : {}) } };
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
export function fileComponent(input: FileInput) {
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
export function regulatorComponent(input: { network: NetworkInput } | { avp: AvpInput }) {
    const ac = "network" in input
        ? { kind: "vrm", phases: [{ percent: 100, ...input.network }] }
        : { kind: "vrm-avp", ...input.avp };
    return { source: "override", model: { kind: "regulator", ac } };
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
    if (ac.kind !== "rlc") return String(ac.kind);
    return [
        fmt(Number(ac.capacitance_f), [[1e-6, "µF"], [1e-9, "nF"], [1e-12, "pF"]]),
        fmt(Number(ac.esr_ohm), OHM),
        fmt(Number(ac.esl_h), [[1e-9, "nH"], [1e-12, "pH"]]),
    ].join(" · ");
}
