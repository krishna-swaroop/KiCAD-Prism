import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

import { formatHz } from "../pi/pi-result";
import { formatHenry } from "../suite/quantities";
import type { ConverterLoop } from "../suite/summaries";

import { leaf, shareAt, shareColumns } from "./loop-model";

const percent = (value: number | undefined) => (value === undefined ? "–" : `${value.toFixed(1)} %`);

/** The loop's capacitors, the one with the shortest loop first. */
export function LoopCapacitors({ loop, inductanceH, main, idle, selected, onSelect }: {
    loop: ConverterLoop;
    inductanceH?: number;
    /** The one that carries most of the current. */
    main: string | null;
    /** Those the engine found to carry next to nothing. */
    idle: ReadonlySet<string>;
    selected: string | null;
    onSelect: (component: string) => void;
}) {
    const columns = shareColumns(loop);
    return (
        <table className="w-full whitespace-nowrap text-xs tabular-nums">
            <thead className="sticky top-0 z-10 bg-background text-muted-foreground">
                <tr>
                    <th rowSpan={2} className="px-3 py-1.5 text-left align-bottom font-medium">Capacitor</th>
                    <th colSpan={columns.length} className="border-b px-2 pt-1.5 text-center font-medium">{loop.shares_with_parts ? "Share of the current" : "Share of the current, by the copper alone"}</th>
                    <th rowSpan={2} className="px-2 text-right align-bottom font-medium" title="Inductance of the loop closed by this capacitor only">Loop through it alone</th>
                    <th rowSpan={2} className="px-2 text-right align-bottom font-medium">Loop without it</th>
                    <th rowSpan={2} className="px-3 text-right align-bottom font-medium" title="Between its pads and the switches' pads">Distance</th>
                </tr>
                <tr>{columns.map((f) => <th key={f} className="px-2 py-1 text-right font-normal">{formatHz(f)}</th>)}</tr>
            </thead>
            <tbody>
                {loop.capacitors.map((item) => {
                    const growth = item.if_removed_h !== undefined && inductanceH ? Math.round(100 * (item.if_removed_h / inductanceH - 1)) : undefined;
                    return (
                        <tr key={item.component} className={cn("border-t", selected === item.component && "bg-primary/5")}>
                            <td className="px-3 py-1">
                                <span className="flex items-center gap-2">
                                    <button type="button" aria-pressed={selected === item.component} title="Show on the board" onClick={() => onSelect(item.component)}
                                        className="font-mono text-primary underline-offset-2 hover:underline">{leaf(item.component)}</button>
                                    {item.component === main && <Badge variant="outline" className="h-4 px-1 text-[10px]">Carries most</Badge>}
                                    {idle.has(item.component) && <Badge variant="outline" className="h-4 px-1 text-[10px] text-muted-foreground">Idle</Badge>}
                                </span>
                            </td>
                            {columns.map((f) => <td key={f} className="px-2 text-right">{percent(shareAt(item, f))}</td>)}
                            <td className="px-2 text-right">{formatHenry(item.inductance_h)}</td>
                            <td className="px-2 text-right">
                                {item.if_removed_h === undefined ? "–" : formatHenry(item.if_removed_h)}
                                {growth !== undefined && <span className="ml-1 inline-block w-12 text-muted-foreground">{growth > 0 ? "+" : growth < 0 ? "−" : ""}{Math.abs(growth)} %</span>}
                            </td>
                            <td className="px-3 text-right">{(item.distance_m * 1e3).toFixed(1)} mm</td>
                        </tr>
                    );
                })}
            </tbody>
        </table>
    );
}
