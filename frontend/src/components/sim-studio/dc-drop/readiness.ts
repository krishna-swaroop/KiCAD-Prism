import type { ComponentAssignment, ConfirmedWarning, FactField, FactNeed, MissingFact, Provenance, QuestionId, SetupReadiness, SetupWarning, SimSetup } from "../types";

import { compareNatural } from "./board-index";
import { factAt, putFact, putProvenance, withSteadyCurrent } from "./tree-facts";

/** What the canvas and the "Missing" list read from a readiness report. */

const RANK: Record<FactNeed, number> = { answer: 0, verdict: 1, accuracy: 2 };

/** How much a fact matters: to `question`, or to the question that needs it most. */
export function needOf(fact: MissingFact, question?: QuestionId | null): FactNeed | null {
    let worst: FactNeed | null = null;
    for (const item of fact.needed_for) {
        if ((!question || item.question === question) && (!worst || RANK[item.need] < RANK[worst])) worst = item.need;
    }
    return worst;
}

/** The facts a question lacks (all when none is picked), the ones that stop it first. */
export function missingFor(report: SetupReadiness, question: QuestionId | null): MissingFact[] {
    return report.missing
        .flatMap((fact) => {
            const need = needOf(fact, question);
            return need ? [{ fact, rank: RANK[need] }] : [];
        })
        .sort((a, b) => a.rank - b.rank)
        .map((item) => item.fact);
}

export interface NodeWarningSummary {
    count: number;
    error: boolean;
    messages: string[];
}

/** Every canvas node a warning applies to. */
export function warningNodes(warning: Pick<SetupWarning, "node" | "nodes">): string[] {
    return warning.nodes?.length ? warning.nodes : [warning.node];
}

/** Whether a warning applies to `node`. */
export function warningHasNode(warning: Pick<SetupWarning, "node" | "nodes">, node: string): boolean {
    if (!warning.nodes?.length) return warning.node === node;
    for (const entry of warning.nodes) if (entry === node) return true;
    return false;
}

/** Per canvas element, how many required or verdict facts it lacks (warnings are counted separately). */
export function gapsByNode(report: SetupReadiness | null): Map<string, number> {
    const gaps = new Map<string, number>();
    for (const fact of report?.missing ?? []) {
        if (needOf(fact) !== "accuracy") gaps.set(fact.node, (gaps.get(fact.node) ?? 0) + 1);
    }
    return gaps;
}

/** Per canvas element, its active warning/error count and messages. */
export function warningsByNode(report: SetupReadiness | null): Map<string, NodeWarningSummary> {
    const byNode = new Map<string, NodeWarningSummary>();
    const add = (node: string, message: string, error: boolean) => {
        if (node === "board") return;
        const entry = byNode.get(node);
        if (entry) {
            entry.count += 1;
            if (error) entry.error = true;
            entry.messages.push(message);
        } else {
            byNode.set(node, { count: 1, error, messages: [message] });
        }
    };
    for (const warning of report?.warnings ?? []) {
        const error = warning.severity === "error";
        for (const node of warningNodes(warning)) add(node, warning.message, error);
    }
    for (const overload of report?.overloads ?? []) {
        add(overload.node, overload.message, false);
    }
    return byNode;
}

/** Active readiness warnings belonging to one canvas element. */
export function warningsForNode(report: SetupReadiness | null, node: string): SetupWarning[] {
    const out: SetupWarning[] = [];
    for (const item of report?.warnings ?? []) if (warningHasNode(item, node)) out.push(item);
    return out;
}

/** Confirmed readiness warnings belonging to one canvas element. */
export function confirmedWarningsForNode(report: SetupReadiness | null, node: string): ConfirmedWarning[] {
    const out: ConfirmedWarning[] = [];
    for (const item of report?.confirmed_warnings ?? []) if (warningHasNode(item, node)) out.push(item);
    return out;
}

/** The setup with a warning's offered fix applied (only when the user asks). */
export function withWarningFix(setup: SimSetup, warning: SetupWarning): SimSetup {
    if (!warning.fix) return setup;
    const next = structuredClone(setup);
    putFact(next, warning.fix.fact_key, structuredClone(warning.fix.value), { source: warning.fix.source ?? "user" });
    return next;
}

