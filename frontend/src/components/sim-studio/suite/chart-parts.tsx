/** What every chart of the suite shares: its inks and its tooltip. */

export const SERIES = {
    /** The board as it is. */
    board: "hsl(var(--primary))",
    /** The alternative beside it: a proposal, a what-if, the worst case. */
    other: "hsl(var(--kind-subsystem))",
    /** A quieter reference. */
    quiet: "hsl(var(--muted-foreground))",
    /** A limit or target. */
    limit: "hsl(var(--foreground))",
} as const;

export const TICK = { fill: "hsl(var(--muted-foreground))", fontSize: 11 } as const;
export const GRID = { stroke: "hsl(var(--border))", strokeOpacity: 0.6 } as const;

export function ChartTip({ title, rows }: { title: string; rows: { key: string; name: string; color: string; dash?: string; value: string }[] }) {
    return (
        <div className="rounded-md border bg-card px-2.5 py-1.5 text-xs text-foreground shadow-sm">
            <div className="mb-0.5 font-medium tabular-nums">{title}</div>
            {rows.map((row) => (
                <div key={row.key} className="flex items-center gap-1.5">
                    <svg width="12" height="8" aria-hidden><line x1="0" x2="12" y1="4" y2="4" stroke={row.color} strokeWidth="2" strokeDasharray={row.dash} /></svg>
                    <span className="text-muted-foreground">{row.name}</span>
                    <span className="ml-auto pl-3 tabular-nums">{row.value}</span>
                </div>
            ))}
        </div>
    );
}
