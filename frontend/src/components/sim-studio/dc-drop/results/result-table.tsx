import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** The drawer's table: the first column on the left, numbers on the right. */
export function Table({ head, children }: { head: ReactNode[]; children: ReactNode }) {
    return (
        <table className="w-full max-w-4xl text-xs">
            <thead className="sticky top-0 bg-background text-left text-muted-foreground">
                {/* react-doctor-disable-next-line no-array-index-as-key - fixed columns: a column's position is its identity */}
                <tr>{head.map((label, index) => <th key={index} className={cn("whitespace-nowrap border-b px-3 py-1.5 font-medium", index > 0 && "text-right")}>{label}</th>)}</tr>
            </thead>
            <tbody className="tabular-nums">{children}</tbody>
        </table>
    );
}

export function Row({ cells, onClick, tone, selected }: { cells: ReactNode[]; onClick?: () => void; tone?: "bad"; selected?: boolean }) {
    return (
        <tr onClick={onClick} aria-selected={selected} tabIndex={onClick ? 0 : undefined}
            onKeyDown={onClick && ((event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onClick(); } })}
            className={cn("border-b border-border/50", onClick && "cursor-pointer hover:bg-muted/60", selected && "bg-primary/5", tone === "bad" && "text-destructive")}>
            {/* react-doctor-disable-next-line no-array-index-as-key - fixed columns: a column's position is its identity */}
            {cells.map((cell, index) => <td key={index} className={cn("px-3 py-1", index > 0 && "text-right")}>{cell}</td>)}
        </tr>
    );
}
