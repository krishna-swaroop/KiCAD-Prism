import type { ConverterLoop, FieldPoint, Finding, LoopCapacitor, LoopInductanceSummary, LoopShare, PointsField, SuiteResult } from "../suite/summaries";
import type { MissingFact, SimSetup } from "../types";

export type LoopResult = SuiteResult<LoopInductanceSummary>;

/** A part or net without its board: `main:C12` is C12. */
export const leaf = (ref: string) => ref.slice(ref.indexOf(":") + 1);

/** One entry per loop solved, and one per switching converter without any. */
export interface LoopRow {
    id: string;
    converter: string;
    /** The converter's part, with its phase from the second on. */
    name: string;
    loop: ConverterLoop | null;
    /** Of the copper, at the highest frequency solved. */
    inductanceH?: number;
}

/** Every switching converter of the setup, the largest loop first; those without a loop last. */
export function loopRows(summary: LoopInductanceSummary, setup: SimSetup): LoopRow[] {
    const solved = new Map(summary.loops.map((item) => [item.loop, item.high_frequency_inductance_h]));
    const loops = summary.converters ?? [];
    const partOf = (id: string, loop?: ConverterLoop) => leaf(setup.converters.find((item) => item.id === id)?.component
        ?? loop?.parts.find((part) => part.role !== "inductor")?.component ?? id);
    const rows = loops.map((loop): LoopRow => {
        const phase = loop.loop.slice(loop.converter.length + 1);
        return {
            id: loop.loop, converter: loop.converter, name: partOf(loop.converter, loop) + (phase ? ` phase ${phase}` : ""), loop, inductanceH: solved.get(loop.loop),
        };
    });
    const without = setup.converters.filter((item) => item.kind !== "linear" && !loops.some((loop) => loop.converter === item.id));
    return [
        ...rows.sort((a, b) => (b.inductanceH ?? 0) - (a.inductanceH ?? 0)),
        ...without.map((item): LoopRow => ({ id: item.id, converter: item.id, name: partOf(item.id), loop: null })),
    ];
}

/** The way to a converter's optional limit on the power tree. The readiness report never asks for it. */
export const limitFact = (converter: string): MissingFact => ({
    key: `converters/${converter}/max_loop_inductance_h`, path: "/converters", node: `converter:${converter}`, title: "Set a limit",
    message: "This converter's loop has no limit.", why: "Optional. Without a limit the loop is shown but not judged.",
    fields: [], patch: [], refs: [], needed_for: [],
});

/** The findings of one loop. */
export const findingsOf = (summary: LoopInductanceSummary, row: LoopRow): Finding[] =>
    (summary.findings ?? []).filter((item) => item.loop === row.id);

/** A capacitor's shares above 0 Hz, where a capacitor passes current. */
export const sharesOf = (capacitor: LoopCapacitor): LoopShare[] => capacitor.shares.filter((share) => share.f_hz > 0);

export function shareAt(capacitor: LoopCapacitor, hz: number | undefined): number | undefined {
    return capacitor.shares.find((share) => share.f_hz === hz)?.percent;
}

/** The capacitor that carries most of the current at the switching frequency, and what the loop is without it. */
export function mainCapacitor(row: LoopRow): { component: string; percent: number; withoutH?: number; growth?: number } | null {
    const at = row.loop?.field_f_hz;
    const best = row.loop?.capacitors.reduce<LoopCapacitor | null>((held, item) => ((shareAt(item, at) ?? -1) > (held ? shareAt(held, at) ?? -1 : -1) ? item : held), null);
    if (!best) return null;
    const without = best.if_removed_h;
    return {
        component: best.component, percent: shareAt(best, at)!, withoutH: without,
        growth: without !== undefined && row.inductanceH ? without / row.inductanceH - 1 : undefined,
    };
}

function points(result: LoopResult, id: string): FieldPoint[] {
    return result.fields?.find((item): item is PointsField => "points" in item && item.id === id)?.points ?? [];
}

/** The loop's route over the board, in order. */
export const pathOf = (result: LoopResult, loop: string) => points(result, `path-${loop}`);
/** Where another return via would help. */
export const viasOf = (result: LoopResult, loop: string) => points(result, `vias-${loop}`);

/** A loop's pack of `quantity`. Every loop publishes the same ones, so the loop's own paths tell them apart. */
function packPath(result: LoopResult, loop: ConverterLoop | null, quantity: string): string | null {
    const own = new Set(loop?.field_paths);
    return result.artifacts?.find((item) => item.quantity === quantity && own.has(item.path))?.path ?? null;
}

export const densityPath = (result: LoopResult, loop: ConverterLoop | null) => packPath(result, loop, "current_density_a_per_m2");

/** The packs of the current's two directions, for arrows. */
export function directionPaths(result: LoopResult, loop: ConverterLoop | null): [x: string, y: string] | null {
    const [x, y] = [packPath(result, loop, "current_density_x_a_per_m2"), packPath(result, loop, "current_density_y_a_per_m2")];
    return x && y ? [x, y] : null;
}

/** The layer most of a route runs on. */
export function mainLayer(route: FieldPoint[]): string | undefined {
    const counts = new Map<string, number>();
    for (const { slice_key: key } of route) if (key) counts.set(key, (counts.get(key) ?? 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0];
}
