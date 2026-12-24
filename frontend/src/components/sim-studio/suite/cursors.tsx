import { useMemo, useState } from "react";
import { Plus, X } from "lucide-react";

import { Button } from "@/components/ui/button";

/**
 * Two cursors to measure with, the same on every plot: a click places A, a
 * click with Shift places B, either can be dragged or moved with the arrow
 * keys, and Esc takes both away.
 */
export type Which = "a" | "b";
export interface Cursors<T = number> {
    a: T | null;
    b: T | null;
    set: (which: Which, at: T | null) => void;
}

export function useCursors<T = number>(): Cursors<T> {
    const [pair, setPair] = useState<{ a: T | null; b: T | null }>({ a: null, b: null });
    return useMemo(() => ({ ...pair, set: (which, at) => setPair((current) => ({ ...current, [which]: at })) }), [pair]);
}

/** One curve a cursor reads. */
export interface ReadLine {
    key: string;
    name: string;
    color: string;
    dash?: string;
    at: (x: number) => number | null | undefined;
    format: (value: number) => string;
    /** The change from A to B; a signed difference unless given. */
    change?: (a: number, b: number) => string;
}

export const signed = (value: number, format: (value: number) => string) => `${value > 0 ? "+" : value < 0 ? "−" : ""}${format(Math.abs(value))}`;

function read(line: ReadLine, x: number | null): number | null {
    const value = x === null ? null : line.at(x);
    return value === null || value === undefined || !Number.isFinite(value) ? null : value;
}

/** What the cursors read, under the plot: a column for each curve, and the change from A to B. */
export function CursorReadout({ cursors, name, format, apart, lines, range }: {
    cursors: Cursors;
    /** What the plot runs over. */
    name: string;
    format: (x: number) => string;
    apart: (a: number, b: number) => string;
    lines: ReadLine[];
    /** Where a second cursor may be put; a third of the way from A to the farther end. */
    range: { low: number; high: number; log?: boolean };
}) {
    const { a, b } = cursors;
    if (a === null && b === null) return null;
    const second = () => {
        const [low, high, from] = range.log ? [Math.log(range.low), Math.log(range.high), Math.log(a!)] : [range.low, range.high, a!];
        const at = from + ((high - from > from - low ? high : low) - from) / 3;
        cursors.set("b", range.log ? Math.exp(at) : at);
    };
    return (
        <div className="shrink-0 border-t px-3 py-2"><ReadoutTable head={[{ name }, ...lines]} rows={[
            ...(a === null ? [] : [{ name: "A", cells: [format(a), ...lines.map((line) => { const value = read(line, a); return value === null ? "–" : line.format(value); })] }]),
            ...(b === null ? [] : [{ name: "B", cells: [format(b), ...lines.map((line) => { const value = read(line, b); return value === null ? "–" : line.format(value); })] }]),
            ...(a === null || b === null ? [] : [{ name: "B − A", cells: [apart(a, b), ...lines.map((line) => {
                const [from, to] = [read(line, a), read(line, b)];
                return from === null || to === null ? "–" : line.change ? line.change(from, to) : signed(to - from, line.format);
            })] }]),
        ]} onSecond={a !== null && b === null ? second : undefined} onClear={() => { cursors.set("a", null); cursors.set("b", null); }} /></div>
    );
}

export function ReadoutTable({ head, rows, onSecond, armed, onClear }: {
    head: { name: string; color?: string; dash?: string }[];
    rows: { name: string; cells: string[] }[];
    /** Asks for the second cursor; `armed` once the next click will place it. */
    onSecond?: () => void;
    armed?: boolean;
    onClear: () => void;
}) {
    return (
        <div className="flex items-start gap-2 text-xs">
            <div className="min-w-0 overflow-x-auto">
                <table className="whitespace-nowrap tabular-nums">
                    <thead className="text-muted-foreground">
                        <tr>
                            <th className="w-12 font-normal"><span className="sr-only">Cursor</span></th>
                            {head.map((column) => (
                                <th key={column.name} className="pb-0.5 pr-6 text-left font-normal">
                                    <span className="flex items-center gap-1.5">
                                        {column.color && <svg width="12" height="8" aria-hidden><line x1="0" x2="12" y1="4" y2="4" stroke={column.color} strokeWidth="2" strokeDasharray={column.dash} /></svg>}
                                        {column.name}
                                    </span>
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((row) => (
                            <tr key={row.name}>
                                <th scope="row" className="pr-3 text-left font-semibold">{row.name}</th>
                                {row.cells.map((cell, k) => <td key={head[k].name} className="min-w-20 pr-6">{cell}</td>)}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <div className="ml-auto flex shrink-0 items-center gap-1">
                {onSecond && <Button variant="outline" size="xs" title="Shift-click places it too" aria-pressed={armed} className={armed ? "border-primary text-primary" : undefined} onClick={onSecond}><Plus className="size-3" aria-hidden /> Cursor B</Button>}
                <Button variant="ghost" size="icon" className="size-6" aria-label="Remove the cursors" title="Remove the cursors (Esc)" onClick={onClear}><X className="size-3.5" aria-hidden /></Button>
            </div>
        </div>
    );
}
