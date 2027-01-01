import { useState } from "react";
import { TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";

import { formatHz } from "../pi/pi-result";
import { Bar } from "../suite/bar";
import { Facts, ItemList } from "../suite/item-list";
import { formatFarad, formatHenry } from "../suite/quantities";
import type { CapacitorSummary } from "../suite/summaries";

import { flagText, leaf } from "./decoupling-model";

/** Shown until the rest are asked for. */
const FIRST = 12;

/** The rail's capacitors by what removing each costs; those that do next to nothing last. */
export function CapacitorList({ capacitors, selected, onSelect }: { capacitors: CapacitorSummary[]; selected: string | null; onSelect: (component: string) => void }) {
    const [all, setAll] = useState(false);
    const top = Math.max(...capacitors.map((item) => item.effectiveness_db), 1e-9);
    const shown = all ? capacitors : capacitors.filter((item, k) => k < FIRST || item.component === selected);
    const idle = capacitors.filter((item) => item.idle).length;
    return (
        <section className="space-y-1">
            <div className="flex items-baseline justify-between"><h3 className="font-semibold">Capacitors</h3><span className="tabular-nums text-muted-foreground">{capacitors.length}{idle > 0 && `, ${idle} idle`}</span></div>
            <ItemList head={["Part", "Value", "", "Removing it costs"]} selected={selected} onSelect={(id) => { if (id) onSelect(id); }} groups={[{
                id: "capacitors",
                rows: shown.map((item) => ({
                    id: item.component, name: leaf(item.component), mono: true,
                    cells: [
                        <span className="text-muted-foreground">{item.derated_capacitance_f === undefined ? "–" : formatFarad(item.derated_capacitance_f)}</span>,
                        <Bar share={item.effectiveness_db / top} tone={item.idle ? "quiet" : "plain"} className="w-16" />,
                        item.idle ? <span className="text-muted-foreground">Idle</span> : `${item.effectiveness_db.toFixed(1)} dB`,
                    ],
                })),
            }]} />
            {capacitors.length > shown.length && <button type="button" onClick={() => setAll(true)} className="text-primary underline-offset-2 hover:underline">Show all {capacitors.length}</button>}
        </section>
    );
}

/** One capacitor: where it works and what stands between it and the load. */
export function CapacitorFacts({ capacitor, load, onTry }: { capacitor: CapacitorSummary; /** Loop inductance is per load. */ load: string | null; onTry?: () => void }) {
    const { band_of_action: band, derated_capacitance_f: farad, violation_area_db_decade: area, mounted_inductance_h: mounted } = capacitor;
    const loop = capacitor.loop_inductance?.find((item) => item.port === load) ?? capacitor.loop_inductance?.[0];
    return (
        <section className="space-y-2">
            <div className="flex items-center justify-between">
                <h3 className="font-mono text-sm font-semibold">{leaf(capacitor.component)}</h3>
                {onTry && <Button variant="outline" size="xs" onClick={onTry}>Try without it</Button>}
            </div>
            <Facts items={[
                ["Works at", !!band && `${formatHz(band.f_min_hz)} to ${formatHz(band.f_max_hz)}`],
                ["Capacitance at the rail's voltage", farad !== undefined && formatFarad(farad)],
                ["Loop to the load's pins", loop ? formatHenry(loop.inductance_h) : mounted !== undefined && formatHenry(mounted)],
                ["Area over the target, without it", area > 0 && `+${Number(area.toPrecision(2))} dB·decade`],
            ]} />
            {capacitor.flags?.map((flag) => (
                <p key={flag} className="flex items-center gap-1.5 text-muted-foreground"><TriangleAlert className="size-3 text-warning" aria-hidden /> {flagText(flag)}</p>
            ))}
        </section>
    );
}