/** The setup with one fact and its provenance restored (for Undo). */
export function withFactRestored(setup: SimSetup, factKey: string, value: unknown, provenance: Provenance | undefined): SimSetup {
    const next = structuredClone(setup);
    putFact(next, factKey, value === undefined ? undefined : structuredClone(value), provenance ?? { source: "user" });
    if (value !== undefined) putProvenance(next, factKey, provenance ? structuredClone(provenance) : undefined);
    return next;
}

/** The setup with a warning confirmed once as right, with the user's note. */
export function withWarningConfirmed(setup: SimSetup, warning: SetupWarning, note: string): SimSetup {
    if (warning.confirmable === false) return setup;
    const trimmed = note.trim();
    if (!trimmed) return setup;
    const next = structuredClone(setup);
    const base = `confirmed/${warning.key}`;
    if (next.provenance) {
        for (const key of Object.keys(next.provenance)) {
            if (key === base || key.startsWith(`${base}@`)) delete next.provenance[key];
        }
    }
    putProvenance(next, warning.confirm_key ?? base, { source: "user", note: trimmed });
    return next;
}

/** The setup with a warning's confirmation withdrawn so the warning shows again. */
export function withWarningWithdrawn(setup: SimSetup, warning: Pick<ConfirmedWarning, "key" | "confirm_key">): SimSetup {
    if (!setup.provenance) return setup;
    const next = structuredClone(setup);
    const base = `confirmed/${warning.key}`;
    for (const key of Object.keys(next.provenance ?? {})) {
        if (key === warning.confirm_key || key === base || key.startsWith(`${base}@`)) {
            putProvenance(next, key, undefined);
        }
    }
    return next;
}

/** The setup with a withdrawn confirmation restored (for Undo). */
export function withConfirmationRestored(setup: SimSetup, confirmKey: string, provenance: Provenance): SimSetup {
    const next = structuredClone(setup);
    putProvenance(next, confirmKey, structuredClone(provenance));
    return next;
}

/** The keys of every missing fact; one that covers like parts counts for each of them. */
export function missingKeys(report: SetupReadiness | null): Set<string> {
    return new Set((report?.missing ?? []).flatMap(keysOf));
}

/** What the canvas adds to answer a fact about something the tree does not have yet. */
export function elementFor(fact: MissingFact): { kind: "rail"; net: string } | { kind: "source" | "load"; rail: string } | null {
    if (fact.path === "/rails/-") return { kind: "rail", net: fact.refs[0].slice(fact.refs[0].indexOf(":") + 1) };
    if (fact.path === "/sources/-") return { kind: "source", rail: fact.node.slice("rail:".length) };
    if (fact.path === "/loads/-") return { kind: "load", rail: fact.node.slice("rail:".length) };
    return null;
}

/** Whether a fact's patch needs no answer: the project already proposes the value. */
export const isProposal = (fact: MissingFact): boolean => !fact.patch.some((item) => !item.path.startsWith("/provenance/") && hasHole(item.value));

function hasHole(value: unknown): boolean {
    if (value === null) return true;
    return typeof value === "object" && Object.values(value as object).some(hasHole);
}

/** The setup with a complete fact's patch applied; what a person accepts is recorded as theirs. */
export function acceptProposal(setup: SimSetup, report: SetupReadiness, fact: MissingFact): SimSetup {
    const next = structuredClone(setup);
    for (const { path, value } of report.prepare) {
        const tokens = tokensOf(path);
        // Other edits may have created the parent since the report; never replace what is there.
        if (at(next, tokens) === undefined && fact.patch.some((item) => item.path.startsWith(`${path}/`))) put(next, tokens, structuredClone(value));
    }
    for (const { path, value } of fact.patch) {
        const filled = path.startsWith("/provenance/") && hasHole(value) ? { source: "user" } : structuredClone(value);
        put(next, tokensOf(path), filled);
    }
    return next;
}

const tokensOf = (path: string) => path.split("/").slice(1).map((token) => token.replace(/~1/g, "/").replace(/~0/g, "~"));

function at(root: unknown, tokens: string[]): unknown {
    return tokens.reduce<unknown>((value, token) => (value as Record<string, unknown> | undefined)?.[token], root);
}

