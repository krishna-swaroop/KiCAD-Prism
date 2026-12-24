import type { BoardMarker } from "../../suite/board-markers";
import { layerName } from "../../suite/quantities";
import type { BudgetItem, DcChecks, DropBudget, FieldPoint, LoadCheck, Verdict } from "../../suite/summaries";
import type { SimSetup } from "../../types";

import { amps } from "./format";

const RANK: Record<Verdict, number> = { fail: 0, unjudged: 1, pass: 2 };
const used = (item: LoadCheck) => (item.limit_drop_v ? item.drop_v / item.limit_drop_v : 0);

/** Failures first, then what nothing judged, then by how much of the limit is used. */
export const orderedLoads = (loads: LoadCheck[]) => [...loads].sort((a, b) => RANK[a.verdict] - RANK[b.verdict] || used(b) - used(a) || b.drop_v - a.drop_v);

/** "main:+3V3" is "+3V3". */
export const leaf = (ref: string) => ref.slice(ref.indexOf(":") + 1);

/** The part a checked load stands for: a load of the tree, or the converter that draws from the rail. */
export const partOfLoad = (setup: SimSetup, id: string) =>
    (setup.loads.find((item) => item.id === id) ?? setup.converters?.find((item) => item.id === id))?.component?.split(":").pop();

export interface BudgetRow { key: string; label: string; path: BudgetItem["path"]; drop_v: number; share: number; reference?: string }

/** Where a rail's millivolts go: each copper layer, all vias together and each series part, supply before return, largest first. */
export function budgetRows(budget: DropBudget): BudgetRow[] {
    const rows = new Map<string, BudgetRow>();
    let vias: Record<BudgetItem["path"], number> = { supply: 0, return: 0 };
    for (const item of budget.items) {
        if (item.kind === "via") vias = { ...vias, [item.path]: vias[item.path] + 1 };
        const key = item.kind === "via" ? `via:${item.path}` : `${item.kind}:${item.path}:${item.name}`;
        const row = rows.get(key) ?? {
            key, path: item.path, drop_v: 0, share: 0,
            label: item.kind === "copper" ? `Copper on ${layerName(item.name)}` : item.kind === "via" ? "Vias" : leaf(item.name),
            ...(item.kind === "series" ? { reference: leaf(item.name) } : {}),
        };
        rows.set(key, { ...row, drop_v: row.drop_v + (item.drop_v ?? 0), share: row.share + item.share });
    }
    return [...rows.values()]
        .map((row) => (row.label === "Vias" ? { ...row, label: `Vias (${vias[row.path]})` } : row))
        .sort((a, b) => (a.path === b.path ? b.share - a.share : a.path === "supply" ? -1 : 1));
}

export const spotId = (index: number) => `spot-${index}`;
export const viaId = (operation: number) => `via-${operation}`;

/** Hot spots and vias over their limit on `net`, the copper the board shows, and whatever is selected, as marks on the board. */
export function checkMarkers(checks: DcChecks, net: string | null, selected: string | null): BoardMarker[] {
    const shown = (ref: string, id: string) => net === null || leaf(ref) === net || id === selected;
    return [
        ...checks.hot_spots.flatMap((spot, k): BoardMarker[] => (!shown(spot.net, spotId(k)) ? [] : [{
            id: spotId(k), at: spot.at, tone: spot.verdict === "fail" ? "bad" : "plain", sign: String(k + 1),
            title: `Hot spot ${k + 1}: ${spot.peak_a_per_mm2.toFixed(1)} A/mm² on ${leaf(spot.net)}, ${layerName(spot.slice_key)}`,
        }])),
        ...checks.vias.filter((via) => shown(via.net, viaId(via.operation_index)) && (via.verdict === "fail" || viaId(via.operation_index) === selected)).map((via): BoardMarker => ({
            id: viaId(via.operation_index), at: via.at, tone: via.verdict === "fail" ? "bad" : "plain", name: "Via", value: amps(via.current_a), title: `Via ${via.operation_index} on ${leaf(via.net)}: ${amps(via.current_a)}`,
        })),
    ];
}

/** The mark a finding is about: by its place, or by the via it names. */
export function markOf(checks: DcChecks, finding: { at?: FieldPoint; objects: string[] }): string | null {
    const near = (a: FieldPoint, b: FieldPoint) => Math.hypot(a.x_m - b.x_m, a.y_m - b.y_m) < 1e-6;
    const via = checks.vias.find((item) => finding.objects.some((ref) => leaf(ref) === `hole-${item.operation_index}`)
        || (finding.at && near(item.at, finding.at)));
    if (via) return viaId(via.operation_index);
    const spot = finding.at ? checks.hot_spots.findIndex((item) => near(item.at, finding.at!)) : -1;
    return spot >= 0 ? spotId(spot) : null;
}
