import { AlertTriangle, ArrowUpRight, CheckCircle2, CircleHelp, Info, XCircle } from "lucide-react";

import { Badge } from "@/components/ui/badge";

import type { MissingFact } from "../types";

import type { Severity, Verdict } from "./summaries";

/** Pass, fail or not judged: an icon and a word, never colour alone. */
export function VerdictBadge({ verdict }: { verdict: Verdict }) {
    if (verdict === "pass") return <Badge variant="success" className="h-5 px-1.5"><CheckCircle2 aria-hidden /> Pass</Badge>;
    if (verdict === "fail") return <Badge variant="destructive" className="h-5 px-1.5"><XCircle aria-hidden /> Fail</Badge>;
    return <Badge variant="outline" className="h-5 px-1.5 text-muted-foreground"><CircleHelp aria-hidden /> Not judged</Badge>;
}

export function SeverityIcon({ severity }: { severity: Severity }) {
    if (severity === "fail") return <XCircle className="mt-0.5 size-3.5 shrink-0 text-destructive" aria-label="Fails" />;
    if (severity === "warn") return <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-warning" aria-label="Warning" />;
    return <Info className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-label="Note" />;
}

/** A fact's title, with the part or element it belongs to where others share the title. */
export function factLabel(fact: MissingFact, facts: MissingFact[]): string {
    if (facts.filter((item) => item.title === fact.title).length < 2) return fact.title;
    return `${fact.title}, ${(fact.refs[0] ?? fact.node).split(":").pop()}`;
}

/** The facts something lacks, each a link to the field on the power tree that holds it. */
export function MissingLinks({ facts, onFact }: { facts: MissingFact[]; onFact: (fact: MissingFact) => void }) {
    if (!facts.length) return null;
    return (
        <ul className="flex flex-col items-start gap-0.5" aria-label="Missing on the power tree">
            {facts.map((fact) => (
                <li key={fact.key}>
                    <button type="button" onClick={() => onFact(fact)} title={fact.why}
                        className="inline-flex items-center gap-1 rounded text-left text-primary underline-offset-2 hover:underline">
                        {factLabel(fact, facts)}<ArrowUpRight className="size-3 shrink-0" aria-hidden />
                    </button>
                </li>
            ))}
        </ul>
    );
}