function put(root: unknown, tokens: string[], value: unknown) {
    const parent = at(root, tokens.slice(0, -1));
    const name = tokens[tokens.length - 1];
    if (Array.isArray(parent) && name === "-") parent.push(value);
    else if (parent && typeof parent === "object") (parent as Record<string, unknown>)[name] = value;
    else throw new Error("The power tree changed; try again.");
}

// --- the list, one group per kind of fact ------------------------------------------

export interface FactGroup {
    id: string;
    title: string;
    need: FactNeed;
    why: string;
    facts: MissingFact[];
}

/** Facts that ask the same thing together, what stops a question first; `kept` were answered in the list and stay in it. */
export function groupsOf(report: SetupReadiness, question: QuestionId | null, kept: MissingFact[] = []): FactGroup[] {
    const groups = new Map<string, FactGroup>();
    const missing = missingFor(report, question);
    const keys = new Set(missing.map((fact) => fact.key));
    for (const fact of [...missing, ...kept.filter((item) => !keys.has(item.key))]) {
        const need = needOf(fact, question);
        if (!need) continue;
        const id = `${fact.title}|${fact.why}`;
        const group = groups.get(id);
        if (!group) groups.set(id, { id, title: fact.title, need, why: fact.why, facts: [fact] });
        else {
            group.facts.push(fact);
            if (RANK[need] < RANK[group.need]) group.need = need;
        }
    }
    for (const group of groups.values()) group.facts.sort((a, b) => compareNatural(a.key, b.key));
    return [...groups.values()].sort((a, b) => RANK[a.need] - RANK[b.need]);
}

const bare = (ref: string) => ref.slice(ref.indexOf(":") + 1);
const leaf = (net: string) => net.slice(net.lastIndexOf("/") + 1);

/** What a fact is about, as the schematic names it: a part (or like parts), and the rail or the part's value. */
export function subjectOf(fact: MissingFact, setup: SimSetup, report: SetupReadiness): { name: string; detail?: string } {
    const netOfRail = (id: string | undefined) => {
        const net = setup.rails.find((rail) => rail.id === id)?.net;
        return net && leaf(bare(net));
    };
    const [collection, id] = fact.key.split("/");
    if (collection === "loads") {
        const load = setup.loads.find((item) => item.id === id);
        if (load?.component) return { name: bare(load.component), detail: netOfRail(load.rail) };
    }
    if (collection === "converters") {
        const converter = setup.converters.find((item) => item.id === id);
        const output = setup.sources.find((item) => item.id === converter?.output_source)?.rail;
        if (converter) return { name: bare(converter.component), detail: netOfRail(output) };
    }
    if (collection === "rails" && netOfRail(id)) return { name: netOfRail(id)! };
    if (fact.refs.length) {
        const shown = fact.refs.slice(0, 3).map(bare).join(", ");
        const part = report.parts[fact.refs[0]];
        return { name: fact.refs.length > 3 ? `${shown} +${fact.refs.length - 3}` : shown, detail: part?.value ?? undefined };
    }
    if (collection === "thermal_environment" && fact.key.endsWith("/emissivity")) return { name: "Board", detail: id };
    return { name: "Board" };
}

/** How a unit is typed: engineers think of a rise time in ns, not s. */
const SHOWN: Record<string, { unit: string; scale: number }> = {
    s: { unit: "ns", scale: 1e9 }, F: { unit: "µF", scale: 1e6 }, H: { unit: "nH", scale: 1e9 }, Hz: { unit: "kHz", scale: 1e-3 }, ohm: { unit: "mΩ", scale: 1e3 },
};
const SHOWN_AT: Record<string, { unit: string; scale: number }> = {
    "input_step/rise_time_s": { unit: "µs", scale: 1e6 }, output_inductance_h: { unit: "µH", scale: 1e6 },
};

export interface InlineField {
    name: string;
    label: string;
    unit: string;
    scale: number;
}

const LABELS: Record<string, string> = {
    amplitude_a: "Step", rise_time_s: "Rise time", x_mm: "Length", y_mm: "Width", height_mm: "Height",
    theta_jc_k_per_w: "To case", theta_jb_k_per_w: "To board",
    capacitance_f: "Capacitance", esr_ohm: "ESR", esl_h: "ESL",
};

