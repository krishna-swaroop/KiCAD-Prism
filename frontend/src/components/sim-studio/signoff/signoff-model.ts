import { compareNatural } from "../dc-drop/board-index";
import type { QuestionId, SimSetup } from "../types";
import { formatFarad, formatHenry, formatUnit } from "../suite/quantities";

/** The sign-off report as `GET .../signoff` sends it, and what the page reads from it. */

export type CheckState = "pass" | "fail" | "not_judged" | "not_run" | "stale" | "running" | "failed" | "off";

export interface SignoffMargin {
    value: number;
    unit: string;
    /** Share of the limit, percent. */
    pct?: number | null;
    /** The load, part or net it is of. */
    of?: string | null;
}

export interface SignoffCheck {
    question: QuestionId;
    state: CheckState;
    analysis_id?: string | null;
    run_id?: string | null;
    /** What the run said, also when it is out of date. */
    verdict?: "pass" | "fail" | "not_judged" | null;
    margin?: SignoffMargin | null;
    /** Id of the finding that decides it. */
    finding?: string | null;
    reason?: string | null;
    missing: string[];
}

export interface SignoffRow {
    /** Its element on the canvas, or `board`. */
    node: string;
    kind: "board" | "rail" | "load" | "converter";
    id: string;
    label: string;
    rail?: string | null;
    match: string;
    checks: SignoffCheck[];
}

export interface SignoffFinding {
    id: string;
    key: string;
    question: QuestionId;
    check: string;
    kind: string;
    severity: "fail" | "warn" | "info";
    text: string;
    analysis_id?: string | null;
    run_id?: string | null;
    stale: boolean;
    rail?: string | null;
    load?: string | null;
    value?: number | null;
    limit?: number | null;
    unit?: string | null;
    margin_pct?: number | null;
    margin_db?: number | null;
    at_hz?: number | null;
    objects: string[];
    fixes: { kind: string; text: string }[];
    assumptions: string[];
}

export interface SignoffAssumption {
    key: string;
    label: string;
    value?: unknown;
    note?: string | null;
    questions: QuestionId[];
    analyses: string[];
}

export interface SignoffAnalysis {
    analysis_id: string;
    question: QuestionId;
    rails: string[];
    state: "done" | "not_run" | "stale" | "running" | "failed";
    run_id?: string | null;
    revision?: number | null;
    commit?: string | null;
    finished_at?: string | null;
    message?: string | null;
    changed: string[];
}

export interface SignoffReport {
    setup_id: string;
    name: string;
    revision: number;
    etag: string;
    commit?: string | null;
    board_id: string;
    state: CheckState;
    counts: Partial<Record<CheckState, number>>;
    rows: SignoffRow[];
    findings: SignoffFinding[];
    assumptions: SignoffAssumption[];
    missing: { key: string; node: string; title: string; message: string }[];
    analyses: SignoffAnalysis[];
    not_covered: string[];
}

export interface SignoffRevision {
    setup_id: string;
    name: string;
    commit?: string | null;
    analyses: number;
    ran_at: string;
}

export type SignoffChange = "better" | "worse" | "same" | "only_base" | "only_head" | "unknown";

export interface SignoffComparison {
    base: { setup_id: string; name: string; commit?: string | null; run_id?: string | null; state: CheckState };
    head: { setup_id: string; name: string; commit?: string | null; run_id?: string | null; state: CheckState };
    rows: {
        match: string;
        label: string;
        kind: SignoffRow["kind"];
        question: QuestionId;
        base?: SignoffCheck | null;
        head?: SignoffCheck | null;
        delta?: number | null;
        unit?: string | null;
        change: SignoffChange;
    }[];
    new: SignoffFinding[];
    resolved: SignoffFinding[];
    kept: number;
    unmatched: SignoffFinding[];
}

export interface RunAllResult {
    setup_id: string;
    revision: number;
    started: { analysis_id: string; question: QuestionId; rails: string[]; run_id: string }[];
    skipped: { analysis_id: string; question: QuestionId; rails: string[]; reason: string; missing: string[] }[];
    current: string[];
}

