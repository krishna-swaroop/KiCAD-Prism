import { Fragment, type ReactNode } from "react";

import { cn } from "@/lib/utils";

export interface ListRow {
    /** Null for what is not a part or load of its own, such as the whole board. */
    id: string | null;
    name: string;
    title?: string;
    /** Set in the code face: a reference designator. */
    mono?: boolean;
    cells: ReactNode[];
}

export interface ListGroup { id: string; title?: ReactNode; detail?: ReactNode; state?: ReactNode; rows: ListRow[] }

/** The one list a result tab is read from: what was checked, nearest its limit first. The row picked is what the rest of the tab is about. */
export function ItemList({ head, groups, selected, group, onSelect }: {
    /** The first column's name, then one for each cell. */
    head: string[];
    groups: ListGroup[];
    selected: string | null | undefined;
    /** The group the selected row is in, where names repeat between groups. */
    group?: string;
    onSelect: (id: string | null, group: string) => void;
}) {
    return (
        <table className="-mx-2 w-[calc(100%+1rem)] whitespace-nowrap tabular-nums">
            <thead className="text-muted-foreground">
                <tr>{head.map((name, k) => <th key={name} className={cn("px-2 pb-1 font-normal", k ? "text-right" : "text-left")}>{name}</th>)}</tr>
            </thead>
            <tbody>
                {groups.map((item) => {
                    const here = group === undefined || group === item.id;
                    return (
                        <Fragment key={item.id}>
                            {item.title && (
                                <tr className={cn("border-t border-border/60", !item.rows.length && "cursor-pointer hover:bg-muted/60")} onClick={item.rows.length ? undefined : () => onSelect(null, item.id)}>
                                    <th colSpan={head.length} scope="rowgroup" className="px-2 pb-1 pt-3 text-left font-normal">
                                        <span className="flex items-baseline gap-2"><span className="font-semibold">{item.title}</span><span className="text-muted-foreground">{item.detail}</span><span className="ml-auto">{item.state}</span></span>
                                    </th>
                                </tr>
                            )}
                            {item.rows.map((row) => (
                                <tr key={row.id ?? row.name} title={row.title} onClick={() => onSelect(row.id, item.id)}
                                    className={cn("cursor-pointer border-t border-border/60", here && selected === row.id ? "bg-accent" : "hover:bg-muted/60")}>
                                    <td className="px-2 py-1"><button type="button" aria-pressed={here && selected === row.id} className={row.mono ? "font-mono" : undefined}>{row.name}</button></td>
                                    {/* react-doctor-disable-next-line no-array-index-as-key - a cell's column is its identity */}
                                    {row.cells.map((cell, k) => <td key={head[k + 1]} className="px-2 text-right">{cell}</td>)}
                                </tr>
                            ))}
                        </Fragment>
                    );
                })}
            </tbody>
        </table>
    );
}

/** A name and a value on each line; a value of false leaves its line out. */
export function Facts({ items }: { items: (readonly [string, ReactNode | false])[] }) {
    return (
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-0.5 tabular-nums">
            {items.filter((item) => item[1] !== false && item[1] !== undefined).map(([name, value]) => (
                <div key={name} className="contents"><dt className="text-muted-foreground">{name}</dt><dd className="text-right">{value}</dd></div>
            ))}
        </dl>
    );
}
