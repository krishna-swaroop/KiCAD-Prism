import { useMemo, useState, type ReactNode } from "react";
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    LabelList,
    ReferenceLine,
    ResponsiveContainer,
    Sankey,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";

import { percent, volts, watts, type ResultsModel } from "./results-model";
import { SEGMENT_GROUP, segmentItem } from "@/components/ui/studio-tabs";

export interface Focus {
    component?: string;
    net?: string;
}

type Props = {
    model: ResultsModel;
    onFocus: (focus: Focus) => void;
};

/**
 * Beside the board, what the setup's shape makes worth seeing: power flow
 * for a power tree, rails against their budgets for several rails, and loads
 * against the budget for one rail.
 */
const TITLES = { checks: "Checks", flow: "Power flow", rails: "Rails", loads: "Loads" } as const;

type View = keyof typeof TITLES;

export function SidePanel({ model, onFocus, checks }: Props & {
    /** Verdicts and findings, shown first when the run has them. */
    checks?: ReactNode;
}) {
    const charts: View[] = model.shape === "tree" ? ["flow", "rails"] : model.shape === "multi" ? ["rails"] : ["loads"];
    const views: View[] = checks ? ["checks", ...charts] : charts;
    const [view, setView] = useState<View>(views[0]);
    const shown = views.includes(view) ? view : views[0];
    return (
        <div className="flex h-full min-h-0 flex-col">
            <div className="flex items-center border-b px-3 py-1.5">
                <div className={SEGMENT_GROUP} role="tablist" aria-label="Chart">
                    {views.map((item) => (
                        <button key={item} type="button" role="tab" aria-selected={shown === item} onClick={() => setView(item)}
                            className={segmentItem(shown === item)}>
                            {TITLES[item]}
                        </button>
                    ))}
                </div>
            </div>
            <div className="min-h-0 flex-1 p-2">
                {shown === "checks" && checks}
                {shown === "flow" && (model.rails.length ? <PowerFlow model={model} onFocus={onFocus} /> : <Empty label="No rails" />)}
                {shown === "rails" && (model.rails.length ? <RailBars model={model} onFocus={onFocus} /> : <Empty label="No rails" />)}
                {shown === "loads" && (model.loads.length ? <BudgetBars model={model} onFocus={onFocus} /> : <Empty label="No loads" />)}
            </div>
        </div>
    );
}

/** Loads shown on their own: at most this many, each drawing at least this share of the input. */
const MAX_LOADS = 8;
const SMALL_SHARE = 0.02;

interface FlowNode {
    name: string;
    title: string;
    detail: string;
    color: string;
    focus: Focus;
    flow: number;
    showLabel: boolean;
}

const COLOR_BOARD = "hsl(var(--kind-board))";
const COLOR_SUBSYSTEM = "hsl(var(--kind-subsystem))";
const COLOR_MODULE = "hsl(var(--kind-module))";
const COLOR_HARNESS = "hsl(var(--kind-harness))";
const COLOR_DESTRUCTIVE = "hsl(var(--destructive))";
const COLOR_WARNING = "hsl(var(--warning))";

const TOOLTIP_STYLE = {
    backgroundColor: "hsl(var(--card))",
    border: "1px solid hsl(var(--border))",
    borderRadius: "6px",
    color: "hsl(var(--foreground))",
    fontSize: "12px",
};

/**
 * Sources, rails, converters and loads as a left-to-right flow.
 */
