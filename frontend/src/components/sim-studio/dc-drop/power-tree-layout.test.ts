import { describe, expect, it } from "vitest";

import type { SimSetup } from "../types";
import type { BoardIndex } from "./board-index";
import { channelsOf, flowsOf, flowText, railLinks } from "./power-tree-flow";
import { arrange, foldLoads, foldText, HEADER, railSpans, SIZE } from "./power-tree-layout";
import type { ElementKind, TreeElement } from "./power-tree-model";

const element = (kind: ElementKind, id: string, more: Partial<TreeElement> = {}): TreeElement =>
    ({ node: `${kind}:${id}`, kind, id, pending: false, values: {}, needs: [], pins: [], ...more });
const rail = (id: string, voltage_v: number) => element("rail", id, { net: id, values: { voltage_v } });
const load = (component: string, on: string, current_a: number) =>
    element("load", component.toLowerCase(), { component, rail: on, values: { current_a }, needs: current_a ? [] : ["current"] });

const tree = () => [
    element("source", "j1", { component: "J1", rail: "vin" }), rail("vin", 12), rail("5v", 5), rail("3v3", 3.3),
    element("converter", "u1", { component: "U1", input_rail: "vin", output_rail: "5v", values: { converter_kind: "switching", efficiency: 0.9 } }),
    element("converter", "u2", { component: "U2", input_rail: "5v", output_rail: "3v3", values: { converter_kind: "linear", quiescent_current_a: 0.01 } }),
    load("U3", "3v3", 1),
];

describe("currents through the tree", () => {
    it("adds up from the loads through a linear and a switching converter", () => {
        const flows = flowsOf(tree());
        expect(flows.get("converter:u2")).toEqual({ amps: 1.01, known: true, lossW: expect.closeTo(1.01 * 5 - 3.3, 9) });
        expect(flows.get("source:j1")!.amps).toBeCloseTo((1.01 * 5) / 0.9 / 12, 9);
        expect(flows.get("converter:u1")!.lossW).toBeCloseTo((1.01 * 5) / 0.9 - 1.01 * 5, 9);
    });

    it("says at least, while a load has no current", () => {
        const flows = flowsOf([...tree(), load("U4", "3v3", 0)]);
        expect(flowText(flows.get("rail:3v3"))).toBe("≥ 1 A");
        expect(flowText(flows.get("load:u4"))).toBe("—");
    });

    it("ends where rails feed one another in a ring", () => {
        const flows = flowsOf([
            rail("a", 5), rail("b", 3), load("U9", "b", 1),
            element("converter", "x", { input_rail: "a", output_rail: "b", values: { converter_kind: "linear" } }),
            element("converter", "y", { input_rail: "b", output_rail: "a", values: { converter_kind: "linear" } }),
        ]);
        expect(flows.get("rail:a")!.amps).toBeCloseTo(1, 9);
    });

    it("follows a part between two rails from the fed one, unless it is not fitted", () => {
        const pads = [{ reference: "R1", net: "3v3" }, { reference: "R1", net: "sensed" }];
        const board = (dnp: boolean) => ({
            padsOn: (net: string) => pads.filter((pad) => pad.net === net), padsOf: () => pads, parts: new Map([["R1", { dnp }]]),
        }) as unknown as BoardIndex;
        const elements = [...tree(), rail("sensed", 3.3), load("U5", "sensed", 0.5)];
        const links = railLinks(elements, board(false));
        expect(links).toEqual([{ from: "3v3", to: "sensed", part: "R1" }]);
        expect(flowsOf(elements, links).get("rail:3v3")!.amps).toBeCloseTo(1.5, 9);
        expect(railLinks(elements, board(true))).toEqual([]);
    });
});

describe("a part that makes several rails", () => {
    const pads = [
        { reference: "U4", pin: "3", pinName: "SW1", net: "sw" }, { reference: "U4", pin: "8", pinName: "LDO_OUT", net: "b" },
        { reference: "L1", pin: "1", pinName: "", net: "sw" }, { reference: "L1", pin: "2", pinName: "", net: "a" },
    ];
    const board = (names: boolean) => ({ padsOf: (reference: string) => pads.filter((pad) => pad.reference === reference).map((pad) => (names ? pad : { ...pad, pinName: "VOUT" })) }) as unknown as BoardIndex;
    const elements = ["a", "b"].map((id) => element("converter", id, { component: "U4", output_rail: id }));
    const setup = {
        converters: elements.map(({ id }) => ({ id, output_source: `${id}-out` })), sources: elements.map(({ id }) => ({ id: `${id}-out`, terminal: `${id}-t` })),
        terminals: [{ id: "a-t", positive: ["main:L1.2"] }, { id: "b-t", positive: ["main:U4.8"] }],
    } as unknown as SimSetup;

    it("names each output by its pin, across the inductor too", () => {
        expect([...channelsOf(elements, setup, board(true)).values()]).toEqual(["SW1", "LDO_OUT"]);
        expect([...channelsOf(elements, setup, board(false)).values()]).toEqual(["pin 3", "pin 8"]);
        expect(channelsOf(elements.slice(1), setup, board(true)).size).toBe(0);
    });
});

