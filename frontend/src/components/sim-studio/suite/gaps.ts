import { needOf } from "../dc-drop/readiness";
import type { MissingFact, QuestionId, SetupReadiness, SimSetup } from "../types";

/** The tree elements a load's verdict depends on, also when the analysis names the load by its own id. */
export function loadNodes(setup: SimSetup, load: { id: string; part?: string; rail: string }): string[] {
    const own = setup.loads.filter((item) => item.id === load.id
        || (item.rail === load.rail && !!load.part && item.component?.split(":").pop() === load.part));
    return [...own.map((item) => `load:${item.id}`), `rail:${load.rail}`];
}

/** A rail, its supplies, its loads and any series links feeding it, as tree elements. */
export function railNodes(setup: SimSetup, rail: string): string[] {
    const nodes: string[] = [`rail:${rail}`];
    const sourceIds = new Set<string>();
    const railSources: string[] = [];
    for (const source of setup.sources) {
        if (source.rail !== rail) continue;
        sourceIds.add(source.id);
        railSources.push(source.id);
    }
    const madeSources = new Set<string>();
    const converters: string[] = [];
    for (const converter of setup.converters) {
        if (sourceIds.has(converter.output_source)) {
            madeSources.add(converter.output_source);
            converters.push(`converter:${converter.id}`);
        } else if (converter.input_rail === rail) {
            converters.push(`converter:${converter.id}`);
        }
    }
    for (const id of railSources) {
        if (!madeSources.has(id)) nodes.push(`source:${id}`);
    }
    nodes.push(...converters);
    for (const load of setup.loads) {
        if (load.rail === rail) nodes.push(`load:${load.id}`);
    }
    return nodes;
}

/** The facts that keep `question` from answering or judging something on these tree elements, or about these parts. */
export function gapsFor(report: SetupReadiness | null, question: QuestionId, nodes: string[], refs: string[] = []): MissingFact[] {
    const [elements, parts] = [new Set(nodes), new Set(refs)];
    return (report?.missing ?? []).filter((fact) => {
        const need = needOf(fact, question);
        return need !== null && need !== "accuracy" && (elements.has(fact.node) || fact.refs.some((ref) => parts.has(ref)));
    });
}

/** What readiness says about one subject of a question: a rail, a part or the board. */
export function subjectOf(report: SetupReadiness | null, question: QuestionId, id: string) {
    return report?.questions.find((item) => item.question === question)?.subjects.find((item) => item.id === id) ?? null;
}

const MODEL_GAP = /unmodelled|without-model|unknown|unjudged|assumed/;

/** The facts whose absence a finding is about ("no model", "heat unknown"), so it can link to where they are entered. */
export function factsBehind(report: SetupReadiness | null, question: QuestionId, finding: { kind: string; objects: string[] }): MissingFact[] {
    if (!MODEL_GAP.test(finding.kind)) return [];
    const parts = new Set(finding.objects.map((item) => item.split(":").pop()));
    return (report?.missing ?? []).filter((fact) => needOf(fact, question) !== null && fact.refs.some((ref) => parts.has(ref.split(":").pop())));
}

const UNIT = /_(a|c|h|hz|k_per_w|mm|ohm|pct|s|v|w)$/;

/** Facts given by key in words, those that say the same of several parts together: `U3, U4 quiescent current`. */
export function factNames(setup: SimSetup | null, keys: string[]): string {
    const groups = new Map<string, string[]>();
    const components = new Map([...(setup?.loads ?? []), ...(setup?.converters ?? [])].map((item) => [item.id, item.component]));
    const nets = new Map(setup?.rails.map((item) => [item.id, item.net]));
    for (const key of keys) {
        const [collection, id, ...field] = key.split("/");
        const what = field.join(" ").replace(UNIT, "").replace(/_/g, " ");
        const name = (components.get(id) ?? (collection === "rails" ? nets.get(id) : undefined) ?? id ?? collection).split(/[:/]/).pop()!;
        groups.set(what, [...(groups.get(what) ?? []), name]);
    }
    return [...groups].map(([what, names]) => `${[...new Set(names)].join(", ")} ${what}`.trim()).join("; ");
}
