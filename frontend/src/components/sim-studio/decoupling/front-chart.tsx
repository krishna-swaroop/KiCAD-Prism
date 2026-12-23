import { useMemo, useState } from "react";
import { CartesianGrid, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from "recharts";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import { formatDb } from "../pi/pi-result";
import { ChartTip, GRID, SERIES, TICK } from "../suite/chart-parts";
import { niceTicks } from "../suite/curves";
import type { DecouplingSummary, SiteChange } from "../suite/summaries";

import { COST_TERMS, costTerms, frontPoints, sameChanges, type CostTerm, type FrontPoint } from "./decoupling-model";

/** What each size of set buys: the search's trade-off, a point per set, filled when it meets the target. Picking one gives its changes. */
export function FrontChart({ summary, guard, picked, onPick }: {
    summary: DecouplingSummary;
    /** Margin a set has to keep, dB. */
    guard: number;
    picked: SiteChange[];
    onPick: (changes: SiteChange[]) => void;
}) {
    const terms = costTerms(summary);
    const [term, setTerm] = useState<CostTerm>("count");
    const shown = terms.includes(term) ? term : terms[0];
    const points = useMemo(() => (shown ? frontPoints(summary, shown) : []), [shown, summary]);
    if (!points.length) return null;
    const margins = [...points.map((p) => p.margin), guard];
    const pad = (Math.max(...margins) - Math.min(...margins) || 1) * 0.12;
    const xs = points.map((p) => p.x);
    const room = (Math.max(...xs) - Math.min(...xs) || 1) * 0.06;
    const proposal = summary.optimisation!.changes;
    const nameOf = (point: FrontPoint) => (point.step.changes.length === 0 ? "As fitted" : sameChanges(point.step.changes, proposal) ? "Proposed" : null);
    const label = (point: FrontPoint) => `${COST_TERMS[shown]} ${point.x}, worst margin ${formatDb(point.margin)}, ${point.margin >= guard ? "meets the target" : "misses the target"}`;
    const dot = ({ cx, cy, payload }: { cx?: number; cy?: number; payload?: FrontPoint }) => {
        if (cx === undefined || cy === undefined || !payload) return <g />;
        const met = payload.margin >= guard;
        const chosen = picked.length > 0 && sameChanges(payload.step.changes, picked);
        const name = nameOf(payload);
        const right = payload.x < (Math.min(...xs) + Math.max(...xs)) / 2;
        return (
            <g role="button" tabIndex={0} aria-label={label(payload)} aria-pressed={chosen} className="cursor-pointer outline-none [&:focus-visible>circle:first-child]:stroke-ring"
                onClick={() => onPick(payload.step.changes)}
                onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onPick(payload.step.changes); } }}>
                <circle cx={cx} cy={cy} r={11} fill="transparent" stroke={chosen ? SERIES.limit : "transparent"} strokeWidth={1.5} />
                <circle cx={cx} cy={cy} r={4.5} fill={met ? SERIES.board : "hsl(var(--background))"} stroke={SERIES.board} strokeWidth={2} />
                {name && <text x={right ? cx + 10 : cx - 10} y={cy + 16} textAnchor={right ? "start" : "end"} {...TICK}>{name}</text>}
            </g>
        );
    };
    return (
        <div className="flex h-full min-h-0 flex-col">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 pt-1.5 text-xs">
                <span className="font-medium">Trade-off</span>
                <span className="flex items-center gap-1.5 text-muted-foreground"><Dot met /> meets the target</span>
                <span className="flex items-center gap-1.5 text-muted-foreground"><Dot /> misses it</span>
                {terms.length > 1 && (
                    <Select value={shown} onValueChange={(value) => setTerm(value as CostTerm)}>
                        <SelectTrigger size="sm" aria-label="Compare by" className="ml-auto h-6 text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>{terms.map((item) => <SelectItem key={item} value={item} className="text-xs">{COST_TERMS[item]}</SelectItem>)}</SelectContent>
                    </Select>
                )}
            </div>
            <div className="min-h-0 flex-1">
                <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart margin={{ top: 10, right: 20, bottom: 16, left: 4 }}>
                        <CartesianGrid {...GRID} />
                        <XAxis type="number" dataKey="x" name={COST_TERMS[shown]} domain={[Math.min(...xs) - room, Math.max(...xs) + room]} tick={TICK} ticks={niceTicks(Math.min(...xs) - room, Math.max(...xs) + room, 6).filter((v) => v >= 0 && (shown === "cost" || shown === "area_mm2" || Number.isInteger(v)))}
                            tickFormatter={(v: number) => String(Number(v.toPrecision(3)))}
                            label={{ value: COST_TERMS[shown], position: "insideBottom", offset: -8, ...TICK }} />
                        <YAxis type="number" dataKey="margin" name="Worst margin" domain={[Math.min(...margins) - pad, Math.max(...margins) + pad]} ticks={niceTicks(Math.min(...margins) - pad, Math.max(...margins) + pad)} tick={TICK} width={52}
                            tickFormatter={(v: number) => `${Math.round(v)} dB`} />
                        <Tooltip isAnimationActive={false} cursor={false} content={({ active, payload }) => {
                            const point = active ? payload?.[0]?.payload as FrontPoint | undefined : undefined;
                            return point ? <ChartTip title={`${COST_TERMS[shown]}: ${Number(point.x.toPrecision(3))}`} rows={[
                                { key: "m", name: "Worst margin", color: SERIES.board, value: formatDb(point.margin) },
                                { key: "c", name: "Changes", color: SERIES.quiet, value: String(point.step.changes.length) },
                            ]} /> : null;
                        }} />
                        <ReferenceLine y={guard} stroke={SERIES.limit} strokeWidth={1.5} strokeDasharray="5 4"
                            label={{ value: guard ? `Target + ${guard} dB` : "Target", position: "insideBottomRight", ...TICK }} />
                        <Scatter data={points} shape={dot} isAnimationActive={false} />
                    </ScatterChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}

function Dot({ met = false }: { met?: boolean }) {
    return <svg width="10" height="10" aria-hidden><circle cx="5" cy="5" r="3.5" fill={met ? SERIES.board : "hsl(var(--background))"} stroke={SERIES.board} strokeWidth="2" /></svg>;
}
