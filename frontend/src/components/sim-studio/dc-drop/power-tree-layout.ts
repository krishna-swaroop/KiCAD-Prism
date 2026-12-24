import { compareNatural } from "./board-index";
import type { Flow, RailLink } from "./power-tree-flow";
import { nodeId, type Point, type TreeEdge, type TreeElement } from "./power-tree-model";

/**
 * Where a power tree's elements sit: a rail is an upright bar, what feeds it
 * on its left and what it feeds on its right, each on a level wire. A rail
 * names its ICs one by one, the largest current first; connectors and small
 * parts come after them, or together in one entry where there are many.
 */

export const SIZE = {
    source: { width: 152, height: 40 },
    converter: { width: 176, height: 48 },
    load: { width: 248, height: 28 },
    rail: { width: 6, height: 28 },
} as const;
/** The band over a bar for its rail's name and state; nothing the rail feeds reaches into it. */
export const HEADER = 24;
/** A rail's first element below the top of its block. */
const LABEL = HEADER + 6;
/** Wire from a bar to what it feeds, and from a feeder to its bar. */
const TAP = 56;
const FEED = 48;
/** Wire between two bars, with the part that joins them on it. */
const LINK = 220;
const LOAD_PITCH = 32;
const GAP = 18;
/** Between what feeds one rail side by side. */
const STACK = 12;
/** How far a bar runs past its outermost wires. */
const OVERHANG = 14;

/** Loads a rail always shows, and the most ICs it names once it has more. */
const FEW = 6;
const MOST = 12;

/** What a load is by the letters of its reference, the most telling first. */
const CLASSES: [RegExp, string, string][] = [
    [/^(?:J|P|CN|X[A-Z]|CON|USB)\d/i, "connector", "connectors"],
    [/^(?:R|RN)\d/i, "resistor", "resistors"],
    [/^(?:D|LED)\d/i, "diode", "diodes"],
    [/^(?:L|FB)\d/i, "coil", "coils"],
    [/^Q\d/i, "transistor", "transistors"],
    [/^(?:C|TP|F|SW|K|JP|NT)\d/i, "small part", "small parts"],
];
const IC = -1;
const classOf = (reference = "") => CLASSES.findIndex(([match]) => match.test(reference));

/** "3 more ICs, 5 connectors, 3 resistors". */
export function foldText(loads: TreeElement[]): string {
    const counts = new Map<number, number>();
    for (const load of loads) counts.set(classOf(load.component), (counts.get(classOf(load.component)) ?? 0) + 1);
    return [...counts].sort((a, b) => a[0] - b[0])
        .map(([kind, n]) => (kind === IC ? `${n} more IC${n === 1 ? "" : "s"}` : `${n} ${CLASSES[kind][n === 1 ? 1 : 2]}`)).join(", ");
}

/** A rail's loads that share one entry on the canvas. */
export interface Fold {
    /** Its canvas node. */
    node: string;
    rail: string;
    loads: TreeElement[];
}

/** ICs before connectors before small parts; the larger current first. */
function inOrder(loads: TreeElement[], flows: Map<string, Flow>): TreeElement[] {
    const amps = (load: TreeElement) => flows.get(load.node)?.amps ?? 0;
    return [...loads].sort((a, b) => classOf(a.component) - classOf(b.component) || amps(b) - amps(a) || compareNatural(a.component ?? a.id, b.component ?? b.id));
}

const foldNode = (rail: string) => `fold:${rail}`;

/** Per rail with loads: those it names, in order, and the rest. */
export function foldLoads(elements: TreeElement[], flows: Map<string, Flow>): Map<string, { named: TreeElement[]; fold: Fold | null }> {
    const byRail = new Map<string, TreeElement[]>();
    const rails = new Set(elements.filter((item) => item.kind === "rail").map((item) => item.id));
    for (const element of elements) {
        if (element.kind === "load" && element.rail && rails.has(element.rail)) byRail.set(element.rail, [...(byRail.get(element.rail) ?? []), element]);
    }
    return new Map([...byRail].map(([rail, all]): [string, { named: TreeElement[]; fold: Fold | null }] => {
        const loads = inOrder(all, flows);
        const ics = loads.filter((load) => classOf(load.component) === IC);
        // One left over would take the row its own entry takes.
        const named = loads.length <= FEW ? loads : ics.length ? ics.slice(0, ics.length === MOST + 1 ? MOST + 1 : MOST) : loads.slice(0, FEW - 1);
        const rest = loads.slice(named.length);
        return rest.length > 1
            ? [rail, { named, fold: { node: foldNode(rail), rail, loads: rest } }]
            : [rail, { named: loads, fold: null }];
    }));
}

export interface Arrangement {
    /** Every node's place, top left. */
    positions: Record<string, Point>;
    /** Converters whose output rail sits on another branch, and that rail: named at the converter, not wired across the tree. */
    away: Map<string, string>;
}

