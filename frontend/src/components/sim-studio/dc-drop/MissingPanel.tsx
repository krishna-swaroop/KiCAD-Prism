import { useState } from "react";
import { CheckCircle2, CircleDashed, CircleSlash, Loader2, TriangleAlert, XCircle, type LucideIcon } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import type { FactNeed, MissingFact, QuestionId, ReadinessQuestion, ReadinessStatus, SetupIssue, SetupReadiness } from "../types";

import { isProposal, missingFor, needOf } from "./readiness";

const STATUS: Record<ReadinessStatus, { label: string; icon: LucideIcon; tone: string }> = {
    ready: { label: "Ready", icon: CheckCircle2, tone: "text-success" },
    partial: { label: "Partly", icon: TriangleAlert, tone: "text-warning" },
    blocked: { label: "Needs facts", icon: XCircle, tone: "text-destructive" },
    off: { label: "Does not apply", icon: CircleSlash, tone: "text-muted-foreground" },
};
const NEEDS: Record<FactNeed, { label: string; variant: "destructive" | "warning" | "outline" }> = {
    answer: { label: "Needed to run", variant: "destructive" },
    verdict: { label: "Needed to judge", variant: "warning" },
    accuracy: { label: "More exact", variant: "outline" },
};

/** What each question can answer now, and the facts it lacks: a row opens the field that holds one. */
export function MissingPanel({ report, error, canEdit, stale, onRetry, onOpen, onAccept, onIssue }: {
    report: SetupReadiness | null;
    error: string | null;
    canEdit: boolean;
    /** The tree was saved since; its report is on the way. */
    stale: boolean;
    onRetry: () => void;
    onOpen: (fact: MissingFact) => void;
    /** Take a value the project itself proposes. */
    onAccept: (fact: MissingFact) => void;
    onIssue: (issue: SetupIssue) => void;
}) {
    const [question, setQuestion] = useState<QuestionId | null>(null);
    if (error) {
        return (
            <div className="p-4">
                <Alert variant="destructive">
                    <XCircle aria-hidden />
                    <AlertTitle>Could not check the power tree</AlertTitle>
                    <AlertDescription><Button variant="outline" size="xs" onClick={onRetry}>Try again</Button></AlertDescription>
                </Alert>
            </div>
        );
    }
    if (!report) {
        return <div className="flex flex-1 items-center justify-center"><Loader2 className="size-5 animate-spin text-muted-foreground" aria-label="Loading" /></div>;
    }
    const picked = report.questions.find((item) => item.question === question) ?? null;
    const facts = missingFor(report, question);
    return (
        <div className="themed-scrollbar min-h-0 flex-1 overflow-y-auto">
            <ul className="border-b p-2" aria-label="Questions">
                {report.questions.map((item) => (
                    <QuestionRow key={item.question} item={item} count={missingFor(report, item.question).length} active={item.question === question}
                        onPick={() => setQuestion((current) => (current === item.question ? null : item.question))} />
                ))}
            </ul>
            {!!report.overloads?.length && (
                <ul className="space-y-1.5 border-b px-4 py-2 text-xs" aria-label="Overloaded supplies">
                    {report.overloads.map((item) => (
                        <li key={item.node} className="flex items-start gap-2">
                            <TriangleAlert className="mt-0.5 size-3.5 shrink-0 text-warning" aria-hidden />{item.message}
                        </li>
                    ))}
                </ul>
            )}
            {picked && <Reasons item={picked} onIssue={onIssue} />}
            {facts.length === 0 ? (
                <div className="flex flex-col items-center gap-2 p-6 text-sm text-muted-foreground">
                    <CircleDashed className="size-5" aria-hidden /> Nothing missing
                </div>
            ) : (
                <ul className="divide-y" aria-label="Missing facts">
                    {facts.map((fact) => <FactRow key={fact.key} fact={fact} question={question} canEdit={canEdit} stale={stale} onOpen={onOpen} onAccept={onAccept} />)}
                </ul>
            )}
        </div>
    );
}

function QuestionRow({ item, count, active, onPick }: { item: ReadinessQuestion; count: number; active: boolean; onPick: () => void }) {
    const status = STATUS[item.status];
    return (
        <li>
            <button type="button" aria-pressed={active} onClick={onPick}
                className={cn("flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-muted", active && "bg-muted")}>
                <status.icon className={cn("size-3.5 shrink-0", status.tone)} aria-hidden />
                <span className="flex-1 font-medium">{item.title}</span>
                <span className="text-muted-foreground">{status.label}</span>
                <span className="w-6 text-right tabular-nums text-muted-foreground">{count || ""}</span>
            </button>
        </li>
    );
}

/** Why a question does not apply to some rails, and what is wrong with the tree itself. */
function Reasons({ item, onIssue }: { item: ReadinessQuestion; onIssue: (issue: SetupIssue) => void }) {
    const reasons = item.subjects.filter((subject) => subject.reason);
    if (!reasons.length && !item.problems.length) return null;
    return (
        <ul className="space-y-1.5 border-b px-4 py-2 text-xs">
            {item.problems.map((issue) => (
                <li key={`${issue.code}:${issue.path}`}>
                    <button type="button" className="text-left text-destructive hover:underline" onClick={() => onIssue(issue)}>{issue.message}</button>
                </li>
            ))}
            {reasons.map((subject) => (
                <li key={`${subject.kind}:${subject.id}`} className="text-muted-foreground"><span className="font-mono text-foreground">{subject.id}</span> {subject.reason}</li>
            ))}
        </ul>
    );
}

function FactRow({ fact, question, canEdit, stale, onOpen, onAccept }: {
    fact: MissingFact;
    question: QuestionId | null;
    canEdit: boolean;
    stale: boolean;
    onOpen: (fact: MissingFact) => void;
    onAccept: (fact: MissingFact) => void;
}) {
    const need = NEEDS[needOf(fact, question) ?? "accuracy"];
    return (
        <li className="flex items-start gap-2 px-4 py-2 hover:bg-muted/50">
            <button type="button" className="min-w-0 flex-1 space-y-0.5 text-left text-xs" onClick={() => onOpen(fact)}>
                <span className="flex items-center gap-2">
                    <span className="min-w-0 truncate font-medium">{fact.title}</span>
                    <Badge variant={need.variant} className="h-5 px-1.5 text-[10px]">{need.label}</Badge>
                </span>
                <span className="line-clamp-2 block" title={fact.message}>{fact.message}</span>
                <span className="block text-muted-foreground">{fact.why}</span>
            </button>
            {canEdit && isProposal(fact) && <Button variant="outline" size="xs" disabled={stale} onClick={() => onAccept(fact)}>Accept</Button>}
        </li>
    );
}
