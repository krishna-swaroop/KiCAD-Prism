import type { ConverterLoop, FieldPoint, Finding, LoopCapacitor, LoopInductanceSummary, LoopShare, PointsField, SuiteResult } from "../suite/summaries";
import type { SimSetup } from "../types";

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

/** The findings of one loop. They name its converter's part, or only capacitors, which can stand in several loops. */
export function findingsOf(summary: LoopInductanceSummary, row: LoopRow, setup: SimSetup): Finding[] {
    const converters = new Set(setup.converters.map((item) => item.component));
    const own = setup.converters.find((item) => item.id === row.converter)?.component;
    const capacitors = new Set(row.loop?.capacitors.map((item) => item.component));
    return (summary.findings ?? []).filter((item) => {
        const named = item.objects.filter((ref) => converters.has(ref));
        return named.length ? named.includes(own ?? "") : item.objects.some((ref) => capacitors.has(ref));
    });
}

/** A capacitor's shares above 0 Hz, where a capacitor passes current. */
export const sharesOf = (capacitor: LoopCapacitor): LoopShare[] => capacitor.shares.filter((share) => share.f_hz > 0);

export function shareAt(capacitor: LoopCapacitor, hz: number | undefined): number | undefined {
    return capacitor.shares.find((share) => share.f_hz === hz)?.percent;
}

/** Up to three of the loop's frequencies for the table: the one its current is drawn at, the highest, and the middle of the two. */
export function shareColumns(loop: ConverterLoop): number[] {
    const all = [...new Set(loop.capacitors.flatMap((item) => sharesOf(item).map((share) => share.f_hz)))].sort((a, b) => a - b);
    const from = Math.max(0, all.indexOf(loop.field_f_hz ?? all[0]));
    const last = all.length - 1;
    return [...new Set([from, Math.round((from + last) / 2), last])].flatMap((k) => all[k] ?? []);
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

/** The pack of a loop's current density. Every loop publishes the same quantity, so the loop's own paths tell them apart. */
export function densityPath(result: LoopResult, loop: ConverterLoop | null): string | null {
    return (result.artifacts ?? []).find((item) => item.quantity === "current_density_a_per_m2" && loop?.field_paths?.includes(item.path))?.path ?? null;
}

/** The layer most of a route runs on. */
export function mainLayer(route: FieldPoint[]): string | undefined {
    const counts = new Map<string, number>();
    for (const { slice_key: key } of route) if (key) counts.set(key, (counts.get(key) ?? 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0];
}
