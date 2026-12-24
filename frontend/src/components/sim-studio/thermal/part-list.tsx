import { cn } from "@/lib/utils";

import { formatSpan } from "../dc-drop/phases-model";
import { watts } from "../dc-drop/results/results-model";
import { gapsFor } from "../suite/gaps";
import { celsius } from "../suite/quantities";
import type { Verdict } from "../suite/summaries";
import { MissingLinks } from "../suite/verdict";
import type { MissingFact, SetupReadiness } from "../types";

import { decisive, type PartRow } from "./thermal-model";

const whole = (value?: number) => (value === undefined ? "–" : String(Math.round(value)));
/** Tenths only where they decide it. */
const apart = (value: number) => value.toFixed(value < 1 ? 1 : 0);

function Margin({ valueC, limitC, verdict }: { valueC?: number; limitC?: number; verdict: Verdict }) {
    if (valueC === undefined || limitC === undefined) return <span className="text-muted-foreground">No limit</span>;
    if (verdict === "unjudged") return <span className="text-muted-foreground">Not judged</span>;
    return valueC > limitC ? <span className="font-medium text-destructive">{apart(valueC - limitC)} over</span> : <span>{apart(limitC - valueC)}</span>;
}

/** Every part by how near its limit it is, then the board; the one picked is what the rest of the view is about. */
export function PartList({ parts, board, report, selected, onSelect, onFact }: {
    parts: PartRow[];
    board: { valueC: number; limitC?: number; verdict: Verdict };
    report: SetupReadiness | null;
    /** Null is the board. */
    selected: string | null;
    onSelect: (component: string | null) => void;
    onFact: (fact: MissingFact) => void;
}) {
    const rows = [
        ...parts.map((part) => ({ id: part.component as string | null, name: part.name, ...decisive(part), verdict: part.verdict, facts: part.verdict === "unjudged" ? gapsFor(report, "thermal", [], [part.component]) : [] })),
        { id: null, name: "Board", ...board, facts: board.limitC === undefined ? (report?.missing ?? []).filter((fact) => fact.key === "limits/board_c") : [] },
    ];
    return (
        <table className="-mx-2 w-[calc(100%+1rem)] whitespace-nowrap tabular-nums">
            <thead className="text-muted-foreground">
                <tr><th className="px-2 pb-1 text-left font-normal">Part</th><th className="px-2 pb-1 text-right font-normal">Reaches, °C</th><th className="px-2 pb-1 text-right font-normal">Limit</th><th className="w-24 px-2 pb-1 text-right font-normal">Margin</th></tr>
            </thead>
            <tbody>
                {rows.map((row) => (
                    <tr key={row.name} onClick={() => onSelect(row.id)} className={cn("cursor-pointer border-t border-border/60", selected === row.id ? "bg-accent" : "hover:bg-muted/60")}>
                        <td className="px-2 py-1"><button type="button" aria-pressed={selected === row.id} className={row.id ? "font-mono" : undefined}>{row.name}</button></td>
                        <td className="px-2 text-right">{whole(row.valueC)}</td>
                        <td className="px-2 text-right text-muted-foreground">{whole(row.limitC)}</td>
                        <td className="px-2 text-right"><Margin {...row} />{row.facts.length > 0 && <MissingLinks facts={row.facts} onFact={onFact} />}</td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
}

/** One part's temperatures, its heat, and over time when it is hottest and first over its limit. */
export function PartFacts({ part }: { part: PartRow }) {
    const of = (value?: number, limit?: number) => value !== undefined && `${celsius(value)}${limit === undefined ? "" : ` of ${limit}`}`;
    const facts = ([
        ["Junction", of(part.junctionC, part.junctionLimitC)], ["Case", of(part.caseC, part.caseLimitC)], ["Board under it", of(part.boardC)],
        ["Heat", part.powerW !== undefined && watts(part.powerW)], ["Hottest at", part.atS !== undefined && formatSpan(part.atS)],
        ["Over its limit", part.overFromS !== undefined && (part.overFromS > 0 ? `after ${formatSpan(part.overFromS)}` : "from the start")],
    ] as const).filter((item): item is [typeof item[0], string] => item[1] !== false);
    return (
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-0.5 tabular-nums">
            {facts.map(([name, value]) => <div key={name} className="contents"><dt className="text-muted-foreground">{name}</dt><dd className="text-right">{value}</dd></div>)}
        </dl>
    );
}
