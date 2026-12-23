import { CheckCircle2, Circle, CircleHelp, CircleSlash, History, Loader2, TriangleAlert, XCircle, type LucideIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

import { marginText, QUESTIONS, type CheckState, type SignoffCheck } from "./signoff-model";

export const STATE: Record<CheckState, { label: string; icon: LucideIcon; tone: string; badge: "success" | "destructive" | "warning" | "info" | "outline" }> = {
    pass: { label: "Pass", icon: CheckCircle2, tone: "text-success", badge: "success" },
    fail: { label: "Fail", icon: XCircle, tone: "fill-destructive text-destructive-foreground", badge: "destructive" },
    not_judged: { label: "Not judged", icon: CircleHelp, tone: "text-muted-foreground", badge: "outline" },
    not_run: { label: "Not run", icon: Circle, tone: "text-muted-foreground", badge: "outline" },
    stale: { label: "Out of date", icon: History, tone: "text-warning", badge: "warning" },
    running: { label: "Running", icon: Loader2, tone: "text-primary", badge: "info" },
    failed: { label: "Run failed", icon: TriangleAlert, tone: "fill-destructive text-destructive-foreground", badge: "destructive" },
    off: { label: "Does not apply", icon: CircleSlash, tone: "text-muted-foreground", badge: "outline" },
};

export function StateIcon({ state, className }: { state: CheckState; className?: string }) {
    const { icon: Icon, tone } = STATE[state];
    return <Icon className={cn("size-3.5 shrink-0", tone, state === "running" && "animate-spin", className)} aria-hidden />;
}

export function StateBadge({ state }: { state: CheckState }) {
    const { icon: Icon, label, badge } = STATE[state];
    return <Badge variant={badge} className="h-5 px-1.5"><Icon className={cn(state === "running" && "animate-spin")} aria-hidden /> {label}</Badge>;
}

/** What a check says in words: its state, the worst margin, and why when there is no verdict. */
export function checkLines(check: SignoffCheck): string[] {
    const lines = [`${QUESTIONS[check.question].title}: ${STATE[check.state].label.toLowerCase()}`];
    if (check.margin) lines.push(`Worst margin ${marginText(check.margin)}${check.margin.of ? ` (${check.margin.of})` : ""}`);
    if (check.reason) lines.push(check.reason);
    return lines;
}

/** One question's state on a canvas element: opens the question's tab for that rail. */
export function CheckChip({ check, onOpen }: { check: SignoffCheck; onOpen: () => void }) {
    const lines = checkLines(check);
    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <button type="button" aria-label={lines.join(". ")} onClick={(event) => { event.stopPropagation(); onOpen(); }}
                    className="nodrag nopan inline-flex h-5 items-center gap-0.5 rounded border bg-background px-[3px] text-[10px] font-medium leading-none hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    <StateIcon state={check.state} className="size-3" />
                    {QUESTIONS[check.question].short}
                </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="space-y-0.5">
                {lines.map((line, k) => <p key={line} className={cn(k === 0 && "font-medium", k > 0 && "tabular-nums")}>{line}</p>)}
            </TooltipContent>
        </Tooltip>
    );
}
