import type { FieldPoint, PartTemperature, PointsField, SuiteResult, ThermalSummary, Verdict } from "../suite/summaries";
import type { SimSetup } from "../types";

export type ThermalResult = SuiteResult<ThermalSummary>;

export interface PartRow {
    component: string;
    name: string;
    verdict: Verdict;
    powerW?: number;
    caseC?: number;
    caseLimitC?: number;
    junctionC?: number;
    junctionLimitC?: number;
    boardC?: number;
    marginK?: number;
}

const RANK: Record<Verdict, number> = { fail: 0, unjudged: 1, pass: 2 };
const hottest = (part: PartTemperature) => part.junction_c ?? part.case_c ?? part.board_c ?? -Infinity;

/** Every heated part against its limits: failures first, then the ones nothing judged, then by margin. */
export function partRows(summary: ThermalSummary, setup: SimSetup | null): PartRow[] {
    return [...summary.components]
        .sort((a, b) => RANK[a.verdict ?? "unjudged"] - RANK[b.verdict ?? "unjudged"]
            || (a.margin_k ?? Infinity) - (b.margin_k ?? Infinity) || hottest(b) - hottest(a))
        .map((part) => {
            const facts = setup?.part_facts?.[part.component];
            return {
                component: part.component, name: part.component.split(":").pop()!, verdict: part.verdict ?? "unjudged", powerW: part.power_w,
                caseC: part.case_c, caseLimitC: facts?.max_case_c, junctionC: part.junction_c, junctionLimitC: facts?.max_junction_c,
                boardC: part.board_c, marginK: part.margin_k,
            };
        });
}

/** The worst verdict among the parts; nothing is judged when no part is heated. */
export function partsVerdict(parts: PartRow[]): { passing: number; verdict: Verdict } {
    const worst = parts.reduce<Verdict>((held, part) => (RANK[part.verdict] < RANK[held] ? part.verdict : held), parts.length ? "pass" : "unjudged");
    return { passing: parts.filter((part) => part.verdict === "pass").length, verdict: worst };
}

/** The hottest places of the board, hottest first. */
export function hotSpots(result: ThermalResult): FieldPoint[] {
    const field = result.fields?.find((item): item is PointsField => "points" in item && item.id === "hot-spots");
    return [...(field?.points ?? [])].sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
}

/** The verdict of the board itself: its highest temperature against the board's limit. */
export function boardVerdict(summary: ThermalSummary, setup: SimSetup | null): { limitC?: number; verdict: Verdict } {
    const limitC = setup?.limits?.board_c;
    return { limitC, verdict: limitC === undefined ? "unjudged" : summary.max_temperature_c > limitC ? "fail" : "pass" };
}

/** A slice key as the board editor names the layer: `copper.front` is F.Cu, `copper.in2` is In2.Cu. */
export function layerName(key: string | undefined): string {
    const slice = key?.replace(/^copper[.-]/, "") ?? "";
    if (/^f(ront)?$/.test(slice)) return "F.Cu";
    if (/^b(ack)?$/.test(slice)) return "B.Cu";
    const inner = /^in(\d+)$/.exec(slice);
    return inner ? `In${inner[1]}.Cu` : slice || "?";
}
