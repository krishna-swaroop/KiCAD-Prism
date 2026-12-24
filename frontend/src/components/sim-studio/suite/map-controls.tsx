import type { ReactNode } from "react";
import { ArrowUpRight, Loader2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

import { gradientOf, LookPanel, type Look } from "../result-look";

import type { BoardMap } from "./use-board-map";

const ALL = "all";

/** A choice over the board: which layer or net the colours show. */
export function MapSelect({ label, value, all, options, onChange }: {
    label: string;
    value: string | null;
    /** The entry for null, where showing everything is a choice. */
    all?: string;
    options: { value: string; label: string }[];
    onChange: (value: string | null) => void;
}) {
    return (
        <Select value={value ?? ALL} onValueChange={(next) => onChange(next === ALL ? null : next)}>
            <SelectTrigger size="sm" aria-label={label} className="h-7 bg-background/95 text-xs dark:bg-background/95"><SelectValue /></SelectTrigger>
            <SelectContent>
                {all && <SelectItem value={ALL} className="text-xs">{all}</SelectItem>}
                {options.map((item) => <SelectItem key={item.value} value={item.value} className="text-xs">{item.label}</SelectItem>)}
            </SelectContent>
        </Select>
    );
}

const FLOATING = "h-7 border bg-background/95 backdrop-blur hover:bg-muted";

/** The choices over a coloured board: what it shows on the left, how on the right. `arrows` where the overlay has a direction. */
export function MapBar({ look, arrows, marks, children }: { look: Look; marks?: boolean; arrows?: { on: boolean; onChange: (on: boolean) => void }; children?: ReactNode }) {
    return (
        <div className="pointer-events-none absolute inset-x-3 top-3 z-20 flex items-start gap-2 *:pointer-events-auto">
            {children}
            {arrows && (
                <Button variant="ghost" size="xs" title="Current arrows" aria-pressed={arrows.on} onClick={() => arrows.onChange(!arrows.on)} className={cn(FLOATING, "text-muted-foreground", arrows.on && "bg-muted text-foreground")}>
                    <ArrowUpRight aria-hidden /> Arrows
                </Button>
            )}
            <LookPanel look={look} arrows={arrows?.on} marks={marks} className={cn(FLOATING, "ml-auto")} />
        </div>
    );
}

/** What the colours on the board mean, or that they are still on their way. */
export function MapLegend({ map, title, look, format }: { map: BoardMap; title: string; look: Look; format: (value: number) => string }) {
    if (map.phase === "loading") return <Badge variant="secondary" className="absolute left-3 top-3 z-20"><Loader2 className="animate-spin" aria-hidden /> Loading map</Badge>;
    if (map.phase === "failed") return <Badge variant="destructive" className="absolute left-3 top-3 z-20">{map.error}</Badge>;
    return map.phase === "ready" ? (
        <ScaleLegend title={title} stops={look.fieldStops} ends={[format(map.range[0]), format(map.range[1])]}>
            {map.arrows !== null && <Scale title="Arrows" stops={look.arrowStops} ends={[format(0), `≥ ${format(map.arrows)}`]} className="mt-2" />}
        </ScaleLegend>
    ) : null;
}

/** A colour scale over the board's corner, with further ones under it. */
export function ScaleLegend({ children, ...scale }: { title: string; stops: string[]; ends: [string, string]; children?: ReactNode }) {
    return (
        <div className="absolute bottom-3 right-3 z-20 rounded-md border bg-background/95 px-3 py-2 text-xs shadow-sm backdrop-blur">
            <Scale {...scale} />
            {children}
        </div>
    );
}

function Scale({ title, stops, ends, className }: { title: string; stops: string[]; ends: [string, string]; className?: string }) {
    return (
        <div className={className}>
            <div className="mb-1 font-medium">{title}</div>
            <div className="h-2 w-48 rounded-sm" style={{ background: gradientOf(stops) }} />
            <div className="mt-1 flex justify-between tabular-nums text-muted-foreground"><span>{ends[0]}</span><span>{ends[1]}</span></div>
        </div>
    );
}
