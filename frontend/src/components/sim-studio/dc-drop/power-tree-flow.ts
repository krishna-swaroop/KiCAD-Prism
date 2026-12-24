import { joiningKind } from "../pi/site-models";
import type { SimSetup } from "../types";

import { outputPin, type BoardIndex } from "./board-index";
import { efficiencyAt } from "./efficiency";
import { nodeId, type ElementValues, type TreeElement } from "./power-tree-model";

/** What current runs where in a power tree, from the loads' steady currents up to the sources. */

/** A part that joins two rails: a ferrite, a shunt, a link. The current runs from the rail that is fed. */
export interface RailLink {
    from: string;
    to: string;
    part: string;
}

export interface Flow {
    amps: number;
    /** False when a current or an efficiency below is missing: at least `amps` then. */
    known: boolean;
    /** What a converter turns into heat. */
    lossW?: number;
}

/** Each rail's voltage; a rail without one is still in it. */
export function voltsOf(elements: TreeElement[]): Map<string, number | undefined> {
    return new Map(elements.flatMap((item) => (item.kind === "rail" ? [[item.id, item.values.voltage_v] as const] : [])));
}

const NOTHING: Flow = { amps: 0, known: true };

/** The rails nothing feeds but a part from a rail that is fed. */
export function railLinks(elements: TreeElement[], board: BoardIndex | null): RailLink[] {
    if (!board) return [];
    const rails = elements.filter((item) => item.kind === "rail" && item.net);
    const byNet = new Map(rails.map((rail) => [rail.net!, rail]));
    const fed = new Set(elements.flatMap((item) => (item.kind === "source" ? [item.rail] : item.kind === "converter" ? [item.output_rail] : [])));
    const links: RailLink[] = [];
    const reach = rails.filter((rail) => fed.has(rail.id));
    for (const rail of reach) {
        for (const pad of board.padsOn(rail.net!)) {
            if (!joiningKind(pad.reference) || board.parts.get(pad.reference)?.dnp) continue;
            const nets = [...new Set(board.padsOf(pad.reference).map((item) => item.net))];
            const to = nets.length === 2 ? byNet.get(nets.find((net) => net !== rail.net)!) : undefined;
            if (!to || fed.has(to.id)) continue;
            fed.add(to.id);
            links.push({ from: rail.id, to: to.id, part: pad.reference });
            reach.push(to);
        }
    }
    return links;
}

function drawn({ converter_kind, efficiency, quiescent_current_a }: ElementValues, out: Flow, inV?: number, outV?: number): Flow {
    if (converter_kind === "linear") {
        const amps = out.amps + (quiescent_current_a ?? 0);
        return { amps, known: out.known, ...(out.known && inV && outV ? { lossW: amps * inV - out.amps * outV } : {}) };
    }
    if (!inV || !outV) return { amps: 0, known: false };
    const curves = Array.isArray(efficiency) ? efficiency : null;
    // The curve of the nearest input voltage.
    const curve = curves?.reduce((best, item) => (Math.abs(item.input_v - inV) < Math.abs(best.input_v - inV) ? item : best));
    const share = curve ? (out.amps ? efficiencyAt(curve, out.amps) : 1) : typeof efficiency === "number" ? efficiency : undefined;
    const watts = (out.amps * outV) / (share ?? 1);
    const known = out.known && share !== undefined;
    return { amps: watts / inV, known, ...(known ? { lossW: watts - out.amps * outV } : {}) };
}

/** The steady current through every element: what a load, a converter's input or a rail draws, and what a source gives. */
export function flowsOf(elements: TreeElement[], links: RailLink[] = []): Map<string, Flow> {
    const flows = new Map<string, Flow>();
    const volts = voltsOf(elements);
    const feeders = (rail: string) => elements.filter((item) => (item.kind === "source" ? item.rail : item.kind === "converter" ? item.output_rail : undefined) === rail).length;
    const total = (parts: Flow[]): Flow => parts.reduce((sum, item) => ({ amps: sum.amps + item.amps, known: sum.known && item.known }), NOTHING);
    // Rails that feed one another in a ring add nothing the second time.
    const open = new Set<string>();
    const railFlow = (rail: string): Flow => {
        const node = nodeId("rail", rail);
        const done = flows.get(node);
        if (done || open.has(rail)) return done ?? NOTHING;
        open.add(rail);
        const flow = total([
            ...elements.flatMap((item) => (item.kind === "load" && item.rail === rail ? [loadFlow(item)]
                : item.kind === "converter" && item.input_rail === rail ? [converterFlow(item)] : [])),
            ...links.flatMap((link) => (link.from === rail ? [railFlow(link.to)] : [])),
        ]);
        open.delete(rail);
        flows.set(node, flow);
        return flow;
    };
    /** What each of a rail's feeders gives: they share it. */
    const given = (rail: string | undefined): Flow => {
        if (!rail || !volts.has(rail)) return NOTHING;
        const { amps, known } = railFlow(rail);
        return { amps: amps / Math.max(1, feeders(rail)), known };
    };
    const loadFlow = (load: TreeElement): Flow => {
        const flow = { amps: load.values.current_a ?? 0, known: !load.needs.length };
        flows.set(load.node, flow);
        return flow;
    };
    const converterFlow = (item: TreeElement): Flow => {
        const flow = drawn(item.values, given(item.output_rail), volts.get(item.input_rail ?? ""), volts.get(item.output_rail ?? ""));
        flows.set(item.node, flow);
        return flow;
    };
    for (const rail of volts.keys()) railFlow(rail);
    for (const item of elements) {
        if (item.kind === "source") flows.set(item.node, given(item.rail));
        else if (item.kind === "converter" && !flows.has(item.node)) converterFlow(item);
        else if (item.kind === "load" && !flows.has(item.node)) loadFlow(item);
    }
    return flows;
}

/** "750 mA"; "≥ 750 mA" while something it feeds has no current yet. */
export function flowText(flow: Flow | undefined): string {
    if (!flow || (!flow.known && flow.amps === 0)) return "—";
    return `${flow.known ? "" : "≥ "}${ampsText(flow.amps)}`;
}

export function ampsText(value: number): string {
    if (value === 0) return "0 A";
    return value < 1 ? `${+(value * 1000).toPrecision(3)} mA` : `${+value.toPrecision(3)} A`;
}

/** For a part that makes several rails, each converter's output pin: "U4 · SW1". */
export function channelsOf(elements: TreeElement[], setup: SimSetup, board: BoardIndex | null): Map<string, string> {
    const channels = new Map<string, string>();
    const converters = elements.filter((item) => item.kind === "converter" && item.component && !item.pending);
    for (const item of converters) {
        const same = converters.filter((other) => other.component === item.component);
        if (!board || same.length < 2) continue;
        const pins = same.map((other) => {
            const source = setup.sources.find((entry) => entry.id === setup.converters.find((converter) => converter.id === other.id)?.output_source);
            return outputPin(board, item.component!, setup.terminals.find((entry) => entry.id === source?.terminal)?.positive ?? []);
        });
        const pin = pins[same.indexOf(item)];
        if (!pin) continue;
        // Outputs that share a name are told apart by their pad.
        const alone = pin.pinName && pins.filter((other) => other?.pinName === pin.pinName).length === 1;
        channels.set(item.node, alone ? pin.pinName : `pin ${pin.pin}`);
    }
    return channels;
}