/** The keys a fact covers: its own, or one per like part. */
const keysOf = (fact: MissingFact): string[] => (
    fact.refs.length && fact.key.includes(fact.refs[0]) ? fact.refs.map((ref) => fact.key.replace(fact.refs[0], ref)) : [fact.key]);

/** The numbers that answer a fact, when typing them is all it takes; null when it needs its own form. */
export function inlineFields(fact: MissingFact): InlineField[] | null {
    const values = fact.patch.filter((item) => !item.path.startsWith("/provenance/"));
    // One value per like part, or one in all.
    if (!values.length || values.length !== Math.max(1, keysOf(fact).length) || values[0].path.endsWith("/-")) return null;
    const { path, value } = values[0];
    if (hasHole(value) && Object.values(value ?? {}).some(Array.isArray)) return null;
    const names = value === null ? [path.slice(path.lastIndexOf("/") + 1)] : holesOf(value);
    const field = fact.key.slice(fact.key.lastIndexOf("/") + 1);
    const asked = names.map((name) => fact.fields.find((item: FactField) => item.name === name));
    if (!names.length || names.length > 3 || asked.some((item) => !item?.unit || item.choices)) return null;
    return asked.map((item) => ({
        name: item!.name, label: LABELS[item!.name] ?? fact.title,
        ...(SHOWN_AT[`${field}/${item!.name}`] ?? SHOWN_AT[item!.name] ?? SHOWN[item!.unit!] ?? { unit: item!.unit!, scale: 1 }),
    }));
}

/** Names of the empty values of an object; none when a list holds one. Whose word a part's model is, is known here. */
function holesOf(value: unknown): string[] {
    if (Array.isArray(value) || value === null || typeof value !== "object") return [];
    return Object.entries(value).flatMap(([name, item]) => (item === null ? (name === "source" ? [] : [name]) : holesOf(item)));
}

/** `value` with its empty values filled in by name. */
function filled(value: unknown, values: Record<string, unknown>): unknown {
    if (value === null || typeof value !== "object" || Array.isArray(value)) return value;
    return Object.fromEntries(Object.entries(value).map(([name, item]) => [name, item === null ? values[name] : filled(item, values)]));
}

/** A part's model is written with the part itself, which says where it came from. */
const isPart = (fact: MissingFact) => fact.path.startsWith("/components/") && fact.key.endsWith("/model");

/** What the setup holds for a fact's inline fields. */
export function inlineValues(fact: MissingFact, setup: SimSetup): Record<string, number> {
    const value = factAt(setup, isPart(fact) ? `${fact.key}/ac` : fact.key);
    // A load's 0 A is a placeholder until someone says it is so.
    if (value === 0 && !setup.provenance?.[fact.key]) return {};
    if (typeof value === "number") return { [fact.key.slice(fact.key.lastIndexOf("/") + 1)]: value };
    const steady = value === undefined && fact.key.endsWith("step") && setup.provenance?.[fact.key];
    return steady ? { amplitude_a: 0 } : { ...(value as Record<string, number> | undefined) };
}

/** Whether `values` answer the whole fact; a step of 0 A needs no rise time. */
export const answers = (fields: InlineField[], values: Record<string, number | undefined>): boolean =>
    values.amplitude_a === 0 || fields.every((field) => values[field.name] !== undefined);

/** The setup with inline answers written, each recorded as `source`. */
export function withAnswers(setup: SimSetup, facts: MissingFact[], values: Record<string, number>, source: "user" | "assumed" = "user"): SimSetup {
    let next = structuredClone(setup);
    for (const fact of facts) {
        const { value } = fact.patch.find((item) => !item.path.startsWith("/provenance/"))!;
        for (const key of keysOf(fact)) {
            if (isPart(fact)) next.components[key.split("/")[1]] = filled(value, { ...values, source: source === "user" ? "override" : source }) as ComponentAssignment;
            else if (values.amplitude_a === 0) next = withSteadyCurrent(next, key);
            else putFact(next, key, value === null ? Object.values(values)[0] : { ...(value as object), ...values }, { source });
        }
    }
    return next;
}

/** The setup with every fact that has them given its usual values, as assumed. */
export const withTypical = (setup: SimSetup, facts: MissingFact[]): SimSetup =>
    facts.reduce((next, fact) => (fact.typical ? withAnswers(next, [fact], fact.typical, "assumed") : next), setup);
