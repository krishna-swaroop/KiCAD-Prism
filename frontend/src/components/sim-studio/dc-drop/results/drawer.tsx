import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ChevronDown, ChevronUp, Loader2 } from "lucide-react";
import {
    Area,
    AreaChart,
    CartesianGrid,
    Legend,
    Line,
    LineChart,
    ReferenceLine,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

import { quantityArtifact, runBase, type LoadedGrid, type ResultArtifact, type RunRealization, type RunResult } from "../../run-overlay";
import { packItems, packOf, packValues } from "../../quantity-pack";
import type { SimRun } from "../../types";

import type { ProfilePoint } from "./board-pane";
import { formatChange } from "./format";
import { fieldArtifact, gridFor, histogram, profile } from "./grids";
import { amps, density, percent, volts, watts, type LoadRow, type ResultsModel } from "./results-model";
import type { Focus } from "./side-panel";

export type DrawerTab = "loads" | "rails" | "converters" | "vias" | "profile" | "distribution" | "convergence";

const TITLES: Record<DrawerTab, string> = {
    loads: "Loads", rails: "Rails", converters: "Converters", vias: "Vias",
    profile: "Profile", distribution: "Distribution", convergence: "Convergence",
};

type Props = {
    projectId: string;
    run: SimRun;
    result: RunResult;
    model: ResultsModel;
    tab: DrawerTab;
    /** Collapsed, only the tab strip shows; a tab click opens the drawer on it. */
    open: boolean;
    onTab: (tab: DrawerTab) => void;
    onOpen: (open: boolean) => void;
    net: string | null;
    quantity: string;
    profilePoints: [ProfilePoint, ProfilePoint] | null;
    onFocus: (focus: Focus) => void;
};

/** The tabs a result has something for, in reading order. */
export function drawerTabs(model: ResultsModel): DrawerTab[] {
    return (["loads", "rails", "converters", "vias", "profile", "distribution", "convergence"] as DrawerTab[]).filter((tab) =>
        (tab !== "rails" || model.rails.length > 1) && (tab !== "converters" || model.converters.length > 0));
}

/**
 * Analysis below the board: tables and plots of the run. It collapses to its
 * tab strip: a tab opens it on that tab, the open tab (or the chevron)
 * closes it again.
 */
export function Drawer({ projectId, run, result, model, tab, open, onTab, onOpen, net, quantity, profilePoints, onFocus }: Props) {
    const tabs = drawerTabs(model);
    const shown = tabs.includes(tab) ? tab : tabs[0];
    const pick = (item: DrawerTab) => {
        if (open && item === shown) {
            onOpen(false);
            return;
        }
        onTab(item);
        onOpen(true);
    };
    return (
        <div className="flex h-full min-h-0 flex-col">
            <div className={cn("flex items-center px-2", open && "border-b")}>
                <Tabs value={open ? shown : ""} className="min-w-0 flex-1">
                    <TabsList variant="line">
                        {tabs.map((item) => (
                            <TabsTrigger key={item} value={item} onClick={() => pick(item)}
                                className="data-[state=active]:text-primary dark:data-[state=active]:text-primary after:!bg-primary data-[state=active]:font-semibold"
                                onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); pick(item); } }}>
                                {TITLES[item]}
                            </TabsTrigger>
                        ))}
                    </TabsList>
                </Tabs>
                <Button variant="ghost" size="icon" className="size-7 shrink-0" aria-label={open ? "Collapse the analysis drawer" : "Expand the analysis drawer"}
                    aria-expanded={open} title={open ? "Collapse" : "Expand"} onClick={() => onOpen(!open)}>
                    {open ? <ChevronDown aria-hidden /> : <ChevronUp aria-hidden />}
                </Button>
            </div>
            {open && (
                <div className="min-h-0 flex-1 overflow-auto">
                    {shown === "loads" && <LoadsTab model={model} onFocus={onFocus} />}
                    {shown === "rails" && <RailsTab model={model} onFocus={onFocus} />}
                    {shown === "converters" && <ConvertersTab model={model} onFocus={onFocus} />}
                    {shown === "vias" && <ViasTab projectId={projectId} run={run} result={result} />}
                    {shown === "profile" && <ProfileTab projectId={projectId} run={run} result={result} net={net} quantity={quantity} points={profilePoints} />}
                    {shown === "distribution" && <DistributionTab projectId={projectId} run={run} result={result} net={net} />}
                    {shown === "convergence" && <ConvergenceTab realization={(result as { realization?: RunRealization }).realization} />}
                </div>
            )}
        </div>
    );
}

