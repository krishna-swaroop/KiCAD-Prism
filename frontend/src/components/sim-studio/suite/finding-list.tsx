import { formatHz } from "../pi/pi-result";
import type { MissingFact } from "../types";

import { Disclosure } from "./disclosure";
import { formatUnit, type ShownFinding } from "./quantities";
import { MissingLinks, SeverityIcon } from "./verdict";
import type { ResultWarning, Severity } from "./summaries";

const RANK: Record<Severity, number> = { fail: 0, warn: 1, info: 2 };

export function rankFindings<F extends { severity: Severity }>(findings: F[]): F[] {
    return [...findings].sort((a, b) => RANK[a.severity] - RANK[b.severity]);
}

/** A fix's predicted value, unless its own sentence already says it. */
export function fixValue(fix: ShownFinding["fixes"][number], unit: string | undefined): string {
    if (fix.effect) return fix.effect;
    if (fix.value === undefined || fix.text.includes(Math.abs(fix.value).toFixed(1))) return "";
    return `to ${formatUnit(fix.value, unit)}`;
}

/** What the run assumed or left out: every number of the tab rests on it. */
export function RunNotes({ warnings }: { warnings: ResultWarning[] | undefined }) {
    if (!warnings?.length) return null;
    return (
        <Disclosure title="Assumed or left out" count={warnings.length}>
            <ul className="space-y-2 text-muted-foreground">
                {warnings.map((item) => (
                    <li key={`${item.code}:${item.message}`} className="break-words leading-snug">{item.message.charAt(0).toUpperCase() + item.message.slice(1)}</li>
                ))}
            </ul>
        </Disclosure>
    );
}

const link = "rounded tabular-nums text-primary underline-offset-2 hover:underline";

/** What a check found, worst first: the cause, the value against its limit, and what would help. */
export function FindingList({ findings, onShow, onFrequency, factsOf, onFact, factNames }: {
    findings: ShownFinding[];
    /** Point at it on the board; offered for findings that name a place or an object. */
    onShow?: (finding: ShownFinding) => void;
    onFrequency?: (hz: number) => void;
    /** Missing facts a finding comes from. */
    factsOf?: (finding: ShownFinding) => MissingFact[];
    onFact?: (fact: MissingFact) => void;
    /** The assumed facts, given by key, in words. */
    factNames?: (keys: string[]) => string;
}) {
    if (!findings.length) return <p className="py-1 text-xs text-muted-foreground">No findings</p>;
    return (
        <ol className="divide-y divide-border/60 text-xs">
            {rankFindings(findings).map((item) => (
                <li key={`${item.kind}:${item.load ?? ""}:${item.at_hz ?? item.at_s ?? ""}:${item.objects.join(",")}:${item.text}`} className="flex gap-2 py-2">
                    <SeverityIcon severity={item.severity} />
                    <div className="min-w-0 flex-1 space-y-1">
                        {onShow && (item.at || item.objects.length > 0)
                            ? <button type="button" title="Show on the board" onClick={() => onShow(item)} className="block w-full break-words text-left leading-snug underline-offset-2 hover:underline">{item.text}</button>
                            : <p className="break-words leading-snug">{item.text}</p>}
                        {item.value !== undefined && item.limit !== undefined && !item.text.includes(formatUnit(item.value, item.unit)) && (
                            <p className="tabular-nums text-muted-foreground">{formatUnit(item.value, item.unit)}, limit {formatUnit(item.limit, item.unit)}</p>
                        )}
                        {onFrequency && item.at_hz !== undefined && (
                            <button type="button" className={link} onClick={() => onFrequency(item.at_hz!)}>{formatHz(item.at_hz)}</button>
                        )}
                        {item.fixes.length > 0 && (
                            <ul className="space-y-1 border-l pl-2 text-muted-foreground" aria-label="Possible fixes">
                                {item.fixes.map((fix) => {
                                    const effect = [fixValue(fix, item.unit), fix.estimate && "est."].filter(Boolean).join(" ");
                                    return <li key={`${fix.kind}:${fix.text}`} className="break-words leading-snug">{fix.text}{effect && <span className="whitespace-nowrap tabular-nums"> ({effect})</span>}</li>;
                                })}
                            </ul>
                        )}
                        {!!item.assumptions?.length && (
                            <p className="text-muted-foreground">Assumed: {factNames ? factNames(item.assumptions) : item.assumptions.join(", ")}</p>
                        )}
                        {factsOf && onFact && <MissingLinks facts={factsOf(item)} onFact={onFact} />}
                    </div>
                </li>
            ))}
        </ol>
    );
}
