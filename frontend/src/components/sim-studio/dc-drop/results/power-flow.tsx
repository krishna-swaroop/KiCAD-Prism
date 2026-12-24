import { useMemo } from "react";
import { ResponsiveContainer, Sankey, Tooltip } from "recharts";

import { percent, watts } from "./format";
import type { Focus, ResultsModel } from "./results-model";

/** Loads shown on their own: at most this many, each drawing at least this share of the input. */
const MAX_LOADS = 8;
const SMALL_SHARE = 0.04;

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

/** Where the input power goes: sources, rails, converters and loads from left to right, and what is lost on the way. */
export function PowerFlow({ model, onFocus }: { model: ResultsModel; onFocus: (focus: Focus) => void }) {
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

        const fed = new Set(model.converters.map((converter) => converter.id));
        const drawn = model.rails.flatMap((rail) => rail.loads.flatMap((load) => {
            const power = fed.has(load.id) ? 0 : (load.currentA ?? 0) * rail.voltageV;
            return power > 1e-9 ? [{ rail, load, power }] : [];
        }));
        const shown = new Set([...drawn].sort((a, b) => b.power - a.power)
            .filter((item) => item.power >= SMALL_SHARE * total).slice(0, MAX_LOADS));
        const tail: { source: string; target: string; value: number }[] = [];
        const rest = new Map<string, number>();
        for (const rail of model.rails) {
            const source = railName(rail.id)!;
            for (const item of drawn.filter((entry) => entry.rail === rail).sort((a, b) => b.power - a.power)) {
                const label = item.load.part ?? item.load.id;
                if (shown.has(item)) {
                    link(source, node(`load:${rail.id}:${item.load.id}`, `${label} · ${rail.net}`, `${label} on ${rail.net}`, COLOR_MODULE, { component: item.load.part }), item.power);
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

    if (!graph.links.length) return <p className="p-4 text-sm text-muted-foreground">No power flow</p>;
    return (
        <ResponsiveContainer width="100%" height="100%">
            <Sankey
                data={{ nodes: graph.nodes, links: graph.links }}
                nodeWidth={10}
                nodePadding={12}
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
                                    fontSize={11}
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
                        const link = !!inner.source && !!inner.target;
                        return (
                            <div className="rounded-md border bg-card px-2.5 py-1.5 text-xs tabular-nums text-foreground shadow-sm">
                                <div className="text-muted-foreground">{link ? `${inner.source!.title} → ${inner.target!.title}` : inner.detail}</div>
                                <div className="font-medium">{link ? watts(raw.value) : `${watts(inner.flow)}, ${percent(inner.flow / graph.total)} of the input`}</div>
                            </div>
                        );
                    }}
                />
            </Sankey>
        </ResponsiveContainer>
    );
}