export const QUESTIONS: Record<QuestionId, { title: string; short: string }> = {
    "dc-drop": { title: "DC drop", short: "DC" },
    impedance: { title: "Impedance", short: "Z" },
    decoupling: { title: "Decoupling", short: "Caps" },
    droop: { title: "Droop", short: "Droop" },
    thermal: { title: "Thermal", short: "Heat" },
    "converter-layout": { title: "Converter layout", short: "Loop" },
    "sign-off": { title: "Ratings", short: "Rating" },
};

export const shortCommit = (commit?: string | null) => commit?.slice(0, 8) ?? "";

/** A margin to its limit, always signed: `+48 mV`, `−15.8 dB`. */
export function marginText({ value, unit }: Pick<SignoffMargin, "value" | "unit">): string {
    const size = Math.abs(value);
    const plain = (symbol: string) => `${Number(size.toPrecision(3))} ${symbol}`;
    const text = unit === "%" || unit === "dB" ? plain(unit) : unit === "K" || unit === "degC" ? plain("°C") : formatUnit(size, unit);
    return `${value > 0 ? "+" : value < 0 ? "−" : ""}${text}`;
}

/** The net of a rail as people call it (`+3V3`); the id when the report has no such rail. */
export function railName(report: Pick<SignoffReport, "rows"> | null, id: string): string {
    const label = report?.rows.find((row) => row.kind === "rail" && row.id === id)?.label;
    return label ? label.slice(label.lastIndexOf("/") + 1) : id;
}

/** A question with the rails it was asked of: `Droop +5V`. */
export const questionOn = (report: SignoffReport, question: QuestionId, rails: string[]): string =>
    [QUESTIONS[question].title, rails.map((id) => railName(report, id)).join(", ")].filter(Boolean).join(" ");

export interface AssumptionGroup {
    id: string;
    label: string;
    value: string;
    items: SignoffAssumption[];
}

const NAMED = new Set(["components", "part_facts", "converters", "loads", "rails"]);

/** Assumed values with like ones together: the same fact of many parts or rails with the same value and note is one entry. */
export function groupAssumptions(assumptions: SignoffAssumption[]): AssumptionGroup[] {
    const groups = new Map<string, { what: string; value: string; names: string[]; items: SignoffAssumption[] }>();
    for (const item of assumptions) {
        const value = valueText(item.value, item.key);
        // A label is the part or net and what the fact is: `C10 model`.
        const [name, ...words] = item.label.split(" ");
        const what = words.join(" ");
        const id = NAMED.has(item.key.split("/")[0]) && what ? [what, value, item.note, item.questions].join("|") : item.key;
        const group = groups.get(id);
        if (group) {
            group.items.push(item);
            group.names.push(name);
        } else groups.set(id, { what, value, names: [name], items: [item] });
    }
    return [...groups].map(([id, { what, value, names, items }]) => {
        const shown = names.sort(compareNatural).slice(0, 4).join(", ") + (names.length > 4 ? ` +${names.length - 4}` : "");
        return { id, value, items, label: items.length > 1 ? `${shown} ${what}` : items[0].label };
    });
}

/** The checks of each canvas element, without the questions that do not apply to it. */
export function checksByNode(report: SignoffReport | null): Map<string, SignoffCheck[]> {
    return new Map((report?.rows ?? []).map((row) => [row.node, row.checks.filter((check) => check.state !== "off")]));
}

