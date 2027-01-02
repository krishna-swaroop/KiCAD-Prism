import { useState } from "react";
import { Check, CheckCircle2, ChevronRight, CircleDashed, CircleSlash, Loader2, TriangleAlert, XCircle, type LucideIcon } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";

import type { ConfirmedWarning, FactNeed, MissingFact, QuestionId, ReadinessQuestion, ReadinessStatus, SetupIssue, SetupReadiness, SetupWarning, WarningLink } from "../types";

import { useFacts } from "./fact-context";
import { NumberInput } from "./fact-fields";
import { answers, groupsOf, inlineFields, inlineValues, isProposal, missingFor, needOf, subjectOf, withAnswers, withTypical, type FactGroup, type InlineField } from "./readiness";
import { ConfirmedWarningsSection, WarningRow } from "./WarningRow";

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

/** What each question can answer now, and the facts it lacks: grouped by what they ask, a number is typed in place. */
export function MissingPanel({ report, error, stale, onRetry, onOpen, onAccept, onIssue, onWarning, onSecondary, onConfirmed }: {
    report: SetupReadiness | null;
    error: string | null;
    /** The tree was saved since; its report is on the way. */
    stale: boolean;
    onRetry: () => void;
    onOpen: (fact: MissingFact) => void;
    /** Take a value the project itself proposes. */
    onAccept: (fact: MissingFact) => void;
    onIssue: (issue: SetupIssue) => void;
    onWarning: (warning: SetupWarning) => void;
    onSecondary?: (link: WarningLink) => void;
    onConfirmed?: (warning: ConfirmedWarning) => void;
}) {
    const { onSetup } = useFacts();
    const [question, setQuestion] = useState<QuestionId | null>(null);
    const [kept, setKept] = useState<MissingFact[]>([]);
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
    const groups = groupsOf(report, question, kept);
    const allOverloads = report.overloads ?? [];
    const allWarnings = report.warnings ?? [];
    const allConfirmed = report.confirmed_warnings ?? [];
    const warnings = question ? allWarnings.filter((item) => !item.questions?.length || item.questions.includes(question)) : allWarnings;
    const confirmed = question ? allConfirmed.filter((item) => !item.questions?.length || item.questions.includes(question)) : allConfirmed;
    const overloads = question && question !== "dc-drop" && question !== "sign-off" ? [] : allOverloads;
    const warnCount = overloads.length + warnings.length;
    const hasError = warnings.some((item) => item.severity === "error");
    const hasWarnings = warnCount > 0;
    const shownWarningMessages = new Set(warnings.map((item) => item.message));
    const warningsForQuestion = (qid: QuestionId) => {
        let count = 0;
        for (const item of allWarnings) {
            if (item.severity !== "error" && item.questions?.includes(qid)) count += 1;
        }
        return count;
    };
    /** An answered row stays where it is, so the list does not move under someone typing down it. */
    const keep = (facts: MissingFact[]) => setKept((current) => [...current, ...facts.filter((fact) => !current.some((item) => item.key === fact.key))]);
    const answer = (facts: MissingFact[], values: Record<string, number>) => {
        keep(facts);
        onSetup((setup) => withAnswers(setup, facts, values));
    };
    return (
        <div className="themed-scrollbar min-h-0 flex-1 overflow-y-auto">
            <ul className="border-b p-2" aria-label="Questions">
                {report.questions.map((item) => (
                    <QuestionRow
                        key={item.question}
                        item={item}
                        count={missingFor(report, item.question).length}
                        warningCount={warningsForQuestion(item.question)}
                        active={item.question === question}
                        onPick={() => setQuestion((current) => (current === item.question ? null : item.question))}
                    />
                ))}
            </ul>
            {hasWarnings && (
                <section className="space-y-2 border-b px-4 py-2.5 text-xs" aria-label="Warnings">
                    <div className="flex items-center gap-1.5">
                        <h3 className="font-semibold">Warnings</h3>
                        <Badge variant={hasError ? "destructive" : "warning"} className="h-4 px-1.5 text-[10px] tabular-nums">{warnCount}</Badge>
                    </div>
                    <ul className="space-y-2" aria-label="Setup warnings">
                        {overloads.map((item) => (
                            <li key={item.node} className="flex items-start gap-2">
                                <TriangleAlert className="mt-0.5 size-3.5 shrink-0 text-warning" aria-hidden />{item.message}
                            </li>
                        ))}
                        {warnings.map((item) => (
                            <WarningRow key={item.key} warning={item} onOpen={onWarning} onSecondary={onSecondary} />
                        ))}
                    </ul>
                </section>
            )}
            <ConfirmedWarningsSection items={confirmed} onOpen={onConfirmed} />
            {picked && <Reasons item={picked} hiddenMessages={shownWarningMessages} onIssue={onIssue} />}
            {groups.length === 0 ? (
                !hasWarnings && confirmed.length === 0 && (
                    <div className="flex flex-col items-center gap-2 p-6 text-sm text-muted-foreground">
                        <CircleDashed className="size-5" aria-hidden /> Nothing missing
                    </div>
                )
            ) : (
                <ul className="divide-y" aria-label="Missing facts">
                    {groups.map((group, index) => (
                        <Group key={`${question}|${group.id}`} group={group} report={report} question={question} defaultOpen={index === 0 || groups.length < 4} stale={stale}
                            onOpen={onOpen} onAccept={onAccept} onAnswer={answer}
                            onTypical={(facts) => { keep(facts); onSetup((setup) => withTypical(setup, facts)); }} />
                    ))}
                </ul>
            )}
        </div>
    );
}