const layer = (key?: string) => key?.replace(/^copper\./, "") ?? "?";

function Table({ head, children }: { head: ReactNode[]; children: ReactNode }) {
    return (
        <table className="w-full text-xs">
            <thead className="sticky top-0 bg-background text-left text-muted-foreground">
                {/* react-doctor-disable-next-line no-array-index-as-key - fixed columns: a column's position is its identity */}
                <tr>{head.map((label, index) => <th key={index} className={cn("whitespace-nowrap border-b px-3 py-1.5 font-medium", index > 0 && "text-right")}>{label}</th>)}</tr>
            </thead>
            <tbody className="tabular-nums">{children}</tbody>
        </table>
    );
}

function Row({ cells, onClick, tone }: { cells: ReactNode[]; onClick?: () => void; tone?: "bad" }) {
    return (
        <tr onClick={onClick} tabIndex={onClick ? 0 : undefined}
            onKeyDown={onClick && ((event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onClick(); } })}
            className={cn("border-b border-border/50", onClick && "cursor-pointer hover:bg-muted/60", tone === "bad" && "text-destructive")}>
            {/* react-doctor-disable-next-line no-array-index-as-key - fixed columns: a column's position is its identity */}
            {cells.map((cell, index) => <td key={index} className={cn("px-3 py-1", index > 0 && "text-right")}>{cell}</td>)}
        </tr>
    );
}

/** Supply drop, then return drop, as shares of the load's budget, on the tab's common scale. */
function UsageBar({ load, scale, split }: { load: LoadRow; scale: number; split: boolean }) {
    const share = (v?: number) => (v !== undefined && load.budgetV ? v / load.budgetV : 0);
    const supply = split ? share(load.supplyV) : share(load.dropV);
    const back = split ? share(load.returnV) : 0;
    const width = (v: number) => `${Math.min(100, (100 * v) / scale)}%`;
    const over = (load.share ?? 0) > 1;
    return (
        <div className="relative h-2.5 w-full min-w-24 rounded-sm bg-muted">
            <div className="absolute inset-y-0 left-0 flex overflow-hidden rounded-sm" style={{ width: width(supply + back) }}>
                <div className={cn("h-full", over ? "bg-destructive" : "bg-primary")} style={{ width: `${(100 * supply) / Math.max(supply + back, 1e-12)}%` }} />
                <div className={cn("h-full", over ? "bg-destructive/60" : "bg-muted-foreground/60")} style={{ width: `${(100 * back) / Math.max(supply + back, 1e-12)}%` }} />
            </div>
            {scale >= 1 && <div className="absolute -inset-y-0.5 w-px bg-destructive" style={{ left: width(1) }} title="Budget" />}
        </div>
    );
}

/**
 * Every load, worst share of its budget first, with its drop as a bar. The
 * bars share one scale, fitted to the worst load rather than to the budget,
 * so small drops still read; the budget is marked once the scale reaches it.
 */
