import type { RunResult } from "../../run-overlay";
import type { DcChecks, Verdict } from "../../suite/summaries";
import type { SimSetup } from "../../types";

import { dcAnalysis } from "../settings";

import { netLeaf } from "../board-index";

import { orderedLoads, partOfLoad } from "./checks-model";

/** What the DC drop results show, from a run's result and its frozen setup: rails with their loads against the tree's limits, converters, inputs and losses. */

export interface LoadRow {
    /** The load's id, or the converter's that draws from the rail. */
    id: string;
    part?: string;
    rail: string;
    /** What the setup draws; of a converter, what the run found. */
    currentA?: number;
    voltageV: number;
    dropV: number;
    supplyV?: number;
    returnV?: number;
    limitV?: number;
    /** The least voltage allowed, where that is what the tree gives. */
    minV?: number;
    marginV?: number;
    verdict: Verdict;
    worstPin?: string;
}

export interface RailRow {
    id: string;
    net: string;
    voltageV: number;
    currentA: number;
    copperLossW?: number;
    maxJ?: number;
    /** Nearest its limit first. */
    loads: LoadRow[];
    worst?: LoadRow;
}

/** A place to show on the board. */
export interface Focus { component?: string; net?: string }

/** Drop share above which a DC drop usually points to an overstated load current. */
export const LARGE_DROP_SHARE = 0.2;

export interface LargeDropHint {
    load: LoadRow;
    rail: RailRow;
    share: number;
}

/** Whether `load` (or any load on the board) loses an implausible share of its rail's voltage. */
export function largeDropHint(model: ResultsModel, selected: LoadRow | null): LargeDropHint | null {
    const railOf = new Map(model.rails.map((rail) => [rail.id, rail]));
    const check = (load: LoadRow | null): LargeDropHint | null => {
        if (!load) return null;
        const rail = railOf.get(load.rail);
        if (!rail || rail.voltageV <= 0) return null;
        const share = load.dropV / rail.voltageV;
        return share >= LARGE_DROP_SHARE ? { load, rail, share } : null;
    };
    const own = check(selected);
    if (own) return own;
    let worst: LargeDropHint | null = null;
    for (const rail of model.rails) {
        const hit = check(rail.worst ?? null);
        if (hit && (!worst || hit.share > worst.share)) worst = hit;
    }
    return worst;
}

export interface ConverterRow {
    id: string;
    component?: string;
    inRail?: string;
    outRail?: string;
    inV: number;
    inA: number;
    inW: number;
    outV: number;
    outA: number;
    outW: number;
    lossW: number;
    efficiency: number;
    iterations: number;
    converged: boolean;
}

export interface InputRow {
    source: string;
    component?: string;
    rail?: string;
    currentA: number;
    powerW: number;
}

export interface ResultsModel {
    rails: RailRow[];
    converters: ConverterRow[];
    inputs: InputRow[];
    inputW: number;
    /** Return nets (GND) the run solved, with their loss. */
    returns: { net: string; copperLossW: number; maxJ: number }[];
    checks: DcChecks;
}

const NO_CHECKS: DcChecks = { loads: [], budgets: [], hot_spots: [], vias: [], findings: [] };

type Summary = NonNullable<RunResult["summary"]>;

const refOf = (ref?: string) => (ref ? ref.slice(ref.indexOf(":") + 1) : undefined);

export function buildResultsModel(result: RunResult, setup: SimSetup, analysisId: string): ResultsModel {
    const summary: Summary = result.summary ?? { loads: [], sources: [], probes: [] };
    const checks = summary.checks ?? NO_CHECKS;
    const analysis = setup.analyses.find((item) => item.id === analysisId) ?? dcAnalysis(setup);
    const solved = new Set(analysis && "rails" in analysis ? (analysis.rails as string[]) : []);
    const nets = new Map((summary.nets ?? []).map((item) => [item.net, item]));
    const railById = new Map(setup.rails.map((rail) => [rail.id, rail]));
    const outputs = new Set(setup.converters.map((item) => item.output_source));
    const sourceCurrent = new Map(summary.sources.map((item) => [item.source, item.current_a]));
    const drawn = new Map([...setup.loads.map((item) => [item.id, item.current_a] as const), ...(summary.converters ?? []).map((item) => [item.converter, item.input_current_a] as const)]);

    const loads = orderedLoads(checks.loads).map((item): LoadRow => ({
        id: item.load, part: partOfLoad(setup, item.load), rail: item.rail, currentA: drawn.get(item.load), voltageV: item.voltage_v,
        dropV: item.drop_v, supplyV: item.supply_drop_v, returnV: item.return_drop_v, limitV: item.limit_drop_v, minV: item.min_v,
        marginV: item.margin_v, verdict: item.verdict, worstPin: refOf(item.worst_pin),
    }));

    const rails: RailRow[] = setup.rails.flatMap((rail): RailRow[] => {
        if (!solved.has(rail.id)) return [];
        const net = refOf(rail.net) ?? rail.net;
        const own = loads.filter((load) => load.rail === rail.id);
        const result = nets.get(net);
        return [{
            id: rail.id,
            net: netLeaf(net),
            voltageV: rail.voltage_v,
            currentA: setup.sources.filter((source) => source.rail === rail.id)
                .reduce((sum, source) => sum + (sourceCurrent.get(source.id) ?? 0), 0),
            copperLossW: result?.copper_loss_w,
            maxJ: result?.max_current_density_a_per_m2,
            loads: own,
            worst: own.reduce<LoadRow | undefined>((held, load) => (!held || load.dropV > held.dropV ? load : held), undefined),
        }];
    }).sort((a, b) => b.voltageV - a.voltageV);
    const railNets = new Set(setup.rails.map((rail) => refOf(rail.net)));
    const returns = [...nets.values()].flatMap((item) => (railNets.has(item.net) ? []
        : [{ net: item.net, copperLossW: item.copper_loss_w, maxJ: item.max_current_density_a_per_m2 }]));

    const converters: ConverterRow[] = (summary.converters ?? []).map((item) => {
        const converter = setup.converters.find((entry) => entry.id === item.converter);
        const out = setup.sources.find((entry) => entry.id === converter?.output_source);
        return {
            id: item.converter,
            component: refOf(converter?.component),
            inRail: converter?.input_rail,
            outRail: out?.rail,
            inV: item.input_voltage_v,
            inA: item.input_current_a,
            inW: item.input_power_w,
            outV: item.output_voltage_v,
            outA: item.output_current_a,
            outW: item.output_power_w,
            lossW: item.loss_w,
            efficiency: item.input_power_w > 0 ? item.output_power_w / item.input_power_w : 0,
            iterations: item.iterations,
            converged: item.converged,
        };
    });

    const inputs: InputRow[] = setup.sources.flatMap((source): InputRow[] => {
        if (outputs.has(source.id) || !solved.has(source.rail)) return [];
        const currentA = sourceCurrent.get(source.id) ?? 0;
        return [{
            source: source.id,
            component: refOf(source.component),
            rail: source.rail,
            currentA,
            powerW: currentA * (railById.get(source.rail)?.voltage_v ?? 0),
        }];
    });
    const inputW = inputs.reduce((sum, item) => sum + item.powerW, 0);
    return { rails, converters, inputs, inputW, returns, checks };
}
