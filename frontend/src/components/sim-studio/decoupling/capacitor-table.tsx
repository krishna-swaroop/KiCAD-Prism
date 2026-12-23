import { TriangleAlert } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

import { formatDb, formatHz } from "../pi/pi-result";
import { formatFarad, formatHenry } from "../suite/quantities";
import type { CapacitorSummary } from "../suite/summaries";

import { flagText, rankCapacitors } from "./decoupling-model";

/** The rail's capacitors, the one whose removal costs most first. */
export function CapacitorTable({ capacitors, load, selected, onSelect }: {
    capacitors: CapacitorSummary[];
    /** Loop inductance is per load. */
    load: string | null;
    selected: string | null;
    onSelect: (component: string) => void;
}) {
    const ranked = rankCapacitors(capacitors);
    const top = Math.max(...ranked.map((item) => item.effectiveness_db), 1e-9);
    const area = ranked.some((item) => item.violation_area_db_decade > 0);
    return (
        <table className="w-full text-xs tabular-nums">
            <thead className="sticky top-0 z-10 bg-background text-muted-foreground">
                <tr>
                    <th className="px-3 py-1.5 text-left font-medium">Part</th>
                    <th className="px-2 text-left font-medium" title="Margin lost when it is removed">Removing it costs</th>
                    {area && <th className="px-2 text-right font-medium" title="Growth of the area over the target when it is removed, dB times decades">Area</th>}
                    <th className="px-2 text-right font-medium">Works from</th>
                    <th className="px-2 text-right font-medium">to</th>
                    <th className="px-2 text-right font-medium" title="Through the part, the board and the load's pins">Loop</th>
                    <th className="px-2 text-right font-medium" title="Capacitance at the rail's voltage">Capacitance</th>
                    <th className="px-3 text-left font-medium">Notes</th>
                </tr>
            </thead>
            <tbody>
                {ranked.map((item) => {
                    const name = item.component.split(":").pop()!;
                    const loop = item.loop_inductance?.find((entry) => entry.port === load) ?? item.loop_inductance?.[0];
                    return (
                        <tr key={item.component} className={cn("border-t", selected === item.component && "bg-primary/5")}>
                            <td className="px-3 py-1">
                                <button type="button" aria-pressed={selected === item.component} title="Show on the board" onClick={() => onSelect(item.component)}
                                    className="font-mono text-primary underline-offset-2 hover:underline">{name}</button>
                            </td>
                            <td className="px-2">
                                <span className="flex items-center gap-2">
                                    <span className="w-14 shrink-0 text-right">{formatDb(-item.effectiveness_db)}</span>
                                    <span className="h-1.5 w-16 overflow-hidden rounded-sm bg-muted">
                                        <span className={cn("block h-full rounded-sm", item.idle ? "bg-muted-foreground/60" : "bg-primary")} style={{ width: `${Math.max(0, Math.min(100, (100 * item.effectiveness_db) / top))}%` }} />
                                    </span>
                                    {item.idle && <Badge variant="outline" className="h-4 px-1 text-[10px] text-muted-foreground">Idle</Badge>}
                                </span>
                            </td>
                            {area && <td className="px-2 text-right">{Number(item.violation_area_db_decade.toPrecision(2))}</td>}
                            <td className="px-2 text-right">{item.band_of_action ? formatHz(item.band_of_action.f_min_hz) : "–"}</td>
                            <td className="px-2 text-right">{item.band_of_action ? formatHz(item.band_of_action.f_max_hz) : "–"}</td>
                            <td className="px-2 text-right">{loop ? formatHenry(loop.inductance_h) : item.mounted_inductance_h ? formatHenry(item.mounted_inductance_h) : "–"}</td>
                            <td className="px-2 text-right">{item.derated_capacitance_f !== undefined ? formatFarad(item.derated_capacitance_f) : "–"}</td>
                            <td className="px-3">
                                {item.flags?.map((flag) => (
                                    <span key={flag} className="mr-2 inline-flex items-center gap-1 whitespace-nowrap text-muted-foreground">
                                        <TriangleAlert className="size-3 text-warning" aria-hidden />{flagText(flag)}
                                    </span>
                                ))}
                            </td>
                        </tr>
                    );
                })}
            </tbody>
        </table>
    );
}