function PowerFlow({ model, onFocus }: Props) {
    const graph = useMemo(() => {
        const total = Math.max(model.inputW, 1e-12);
        const nodes = new Map<string, Omit<FlowNode, "flow" | "showLabel">>();
        const rawLinks: { source: string; target: string; value: number }[] = [];
        const node = (name: string, title: string, detail: string, color: string, focus: Focus) => {
            if (!nodes.has(name)) nodes.set(name, { name, title, detail, color, focus });
            return name;
        };
        const railName = (id?: string) => {
            const rail = model.rails.find((item) => item.id === id);
            return rail ? node(`rail:${rail.id}`, rail.net, `${rail.net} · ${rail.voltageV} V`, COLOR_HARNESS, { net: rail.net }) : null;
        };
        const link = (source: string | null, target: string | null, value: number) => {
            if (source && target && value > 1e-9) rawLinks.push({ source, target, value });
        };

        for (const input of model.inputs) {
            const label = input.component ?? input.source;
            link(node(`in:${input.source}`, label, `${label} (source)`, COLOR_SUBSYSTEM, { component: input.component }), railName(input.rail), input.powerW);
        }
        const railNet = new Map(model.rails.map((rail) => [rail.id, rail.net]));
        for (const converter of model.converters) {
            const label = converter.component ?? converter.id;
            const inNet = (converter.inRail && railNet.get(converter.inRail)) || "?";
            const outNet = (converter.outRail && railNet.get(converter.outRail)) || "?";
            const name = node(`conv:${converter.id}`, label, `${label} · ${inNet} → ${outNet} · ${percent(converter.efficiency)} efficient`, COLOR_BOARD, { component: converter.component });
            link(railName(converter.inRail), name, converter.inW);
            link(name, railName(converter.outRail), converter.outW);
        }

        const drawn = model.rails.flatMap((rail) => rail.loads.flatMap((load) => {
            const power = (load.currentA ?? 0) * (load.nominalV ?? rail.voltageV);
            return power > 1e-9 ? [{ rail, load, power }] : [];
        }));
        const shown = new Set([...drawn].sort((a, b) => b.power - a.power)
            .filter((item) => item.power >= SMALL_SHARE * total).slice(0, MAX_LOADS));
        const tail: { source: string; target: string; value: number }[] = [];
        const rest = new Map<string, number>();
        for (const rail of model.rails) {
            const source = railName(rail.id)!;
            for (const item of drawn.filter((entry) => entry.rail === rail).sort((a, b) => b.power - a.power)) {
                const label = item.load.component ?? item.load.id;
                if (shown.has(item)) {
                    link(source, node(`load:${rail.id}:${item.load.id}`, `${label} · ${rail.net}`, `${label} on ${rail.net}`, COLOR_MODULE, { component: item.load.component }), item.power);
                } else {
                    rest.set(source, (rest.get(source) ?? 0) + item.power);
                }
            }
            if ((rail.copperLossW ?? 0) > 1e-9) tail.push({ source, target: "loss:copper", value: rail.copperLossW! });
        }
        if (rest.size) {
            const count = drawn.length - shown.size;
            node("other", `${count} other loads`, `${count} smaller loads`, COLOR_MODULE, {});
            for (const [source, value] of rest) link(source, "other", value);
        }
        if (model.converters.some((converter) => converter.lossW > 1e-9)) {
            node("loss:converter", "Converter loss", "Lost in the converters", COLOR_DESTRUCTIVE, {});
            for (const converter of model.converters) link(`conv:${converter.id}`, "loss:converter", converter.lossW);
        }
        if (tail.length) {
            node("loss:copper", "Copper loss", "Lost in the copper", COLOR_WARNING, {});
            rawLinks.push(...tail);
        }

        const used = new Set(rawLinks.flatMap((item) => [item.source, item.target]));
        const inflow = new Map<string, number>();
        const outflow = new Map<string, number>();
        for (const item of rawLinks) {
            outflow.set(item.source, (outflow.get(item.source) ?? 0) + item.value);
            inflow.set(item.target, (inflow.get(item.target) ?? 0) + item.value);
        }
        const flowOf = (name: string) => Math.max(inflow.get(name) ?? 0, outflow.get(name) ?? 0);
        const nodeList: FlowNode[] = [...nodes.values()]
            .filter((item) => used.has(item.name))
            .map((item) => {
                const flow = flowOf(item.name);
                return {
                    ...item,
                    flow,
                    showLabel: flow >= SMALL_SHARE * total || item.name.startsWith("loss:") || item.name === "other",
                };
            });
        const indexOf = new Map(nodeList.map((item, idx) => [item.name, idx]));
        const links = rawLinks
            .filter((item) => indexOf.has(item.source) && indexOf.has(item.target))
            .map((item) => ({
                source: indexOf.get(item.source)!,
                target: indexOf.get(item.target)!,
                value: item.value,
            }));
        return { nodes: nodeList, links, total };
    }, [model]);

    if (!graph.links.length) return <Empty label="No power flow" />;
    return (
        <ResponsiveContainer width="100%" height="100%">
            <Sankey
                data={{ nodes: graph.nodes, links: graph.links }}
                nodeWidth={10}
                nodePadding={8}
                iterations={0}
                margin={{ top: 8, right: 108, bottom: 8, left: 4 }}
                link={{ stroke: "hsl(var(--muted-foreground))", strokeOpacity: 0.25 }}
                node={(nodeProps) => {
                    const item = nodeProps.payload as unknown as FlowNode | undefined;
                    if (!item) return <g />;
                    return (
                        <g className="cursor-pointer" onClick={() => onFocus(item.focus)}>
                            <rect
                                x={nodeProps.x}
                                y={nodeProps.y}
                                width={nodeProps.width}
                                height={Math.max(1, nodeProps.height)}
                                fill={item.color}
                                rx={1}
                            />
                            {item.showLabel ? (
                                <text
                                    x={nodeProps.x + nodeProps.width + 6}
                                    y={nodeProps.y + nodeProps.height / 2}
                                    dominantBaseline="central"
                                    fill="hsl(var(--foreground))"
                                    fontSize={10}
                                >
                                    {item.title}
                                </text>
                            ) : null}
                        </g>
                    );
                }}
            >
                <Tooltip
                    content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const raw = payload[0]?.payload as { payload?: FlowNode & { source?: FlowNode; target?: FlowNode }; value?: number } | undefined;
                        const inner = raw?.payload;
                        if (!inner) return null;
                        if (inner.source && inner.target) {
                            return (
                                <div style={TOOLTIP_STYLE} className="px-2.5 py-1.5">
                                    <div>{inner.source.title} → {inner.target.title}</div>
                                    <div className="font-semibold">{watts(raw.value)}</div>
                                </div>
                            );
                        }
                        return (
                            <div style={TOOLTIP_STYLE} className="px-2.5 py-1.5">
                                <div>{inner.detail}</div>
                                <div>
                                    <b>{watts(inner.flow)}</b> · {percent(inner.flow / graph.total)} of the input
                                </div>
                            </div>
                        );
                    }}
                />
            </Sankey>
        </ResponsiveContainer>
    );
}