describe("a rail's loads", () => {
    const folded = (loads: TreeElement[]) => {
        const elements = [rail("3v3", 3.3), ...loads];
        return foldLoads(elements, flowsOf(elements)).get("3v3")!;
    };
    const many = (letter: string, count: number) => Array.from({ length: count }, (_, k) => load(`${letter}${k + 1}`, "3v3", 0.001 * (k + 1)));

    it("shows a few in full, ICs first and the largest current first", () => {
        const { named, fold } = folded([load("R1", "3v3", 5), load("U1", "3v3", 0.1), load("J1", "3v3", 1), load("U2", "3v3", 0.2)]);
        expect(named.map((item) => item.component)).toEqual(["U2", "U1", "J1", "R1"]);
        expect(fold).toBeNull();
    });

    it("puts connectors and small parts in one entry, and ICs past the twelfth", () => {
        const some = folded([...many("R", 5), ...many("U", 8), ...many("J", 1)]);
        expect(some.named.every((item) => item.component!.startsWith("U"))).toBe(true);
        expect(foldText(some.fold!.loads)).toBe("1 connector, 5 resistors");
        const full = folded([...many("U", 15), ...many("R", 2)]);
        expect(full.named).toHaveLength(12);
        expect(foldText(full.fold!.loads)).toBe("3 more ICs, 2 resistors");
    });

    it("never folds a single load", () => {
        expect(folded([...many("U", 7), ...many("R", 1)]).fold).toBeNull();
        expect(folded(many("U", 13)).fold).toBeNull();
    });
});

type Box = { x: number; y: number; width: number; height: number };
const apart = (a: Box, b: Box) => a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y;

/** A tree as the canvas draws it: its elements, bars and the headers over them, taken as endless to the right. */
function drawn(elements: TreeElement[], links: { from: string; to: string; part: string }[] = []) {
    const flows = flowsOf(elements, links);
    const { positions, away } = arrange(elements, links, foldLoads(elements, flows), flows);
    const wire = (source: string, target: string) => ({ id: `${source}->${target}`, source, target });
    const edges = [
        ...elements.flatMap((item) => [
            ...(item.kind === "source" && item.rail ? [wire(item.node, `rail:${item.rail}`)] : []),
            ...(item.kind === "load" && item.rail ? [wire(`rail:${item.rail}`, item.node)] : []),
            ...(item.kind === "converter" && item.input_rail ? [wire(`rail:${item.input_rail}`, item.node)] : []),
            ...(item.kind === "converter" && item.output_rail && !away.has(item.node) ? [wire(item.node, `rail:${item.output_rail}`)] : []),
        ]),
        ...links.map(({ from, to }) => wire(`rail:${from}`, `rail:${to}`)),
    ];
    const sizeOf = (node: string) => SIZE[node.split(":")[0] as ElementKind];
    const spans = railSpans(edges, (node) => ({ top: positions[node].y, height: sizeOf(node).height }), (node) => node.startsWith("rail:"));
    const boxes: Box[] = elements.map(({ node, kind }) => ({ x: positions[node].x, y: spans.get(node)?.top ?? positions[node].y, ...SIZE[kind], ...(spans.has(node) ? { height: spans.get(node)!.height } : {}) }));
    const headers: Box[] = boxes.filter((_, k) => elements[k].kind === "rail").map(({ x, y }) => ({ x, y: y - HEADER, width: 10_000, height: HEADER }));
    return { positions, away, boxes, headers };
}

describe("the arrangement", () => {
    const wide = [
        ...tree(), ...Array.from({ length: 5 }, (_, k) => load(`U${k + 10}`, "5v", 0.1)), element("source", "j2", { component: "J2", rail: "5v" }),
        rail("aux", 24), element("source", "j3", { component: "J3", rail: "aux" }), element("converter", "u7", { component: "U7", input_rail: "aux", output_rail: "5v" }),
        rail("sensed", 5), load("U30", "sensed", 1), rail("spare", 1), element("source", "j9"),
    ];
    const links = [{ from: "5v", to: "sensed", part: "R1" }];

    it("runs from left to right", () => {
        const { positions } = drawn(wide, links);
        const order = ["source:j1", "rail:vin", "converter:u1", "rail:5v", "converter:u2", "rail:3v3", "load:u3"].map((node) => positions[node].x);
        expect(order).toEqual([...order].sort((a, b) => a - b));
    });

    it("keeps every element clear of the others and of every rail's header, however long that is", () => {
        const { boxes, headers } = drawn(wide, links);
        const all = [...boxes, ...headers];
        for (const [k, a] of all.entries()) for (const b of all.slice(k + 1)) expect(apart(a, b), JSON.stringify([a, b])).toBe(true);
    });

    it("names a rail at a converter that feeds it from another branch", () => {
        expect([...drawn(wide, links).away]).toEqual([["converter:u7", "5v"]]);
    });
});
