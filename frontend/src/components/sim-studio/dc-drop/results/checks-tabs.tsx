import { useState } from "react";

import { cn } from "@/lib/utils";
import { SEGMENT_GROUP, segmentItem } from "@/components/ui/studio-tabs";

import type { DcChecks } from "../../suite/summaries";
import { VerdictBadge } from "../../suite/verdict";
import type { SimSetup } from "../../types";

import { budgetRows, layerOf, leaf, spotId, viaId } from "./checks-model";
import { Row, Table } from "./result-table";
import { amps, percent, volts } from "./results-model";
import type { Focus } from "./side-panel";

type Shown = { checks: DcChecks; mark: string | null; onMark: (id: string) => void };

/** Where a rail's millivolts go on the way to its worst load. */
export function BudgetTab({ checks, setup, onFocus }: { checks: DcChecks; setup: SimSetup; onFocus: (focus: Focus) => void }) {
    const [rail, setRail] = useState<string | null>(null);
    const budget = checks.budgets.find((item) => item.rail === rail) ?? checks.budgets[0];
    if (!budget) return <p className="p-4 text-sm text-muted-foreground">No drop budget</p>;
    const rows = budgetRows(budget);
    const top = Math.max(...rows.map((row) => row.share), 1e-9);
    const net = (id: string) => leaf(setup.rails.find((item) => item.id === id)?.net ?? id);
    const load = setup.loads.find((item) => item.id === budget.load);
    return (
        <div>
            <div className="flex flex-wrap items-center gap-3 px-3 py-2 text-xs">
                {checks.budgets.length > 1 && (
                    <div className={SEGMENT_GROUP} role="group" aria-label="Rail">
                        {checks.budgets.map((item) => (
                            <button key={item.rail} type="button" aria-pressed={item === budget} onClick={() => setRail(item.rail)} className={segmentItem(item === budget)}>{net(item.rail)}</button>
                        ))}
                    </div>
                )}
                <span className="text-muted-foreground">To <span className="font-mono text-foreground">{load?.component ? leaf(load.component) : budget.load}</span></span>
                <span className="tabular-nums">{volts(rows.reduce((sum, row) => sum + row.drop_v, 0))}</span>
            </div>
            <Table head={["Where", "Path", "Drop", "Share", ""]}>
                {rows.map((row) => (
                    <Row key={row.key} onClick={row.reference ? () => onFocus({ component: row.reference }) : undefined}
                        cells={[row.label, row.path === "supply" ? "Supply" : "Return", volts(row.drop_v), percent(row.share), (
                            <span key="bar" className="block h-2.5 w-full min-w-32 rounded-sm bg-muted">
                                <span className={cn("block h-full rounded-sm", row.path === "supply" ? "bg-primary" : "bg-muted-foreground/60")} style={{ width: `${(100 * row.share) / top}%` }} />
                            </span>
                        )]} />
                ))}
            </Table>
        </div>
    );
}

export function HotSpotsTab({ checks, mark, onMark }: Shown) {
    if (!checks.hot_spots.length) return <p className="p-4 text-sm text-muted-foreground">No hot spots</p>;
    return (
        <Table head={["Hot spot", "Net", "Layer", "Peak", "Limit", "Mean", "Copper width", "Current", "Verdict"]}>
            {checks.hot_spots.map((spot, k) => (
                <Row key={spotId(k)} selected={mark === spotId(k)} onClick={() => onMark(spotId(k))}
                    cells={[k + 1, <span key="net" className="font-mono">{leaf(spot.net)}</span>, layerOf(spot.slice_key), perMm2(spot.peak_a_per_mm2), perMm2(spot.limit_a_per_mm2), perMm2(spot.mean_a_per_mm2),
                        spot.width_mm === undefined ? "–" : `${spot.width_mm.toFixed(2)} mm`, amps(spot.current_a), <VerdictBadge key="verdict" verdict={spot.verdict} />]} />
            ))}
        </Table>
    );
}

export function ViaChecksTab({ checks, mark, onMark }: Shown) {
    if (!checks.vias.length) return <p className="p-4 text-sm text-muted-foreground">No via currents</p>;
    return (
        <Table head={["Via", "Net", "Current", "Limit", "Against its neighbours", "Verdict"]}>
            {checks.vias.map((via) => (
                <Row key={via.operation_index} selected={mark === viaId(via.operation_index)} onClick={() => onMark(viaId(via.operation_index))}
                    cells={[`#${via.operation_index}`, <span key="net" className="font-mono">{leaf(via.net)}</span>, amps(via.current_a), amps(via.limit_a),
                        via.crowding === undefined ? "–" : `${via.crowding.toFixed(2)} ×`, <VerdictBadge key="verdict" verdict={via.verdict} />]} />
            ))}
        </Table>
    );
}

const perMm2 = (value?: number) => (value === undefined ? "–" : `${Number(value.toPrecision(3))} A/mm²`);
