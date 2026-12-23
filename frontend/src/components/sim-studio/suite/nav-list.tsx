import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** The left list of a view: one entry per rail, each with a short state on the right. */
export function NavList({ label, items, selected, onSelect }: {
    label: string;
    items: { id: string; title: string; detail: ReactNode; state: ReactNode }[];
    selected: string | null;
    onSelect: (id: string) => void;
}) {
    return (
        <nav aria-label={label} className="flex w-52 shrink-0 flex-col gap-1 overflow-y-auto border-r p-2">
            {items.map((item) => (
                <button key={item.id} type="button" onClick={() => onSelect(item.id)} aria-current={selected === item.id}
                    className={cn("rounded-md border px-2.5 py-2 text-left text-xs hover:border-primary/50",
                        selected === item.id ? "border-primary bg-primary/5" : "border-transparent")}>
                    <div className="flex items-center gap-2">
                        <span className="truncate font-semibold">{item.title}</span>
                        <span className="ml-auto shrink-0 tabular-nums">{item.state}</span>
                    </div>
                    <div className="text-muted-foreground">{item.detail}</div>
                </button>
            ))}
        </nav>
    );
}