function LoadsTab({ model, onFocus }: { model: ResultsModel; onFocus: (focus: Focus) => void }) {
    const loads = model.loads;
    const split = loads.some((load) => load.returnV !== undefined);
    const worst = loads.reduce((max, load) => Math.max(max, load.share ?? 0), 0);
    const scale = niceScale(Math.max(worst, 0.01) * 1.1);
    const scaleLabel = (
        <span className="inline-flex items-center gap-2">
            {split && (
                <span className="inline-flex items-center gap-1 font-normal">
                    <span className="size-2 rounded-sm bg-primary" />supply
                    <span className="ml-1 size-2 rounded-sm bg-muted-foreground/60" />return
                </span>
            )}
            <span>of budget, 0–{Math.round(scale * 100)} %</span>
        </span>
    );
    return (
        <Table head={["Load", "Rail", "Current", "Drop", ...(split ? ["Supply", "Return"] : []), "Budget", "Used", scaleLabel]}>
            {loads.map((load) => (
                <Row key={load.id} tone={(load.share ?? 0) > 1 ? "bad" : undefined} onClick={() => onFocus({ component: load.component })}
                    cells={[load.component ?? load.id, <span className="font-mono">{load.railNet}</span>, amps(load.currentA), volts(load.dropV),
                        ...(split ? [volts(load.supplyV), volts(load.returnV)] : []), volts(load.budgetV), percent(load.share),
                        <UsageBar load={load} scale={scale} split={split} />]} />
            ))}
        </Table>
    );
}

/** The next 1, 2 or 5 step at or above `v` (a share: 0.12 gives 0.2). */
function niceScale(v: number): number {
    const decade = 10 ** Math.floor(Math.log10(v));
    for (const step of [1, 2, 2.5, 5, 10]) if (step * decade >= v) return step * decade;
    return 10 * decade;
}

function RailsTab({ model, onFocus }: { model: ResultsModel; onFocus: (focus: Focus) => void }) {
    return (
        <Table head={["Rail", "Voltage", "Current", "Copper loss", "Peak density", "Worst load", "Worst drop", "Budget"]}>
            {model.rails.map((rail) => (
                <Row key={rail.id} tone={(rail.worst?.share ?? 0) > 1 ? "bad" : undefined} onClick={() => onFocus({ net: rail.net })}
                    cells={[<span className="font-mono">{rail.net}</span>, `${rail.voltageV} V`, amps(rail.currentA), watts(rail.copperLossW), density(rail.maxJ),
                        rail.worst?.component ?? "—", volts(rail.worst?.dropV), `${volts(rail.budgetV)}${rail.budgetFromTolerance ? "" : " (5 %)"}`]} />
            ))}
            {model.returns.map((item) => (
                <Row key={item.net} onClick={() => onFocus({ net: item.net })}
                    cells={[<span className="font-mono">{item.net}</span>, "return", "—", watts(item.copperLossW), density(item.maxJ), "—", "—", "—"]} />
            ))}
        </Table>
    );
}

function ConvertersTab({ model, onFocus }: { model: ResultsModel; onFocus: (focus: Focus) => void }) {
    const net = (id?: string) => model.rails.find((rail) => rail.id === id)?.net ?? id ?? "—";
    return (
        <Table head={["Converter", "In → out", "Input", "Output", "Efficiency", "Loss", "Solves"]}>
            {model.converters.map((c) => (
                <Row key={c.id} onClick={() => onFocus({ component: c.component })}
                    cells={[c.component ?? c.id, <span className="font-mono">{net(c.inRail)} → {net(c.outRail)}</span>,
                        `${volts(c.inV)} · ${amps(c.inA)} · ${watts(c.inW)}`, `${volts(c.outV)} · ${amps(c.outA)} · ${watts(c.outW)}`,
                        percent(c.efficiency), watts(c.lossW), <>{c.iterations}{!c.converged && <Badge variant="warning" className="ml-1 h-4 px-1 text-[10px]">not settled</Badge>}</>]} />
            ))}
        </Table>
    );
}

interface ViaRow { hole: number; current: number; power: number; span: string }

