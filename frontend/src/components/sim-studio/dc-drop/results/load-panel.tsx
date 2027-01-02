import { ArrowUpRight, TriangleAlert } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { Bar } from "../../suite/bar";
import { FindingList, RunNotes } from "../../suite/finding-list";
import { factsBehind, gapsFor, loadNodes } from "../../suite/gaps";
import { Facts, ItemList } from "../../suite/item-list";
import { layerName, type ShownFinding } from "../../suite/quantities";
import type { DropBudget, HotSpot, ResultWarning } from "../../suite/summaries";
import { MissingLinks } from "../../suite/verdict";
import type { MissingFact, SetupReadiness, SimSetup } from "../../types";

import { budgetRows, leaf, spotId } from "./checks-model";
import { amps, percent, volts } from "./format";
import { largeDropHint, type Focus, type LoadRow, type ResultsModel } from "./results-model";

/** Beside the board: every load's drop against its limit by rail, where the picked one's millivolts go, the hot spots and what was found. */
export function LoadPanel({ model, setup, load, onLoad, warnings, report, mark, onMark, onFact, onFocus, onShow, onEditCurrent }: {
    model: ResultsModel;
    /** The setup the run froze. */
    setup: SimSetup;
    load: LoadRow | null;
    onLoad: (id: string) => void;
    warnings?: ResultWarning[];
    report: SetupReadiness | null;
    /** The hot spot or via marked on the board. */
    mark: string | null;
    onMark: (id: string) => void;
    onFact: (fact: MissingFact) => void;
    onFocus: (focus: Focus) => void;
    onShow: (finding: ShownFinding) => void;
    onEditCurrent?: (load: LoadRow) => void;
}) {
    const { checks } = model;
    const budget = load && checks.budgets.find((item) => item.rail === load.rail && item.load === load.id);
    const largeDrop = largeDropHint(model, load);
    return (
        <div className="h-full space-y-5 overflow-y-auto p-3 text-xs">
            {largeDrop && (
                <Alert variant="warning" className="py-2 text-xs">
                    <TriangleAlert aria-hidden />
                    <AlertDescription className="space-y-1.5 text-foreground">
                        <p>
                            <span className="font-mono font-medium">{largeDrop.load.part ?? largeDrop.load.id}</span> loses{" "}
                            {percent(largeDrop.share, 0)} of <span className="font-mono">{largeDrop.rail.net}</span>{" "}
                            ({volts(largeDrop.load.dropV)} of {largeDrop.rail.voltageV} V) — check the rail's load currents.
                        </p>
                        {onEditCurrent && (
                            <Button variant="outline" size="xs" onClick={() => onEditCurrent(largeDrop.load)}>
                                Check currents <ArrowUpRight className="size-3" aria-hidden />
                            </Button>
                        )}
                    </AlertDescription>
                </Alert>
            )}
            <ItemList head={["Load", "Current", "Drop", "Limit", "Left"]} selected={load?.id} onSelect={(id) => id && onLoad(id)}
                groups={model.rails.map((rail) => ({
                    id: rail.id, title: rail.net, detail: `${rail.voltageV} V`,
                    rows: rail.loads.map((item) => ({ id: item.id, name: item.part ?? item.id, mono: !!item.part, cells: [amps(item.currentA), volts(item.dropV), limitOf(item), <Left load={item} />] })),
                }))} />
            {load && (
                <section className="space-y-2">
                    <h3 className="text-sm font-semibold"><span className="font-mono">{load.part ?? load.id}</span> on <span className="font-mono">{model.rails.find((rail) => rail.id === load.rail)?.net}</span></h3>
                    <Facts items={[
                        ["Voltage", volts(load.voltageV)], ["Lost in the supply", volts(load.supplyV)], ["Lost in the return", volts(load.returnV)],
                        ["Lowest at", load.worstPin ? <span className="font-mono">{load.worstPin}</span> : false],
                    ]} />
                    {load.verdict === "unjudged" && <MissingLinks facts={gapsFor(report, "dc-drop", loadNodes(setup, load))} onFact={onFact} />}
                </section>
            )}
            {budget && budget.items.length > 0 && <Budget budget={budget} onFocus={onFocus} />}
            {checks.hot_spots.length > 0 && <HotSpots spots={checks.hot_spots} mark={mark} onMark={onMark} />}
            {checks.findings.length > 0 && (
                <section className="space-y-1">
                    <h3 className="font-semibold">Findings</h3>
                    <FindingList findings={checks.findings} onShow={onShow} onFact={onFact} factsOf={(finding) => factsBehind(report, "dc-drop", finding)} />
                </section>
            )}
            <RunNotes warnings={warnings} />
        </div>
    );
}

