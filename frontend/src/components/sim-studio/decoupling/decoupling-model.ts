import type { CapacitorSummary, DecouplingScore, DecouplingSettings, DecouplingStep, DecouplingSummary, SiteChange, SuiteResult } from "../suite/summaries";
import type { DecouplingAnalysis, JsonPatchOperation, SimSetup } from "../types";

/** "main:C1" is C1. */
export const leaf = (ref: string) => ref.split(":").pop()!;

export type DecouplingResult = SuiteResult<DecouplingSummary>;

/** Capacitors by what removing each costs, the dearest first. */
export function rankCapacitors(capacitors: CapacitorSummary[]): CapacitorSummary[] {
    return [...capacitors].sort((a, b) => b.effectiveness_db - a.effectiveness_db
        || b.violation_area_db_decade - a.violation_area_db_decade || a.component.localeCompare(b.component, undefined, { numeric: true }));
}

const FLAGS: Record<string, string> = {
    "no-bias-derating": "No bias derating",
    "no-voltage-rating": "No voltage rating",
    "over-rated-voltage": "Over its voltage rating",
    "synthetic-site": "Site not on the board",
};

export const flagText = (flag: string) => FLAGS[flag] ?? flag.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());

/** What a change puts on its site: a library part's name, a copied part, or nothing. */
export function changeText(change: SiteChange, setup: SimSetup): string {
    if (change.part) return setup.library?.find((item) => item.id === change.part)?.part ?? change.part;
    return change.like ? `Same as ${change.like}` : "Remove";
}

/** Changes that do the same thing together, removals first, the sites in order. */
export function groupChanges(changes: SiteChange[], setup: SimSetup): { text: string; sites: string[] }[] {
    const groups = new Map<string, string[]>();
    for (const change of changes) {
        const text = changeText(change, setup);
        groups.set(text, [...(groups.get(text) ?? []), change.site]);
    }
    return [...groups]
        .map(([text, sites]) => ({ text, sites: sites.sort((a, b) => a.localeCompare(b, undefined, { numeric: true })) }))
        .sort((a, b) => Number(b.text === "Remove") - Number(a.text === "Remove") || a.text.localeCompare(b.text));
}

/** The draft with one site changed; a site has one change at most. */
export const withChange = (changes: SiteChange[], next: SiteChange) => [...changes.filter((item) => item.site !== next.site), next];

export const sameChanges = (a: SiteChange[], b: SiteChange[]) => {
    const text = (items: SiteChange[]) => items.map((item) => `${item.site}=${item.part ?? ""}/${item.like ?? ""}`).sort().join(",");
    return text(a) === text(b);
};

/** The score the run already holds for exactly these changes: a point of its front or a single change it tried. */
export const knownScore = (summary: DecouplingSummary, changes: SiteChange[]): DecouplingScore | null => (changes.length
    ? [...(summary.optimisation?.front ?? []), ...summary.suggestions].find((step) => sameChanges(step.changes, changes))?.score ?? null : null);

export const settingsOf = (analysis: DecouplingAnalysis | undefined): DecouplingSettings => (analysis?.settings ?? {}) as DecouplingSettings;

/** The patch that evaluates `changes` on a run's frozen setup. The search is left out: only the changed board is asked about. */
export function whatIf(frozen: SimSetup, analysisId: string, changes: SiteChange[]): JsonPatchOperation[] {
    const at = frozen.analyses.findIndex((item) => item.id === analysisId);
    if (at < 0) return [];
    const { optimiser: _, ...settings } = settingsOf(frozen.analyses[at] as DecouplingAnalysis);
    return [{ op: "add", path: `/analyses/${at}/settings`, value: { ...settings, changes } }];
}

/** The setup with an analysis's settings replaced. */
export function withSettings(setup: SimSetup, analysisId: string, settings: DecouplingSettings): SimSetup {
    return {
        ...setup,
        analyses: setup.analyses.map((item) => (item.id === analysisId && item.kind === "decoupling" ? { ...item, settings: { ...settings } as Record<string, unknown> } : item)),
    };
}

export type CostTerm = "count" | "bom_lines" | "cost" | "area_mm2";
export const COST_TERMS: Record<CostTerm, string> = { count: "Parts", bom_lines: "Part types", cost: "Cost", area_mm2: "Area (mm²)" };

export interface FrontPoint { x: number; margin: number; step: DecouplingStep }

/** The search's trade-off as points: `term` against the worst margin, left to right. */
export function frontPoints(summary: DecouplingSummary, term: CostTerm): FrontPoint[] {
    return (summary.optimisation?.front ?? [])
        .flatMap((step) => {
            const x = step.score[term];
            return x === undefined || step.score.worst_margin_db === undefined ? [] : [{ x, margin: step.score.worst_margin_db, step }];
        })
        .sort((a, b) => a.x - b.x || a.margin - b.margin);
}

/** The terms every point of the trade-off has a number for. */
export function costTerms(summary: DecouplingSummary): CostTerm[] {
    const front = summary.optimisation?.front ?? [];
    return (Object.keys(COST_TERMS) as CostTerm[]).filter((term) => front.length > 0 && front.every((step) => step.score[term] !== undefined));
}

/** Rows that compare scores side by side; a row none of them has is left out. */
export function scoreRows(scores: DecouplingScore[]): { label: string; values: (number | undefined)[]; key: keyof DecouplingScore }[] {
    const rows: [keyof DecouplingScore, string][] = [["worst_margin_db", "Worst margin"], ["count", "Parts"], ["bom_lines", "Part types"], ["cost", "Cost"], ["area_mm2", "Area"]];
    return rows
        .map(([key, label]) => ({ key, label, values: scores.map((score) => score[key] as number | undefined) }))
        .filter((row) => row.values.some((value) => value !== undefined));
}
