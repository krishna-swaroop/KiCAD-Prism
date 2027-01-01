import type { BoardAxis, Convection, FaceBoundary, SimSetup, ThermalEnvironment, ThermalModel, ThermalMount } from "../types";

import { BOARD_ID, type BoardIndex } from "./board-index";
import { putProvenance } from "./tree-facts";

/** The board's surroundings as the Board panel edits them: drafts that become contract values once complete. */

/** How a face loses heat to the air, as one choice. */
export type Cooling = "none" | "flat" | "upright" | "forced" | "fixed";

export const COOLINGS: Record<Cooling, string> = {
    none: "No airflow", flat: "Still air, flat", upright: "Still air, upright", forced: "Fan", fixed: "Known coefficient",
};

export const AXES: BoardAxis[] = ["+x", "-x", "+y", "-y"];

export interface CoolingDraft {
    cooling?: Cooling;
    axis?: BoardAxis;
    /** Air speed (m/s) or heat transfer coefficient (W/m²K). */
    amount?: number;
}

export function draftOf(convection: Convection | undefined): CoolingDraft {
    if (!convection) return {};
    switch (convection.kind) {
        case "none": return { cooling: "none" };
        case "fixed": return { cooling: "fixed", amount: convection.h_w_per_m2k };
        case "forced": return { cooling: "forced", amount: convection.air_speed_m_per_s, axis: convection.direction };
        case "natural": return convection.orientation === "horizontal" ? { cooling: "flat" } : { cooling: "upright", axis: convection.up };
    }
}

/** The draft as a contract value, or null while something it needs is not given. */
export function convectionOf({ cooling, axis, amount }: CoolingDraft): Convection | null {
    if (cooling === "none") return { kind: "none" };
    if (cooling === "flat") return { kind: "natural", orientation: "horizontal" };
    if (cooling === "upright") return axis ? { kind: "natural", orientation: "vertical", up: axis } : null;
    if (cooling === "forced") return axis && amount && amount > 0 ? { kind: "forced", air_speed_m_per_s: amount, direction: axis } : null;
    if (cooling === "fixed") return amount !== undefined && amount >= 0 ? { kind: "fixed", h_w_per_m2k: amount } : null;
    return null;
}

/** The setup with its surroundings changed by the user; null removes them. */
export function withEnvironment(setup: SimSetup, change: (environment: ThermalEnvironment) => ThermalEnvironment): SimSetup {
    if (!setup.thermal_environment) return setup;
    return putEnvironment(setup, change(structuredClone(setup.thermal_environment)));
}

export function putEnvironment(setup: SimSetup, environment: ThermalEnvironment): SimSetup {
    const next = { ...setup, thermal_environment: environment };
    // Vacuum carries no heat away by air, whatever a face was set to before.
    if (environment.medium === "vacuum") {
        for (const name of ["top", "bottom", "edges"] as const) {
            const face = environment[name];
            if (face) environment[name] = { ...face, convection: { kind: "none" } };
        }
    }
    putProvenance(next, "thermal_environment", { source: "user" });
    return next;
}

/** New surroundings: the same cooling on both faces, until one is changed. */
export function newEnvironment(medium: ThermalEnvironment["medium"], ambient_c: number, convection: Convection): ThermalEnvironment {
    const face = (): FaceBoundary => ({ convection: structuredClone(convection) });
    return { medium, ambient_c, top: face(), bottom: face() };
}

const words = (text: string) => text.split(/[\s,;]+/).filter(Boolean);

/**
 * Where a mount touches the board, from what the user typed: parts (`H1`) and
 * pads (`J3.1`). Throws with the first one the board does not have.
 */
export function regionOf(text: string, board: BoardIndex | null): ThermalMount["region"] {
    const pads: string[] = [];
    const components: string[] = [];
    for (const word of words(text)) {
        if (board?.parts.has(word)) components.push(`${BOARD_ID}:${word}`);
        else if (board?.padsOf(word.slice(0, word.indexOf("."))).some((pad) => `${pad.reference}.${pad.pin}` === word)) pads.push(`${BOARD_ID}:${word}`);
        else throw new Error(`${word} is not a part or pad on the board.`);
    }
    if (!pads.length && !components.length) throw new Error("Name a part or a pad.");
    return { ...(pads.length ? { pads } : {}), ...(components.length ? { components } : {}) };
}

/** Screws through the holes of the parts the user typed, each with a head of `diameter_m`. */
export function screwRegion(text: string, board: BoardIndex | null, diameter_m: number): ThermalMount["region"] {
    const parts = words(text);
    const unknown = parts.find((part) => !board?.parts.has(part));
    if (unknown) throw new Error(`${unknown} is not a part on the board.`);
    if (!parts.length) throw new Error("Name a mounting hole.");
    return { holes: parts.map((part) => ({ component: `${BOARD_ID}:${part}`, contact_diameter_m: diameter_m })) };
}

const local = (ref: string) => ref.slice(ref.indexOf(":") + 1);

export function regionText({ pads = [], components = [], holes = [], polygon }: ThermalMount["region"]): string {
    const screws = holes.map((hole) => hole.component).sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
    return [...screws, ...components, ...pads].map(local).join(", ") || (polygon ? "Outline" : "");
}

/** Pad references of one part from the pad names the user typed (`1, 2, EP`). */
export function padRefs(reference: string, text: string, board: BoardIndex | null): string[] {
    const known = new Set(board?.padsOf(reference).map((pad) => pad.pin));
    return words(text).map((pin) => {
        if (!known.has(pin)) throw new Error(`${reference} has no pad ${pin}.`);
        return `${BOARD_ID}:${reference}.${pin}`;
    });
}

/** A part's thermal model as it is typed in; the fields of both kinds, so that switching loses nothing. */
export interface PartModelDraft {
    kind: ThermalModel["kind"];
    jc?: number;
    jb?: number;
    sa?: number;
    groups: { pads: string; theta?: number }[];
}

export function partModelDraft(model: ThermalModel | undefined): PartModelDraft {
    if (!model) return { kind: "two-resistor", groups: [] };
    const jc = model.theta_jc_k_per_w;
    if (model.kind === "two-resistor") return { kind: model.kind, jc, jb: model.theta_jb_k_per_w, sa: model.theta_sa_k_per_w, groups: [] };
    return { kind: model.kind, jc, groups: model.groups.map((group) => ({ pads: group.pads.map((pad) => pad.slice(pad.lastIndexOf(".") + 1)).join(", "), theta: group.theta_k_per_w })) };
}

/** The draft as a contract value, or null while something it needs is not given. Throws when a pad is not the part's. */
export function partModelOf({ kind, jc, jb, sa, groups }: PartModelDraft, reference: string, board: BoardIndex | null): ThermalModel | null {
    if (kind === "two-resistor") return jc && jb ? { kind, theta_jc_k_per_w: jc, theta_jb_k_per_w: jb, ...(sa ? { theta_sa_k_per_w: sa } : {}) } : null;
    if (!groups.length || !groups.every((group) => group.pads.trim() && group.theta)) return null;
    return { kind, groups: groups.map((group) => ({ pads: padRefs(reference, group.pads, board), theta_k_per_w: group.theta! })), ...(jc ? { theta_jc_k_per_w: jc } : {}) };
}