function QuestionRow({ item, count, warningCount, active, onPick }: {
    item: ReadinessQuestion;
    count: number;
    warningCount: number;
    active: boolean;
    onPick: () => void;
}) {
    const blockedByError = item.status === "blocked" && item.problems.length > 0;
    const warnedReady = item.status === "ready" && warningCount > 0;
    const status = warnedReady
        ? { label: warningCount === 1 ? "Warning" : `${warningCount} warnings`, icon: TriangleAlert, tone: "text-warning" }
        : blockedByError
            ? { ...STATUS.blocked, label: "Blocked" }
            : STATUS[item.status];
    return (
        <li>
            <button type="button" aria-pressed={active} onClick={onPick}
                className={cn("flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-muted", active && "bg-muted")}>
                <status.icon className={cn("size-3.5 shrink-0", status.tone)} aria-hidden />
                <span className="flex-1 font-medium">{item.title}</span>
                <span className={cn(warnedReady ? "text-warning" : blockedByError ? "text-destructive" : "text-muted-foreground")}>{status.label}</span>
                <span className="w-6 text-right tabular-nums text-muted-foreground">{count || ""}</span>
            </button>
        </li>
    );
}

/** Why a question does not apply to some rails, and what is wrong with the tree itself. */
function Reasons({ item, hiddenMessages, onIssue }: { item: ReadinessQuestion; hiddenMessages: Set<string>; onIssue: (issue: SetupIssue) => void }) {
    const reasons = item.subjects.filter((subject) => subject.reason);
    const problems = item.problems.filter((issue) => !hiddenMessages.has(issue.message));
    if (!reasons.length && !problems.length) return null;
    return (
        <ul className="space-y-1.5 border-b px-4 py-2 text-xs">
            {problems.map((issue) => (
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

/** Every fact that asks the same thing: a row per part, with the value typed right there when a few numbers answer it. */
function Group({ group, report, question, defaultOpen, stale, onOpen, onAccept, onAnswer, onTypical }: {
    group: FactGroup;
    report: SetupReadiness;
    question: QuestionId | null;
    defaultOpen: boolean;
    stale: boolean;
    onOpen: (fact: MissingFact) => void;
    onAccept: (fact: MissingFact) => void;
    onAnswer: (facts: MissingFact[], values: Record<string, number>) => void;
    onTypical: (facts: MissingFact[]) => void;
}) {
    const { setup, canEdit, missing } = useFacts();
    const [open, setOpen] = useState(defaultOpen);
    const need = NEEDS[group.need];
    const fields = canEdit ? inlineFields(group.facts[0]) : null;
    const left = group.facts.filter((fact) => missing.has(fact.key));
    return (
        <Collapsible open={open} onOpenChange={setOpen} asChild>
            <li>
                <CollapsibleTrigger className="group flex w-full items-center gap-2 px-3 py-2 text-left text-xs hover:bg-muted/50" title={group.why}>
                    <ChevronRight className="size-3.5 shrink-0 text-muted-foreground transition-transform group-data-[state=open]:rotate-90" aria-hidden />
                    <span className="min-w-0 truncate font-medium">{group.title}</span>
                    <Badge variant={need.variant} className="h-5 shrink-0 px-1.5 text-[10px]">{need.label}</Badge>
                    <span className="ml-auto tabular-nums text-muted-foreground">{left.length || <Check className="size-3.5 text-success" aria-label="Answered" />}</span>
                </CollapsibleTrigger>
                <CollapsibleContent className="pb-2">
                    <p className="px-3 pb-1.5 pl-[34px] text-xs text-muted-foreground">{group.why}</p>
                    {fields && fields.length > 1 && (
                        <div className="flex items-end gap-1.5 px-3 pb-0.5 pl-[34px] text-[11px] text-muted-foreground" aria-hidden>
                            <span className="min-w-0 flex-1" />
                            {fields.map((field) => <span key={field.name} className={cn("pl-2", WIDTH[fields.length])}>{field.label}</span>)}
                        </div>
                    )}
                    <ul>
                        {canEdit && left.some((fact) => fact.typical) && (
                            <li className="px-3 pb-1 pl-[34px]">
                                <Button variant="outline" size="xs" title="From the size and value of each part; listed as assumed until someone confirms them" onClick={() => onTypical(left)}>
                                    Use typical values
                                </Button>
                            </li>
                        )}
                        {fields && left.length > 2 && (
                            <li className="flex items-center gap-1.5 px-3 py-0.5 pl-[34px] text-xs">
                                <span className="min-w-0 flex-1 text-muted-foreground">Same for all {left.length}</span>
                                <Answer key={left.length} fields={fields} label={`${group.title}, all`} values={{}} onAnswer={(values) => onAnswer(left, values)} />
                            </li>
                        )}
                        {group.facts.map((fact) => {
                            const subject = subjectOf(fact, setup, report);
                            // Tab goes from value to value.
                            const name = (
                                <button type="button" tabIndex={fields ? -1 : undefined} className="flex min-w-0 flex-1 items-baseline gap-1.5 text-left hover:underline" title={fact.message} onClick={() => onOpen(fact)}>
                                    <span className="truncate font-mono">{subject.name}</span>
                                    {subject.detail && <span className="min-w-0 shrink truncate text-muted-foreground">{subject.detail}</span>}
                                </button>
                            );
                            return (
                                <li key={fact.key} className="flex min-h-7 items-center gap-1.5 px-3 py-0.5 pl-[34px] text-xs">
                                    {name}
                                    {fields && <Answer fields={fields} label={`${group.title} of ${subject.name}`} values={inlineValues(fact, setup)} onAnswer={(values) => onAnswer([fact], values)} />}
                                    {!fields && canEdit && isProposal(fact) && <Button variant="outline" size="xs" disabled={stale} onClick={() => onAccept(fact)}>Accept</Button>}
                                    {!fields && !(canEdit && isProposal(fact)) && needOf(fact, question) && (
                                        <Button variant="ghost" size="xs" onClick={() => onOpen(fact)}>{canEdit ? "Set" : "Show"}</Button>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                </CollapsibleContent>
            </li>
        </Collapsible>
    );
}

const WIDTH: Record<number, string> = { 1: "w-28 shrink-0", 2: "w-[5.5rem] shrink-0", 3: "w-[4.5rem] shrink-0" };

/** The numbers of one fact; saved once all are there. */
function Answer({ fields, label, values, onAnswer }: { fields: InlineField[]; label: string; values: Record<string, number>; onAnswer: (values: Record<string, number>) => void }) {
    const [draft, setDraft] = useState<Record<string, number>>({});
    const shown = { ...values, ...draft };
    const set = (name: string, value: number | undefined) => {
        if (value === undefined) return;
        const next = { ...shown, [name]: value };
        setDraft((current) => ({ ...current, [name]: value }));
        if (answers(fields, next)) onAnswer(Object.fromEntries(fields.flatMap((field) => (next[field.name] === undefined ? [] : [[field.name, next[field.name]]]))));
    };
    return fields.map((field) => (
        <div key={field.name} className={WIDTH[fields.length]}>
            <NumberInput label={fields.length > 1 ? `${label}: ${field.label}` : label} value={shown[field.name]} scale={field.scale} unit={field.unit} optional={false}
                min={field.unit === "°C" ? undefined : 0} disabled={false} placeholder={field.name === "rise_time_s" && shown.amplitude_a === 0 ? "Steady" : undefined}
                onCommit={(value) => set(field.name, value)} />
        </div>
    ));
}