function Empty({ label }: { label: string }) {
    return <div className="flex h-full items-center justify-center text-xs text-muted-foreground">{label}</div>;
}

function RailBars({ model, onFocus }: Props) {
    const data = useMemo(
        () => model.rails.map((rail) => ({
            net: rail.net,
            voltageV: rail.voltageV,
            worstComponent: rail.worst?.component ?? "—",
            dropV: rail.worst?.dropV,
            dropLabel: volts(rail.worst?.dropV),
            budgetV: rail.budgetV,
            share: rail.worst?.share ?? 0,
        })),
        [model.rails],
    );
    const maxShare = Math.max(1, ...data.map((d) => d.share));
    return (
        <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} layout="vertical" margin={{ top: 8, right: 56, bottom: 20, left: 8 }}>
                <CartesianGrid horizontal={false} stroke="hsl(var(--border))" strokeOpacity={0.5} />
                <XAxis
                    type="number"
                    domain={[0, maxShare]}
                    tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
                    tickFormatter={(v: number) => `${Math.round(v * 100)}%`}
                    axisLine={{ stroke: "hsl(var(--border))" }}
                    tickLine={{ stroke: "hsl(var(--border))" }}
                />
                <YAxis
                    type="category"
                    dataKey="net"
                    width={76}
                    tick={{ fill: "hsl(var(--foreground))", fontSize: 11, fontFamily: "ui-monospace, monospace" }}
                    axisLine={{ stroke: "hsl(var(--border))" }}
                    tickLine={false}
                />
                <Tooltip
                    content={({ active, payload }) => {
                        const row = payload?.[0]?.payload as (typeof data)[number] | undefined;
                        if (!active || !row) return null;
                        return (
                            <div style={TOOLTIP_STYLE} className="px-2.5 py-1.5">
                                <div>{row.net} · {row.voltageV} V</div>
                                <div>Worst {row.worstComponent}: <b>{volts(row.dropV)}</b></div>
                                <div>{row.budgetV === undefined ? "No limit on the tree" : `Limit ${volts(row.budgetV)}`}</div>
                            </div>
                        );
                    }}
                />
                <ReferenceLine x={1} stroke={COLOR_DESTRUCTIVE} strokeDasharray="4 4" />
                <Bar
                    dataKey="share"
                    barSize={12}
                    radius={[0, 2, 2, 0]}
                    isAnimationActive={false}
                    className="cursor-pointer"
                    onClick={(_, index) => {
                        const rail = data[index];
                        if (rail) onFocus({ net: rail.net });
                    }}
                >
                    {data.map((row) => (
                        <Cell key={row.net} fill={row.share > 1 ? COLOR_DESTRUCTIVE : COLOR_BOARD} />
                    ))}
                    <LabelList dataKey="dropLabel" position="right" fill="hsl(var(--muted-foreground))" fontSize={11} />
                </Bar>
            </BarChart>
        </ResponsiveContainer>
    );
}