/** Per via: its busiest segment's current and slices, and its heat (the run's via packs). */
async function viaRows(base: string, current: ResultArtifact, power: ResultArtifact | undefined): Promise<ViaRow[]> {
    const [currents, heat] = await Promise.all([packOf(base, current.path), power ? packOf(base, power.path) : null]);
    const items = packItems(currents);
    if (!items) return [];
    const watts = heat ? packValues(heat) ?? {} : {};
    const short = (key: string) => key.replace(/^copper\./, "");
    return Array.from(items.indices, (hole, k) => ({
        hole,
        current: items.values[k],
        power: watts[hole] ?? 0,
        span: items.spans ? `${short(items.spans[k][0])} → ${short(items.spans[k][1])}` : "",
    }));
}

function ViasTab({ projectId, run, result }: { projectId: string; run: SimRun; result: RunResult }) {
    const [rows, setRows] = useState<ViaRow[] | null>(null);
    const artifact = quantityArtifact(result.artifacts, "via_current_a");
    const power = quantityArtifact(result.artifacts, "via_power_w");
    useEffect(() => {
        if (!artifact) return;
        let cancelled = false;
        viaRows(runBase(projectId, run.run_id), artifact, power)
            .then((value) => { if (!cancelled) setRows(value); })
            .catch(() => { if (!cancelled) setRows([]); });
        return () => { cancelled = true; };
    }, [artifact, power, projectId, run.run_id]);
    const holes = useMemo(
        () => [...(rows ?? [])].sort((a, b) => Math.abs(b.current) - Math.abs(a.current)).slice(0, 50),
        [rows],
    );
    if (!artifact) return <p className="p-4 text-sm text-muted-foreground">No via currents</p>;
    if (!rows) return <Loader2 className="m-4 size-4 animate-spin text-muted-foreground" />;
    const total = rows.reduce((sum, hole) => sum + hole.power, 0);
    return (
        <Table head={["Via (hole)", "Busiest span", "Current", "Joule heat", "Share of via heat"]}>
            {holes.map((hole) => (
                <Row key={hole.hole} cells={[`#${hole.hole}`, hole.span, amps(Math.abs(hole.current)), watts(hole.power), percent(total ? hole.power / total : 0)]} />
            ))}
        </Table>
    );
}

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

const UNITS: Record<string, { scale: number; unit: string; name: string }> = {
    voltage_v: { scale: 1, unit: "V", name: "Voltage" },
    current_density_a_per_m2: { scale: 1e-6, unit: "A/mm²", name: "Current density" },
    power_density_w_per_m3: { scale: 1e-9, unit: "W/mm³", name: "Power density" },
};

const CHART_TOOLTIP_STYLE = {
    backgroundColor: "hsl(var(--card))",
    border: "1px solid hsl(var(--border))",
    borderRadius: "6px",
    color: "hsl(var(--foreground))",
    fontSize: "12px",
};

