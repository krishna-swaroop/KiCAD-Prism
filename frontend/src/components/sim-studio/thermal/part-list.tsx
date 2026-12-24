import { formatSpan } from "../dc-drop/phases-model";
import { watts } from "../dc-drop/results/results-model";
import { gapsFor } from "../suite/gaps";
import { Facts, ItemList } from "../suite/item-list";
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
        <ItemList head={["Part", "Reaches, °C", "Limit", "Margin"]} selected={selected} onSelect={onSelect} groups={[{
            id: "board",
            rows: rows.map((row) => ({
                id: row.id, name: row.name, mono: row.id !== null,
                cells: [whole(row.valueC), <span className="text-muted-foreground">{whole(row.limitC)}</span>, <><Margin {...row} />{row.facts.length > 0 && <MissingLinks facts={row.facts} onFact={onFact} />}</>],
            })),
        }]} />
    );
}

const of = (value?: number, limit?: number) => value !== undefined && `${celsius(value)}${limit === undefined ? "" : ` of ${limit}`}`;

/** One part's temperatures, its heat, and over time when it is hottest and first over its limit. */
export function PartFacts({ part }: { part: PartRow }) {
    return <Facts items={[
        ["Junction", of(part.junctionC, part.junctionLimitC)], ["Case", of(part.caseC, part.caseLimitC)], ["Board under it", of(part.boardC)],
        ["Heat", part.powerW !== undefined && watts(part.powerW)], ["Hottest at", part.atS !== undefined && formatSpan(part.atS)],
        ["Over its limit", part.overFromS !== undefined && (part.overFromS > 0 ? `after ${formatSpan(part.overFromS)}` : "from the start")],
    ]} />;
}
