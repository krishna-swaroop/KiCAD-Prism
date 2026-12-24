import { Crosshair, Wrench } from "lucide-react";

import { formatHz } from "../pi/pi-result";
import type { MissingFact } from "../types";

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
        <section className="space-y-1.5 text-xs">
            <h3 className="font-semibold">Assumed or left out</h3>
            <ul className="space-y-1 text-muted-foreground">
                {warnings.map((item) => (
                    <li key={`${item.code}:${item.message}`} className="break-words leading-snug">{item.message.charAt(0).toUpperCase() + item.message.slice(1)}</li>
                ))}
            </ul>
        </section>
    );
}

const link = "inline-flex items-center gap-1 rounded text-primary underline-offset-2 hover:underline";

/** What a check found, worst first: the cause, the value against its limit, and what would help. */
export function FindingList({ findings, onShow, onFrequency, factsOf, onFact }: {
    findings: ShownFinding[];
    /** Point at it on the board; offered for findings that name a place or an object. */
    onShow?: (finding: ShownFinding) => void;
    onFrequency?: (hz: number) => void;
    /** Missing facts a finding comes from. */
    factsOf?: (finding: ShownFinding) => MissingFact[];
    onFact?: (fact: MissingFact) => void;
}) {
    if (!findings.length) return <p className="px-1 py-2 text-xs text-muted-foreground">No findings</p>;
    return (
        <ol className="space-y-1 text-xs">
            {rankFindings(findings).map((item) => (
                <li key={`${item.kind}:${item.load ?? ""}:${item.at_hz ?? item.at_s ?? ""}:${item.objects.join(",")}:${item.text}`}
                    className="flex gap-2 rounded-md border px-2.5 py-2">
                    <SeverityIcon severity={item.severity} />
                    <div className="min-w-0 flex-1 space-y-1">
                        <p className="break-words leading-snug">{item.text}</p>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 tabular-nums text-muted-foreground">
                            {item.value !== undefined && item.limit !== undefined && !item.text.includes(formatUnit(item.value, item.unit)) && (
                                <span>{formatUnit(item.value, item.unit)}, limit {formatUnit(item.limit, item.unit)}</span>
                            )}
                            {onFrequency && item.at_hz !== undefined && (
                                <button type="button" className={link} onClick={() => onFrequency(item.at_hz!)}>{formatHz(item.at_hz)}</button>
                            )}
                            {onShow && (item.at || item.objects.length > 0) && (
                                <button type="button" className={link} onClick={() => onShow(item)}><Crosshair className="size-3" aria-hidden /> On the board</button>
                            )}
                        </div>
                        {item.fixes.length > 0 && (
                            <ul className="space-y-0.5" aria-label="Possible fixes">
                                {item.fixes.map((fix) => (
                                    <li key={`${fix.kind}:${fix.text}`} className="flex gap-1.5">
                                        <Wrench className="mt-0.5 size-3 shrink-0 text-muted-foreground" aria-hidden />
                                        <span className="min-w-0 flex-1 break-words">{fix.text}</span>
                                        <span className="shrink-0 text-right tabular-nums text-muted-foreground">
                                            {[fixValue(fix, item.unit), fix.estimate && "est."].filter(Boolean).join(" ")}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                        {!!item.assumptions?.length && (
                            <p className="text-warning">Assumed: <span className="break-all font-mono">{item.assumptions.join(", ")}</span></p>
                        )}
                        {factsOf && onFact && <MissingLinks facts={factsOf(item)} onFact={onFact} />}
                    </div>
                </li>
            ))}
        </ol>
    );
}
