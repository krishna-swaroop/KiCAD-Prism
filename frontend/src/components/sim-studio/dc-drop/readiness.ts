import type { FactNeed, MissingFact, QuestionId, SetupReadiness, SimSetup } from "../types";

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

/** Per canvas element, how many facts it lacks that stop a question or leave it unjudged. */
export function gapsByNode(report: SetupReadiness | null): Map<string, number> {
    const gaps = new Map<string, number>();
    for (const fact of report?.missing ?? []) {
        if (needOf(fact) !== "accuracy") gaps.set(fact.node, (gaps.get(fact.node) ?? 0) + 1);
    }
    return gaps;
}

/** The keys of every missing fact; one that covers like parts counts for each of them. */
export function missingKeys(report: SetupReadiness | null): Set<string> {
    return new Set((report?.missing ?? []).flatMap((fact) => (
        fact.refs.length && fact.key.includes(fact.refs[0]) ? fact.refs.map((ref) => fact.key.replace(fact.refs[0], ref)) : [fact.key])));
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