const limitOf = (load: LoadRow) => (load.limitV !== undefined ? volts(load.limitV) : load.minV !== undefined ? `≥ ${volts(load.minV)}` : "–");

function Left({ load: { marginV } }: { load: LoadRow }) {
    if (marginV === undefined) return <span className="text-muted-foreground">No limit</span>;
    return marginV < 0 ? <span className="font-medium text-destructive">{volts(-marginV)} over</span> : <span>{volts(marginV)}</span>;
}

const budgetLabel = ({ path, label }: Pick<ReturnType<typeof budgetRows>[number], "path" | "label">) => (path === "return" ? `Return, ${label.charAt(0).toLowerCase()}${label.slice(1)}` : label);

/** Where the millivolts go on the way to the load and back: each layer's copper, the vias together, each part in series. */
function Budget({ budget, onFocus }: { budget: DropBudget; onFocus: (focus: Focus) => void }) {
    const rows = budgetRows(budget);
    const top = Math.max(...rows.map((row) => row.share), 1e-9);
    return (
        <section className="space-y-1">
            <h3 className="font-semibold">Where it is lost</h3>
            <table className="w-full tabular-nums">
                <tbody>
                    {rows.map((row) => (
                        <tr key={row.key} className={cn(row.reference && "relative hover:bg-muted/60")}>
                            <td className="py-0.5 pr-2">{row.reference ? <button type="button" className="after:absolute after:inset-0" onClick={() => onFocus({ component: row.reference })}>{budgetLabel(row)}</button> : budgetLabel(row)}</td>
                            <td className="w-20 pr-2"><Bar share={row.share / top} tone={row.path === "return" ? "quiet" : "plain"} /></td>
                            <td className="pr-2 text-right">{volts(row.drop_v)}</td>
                            <td className="text-right text-muted-foreground">{percent(row.share, 0)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </section>
    );
}

const perMm2 = (value?: number) => (value === undefined ? "–" : `${Number(value.toPrecision(3))} A/mm²`);

/** The numbered marks on the board. */
function HotSpots({ spots, mark, onMark }: { spots: HotSpot[]; mark: string | null; onMark: (id: string) => void }) {
    return (
        <section className="space-y-1">
            <h3 className="font-semibold">Hot spots</h3>
            <ItemList head={["Net", "Layer", "Peak", "Copper width"]} selected={mark} onSelect={(id) => id && onMark(id)} groups={[{
                id: "spots",
                rows: spots.map((spot, k) => ({
                    id: spotId(k), name: `${k + 1}  ${leaf(spot.net)}`, mono: true, title: spot.limit_a_per_mm2 === undefined ? undefined : `Limit ${perMm2(spot.limit_a_per_mm2)}`,
                    cells: [layerName(spot.slice_key), <span className={spot.verdict === "fail" ? "font-medium text-destructive" : undefined}>{perMm2(spot.peak_a_per_mm2)}</span>, spot.width_mm === undefined ? "–" : `${spot.width_mm.toFixed(2)} mm`],
                })),
            }]} />
        </section>
    );
}
