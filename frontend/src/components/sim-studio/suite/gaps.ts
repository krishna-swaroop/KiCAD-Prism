import { needOf } from "../dc-drop/readiness";
import type { MissingFact, QuestionId, SetupReadiness, SimSetup } from "../types";

/** The tree elements a load's verdict depends on, also when the analysis names the load by its own id. */
export function loadNodes(setup: SimSetup, load: { id: string; part?: string; rail: string }): string[] {
    const own = setup.loads.filter((item) => item.id === load.id
        || (item.rail === load.rail && !!load.part && item.component?.split(":").pop() === load.part));
    return [...own.map((item) => `load:${item.id}`), `rail:${load.rail}`];
}

/** The facts that keep `question` from answering or judging something on these tree elements, or about these parts. */
export function gapsFor(report: SetupReadiness | null, question: QuestionId, nodes: string[], refs: string[] = []): MissingFact[] {
    return (report?.missing ?? []).filter((fact) => {
        const need = needOf(fact, question);
        return need !== null && need !== "accuracy" && (nodes.includes(fact.node) || fact.refs.some((ref) => refs.includes(ref)));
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
    for (const key of keys) {
        const [collection, id, ...field] = key.split("/");
        const component = [...(setup?.loads ?? []), ...(setup?.converters ?? [])].find((item) => item.id === id)?.component;
        const net = collection === "rails" ? setup?.rails.find((item) => item.id === id)?.net : undefined;
        const what = field.join(" ").replace(UNIT, "").replace(/_/g, " ");
        const name = (component ?? net ?? id ?? collection).split(/[:/]/).pop()!;
        groups.set(what, [...(groups.get(what) ?? []), name]);
    }
    return [...groups].map(([what, names]) => `${[...new Set(names)].join(", ")} ${what}`.trim()).join("; ");
}