function BudgetBars({ model, onFocus }: Props) {
    const data = useMemo(
        () => model.loads.slice(0, 20).map((load) => ({
            id: load.id,
            label: load.component ?? load.id,
            component: load.component,
            railLabel: load.railNet ?? load.rail,
            dropV: load.dropV,
            dropLabel: volts(load.dropV),
            budgetV: load.budgetV,
            share: load.share ?? 0,
        })),
        [model.loads],
    );
    const maxShare = Math.max(1, ...data.map((d) => d.share));
    return (
        <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} layout="vertical" margin={{ top: 8, right: 56, bottom: 20, left: 8 }}>
                <CartesianGrid horizontal={false} stroke="hsl(var(--border))" strokeOpacity={0.5} />
                <XAxis
                    type="number"
                    domain={[0, maxShare]}
                    tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
                    tickFormatter={(v: number) => `${Math.round(v * 100)}%`}
                    axisLine={{ stroke: "hsl(var(--border))" }}
                    tickLine={{ stroke: "hsl(var(--border))" }}
                />
                <YAxis
                    type="category"
                    dataKey="label"
                    width={64}
                    tick={{ fill: "hsl(var(--foreground))", fontSize: 11 }}
                    axisLine={{ stroke: "hsl(var(--border))" }}
                    tickLine={false}
                />
                <Tooltip
                    content={({ active, payload }) => {
                        const row = payload?.[0]?.payload as (typeof data)[number] | undefined;
                        if (!active || !row) return null;
                        return (
                            <div style={TOOLTIP_STYLE} className="px-2.5 py-1.5">
                                <div>{row.label} on {row.railLabel}</div>
                                <div><b>{volts(row.dropV)}</b> {row.budgetV !== undefined && ` · ${percent(row.share)} of ${volts(row.budgetV)}`}</div>
                            </div>
                        );
                    }}
                />
                <ReferenceLine x={1} stroke={COLOR_DESTRUCTIVE} strokeDasharray="4 4" />
                <Bar
                    dataKey="share"
                    barSize={10}
                    radius={[0, 2, 2, 0]}
                    isAnimationActive={false}
                    className="cursor-pointer"
                    onClick={(_, index) => {
                        const load = data[index];
                        if (load) onFocus({ component: load.component });
                    }}
                >
                    {data.map((row) => (
                        <Cell key={row.id} fill={row.share > 1 ? COLOR_DESTRUCTIVE : COLOR_BOARD} />
                    ))}
                    <LabelList dataKey="dropLabel" position="right" fill="hsl(var(--muted-foreground))" fontSize={11} />
                </Bar>
            </BarChart>
        </ResponsiveContainer>
    );
}
