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

/** The temperature a part is judged by: the one nearest its limit, else the innermost one known. */
export function decisive(part: PartRow): { node: Node; valueC?: number; limitC?: number } {
    const nodes = ([["junction", part.junctionC, part.junctionLimitC], ["case", part.caseC, part.caseLimitC], ["board", part.boardC, undefined]] as const)
        .map(([node, valueC, limitC]) => ({ node, valueC, limitC }));
    const known = nodes.filter((item) => item.valueC !== undefined);
    const limited = known.filter((item) => item.limitC !== undefined).sort((a, b) => a.limitC! - a.valueC! - (b.limitC! - b.valueC!));
    const held = limited[0] ?? known[0] ?? nodes[2];
    // A limit nothing could be held to still says what the part may take.
    return { ...held, limitC: held.limitC ?? part.junctionLimitC ?? part.caseLimitC };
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

/** How many of the parts and the board are over a limit, and what that makes of the whole. */
export function verdictOf(parts: PartRow[], board: Verdict): { over: number; verdict: Verdict } {
    const all = [...parts.map((part) => part.verdict), board];
    return { over: all.filter((item) => item === "fail").length, verdict: all.reduce((held, item) => (RANK[item] < RANK[held] ? item : held)) };
}

/** The hottest places of the board, hottest first. */
export function hotSpots(result: ThermalResult): FieldPoint[] {
    const field = result.fields?.find((item): item is PointsField => "points" in item && item.id === "hot-spots");
    return [...(field?.points ?? [])].sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
}

/** What the list of parts already shows. */
const LISTED = new Set(["part-too-hot", "board-too-hot", "board-hottest", "part-unjudged", "part-too-hot-over-time", "board-too-hot-over-time", "board-hottest-over-time"]);
const ONLY_SETTLED = new Set(["load-fails-hot"]);
const ONLY_TIMED = new Set(["cycle-not-settled"]);

/** What a run found besides the temperatures themselves, of the settled board or of the way through the phases. */
export function findingsOf(summary: ThermalSummary, timed: boolean): NonNullable<ThermalSummary["findings"]> {
    const others = timed ? ONLY_SETTLED : ONLY_TIMED;
    return (summary.findings ?? []).filter(({ kind }) => !LISTED.has(kind) && !others.has(kind));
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
    const shown = rest.length ? sorted.filter((item) => Math.abs(item.riseK) >= least) : sorted;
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

type Node = "junction" | "case" | "board";

/** Temperatures through the phases, all at the instants `t`. */
export interface Curves {
    t: number[];
    /** The hottest copper of the board. */
    board: number[];
    parts: Map<string, Partial<Record<Node, number[]>>>;
}

export function curvesOf(result: ThermalResult): Curves | null {
    const all = (result.fields ?? []).filter((item): item is SeriesField => "axes" in item && item.id.startsWith("over-time."));
    const read = (field: SeriesField | undefined) => (field?.values.type === "real" ? field.values.values : null);
    const whole = all.find((item) => item.id === "over-time.board");
    const board = read(whole);
    if (!whole || !board) return null;
    const parts: Curves["parts"] = new Map();
    for (const field of all) {
        const [component, node] = field.refs ?? [];
        const values = read(field);
        if (field !== whole && component && values) parts.set(component, { ...parts.get(component), [node as Node]: values });
    }
    return { t: whole.axes[0]?.values ?? [], board, parts };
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