/** Where a check is shown: its tab, the impedance analysis that names the rail there, and for DC drop the run. */
export function targetOf(setup: SimSetup, check: Pick<SignoffCheck, "question" | "analysis_id" | "run_id">, rail?: string | null): {
    tab: "results" | "impedance" | "decoupling" | "droop" | "thermal" | "converter-layout" | "setup"; rail: string | null; run: string | null;
} {
    if (check.question === "sign-off") return { tab: "setup", rail: null, run: null };
    if (check.question === "dc-drop") return { tab: "results", rail: null, run: check.run_id ?? null };
    if (check.question === "thermal" || check.question === "converter-layout") return { tab: check.question, rail: null, run: null };
    const analysis = setup.analyses.find((item) => item.id === check.analysis_id);
    const named = analysis && "impedance" in analysis && typeof analysis.impedance === "string" ? analysis.impedance : analysis?.id;
    const own = setup.analyses.find((item) => item.kind === "pi-ac" && item.rails.includes(rail ?? ""));
    return { tab: check.question, rail: named ?? own?.id ?? null, run: null };
}

/** The canvas element that holds the fact `key` (`board` for the board's own); null when none does. */
export function elementOfFact(setup: SimSetup, key: string): string | null {
    const [collection, id] = key.split("/");
    if (collection === "limits" || collection === "thermal_environment") return "board";
    if (collection === "rails" && setup.rails.some((item) => item.id === id)) return `rail:${id}`;
    if (collection === "loads" && setup.loads.some((item) => item.id === id)) return `load:${id}`;
    if ((collection === "converters" || collection === "terminals") && setup.converters.some((item) => item.id === id)) return `converter:${id}`;
    if (collection === "sources") {
        const converter = setup.converters.find((item) => item.output_source === id);
        if (converter) return `converter:${converter.id}`;
        return setup.sources.some((item) => item.id === id) ? `source:${id}` : null;
    }
    if (collection === "part_facts") return elementOfPart(setup, id);
    return null;
}

/** A part's element: its converter, else its first load. */
export function elementOfPart(setup: SimSetup, ref: string): string | null {
    const same = (component?: string | null) => component === ref || component?.slice(component.indexOf(":") + 1) === ref;
    const converter = setup.converters.find((item) => same(item.component));
    if (converter) return `converter:${converter.id}`;
    const load = setup.loads.find((item) => same(item.component));
    return load ? `load:${load.id}` : null;
}

const UNITS: Record<string, string> = { a: "A", c: "°C", f: "F", h: "H", hz: "Hz", ohm: "Ω", pct: "%", s: "s", v: "V", w: "W" };

/** An assumed value on one line; field names end in their unit (`rise_time_s`). */
export function valueText(value: unknown, key: string): string {
    if (value === null || value === undefined) return "";
    if (Array.isArray(value)) return value.map((item) => valueText(item, "")).join(", ");
    const words = key.slice(key.lastIndexOf("/") + 1).split("_");
    if (typeof value === "number") {
        const unit = words.length > 1 ? UNITS[words[words.length - 1]] : undefined;
        if (unit === "F") return formatFarad(value);
        if (unit === "H") return formatHenry(value);
        return unit === "%" ? `${value} %` : unit ? formatUnit(value, unit) : String(value);
    }
    if (typeof value !== "object") return String(value).replace(/_/g, " ");
    return Object.entries(value).flatMap(([name, item]) => {
        if (item === null || (name === "kind" && item === "rlc")) return [];
        const parts = name.split("_");
        const title = parts.length > 1 && typeof item === "number" && UNITS[parts[parts.length - 1]] ? parts.slice(0, -1) : parts;
        return [`${title.join(" ")} ${valueText(item, name)}`];
    }).join(", ");
}

/** What Run all did, in one sentence for the toast. */
export function runAllText(result: RunAllResult): string {
    const { started, skipped } = result;
    if (!started.length && !skipped.length) return "Everything is up to date.";
    const parts = [started.length ? `${started.length} started` : "Nothing to start"];
    if (skipped.length) parts.push(`${skipped.length} skipped`);
    return `${parts.join(", ")}.`;
}

/** By run, what has changed since it answered; only the runs that no longer answer for the setup. */
export function outdatedRuns(report: SignoffReport | null): Map<string, string[]> {
    const stale = (report?.analyses ?? []).filter((item) => item.state === "stale" && item.run_id);
    return new Map(stale.map((item) => [item.run_id!, item.changed]));
}
