/** What every chart of the suite shares: its inks, its tooltip and its legend. */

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

export interface LegendItem { key: string; name: string; color: string; dash?: string }

export function ChartLegend({ items }: { items: LegendItem[] }) {
    return (
        <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 px-3 pt-2 text-xs text-muted-foreground" aria-label="Legend">
            {items.map((item) => (
                <li key={item.key} className="flex items-center gap-1.5">
                    <svg width="18" height="8" aria-hidden><line x1="0" x2="18" y1="4" y2="4" stroke={item.color} strokeWidth="2" strokeDasharray={item.dash} /></svg>
                    {item.name}
                </li>
            ))}
        </ul>
    );
}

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
