import { formatDb, formatHz, formatOhm, type PiFinding } from "../pi/pi-result";
import { amps, volts, watts } from "../dc-drop/results/format";

import type { Finding, Fix } from "./summaries";

/** Whole degrees: a board model is not good to tenths. */
export const celsius = (value?: number) => (value === undefined || !Number.isFinite(value) ? "–" : `${Math.round(value)} °C`);

/** A change of temperature. */
export const kelvin = (change: number) => { const size = Math.round(Math.abs(change)); return `${size === 0 ? "" : change > 0 ? "+" : "−"}${size} K`; };

/** Seconds as ns, µs or ms: to three digits, or to as many as tell times `resolution` apart. */
export function formatTime(seconds: number, resolution = Infinity): string {
    const size = Math.abs(seconds);
    if (size === 0) return "0 s";
    const [scale, unit] = size < 1e-9 ? [1e-12, "ps"] : size < 1e-6 ? [1e-9, "ns"] : size < 1e-3 ? [1e-6, "µs"] : size < 1 ? [1e-3, "ms"] : [1, "s"];
    const digits = Math.ceil(Math.log10(size / resolution) - 1e-9) + 1;
    return `${Number((seconds / scale).toPrecision(Math.min(9, Math.max(3, digits))))} ${unit}`;
}

export const formatFarad = (farad: number) => scaled(farad, [[1e-3, "mF"], [1e-6, "µF"], [1e-9, "nF"], [1e-12, "pF"]]);
export const formatHenry = (henry: number) => scaled(henry, [[1e-6, "µH"], [1e-9, "nH"], [1e-12, "pH"]]);

function scaled(value: number, units: [number, string][]): string {
    const [scale, unit] = units.find(([size]) => Math.abs(value) >= size) ?? units[units.length - 1];
    return `${Number((value / scale).toPrecision(3))} ${unit}`;
}

/** A finding's value in the unit symbol the engine names. */
export function formatUnit(value: number, unit?: string): string {
    switch (unit) {
        case "V": return volts(value);
        case "A": return amps(value);
        case "W": return watts(value);
        case "Hz": return formatHz(value);
        case "s": return formatTime(value);
        case "H": return formatHenry(value);
        case "ohm": case "Ω": return formatOhm(value);
        case "dB": return formatDb(value);
        case "degC": case "°C": return celsius(value);
        default: return `${Number(value.toPrecision(3))}${unit ? ` ${unit}` : ""}`;
    }
}

export type ShownFix = Fix & {
    /** The outcome in words, when it is not the finding's own value. */
    effect?: string;
};
export type ShownFinding = Omit<Finding, "fixes"> & { fixes: ShownFix[] };

const words = (kind: string) => {
    const text = kind.replace(/[_-]+/g, " ");
    return text.charAt(0).toUpperCase() + text.slice(1);
};

/** An impedance finding, which comes as numbers only, in the words the suite's other findings already have. */
export function describePi(item: PiFinding): ShownFinding {
    const at = item.at_hz !== undefined ? ` at ${formatHz(item.at_hz)}` : "";
    const z = item.value_ohm !== undefined ? formatOhm(item.value_ohm) : "";
    const who = item.objects.join(", ");
    const text = {
        over_target: `Impedance reaches ${z}${at}, over the target.`,
        anti_resonance: `Anti-resonance of ${z}${at}.`,
        vrm_peak: `The regulator and the capacitors peak at ${z}${at}.`,
        redundant_part: `${who} changes no load's margin.`,
        above_validity: `The result${at} is above the range the plane model holds for.`,
        unmodelled_part: `${who} has no model and is left open.`,
        unmodelled_regulator: `${who} has no output impedance model and is left open.`,
        mode_at_load: `A plane resonance${at} reaches ${who || item.load}.`,
        coupling: `${item.objects.join(" and ")} couple with ${z}${at}.`,
    }[item.kind] ?? `${words(item.kind)}${at}.`;
    return {
        check: item.check, kind: item.kind, severity: item.severity, text, load: item.load,
        value: item.value_ohm, limit: item.limit_ohm, unit: "ohm", at_hz: item.at_hz, objects: item.objects,
        fixes: (item.fixes ?? []).map((fix) => ({
            kind: fix.kind, objects: [fix.site], text: `${words(fix.kind)} ${fix.site}.`, estimate: false,
            effect: fix.predicted_margin_db === undefined ? undefined : `margin ${formatDb(fix.predicted_margin_db)}`,
        })),
    };
}

/** A slice key as the board editor names the layer: `copper.front` is F.Cu, `copper.in2` is In2.Cu. */
export function layerName(key: string | undefined): string {
    const slice = key?.replace(/^copper[.-]/, "") ?? "";
    if (/^f(ront)?$/.test(slice)) return "F.Cu";
    if (/^b(ack)?$/.test(slice)) return "B.Cu";
    const inner = /^in(\d+)$/.exec(slice);
    return inner ? `In${inner[1]}.Cu` : slice || "?";
}