function ProfileTab({ projectId, run, result, net, quantity, points }: {
    projectId: string; run: SimRun; result: RunResult; net: string | null; quantity: string; points: [ProfilePoint, ProfilePoint] | null;
}) {
    const grid = useGrid(projectId, run, result, quantity, net);
    const unit = UNITS[quantity] ?? { scale: 1, unit: "", name: quantity };
    const line = useMemo(() => (grid && points ? profile(grid.grid, points[0].sliceKey, points[0].mm, points[1].mm) : null), [grid, points]);
    const chartData = useMemo(
        () => (line?.points ?? []).map(([x, v]) => ({ x, value: Number.isFinite(v) ? v * unit.scale : null })),
        [line, unit.scale],
    );
    if (!points) return <p className="p-4 text-sm text-muted-foreground">No profile line</p>;
    if (!grid) return <Loader2 className="m-4 size-4 animate-spin text-muted-foreground" />;
    const values = (line?.points ?? []).flatMap(([, v]) => (Number.isFinite(v) ? [v] : []));
    const change = values.length > 1 ? values[values.length - 1] - values[0] : null;
    return (
        <div className="flex h-full min-h-[220px] flex-col">
            <p className="px-3 pt-2 text-xs text-muted-foreground">
                {unit.name} on <span className="font-medium text-foreground">{layer(line?.slice)}</span>
                {" "}from ({points[0].mm.map((v) => v.toFixed(2)).join(", ")}) to ({points[1].mm.map((v) => v.toFixed(2)).join(", ")}) mm:
                {" "}<span className="font-medium text-foreground">{line?.length.toFixed(2)} mm</span>
                {change !== null && <>, change <span className="font-medium text-foreground">{formatChange(change, grid.units)}</span></>}.
                {" "}Gaps are where the line leaves the copper.
                {points[1].sliceKey && points[1].sliceKey !== line?.slice && <> The end was clicked on {layer(points[1].sliceKey)}; the line is read on {layer(line?.slice)}.</>}
            </p>
            <div className="min-h-0 flex-1">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 16, right: 24, bottom: 24, left: 16 }}>
                        <CartesianGrid stroke="hsl(var(--border))" strokeOpacity={0.5} />
                        <XAxis
                            dataKey="x"
                            type="number"
                            domain={[0, line?.length ?? "auto"]}
                            tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
                            label={{ value: "mm along the line", position: "insideBottom", offset: -12, fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
                        />
                        <YAxis
                            domain={["auto", "auto"]}
                            tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
                            label={{ value: unit.unit, angle: -90, position: "insideLeft", fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
                        />
                        <Tooltip
                            contentStyle={CHART_TOOLTIP_STYLE}
                            formatter={(v) => [typeof v === "number" ? `${+v.toPrecision(5)} ${unit.unit}` : "", unit.name]}
                            labelFormatter={(x) => `${Number(x).toFixed(2)} mm`}
                        />
                        <Area
                            type="monotone"
                            dataKey="value"
                            stroke="hsl(var(--kind-board))"
                            strokeWidth={2}
                            fill="hsl(var(--kind-board))"
                            fillOpacity={0.08}
                            dot={false}
                            connectNulls={false}
                            isAnimationActive={false}
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}

function DistributionTab({ projectId, run, result, net }: { projectId: string; run: SimRun; result: RunResult; net: string | null }) {
    const grid = useGrid(projectId, run, result, "current_density_a_per_m2", net);
    const data = useMemo(() => (grid ? histogram(grid.grid, 48, 1e-6) : null), [grid]);
    const chartData = useMemo(() => {
        if (!data) return [];
        const above: { density: number; area: number }[] = [];
        let running = data.total;
        data.area.forEach((area, index) => {
            if (running > 0) above.push({ density: +data.edges[index].toPrecision(4), area: running });
            running -= area;
        });
        return above;
    }, [data]);
    if (!grid || !data) return <Loader2 className="m-4 size-4 animate-spin text-muted-foreground" />;
    const smallest = Math.min(...chartData.map((point) => point.area));
    const yMin = Math.max(smallest / 2, 1e-6);
    return (
        <div className="flex h-full min-h-[220px] flex-col">
            <p className="px-3 pt-2 text-xs text-muted-foreground">
                Copper area of {net ?? "the solved nets"} at or above each current density, all layers: {data.total.toFixed(1)} mm² in all, peak {data.max.toPrecision(3)} A/mm².
            </p>
            <div className="min-h-0 flex-1">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 24, right: 32, bottom: 24, left: 16 }}>
                        <CartesianGrid stroke="hsl(var(--border))" strokeOpacity={0.5} />
                        <XAxis
                            dataKey="density"
                            type="number"
                            domain={[0, data.max]}
                            tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
                            label={{ value: "current density, A/mm²", position: "insideBottom", offset: -12, fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
                        />
                        <YAxis
                            scale="log"
                            domain={[yMin, "auto"]}
                            allowDataOverflow
                            tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
                            label={{ value: "copper above, mm²", angle: -90, position: "insideLeft", fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
                        />
                        <Tooltip
                            content={({ active, payload }) => {
                                const row = payload?.[0]?.payload as { density: number; area: number } | undefined;
                                if (!active || !row) return null;
                                return (
                                    <div style={CHART_TOOLTIP_STYLE} className="px-2.5 py-1.5">
                                        <div>≥ {row.density} A/mm²</div>
                                        <div><b>{+row.area.toPrecision(3)} mm²</b> of copper</div>
                                    </div>
                                );
                            }}
                        />
                        <ReferenceLine
                            x={data.p95}
                            stroke="hsl(var(--muted-foreground))"
                            strokeDasharray="4 4"
                            label={{ value: `95 % · ${+data.p95.toPrecision(3)}`, fill: "hsl(var(--muted-foreground))", fontSize: 10, position: "insideTopRight" }}
                        />
                        <ReferenceLine
                            x={data.p99}
                            stroke="hsl(var(--muted-foreground))"
                            strokeDasharray="4 4"
                            label={{ value: `99 % · ${+data.p99.toPrecision(3)}`, fill: "hsl(var(--muted-foreground))", fontSize: 10, position: "insideTopLeft" }}
                        />
                        <Area
                            type="stepAfter"
                            dataKey="area"
                            stroke="hsl(var(--kind-board))"
                            strokeWidth={2}
                            fill="hsl(var(--kind-board))"
                            fillOpacity={0.1}
                            dot={false}
                            isAnimationActive={false}
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}

const STOP_REASONS: Record<string, string> = {
    "unknown-budget": "reached the unknown budget",
    "max-passes": "reached the pass limit",
    "target-error": "reached the target error",
    "nothing-to-refine": "nothing left to refine",
};

function ConvergenceTab({ realization }: { realization?: RunRealization }) {
    const adaptive = realization?.mesh?.adaptive;
    const chartData = useMemo(
        () => (adaptive?.passes ?? []).map((pass, index) => ({
            pass: index + 1,
            relative_estimate: pass.relative_estimate > 0 ? pass.relative_estimate : null,
            unknowns: pass.unknowns,
        })),
        [adaptive],
    );
    if (!adaptive) {
        return <p className="p-4 text-sm text-muted-foreground">One uniform mesh{realization?.mesh ? ` of ${realization.mesh.unknowns.toLocaleString()} unknowns` : ""}; turn on adaptive refinement to see convergence.</p>;
    }
    const last = adaptive.passes[adaptive.passes.length - 1];
    return (
        <div className="flex h-full min-h-[220px] flex-col">
            <p className="px-3 pt-2 text-xs text-muted-foreground">
                {adaptive.passes.length} passes, {STOP_REASONS[adaptive.stop] ?? adaptive.stop}; final estimate {percent(last?.relative_estimate, 2)} at {last?.unknowns.toLocaleString()} unknowns.
                The estimate tracks the error, it does not bound it.
            </p>
            <div className="min-h-0 flex-1">
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 20, right: 24, bottom: 24, left: 16 }}>
                        <CartesianGrid stroke="hsl(var(--border))" strokeOpacity={0.5} />
                        <XAxis
                            dataKey="pass"
                            tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
                            label={{ value: "pass", position: "insideBottom", offset: -12, fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
                        />
                        <YAxis
                            yAxisId="err"
                            scale="log"
                            domain={["auto", "auto"]}
                            tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
                            tickFormatter={(v: number) => `${+(v * 100).toPrecision(2)}%`}
                        />
                        <YAxis
                            yAxisId="unk"
                            orientation="right"
                            tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
                            tickFormatter={(v: number) => `${Math.round(v / 1000)}k`}
                        />
                        <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                        <Legend wrapperStyle={{ fontSize: "11px" }} />
                        <Line
                            yAxisId="err"
                            type="monotone"
                            dataKey="relative_estimate"
                            name="Error estimate (worst net)"
                            stroke="hsl(var(--kind-board))"
                            strokeWidth={2}
                            dot={false}
                            isAnimationActive={false}
                        />
                        <Line
                            yAxisId="unk"
                            type="monotone"
                            dataKey="unknowns"
                            name="Unknowns"
                            stroke="hsl(var(--kind-subsystem))"
                            strokeWidth={1.5}
                            strokeDasharray="4 4"
                            dot={false}
                            isAnimationActive={false}
                        />
                    </LineChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}
