import { useState } from "react";
import { FileText, GitCompareArrows, Loader2, Play, XCircle } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { PermissionHint } from "@/components/ui/permission-hint";
import { cn } from "@/lib/utils";

import { SeverityIcon } from "../suite/verdict";
import type { QuestionId } from "../types";

import { STATE, StateBadge, StateIcon } from "./check-state";
import { CompareDialog } from "./CompareDialog";
import { ReportDialog } from "./ReportDialog";
import { groupAssumptions, QUESTIONS, questionOn, railName, type CheckState, type RunAllResult, type SignoffAssumption, type SignoffCheck, type SignoffFinding, type SignoffReport } from "./signoff-model";

export interface SignoffPanelProps {
    projectId: string;
    signoff: { report: SignoffReport | null; error: string | null; retry: () => void };
    canRun: boolean;
    starting: boolean;
    /** What the last Run all left out. */
    skipped: RunAllResult["skipped"];
    onRunAll: () => void;
    onCheck: (check: SignoffCheck, rail?: string | null) => void;
    onFinding: (finding: SignoffFinding) => void;
    /** Show an assumed value's field on the power tree. */
    onAssumption: (assumption: SignoffAssumption) => void;
}

/** The setup's verdict: how many checks are in each state, everything that was found, and what it all rests on. */
export function SignoffPanel(props: SignoffPanelProps) {
    const { projectId, signoff: { report, error, retry }, canRun, starting, skipped, onRunAll, onCheck, onFinding, onAssumption } = props;
    const [open, setOpen] = useState<"compare" | "report" | null>(null);
    const [question, setQuestion] = useState<QuestionId | null>(null);
    const [notes, setNotes] = useState(false);
    if (error && !report) {
        return (
            <div className="p-4">
                <Alert variant="destructive">
                    <XCircle aria-hidden />
                    <AlertTitle>Could not read the sign-off report</AlertTitle>
                    <AlertDescription><Button variant="outline" size="xs" onClick={retry}>Try again</Button></AlertDescription>
                </Alert>
            </div>
        );
    }
    if (!report) {
        return <div className="flex flex-1 items-center justify-center"><Loader2 className="size-5 animate-spin text-muted-foreground" aria-label="Loading" /></div>;
    }
    const asked = report.findings.filter((item) => !question || item.question === question);
    const problems = asked.filter((item) => item.severity !== "info");
    const findings = notes ? asked : problems;
    const hidden = asked.length - problems.length;
    const board = report.rows.find((row) => row.kind === "board")?.checks.filter((check) => check.state !== "off") ?? [];
    return (
        <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex shrink-0 flex-wrap items-center gap-1.5 border-b px-3 py-2">
                <StateBadge state={report.state} />
                <span className="flex-1" />
                <Button variant="outline" size="xs" onClick={() => setOpen("compare")}><GitCompareArrows aria-hidden /> Compare</Button>
                <Button variant="outline" size="xs" onClick={() => setOpen("report")}><FileText aria-hidden /> Report</Button>
                <PermissionHint blocked={!canRun} action="start simulations" allowedRoles={["designer", "admin"]}>
                    <Button size="xs" disabled={!canRun || starting} onClick={onRunAll}>
                        {starting ? <Loader2 className="animate-spin" aria-hidden /> : <Play aria-hidden />} Run all
                    </Button>
                </PermissionHint>
            </div>
            <div className="themed-scrollbar min-h-0 flex-1 overflow-y-auto">
                <Counts counts={report.counts} />
                {board.length > 0 && (
                    <Section title="Board">
                        <ul>
                            {board.map((check) => (
                                <li key={check.question}>
                                    <button type="button" onClick={() => onCheck(check)} className="flex w-full items-start gap-2 px-3 py-1.5 text-left text-xs hover:bg-muted/50">
                                        <StateIcon state={check.state} className="mt-0.5" />
                                        <span className="shrink-0 font-medium">{QUESTIONS[check.question].title}</span>
                                        <span className="min-w-0 flex-1 text-muted-foreground">{check.reason ?? STATE[check.state].label}</span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </Section>
                )}
                {skipped.length > 0 && (
                    <Section title="Skipped" count={skipped.length}>
                        <ul className="divide-y">
                            {skipped.map((item) => (
                                <li key={item.analysis_id} className="px-3 py-1.5 text-xs">
                                    <span className="font-medium">{questionOn(report, item.question, item.rails)}</span>
                                    <span className="block text-muted-foreground">{item.reason}</span>
                                </li>
                            ))}
                        </ul>
                    </Section>
                )}
                <Section title="Findings" count={report.findings.filter((item) => item.severity !== "info").length}>
                    <QuestionFilter findings={report.findings} value={question} onChange={setQuestion} />
                    {findings.length === 0 ? <p className="px-3 py-3 text-xs text-muted-foreground">No findings</p> : (
                        <ul className="divide-y">
                            {findings.map((item) => (
                                <li key={item.id}>
                                    <button type="button" onClick={() => onFinding(item)} className="flex w-full items-start gap-2 px-3 py-2 text-left text-xs hover:bg-muted/50">
                                        <SeverityIcon severity={item.severity} />
                                        <span className="min-w-0 flex-1 space-y-0.5">
                                            <span className="line-clamp-3 break-words" title={item.text}>{item.text}</span>
                                            <span className="flex flex-wrap items-center gap-x-2 text-muted-foreground">
                                                <span>{QUESTIONS[item.question].title}</span>
                                                {item.rail && <span className="font-mono">{railName(report, item.rail)}</span>}
                                                {item.stale && <span className="inline-flex items-center gap-1 text-warning"><StateIcon state="stale" className="size-3" /> Out of date</span>}
                                            </span>
                                        </span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                    {hidden > 0 && (
                        <button type="button" aria-expanded={notes} onClick={() => setNotes(!notes)}
                            className="w-full border-t px-3 py-1.5 text-left text-xs text-muted-foreground hover:bg-muted/50 hover:text-foreground">
                            {notes ? "Hide notes" : `Show ${hidden} note${hidden > 1 ? "s" : ""}`}
                        </button>
                    )}
                </Section>
                <Section title="Assumed values" count={report.assumptions.length}>
                    {report.assumptions.length === 0 ? <p className="px-3 py-3 text-xs text-muted-foreground">None</p> : (
                        <ul className="divide-y">
                            {groupAssumptions(report.assumptions).map(({ id, label, value, items: [item] }) => (
                                <li key={id}>
                                    <button type="button" onClick={() => onAssumption(item)} title={item.note ?? undefined}
                                        className="flex w-full flex-col gap-0.5 px-3 py-1.5 text-left text-xs hover:bg-muted/50">
                                        <span className="font-medium">{label}</span>
                                        <span className="break-words tabular-nums">{value}</span>
                                        <span className="text-muted-foreground">{item.questions.map((id) => QUESTIONS[id].title).join(", ")}</span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </Section>
            </div>
            {open === "compare" && <CompareDialog projectId={projectId} report={report} onClose={() => setOpen(null)} />}
            {open === "report" && <ReportDialog report={report} onClose={() => setOpen(null)} />}
        </div>
    );
}

const ORDER: CheckState[] = ["fail", "failed", "stale", "not_judged", "not_run", "running", "pass"];

function Counts({ counts }: { counts: SignoffReport["counts"] }) {
    return (
        <ul className="flex flex-wrap gap-x-4 gap-y-1 px-3 py-2 text-xs" aria-label="Checks">
            {ORDER.filter((state) => counts[state]).map((state) => (
                <li key={state} className="flex items-center gap-1.5">
                    <StateIcon state={state} /><span className="font-medium tabular-nums">{counts[state]}</span>
                    <span className="text-muted-foreground">{STATE[state].label.toLowerCase()}</span>
                </li>
            ))}
        </ul>
    );
}

function Section({ title, count, children }: { title: string; count?: number; children: React.ReactNode }) {
    return (
        <section className="border-t">
            <h3 className="flex items-center gap-2 bg-muted/30 px-3 py-1.5 text-xs font-semibold">
                {title}{!!count && <span className="font-normal tabular-nums text-muted-foreground">{count}</span>}
            </h3>
            {children}
        </section>
    );
}

function QuestionFilter({ findings, value, onChange }: { findings: SignoffFinding[]; value: QuestionId | null; onChange: (value: QuestionId | null) => void }) {
    const present = (Object.keys(QUESTIONS) as QuestionId[]).filter((id) => findings.some((item) => item.question === id));
    if (present.length < 2) return null;
    return (
        <div className="flex flex-wrap gap-1 border-b px-3 py-1.5" role="group" aria-label="Show findings of">
            {present.map((id) => (
                <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(value === id ? null : id)}
                    className={cn("h-6 rounded border px-1.5 text-xs hover:bg-muted", value === id && "border-primary bg-primary/10 text-primary")}>
                    {QUESTIONS[id].title}
                </button>
            ))}
        </div>
    );
}
