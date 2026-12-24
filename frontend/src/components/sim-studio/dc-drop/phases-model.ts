import type { SimSetup, ThermalAnalysis, ThermalOverTime, ThermalPhase, ThermalStart } from "../types";

import { niceTicks } from "../suite/curves";

import { netLeaf } from "./board-index";

/** Power over time as the Board panel edits it: phases of the setup's thermal analysis, each a list of what differs from the tree. */

// As backend `derivation.py` names it; the server adds the rest of the analysis.
const THERMAL_ID = "thermal";

export const STARTS: Record<ThermalStart, string> = { ambient: "Switched on cold", steady: "Already settled", average: "Cycling for long" };

const thermalOf = (setup: SimSetup) => setup.analyses.find((item): item is ThermalAnalysis => item.kind === "thermal");

export const overTimeOf = (setup: SimSetup): ThermalOverTime | undefined => thermalOf(setup)?.over_time;

/** The setup with its phases changed; without a phase the run answers for the settled board alone. */
export function withPhases(setup: SimSetup, change: (value: ThermalOverTime) => ThermalOverTime): SimSetup {
    const before: ThermalAnalysis = thermalOf(setup) ?? { id: THERMAL_ID, kind: "thermal" };
    const { over_time, ...rest } = before;
    const next = change(over_time ?? { phases: [] });
    const analysis: ThermalAnalysis = next.phases.length ? { ...rest, over_time: next } : rest;
    return { ...setup, analyses: thermalOf(setup) ? setup.analyses.map((item) => (item === before ? analysis : item)) : [...setup.analyses, analysis] };
}

/** One thing a phase sets: a load's current, a part's heat, what a mount or heatsink is held at, or the air. */
export interface Change {
    key: string;
    label: string;
    unit: string;
    value: number;
}
type Offer = Omit<Change, "value"> & { value?: number };

const local = (ref: string) => ref.slice(ref.indexOf(":") + 1);

/** Everything a phase may set, with the value it has without one. */
export function offers(setup: SimSetup): Offer[] {
    const environment = setup.thermal_environment;
    const heated = [...new Set([...setup.loads, ...setup.converters].flatMap((item) => item.component ?? []))];
    return [
        ...setup.loads.map((load) => ({
            key: `load:${load.id}`, unit: "A", value: load.current_a,
            label: `${load.component ? local(load.component) : load.id}, ${netLeaf(setup.rails.find((rail) => rail.id === load.rail)?.net ?? load.rail).replace(/^.*:/, "")}`,
        })),
        ...heated.map((part) => ({ key: `power:${part}`, label: `${local(part)} heat`, unit: "W", value: setup.part_facts?.[part]?.dissipation_w })),
        ...(environment?.mounts ?? []).map((mount) => ({ key: `mount:${mount.id}`, label: `Mount ${mount.id}`, unit: "°C", value: mount.temperature_c })),
        ...(environment?.attachments ?? []).map((sink) => ({ key: `sink:${sink.component}`, label: `Heatsink on ${local(sink.component)}`, unit: "°C", value: sink.sink_c })),
        { key: "ambient", label: "Ambient", unit: "°C", value: environment?.ambient_c },
    ];
}

/** What a phase sets, in the order of the offers; a name the tree no longer has keeps its own. */
export function changesOf(phase: ThermalPhase, offered: Offer[]): Change[] {
    const set: [string, number][] = [
        ...(phase.loads ?? []).map((item): [string, number] => [`load:${item.load}`, item.current_a]),
        ...(phase.part_power ?? []).map((item): [string, number] => [`power:${item.component}`, item.power_w]),
        ...(phase.held ?? []).map((item): [string, number] => [item.mount ? `mount:${item.mount}` : `sink:${item.component}`, item.temperature_c]),
        ...(phase.ambient_c === undefined ? [] : [["ambient", phase.ambient_c] as [string, number]]),
    ];
    const units: Record<string, string> = { load: "A", power: "W" };
    return set.map(([key, value]) => {
        const offer = offered.find((item) => item.key === key);
        return { key, value, label: offer?.label ?? local(key), unit: offer?.unit ?? units[key.split(":")[0]] ?? "°C" };
    });
}

/** The phase with one thing set, or left as the setup has it (`undefined`). */
export function withChange(phase: ThermalPhase, key: string, value: number | undefined): ThermalPhase {
    const kind = key.split(":", 1)[0];
    const name = key.slice(kind.length + 1);
    const { loads = [], part_power = [], held = [], ambient_c, ...rest } = phase;
    const put = <T,>(list: T[], same: (item: T) => boolean, item: T | undefined): T[] => {
        const k = list.findIndex(same);
        if (item === undefined) return list.filter((entry) => !same(entry));
        return k < 0 ? [...list, item] : list.map((entry, i) => (i === k ? item : entry));
    };
    const on = <T,>(item: T) => (value === undefined ? undefined : item);
    const next = {
        loads: kind === "load" ? put(loads, (item) => item.load === name, on({ load: name, current_a: value! })) : loads,
        part_power: kind === "power" ? put(part_power, (item) => item.component === name, on({ component: name, power_w: value! })) : part_power,
        held: kind === "mount" ? put(held, (item) => item.mount === name, on({ mount: name, temperature_c: value! }))
            : kind === "sink" ? put(held, (item) => item.component === name, on({ component: name, temperature_c: value! })) : held,
    };
    const ambient = kind === "ambient" ? value : ambient_c;
    return {
        ...rest,
        ...Object.fromEntries(Object.entries(next).filter(([, list]) => list.length)),
        ...(ambient === undefined ? {} : { ambient_c: ambient }),
    };
}

/** The unit people say a time in, and its seconds. */
const spanUnit = (seconds: number): [number, string] => (
    seconds > 0 && seconds < 0.1 ? [1e-3, "ms"] : seconds < 120 ? [1, "s"] : seconds < 7200 ? [60, "min"] : [3600, "h"]);

/** Ticks from 0 to `end`, round in the unit `end` is said in. */
export function spanTicks(end: number): number[] {
    const [scale] = spanUnit(end);
    return niceTicks(0, end / scale, 6).map((tick) => tick * scale);
}

/** Seconds as people say them: 3.3 ms, 90 s, 15 min, 2 h. */
export function formatSpan(seconds: number): string {
    const [scale, unit] = spanUnit(seconds);
    return `${Number((seconds / scale).toPrecision(3))} ${unit}`;
}
