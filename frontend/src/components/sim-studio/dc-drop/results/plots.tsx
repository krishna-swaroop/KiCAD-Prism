import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
// react-doctor-disable-next-line prefer-dynamic-import - the whole module is loaded with React.lazy (see drawer)
import { Area, AreaChart, CartesianGrid, ComposedChart, Line, LineChart, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { type LoadedGrid, type RunRealization, type RunResult } from "../../run-overlay";
import { ChartTip, GRID, SERIES, TICK } from "../../suite/chart-parts";
import { CursorLines } from "../../suite/cursor-lines";
import { CursorReadout, signed, useCursors, type ReadLine } from "../../suite/cursors";
import { logTicks, niceTicks } from "../../suite/curves";
import { BAD, Marks, PlotName } from "../../suite/plot";
import { layerName } from "../../suite/quantities";
import type { SimRun } from "../../types";

import type { ProfilePoint } from "./board-pane";
import { formatChange, percent } from "./format";
import { fieldArtifact, gridFor, histogram, profile } from "./grids";

const MARGIN = { top: 8, right: 24, bottom: 0, left: 0 } as const;
const mm = (value: number) => `${Number(value.toPrecision(3))} mm`;
const mm2 = (value: number) => `${Number(value.toPrecision(3))}\u00a0mm²`;
const perMm2 = (value: number) => `${Number(value.toPrecision(3))} A/mm²`;
const share = (value: number) => `${Number((100 * value).toPrecision(2))} %`;
const thousands = (value: number) => value.toLocaleString("en", { maximumFractionDigits: 0 });

function Note({ children }: { children: ReactNode }) {
    return <p className="p-4 text-sm text-muted-foreground">{children}</p>;
}
const Waiting = () => <Loader2 className="m-4 size-4 animate-spin text-muted-foreground" />;

function useGrid(projectId: string, run: SimRun, result: RunResult, quantity: string, net: string | null) {
    const [grid, setGrid] = useState<LoadedGrid | null>(null);
    useEffect(() => {
        setGrid(null);
        const artifact = fieldArtifact(result, quantity);
        if (!artifact) return;
        let cancelled = false;
        gridFor(projectId, run.run_id, artifact, net).then((value) => { if (!cancelled) setGrid(value); }).catch(() => undefined);
        return () => { cancelled = true; };
    }, [net, projectId, quantity, result, run.run_id]);
    return grid;
}
type GridOf = { projectId: string; run: SimRun; result: RunResult; net: string | null };

/** How a quantity reads along a line: a voltage as its change from A, in mV. */
const ALONG: Record<string, { name: string; scale: number; unit: string; change?: boolean }> = {
    voltage_v: { name: "Voltage from A", scale: 1e3, unit: "mV", change: true },
    current_density_a_per_m2: { name: "Current density", scale: 1e-6, unit: "A/mm²" },
    power_density_w_per_m3: { name: "Power density", scale: 1e-9, unit: "W/mm³" },
};

/** The board's quantity along the line from cursor A to cursor B, broken where the line leaves the copper. */
export function ProfilePlot({ quantity, points, ...of }: GridOf & { quantity: string; points: [ProfilePoint, ProfilePoint] | null }) {
    const grid = useGrid(of.projectId, of.run, of.result, quantity, of.net);
    const { name, scale, unit, change } = ALONG[quantity] ?? { name: quantity, scale: 1, unit: "" };
    const line = useMemo(() => (grid && points ? profile(grid.grid, points[0].sliceKey, points[0].mm, points[1].mm) : null), [grid, points]);
    const data = useMemo(() => {
        const from = change ? line?.points.find(([, v]) => Number.isFinite(v))?.[1] ?? 0 : 0;
        return (line?.points ?? []).map(([x, v]) => ({ x, v: Number.isFinite(v) ? (v - from) * scale : null }));
    }, [change, line, scale]);
    if (!points) return <Note>Put cursors A and B on the board</Note>;
    if (!grid || !line) return <Waiting />;
    const values = data.flatMap(({ v }) => (v === null ? [] : [v]));
    if (!values.length) return <Note>No copper between A and B on {layerName(line.slice)}</Note>;
    const text = (value: number) => (change ? formatChange(value / scale, "V") : `${Number(value.toPrecision(3))} ${unit}`);
    const [low, high] = [change ? Math.min(...values) : 0, Math.max(...values)];
    const pad = (high - low || 1) * 0.1;
    const domain: [number, number] = [change ? low - pad : 0, high + 2 * pad];
    const other = points[1].sliceKey && points[1].sliceKey !== line.slice ? `B stands on ${layerName(points[1].sliceKey)}` : undefined;
    return (
        <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={MARGIN}>
                <CartesianGrid {...GRID} vertical={false} />
                <XAxis dataKey="x" type="number" domain={[0, line.length]} ticks={[0, ...niceTicks(0, line.length, 8).filter((x) => x > 0.04 * line.length && x < 0.96 * line.length), line.length]}
                    tick={TICK} height={24} tickLine={false} axisLine={GRID} tickFormatter={(x: number) => (x === 0 ? "A" : x === line.length ? "B" : mm(x))} />
                <YAxis domain={domain} ticks={niceTicks(domain[0], domain[1], 4)} allowDataOverflow tick={TICK} width={76} tickLine={false} axisLine={false} tickFormatter={text} />
                <Line type="linear" dataKey="v" stroke={SERIES.board} strokeWidth={2} dot={false} activeDot={{ r: 3 }} connectNulls={false} isAnimationActive={false} />
                <Tooltip isAnimationActive={false} cursor={{ stroke: SERIES.quiet, strokeOpacity: 0.5 }} content={({ active, label, payload }) => {
                    const value = payload?.[0]?.value;
                    return active && typeof value === "number" ? <ChartTip title={`${mm(Number(label))} from A`} rows={[{ key: "v", name, color: SERIES.board, value: text(value) }]} /> : null;
                }} />
                <PlotName note={other}>{`${name}, on ${layerName(line.slice)}`}</PlotName>
            </LineChart>
        </ResponsiveContainer>
    );
}

/** How much copper carries at least each current density: a few hot corners and a broad overload look alike on the board, not here. */
export function DistributionPlot({ limit, ...of }: GridOf & { limit?: number }) {
    const grid = useGrid(of.projectId, of.run, of.result, "current_density_a_per_m2", of.net);
    const cursors = useCursors();
    const found = useMemo(() => {
        if (!grid) return null;
        const cells = histogram(grid.grid, 160, 1e-6);
        let left = cells.total;
        const above: { x: number; area: number }[] = [];
        cells.area.forEach((area, k) => {
            if (left > 1e-9) above.push({ x: cells.edges[k], area: left });
            left -= area;
        });
        return { ...cells, above };
    }, [grid]);
    const lines = useMemo((): ReadLine[] => {
        const above = found?.above ?? [];
        const step = above.length > 1 ? above[1].x - above[0].x : 1;
        return [{ key: "area", name: "Copper above", color: SERIES.board, format: mm2, at: (x) => above[Math.min(above.length - 1, Math.max(0, Math.floor(x / step)))]?.area }];
    }, [found]);
    if (!grid || !found) return <Waiting />;
    if (!(found.max > 0)) return <Note>No current on {of.net ?? "the solved nets"}</Note>;
    const { above, p95, p99, total, max } = found;
    const top = max * 1.02;
    const least = Math.max(above[above.length - 1].area / 1.5, total * 1e-6);
    // room above the line for what is plotted
    const roof = total * 4;
    const at = (x: number) => Number(lines[0].at(x));
    const marks = [["5 % of the copper", p95], ["1 %", p99]].map(([name, x]) => ({ key: `${name}`, x: Number(x), y: at(Number(x)), name: `${name}`, value: `above ${perMm2(Number(x))}`, after: true }));
    return (
        <div className="flex h-full min-h-0 flex-col">
            <div className="min-h-0 flex-1">
                <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={above} margin={MARGIN} className="cursor-crosshair select-none">
                        <CartesianGrid {...GRID} vertical={false} />
                        {limit !== undefined && limit < top && <ReferenceArea x1={limit} x2={top} fill={BAD} fillOpacity={0.12} />}
                        <XAxis dataKey="x" type="number" domain={[0, top]} ticks={niceTicks(0, top, 8)} allowDataOverflow tick={TICK} height={24} tickLine={false} axisLine={GRID} tickFormatter={perMm2} />
                        <YAxis scale="log" type="number" domain={[least, roof]} ticks={logTicks(least, roof)} allowDataOverflow tick={TICK} width={76} tickLine={false} axisLine={false} tickFormatter={mm2} />
                        <Area type="stepAfter" dataKey="area" stroke={SERIES.board} strokeWidth={2} fill={SERIES.board} fillOpacity={0.08} dot={false} activeDot={{ r: 3 }} isAnimationActive={false} />
                        {limit !== undefined && limit < top && <ReferenceLine x={limit} stroke={BAD} strokeWidth={1} label={{ value: `Limit ${perMm2(limit)}`, position: "insideTopLeft", fill: BAD, fontSize: TICK.fontSize }} />}
                        <Tooltip isAnimationActive={false} cursor={{ stroke: SERIES.quiet, strokeOpacity: 0.5 }} content={({ active, label, payload }) => {
                            const value = payload?.[0]?.value;
                            return active && typeof value === "number" ? <ChartTip title={perMm2(Number(label))} rows={[{ key: "area", name: "Copper above", color: SERIES.board, value: `${mm2(value)}, ${percent(value / total)}` }]} /> : null;
                        }} />
                        <Marks marks={marks} />
                        <PlotName note={limit !== undefined && limit >= top ? `Limit ${perMm2(limit)}` : undefined}>{`Copper of ${of.net ?? "the solved nets"} above a current density`}</PlotName>
                        <CursorLines cursors={cursors} lines={lines} snaps={[p95, p99, ...(limit !== undefined ? [limit] : [])]} />
                    </ComposedChart>
                </ResponsiveContainer>
            </div>
            <CursorReadout cursors={cursors} name="Current density" format={perMm2} apart={(a, b) => signed(b - a, perMm2)} lines={lines} range={{ low: 0, high: max }} />
        </div>
    );
}

const STOPS: Record<string, string> = {
    "unknown-budget": "Stopped at the size limit", "max-passes": "Stopped at the pass limit", "target-error": "Reached the target error", "nothing-to-refine": "Nothing left to refine",
};

/** The error estimate falling as the mesh is refined. */
export function MeshPlot({ realization }: { realization?: RunRealization }) {
    const mesh = realization?.mesh;
    const passes = (mesh?.adaptive?.passes ?? []).filter((pass) => pass.relative_estimate > 0);
    if (passes.length < 2) return <Note>{mesh ? `One mesh, ${thousands(mesh.unknowns)} unknowns` : "No mesh data"}</Note>;
    const [xs, ys] = [passes.map((pass) => pass.unknowns), passes.map((pass) => pass.relative_estimate)];
    const x: [number, number] = [Math.min(...xs) / 1.15, Math.max(...xs) * 1.15];
    const y: [number, number] = [Math.min(...ys) / 1.6, Math.max(...ys) * 2];
    const last = passes[passes.length - 1];
    return (
        <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={passes} margin={MARGIN}>
                <CartesianGrid {...GRID} vertical={false} />
                <XAxis dataKey="unknowns" type="number" scale="log" domain={x} ticks={logTicks(...x)} allowDataOverflow tick={TICK} height={24} tickLine={false} axisLine={GRID} tickFormatter={thousands} />
                <YAxis type="number" scale="log" domain={y} ticks={logTicks(...y)} allowDataOverflow tick={TICK} width={76} tickLine={false} axisLine={false} tickFormatter={share} />
                <Area type="linear" dataKey="relative_estimate" stroke={SERIES.board} strokeWidth={2} fill="none" dot={{ r: 3, fill: SERIES.board, strokeWidth: 0 }} activeDot={{ r: 4 }} isAnimationActive={false} />
                <Tooltip isAnimationActive={false} cursor={{ stroke: SERIES.quiet, strokeOpacity: 0.5 }} content={({ active, payload }) => {
                    const pass = payload?.[0]?.payload as (typeof passes)[number] | undefined;
                    return active && pass ? <ChartTip title={`${thousands(pass.unknowns)} unknowns`} rows={[{ key: "e", name: "Error estimate", color: SERIES.board, value: share(pass.relative_estimate) }]} /> : null;
                }} />
                <Marks marks={[{ key: "last", x: last.unknowns, y: last.relative_estimate, name: share(last.relative_estimate), value: `with ${thousands(last.unknowns)}`, below: true }]} />
                <PlotName note={STOPS[mesh!.adaptive!.stop] ?? mesh!.adaptive!.stop}>Error estimate against unknowns</PlotName>
            </AreaChart>
        </ResponsiveContainer>
    );
}