export function arrange(elements: TreeElement[], links: RailLink[], folds: ReturnType<typeof foldLoads>, flows: Map<string, Flow>): Arrangement {
    const positions: Record<string, Point> = {};
    const away = new Map<string, string>();
    const rails = new Set(elements.filter((item) => item.kind === "rail").map((item) => item.id));
    const amps = (node: string) => flows.get(node)?.amps ?? 0;
    const largest = (a: TreeElement, b: TreeElement) => amps(b.node) - amps(a.node) || compareNatural(a.component ?? a.id, b.component ?? b.id);
    const converters = elements.filter((item) => item.kind === "converter").sort(largest);
    const sources = elements.filter((item) => item.kind === "source");
    const placed = new Set<string>();

    /** Puts down a rail and all it feeds from `top`; gives where that ends and the height of the wire into it: along the top, level with the first it feeds. */
    const placeRail = (rail: string, x: number, top: number): { bottom: number; tap: number } => {
        placed.add(rail);
        let y = top + LABEL;
        const taps: number[] = [];
        const right = x + SIZE.rail.width + TAP;
        for (const converter of converters.filter((item) => item.input_rail === rail && !positions[item.node])) {
            const block = placeConverter(converter, right, y);
            taps.push(block.tap);
            y = block.bottom + GAP;
        }
        for (const link of links.filter((item) => item.from === rail && !placed.has(item.to))) {
            const block = placeRail(link.to, x + LINK, y);
            taps.push(block.tap);
            y = block.bottom + GAP;
        }
        const { named = [], fold = null } = folds.get(rail) ?? {};
        for (const node of [...named.map((load) => load.node), ...(fold ? [fold.node] : [])]) {
            positions[node] = { x: right, y };
            taps.push(y + SIZE.load.height / 2);
            y += LOAD_PITCH;
        }
        if (!taps.length) {
            taps.push(y + SIZE.rail.height / 2);
            y += SIZE.rail.height;
        }
        positions[nodeId("rail", rail)] = { x, y: taps[0] - OVERHANG };
        return { bottom: y, tap: taps[0] };
    };
    const placeConverter = (converter: TreeElement, x: number, top: number): { bottom: number; tap: number } => {
        const { width, height } = SIZE.converter;
        const out = converter.output_rail;
        positions[converter.node] = { x, y: top };
        if (!out || !rails.has(out) || placed.has(out)) {
            if (out && placed.has(out)) away.set(converter.node, out);
            return { bottom: top + height, tap: top + height / 2 };
        }
        const block = placeRail(out, x + width + FEED, top);
        positions[converter.node] = { x, y: block.tap - height / 2 };
        // The rail's other supplies stand under the converter.
        const below = placeFeeders(sources.filter((item) => item.rail === out), x + width, block.tap + height / 2 + STACK);
        return { bottom: Math.max(block.bottom, below - STACK), tap: block.tap };
    };
    /** Stacks what feeds a rail from `top`, right edges at `right`; gives where the next would go. */
    const placeFeeders = (feeders: TreeElement[], right: number, top: number): number => feeders.reduce((y, item) => {
        const { width, height } = SIZE[item.kind];
        positions[item.node] = { x: right - width, y };
        return y + height + STACK;
    }, top);

    let y = 0;
    const fed = new Set([...converters.map((item) => item.output_rail), ...links.map((item) => item.to)]);
    const roots = [...rails].sort((a, b) => Number(fed.has(a)) - Number(fed.has(b)) || amps(nodeId("rail", b)) - amps(nodeId("rail", a)) || compareNatural(a, b));
    // Rails something feeds are down their feeder's branch; what is left then feeds itself in a ring.
    for (const rail of roots) {
        if (placed.has(rail)) continue;
        const block = placeRail(rail, SIZE.converter.width + FEED, y);
        const own = [...sources.filter((item) => item.rail === rail), ...converters.filter((item) => item.output_rail === rail && !rails.has(item.input_rail ?? ""))];
        const first = own.length ? block.tap - SIZE[own[0].kind].height / 2 : y;
        y = Math.max(block.bottom, placeFeeders(own, SIZE.converter.width, first) - STACK) + GAP * 2;
    }
    // What nothing is wired to yet waits below.
    let x = 0;
    for (const element of elements) {
        const folded = element.kind === "load" && element.rail && folds.get(element.rail)?.fold?.loads.includes(element);
        if (positions[element.node] || folded) continue;
        positions[element.node] = { x, y };
        x += SIZE[element.kind].width + (element.kind === "rail" ? 160 : 32);
    }
    return { positions, away };
}

export interface Span {
    top: number;
    height: number;
}

/** A bar spans every wire into it and all it feeds, the headers of the rails behind that too, wherever they were moved. */
export function railSpans(edges: TreeEdge[], boxOf: (node: string) => Span, isRail: (node: string) => boolean): Map<string, Span> {
    const spans = new Map<string, Span | null>();
    const around = (y: number): Span => ({ top: y - OVERHANG, height: 2 * OVERHANG });
    /** What a bar further down asks of this one: to start above its header, and room for the wire to it. */
    const behind = (rail: string, wire: (fed: Span) => Span | null): Span[] => {
        const fed = spanOf(rail);
        const tap = fed && wire(fed);
        return fed ? [{ top: fed.top - LABEL, height: 0 }, ...(tap ? [tap] : [])] : [];
    };
    const spanOf = (rail: string): Span | null => {
        const done = spans.get(rail);
        if (done !== undefined) return done;
        spans.set(rail, null);
        const parts = edges.flatMap(({ source, target }): Span[] => {
            if (target === rail && !isRail(source)) return [around(middle(boxOf(source)))];
            if (source !== rail) return [];
            if (isRail(target)) return behind(target, (fed) => around(linkTap(fed)));
            return [boxOf(target), ...edges.filter((edge) => edge.source === target).flatMap((edge) => behind(edge.target, () => null))];
        });
        const top = Math.min(...parts.map((part) => part.top));
        const span = parts.length ? { top, height: Math.max(...parts.map((part) => part.top + part.height)) - top } : null;
        spans.set(rail, span);
        return span;
    };
    for (const node of edges.flatMap(({ source, target }) => [source, target])) if (isRail(node)) spanOf(node);
    return new Map([...spans].flatMap(([rail, span]) => (span ? [[rail, span]] : [])));
}

/** The height of a wire from one bar to another. */
export const linkTap = (fed: Span) => fed.top + OVERHANG;
const middle = ({ top, height }: Span) => top + height / 2;
