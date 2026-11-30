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

/** A short label of an RLC model ("100 nF · 20 mΩ · 400 pH"); other kinds by their name. */
export function modelLabel(model: { ac?: Record<string, unknown> } | null | undefined): string {
    const ac = model?.ac;
    if (!ac) return "—";
    if (ac.kind !== "rlc") return String(ac.kind);
    const fmt = (v: number, units: [number, string][]) => {
        const [scale, unit] = units.find(([s]) => v >= s) ?? units[units.length - 1];
        return `${Number((v / scale).toPrecision(3))} ${unit}`;
    };
    return [
        fmt(Number(ac.capacitance_f), [[1e-6, "µF"], [1e-9, "nF"], [1e-12, "pF"]]),
        fmt(Number(ac.esr_ohm), [[1, "Ω"], [1e-3, "mΩ"], [1e-6, "µΩ"]]),
        fmt(Number(ac.esl_h), [[1e-9, "nH"], [1e-12, "pH"]]),
    ].join(" · ");
}
