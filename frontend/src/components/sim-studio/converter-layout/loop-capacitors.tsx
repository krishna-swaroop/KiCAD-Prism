import { Bar } from "../suite/bar";
import { Facts, ItemList } from "../suite/item-list";
import { formatHenry } from "../suite/quantities";
import type { ConverterLoop, LoopCapacitor } from "../suite/summaries";

import { leaf, shareAt } from "./loop-model";

/** The loop's capacitors by the current each carries where the converter switches. */
export function LoopCapacitorList({ loop, idle, selected, onSelect }: {
    loop: ConverterLoop;
    /** Those the engine found to carry next to nothing. */
    idle: ReadonlySet<string>;
    selected: string | null;
    onSelect: (component: string) => void;
}) {
    const share = (item: LoopCapacitor) => shareAt(item, loop.field_f_hz);
    const rows = [...loop.capacitors].sort((a, b) => (share(b) ?? -1) - (share(a) ?? -1));
    const top = Math.max(...rows.map((item) => share(item) ?? 0), 1e-9);
    return (
        <section className="space-y-1">
            <h3 className="font-semibold">{loop.shares_with_parts ? "Capacitors" : "Capacitors, by the copper alone"}</h3>
            <ItemList head={["Part", "", "Carries", "Distance"]} selected={selected} onSelect={(id) => { if (id) onSelect(id); }} groups={[{
                id: "capacitors",
                rows: rows.map((item) => ({
                    id: item.component, name: leaf(item.component), mono: true,
                    cells: [
                        <Bar share={(share(item) ?? 0) / top} tone={idle.has(item.component) ? "quiet" : "plain"} className="w-20" />,
                        share(item) === undefined ? "–" : idle.has(item.component) ? <span className="text-muted-foreground">Idle</span> : `${Math.round(share(item)!)} %`,
                        <span className="text-muted-foreground">{(item.distance_m * 1e3).toFixed(1)} mm</span>,
                    ],
                })),
            }]} />
        </section>
    );
}

/** What one capacitor does to the loop. */
export function LoopCapacitorFacts({ capacitor, inductanceH }: { capacitor: LoopCapacitor; inductanceH?: number }) {
    const { if_removed_h: without } = capacitor;
    const growth = without !== undefined && inductanceH ? Math.round(100 * (without / inductanceH - 1)) : undefined;
    return (
        <section className="space-y-2">
            <h3 className="font-mono text-sm font-semibold">{leaf(capacitor.component)}</h3>
            <Facts items={[
                ["Loop through it alone", formatHenry(capacitor.inductance_h)],
                ["Loop without it", without !== undefined && `${formatHenry(without)}${growth ? ` (${growth > 0 ? "+" : "−"}${Math.abs(growth)} %)` : ""}`],
                ["To the switches' pads", `${(capacitor.distance_m * 1e3).toFixed(1)} mm`],
            ]} />
        </section>
    );
}
