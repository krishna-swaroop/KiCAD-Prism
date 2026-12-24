import { regionText } from "../dc-drop/thermal-model";
import type { SeriesField } from "../pi/pi-result";
import type { FieldPoint, PartPeak, PartTemperature, PointsField, SinkHeat, SuiteResult, ThermalSummary, Verdict } from "../suite/summaries";
import type { SimSetup, ThermalOverTime } from "../types";

export type ThermalResult = SuiteResult<ThermalSummary>;

/** A part's temperatures against its limits: settled, or the highest over time. */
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
    /** Over time: when it is hottest, and when it first passes a limit. */
    atS?: number;
    overFromS?: number;
}

const RANK: Record<Verdict, number> = { fail: 0, unjudged: 1, pass: 2 };
const hottest = (part: PartTemperature | PartPeak) => part.junction_c ?? part.case_c ?? part.board_c ?? -Infinity;

/** Every part against its limits: failures first, then the ones nothing judged, then by margin. `peaks` are over time. */
export function partRows(summary: ThermalSummary, setup: SimSetup | null, peaks?: PartPeak[]): PartRow[] {
    const parts: (PartTemperature | PartPeak)[] = peaks ?? summary.components;
    return [...parts]
        .sort((a, b) => RANK[a.verdict ?? "unjudged"] - RANK[b.verdict ?? "unjudged"]
            || (a.margin_k ?? Infinity) - (b.margin_k ?? Infinity) || hottest(b) - hottest(a))
        .map((part) => {
            const facts = setup?.part_facts?.[part.component];
            return {
                component: part.component, name: part.component.split(":").pop()!, verdict: part.verdict ?? "unjudged", powerW: "power_w" in part ? part.power_w : undefined,
                caseC: part.case_c, caseLimitC: facts?.max_case_c, junctionC: part.junction_c, junctionLimitC: facts?.max_junction_c,
                boardC: part.board_c, marginK: part.margin_k,
                ...("at_s" in part ? { atS: part.at_s, overFromS: part.over_limit_from_s } : {}),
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

const ONLY_SETTLED = new Set(["part-too-hot", "board-too-hot", "board-hottest", "load-fails-hot", "part-unjudged"]);
const ONLY_TIMED = new Set(["part-too-hot-over-time", "board-too-hot-over-time", "board-hottest-over-time", "cycle-not-settled"]);

/** Findings of the settled board, or of the way through the phases; what the setup lacks is in both. */
export function findingsOf(summary: ThermalSummary, timed: boolean): NonNullable<ThermalSummary["findings"]> {
    const others = timed ? ONLY_SETTLED : ONLY_TIMED;
    return (summary.findings ?? []).filter(({ kind }) => !others.has(kind));
}

/** What raises one part above ambient, largest first; `component` is absent for what is not a part. */
export interface HeatShare {
    component?: string;
    name: string;
    riseK: number;
    kPerW?: number;
}

/** Contributions below this share of the rise are one line together. */
const SMALL = 0.02;

export function heatShares(summary: ThermalSummary, component: string): { riseK: number; shares: HeatShare[] } | null {
    const heating = summary.heating.find((item) => item.component === component);
    if (!heating) return null;
    const every: HeatShare[] = [
        ...heating.by.map((item) => ({ component: item.component, name: item.component === component ? "Its own heat" : local(item.component), riseK: item.rise_k, kPerW: item.k_per_w })),
        { name: "Copper loss", riseK: heating.copper_loss_k },
        { name: summary.sinks?.length ? "Mounts and heatsinks" : "Surroundings", riseK: heating.held_k },
    ].filter((item) => item.riseK !== 0);
    const least = SMALL * Math.max(...every.map((item) => Math.abs(item.riseK)), 0);
    const sorted = every.sort((a, b) => b.riseK - a.riseK);
    const small = sorted.filter((item) => Math.abs(item.riseK) < least);
    const rest = small.length > 1 ? small : [];
    const shown = sorted.filter((item) => !rest.includes(item));
    const other = rest.reduce((sum, item) => sum + item.riseK, 0);
    return { riseK: heating.rise_k, shares: rest.length ? [...shown, { name: `${rest.length} more`, riseK: other }] : shown };
}

const local = (ref: string) => ref.slice(ref.indexOf(":") + 1);

/** As the Board panel names it: a mount by what it touches. */
export function sinkName(sink: SinkHeat, setup: SimSetup | null): string {
    if (!sink.mount) return `Heatsink on ${local(sink.component ?? "")}`;
    const mount = setup?.thermal_environment?.mounts?.find((item) => item.id === sink.mount);
    return `Mount ${(mount && regionText(mount.region)) || sink.mount}`;
}

/** Temperatures at the same instants. */
export interface Timeline {
    t: number[];
    lines: { key: "junction" | "case" | "board" | "hottest"; name: string; values: number[] }[];
}

const LINES = [["junction", "Junction"], ["case", "Case"], ["board", "Board under it"]] as const;

/** One part's temperatures through the phases beside the board's highest. */
export function timeline(result: ThermalResult, component: string | null): Timeline | null {
    const all = (result.fields ?? []).filter((item): item is SeriesField => "axes" in item && item.id.startsWith("over-time."));
    const read = (field: SeriesField | undefined) => (field?.values.type === "real" ? field.values.values : null);
    const board = all.find((item) => item.id === "over-time.board");
    const hottest = read(board);
    if (!board || !hottest) return null;
    const lines = LINES.flatMap(([key, name]) => {
        const values = component ? read(all.find((item) => item.refs?.[0] === component && item.refs[1] === key)) : null;
        return values ? [{ key, name, values }] : [];
    });
    return { t: board.axes[0]?.values ?? [], lines: [...lines, { key: "hottest", name: "Hottest board copper", values: hottest }] };
}

/** When each phase ran, from the setup the run froze. */
export function phaseSpans(over: ThermalOverTime | undefined): { id: string; from: number; to: number }[] {
    const spans: { id: string; from: number; to: number }[] = [];
    let at = 0;
    for (let cycle = 0; cycle < (over?.repeat ?? 1); cycle += 1) {
        for (const phase of over?.phases ?? []) {
            spans.push({ id: phase.id, from: at, to: at + phase.duration_s });
            at += phase.duration_s;
        }
    }
    return spans;
}
