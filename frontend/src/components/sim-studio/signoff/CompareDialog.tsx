import { useState } from "react";
import { ArrowDown, ArrowUp, Loader2 } from "lucide-react";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useServerState } from "@/lib/server-state";
import { cn } from "@/lib/utils";

import { SeverityIcon } from "../suite/verdict";

import { STATE, StateBadge, StateIcon } from "./check-state";
import { compareSignoff, listRevisions } from "./signoff-api";
import {
    marginText, QUESTIONS, shortCommit, type SignoffCheck, type SignoffComparison, type SignoffFinding, type SignoffReport, type SignoffRevision,
} from "./signoff-model";

const idOf = (item: SignoffRevision) => `${item.setup_id}@${item.commit ?? ""}`;
const date = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

/** This setup's results against those of another revision: margin changes, and findings that are new or gone. */
export function CompareDialog({ projectId, report, onClose }: { projectId: string; report: SignoffReport; onClose: () => void }) {
    const revisions = useServerState(["sim-signoff-revisions", projectId, report.setup_id], (signal) => listRevisions(projectId, report.setup_id, signal));
    const options = (revisions.data ?? []).filter((item) => item.setup_id !== report.setup_id || item.commit !== report.commit);
    const [chosen, setChosen] = useState<string | null>(null);
    const base = options.find((item) => idOf(item) === chosen) ?? options[0] ?? null;
    const compared = useServerState(
        base ? ["sim-signoff-compare", projectId, report.setup_id, report.etag, idOf(base)] : null,
        (signal) => compareSignoff(projectId, report.setup_id, base!, signal),
    );
    const error = revisions.error ?? compared.error;
    return (
        <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
            <DialogContent className="flex max-h-[85vh] flex-col sm:max-w-4xl">
                <DialogHeader>
                    <DialogTitle>Compare with a revision</DialogTitle>
                    <DialogDescription className="sr-only">Margins and findings of {report.name} against another revision of the board.</DialogDescription>
                </DialogHeader>
                {options.length > 0 && (
                    <Select value={base ? idOf(base) : undefined} onValueChange={setChosen}>
                        <SelectTrigger className="w-full max-w-md" aria-label="Revision"><SelectValue /></SelectTrigger>
                        <SelectContent>
                            {options.map((item) => (
                                <SelectItem key={idOf(item)} value={idOf(item)}>
                                    <span className="font-mono">{shortCommit(item.commit)}</span> {item.name}, {date(item.ran_at)}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                )}
                {error ? <p className="py-8 text-center text-sm text-destructive">{error.message}</p>
                    : revisions.data && !options.length ? <p className="py-8 text-center text-sm text-muted-foreground">No other revision has results</p>
                        : compared.data ? <Comparison data={compared.data} />
                            : <Loader2 className="mx-auto my-8 size-5 animate-spin text-muted-foreground" aria-label="Loading" />}
            </DialogContent>
        </Dialog>
    );
}

const isPart = (row: SignoffComparison["rows"][number]) => row.kind === "load" || row.kind === "converter";

function Comparison({ data }: { data: SignoffComparison }) {
    const rows = data.rows.filter((row) => [row.base, row.head].some((check) => check && check.state !== "off"));
    return (
        <div className="themed-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto text-xs">
            <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono">{shortCommit(data.base.commit)}</span><StateBadge state={data.base.state} />
                <span aria-hidden>→</span>
                <span className="font-mono">{shortCommit(data.head.commit)}</span><StateBadge state={data.head.state} />
            </div>
            <table className="w-full border-collapse tabular-nums">
                <thead>
                    <tr className="border-b text-left text-muted-foreground">
                        {["Rail or part", "Check", "Before", "Now", "Change"].map((title) => <th key={title} className="px-2 py-1.5 font-medium">{title}</th>)}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row, k) => (
                        <tr key={`${row.match}:${row.question}`} className="border-b border-border/50">
                            <td className={cn("px-2 py-1", isPart(row) ? "pl-5" : "font-medium")}>
                                {rows[k - 1]?.match === row.match ? <span className="sr-only">{row.label}</span> : (
                                    <>{row.label}{isPart(row) && <span className="font-normal text-muted-foreground"> on {row.match.slice(row.match.lastIndexOf("@") + 1).replace(/^[^:]*:/, "")}</span>}</>
                                )}
                            </td>
                            <td className="px-2 py-1">{QUESTIONS[row.question].title}</td>
                            <td className="px-2 py-1"><Cell check={row.base} /></td>
                            <td className="px-2 py-1"><Cell check={row.head} /></td>
                            <td className="px-2 py-1"><ChangeCell row={row} /></td>
                        </tr>
                    ))}
                </tbody>
            </table>
            <Findings title="New" items={data.new} />
            <Findings title="Resolved" items={data.resolved} />
            <Findings title="Checked in one revision only" items={data.unmatched} />
        </div>
    );
}

function Cell({ check }: { check?: SignoffCheck | null }) {
    if (!check) return <span className="text-muted-foreground">Not on the tree</span>;
    return (
        <span className="inline-flex items-center gap-1.5" title={check.reason ?? undefined}>
            <StateIcon state={check.state} />{check.margin ? marginText(check.margin) : STATE[check.state].label}
        </span>
    );
}

function ChangeCell({ row }: { row: SignoffComparison["rows"][number] }) {
    if (row.change === "only_base") return <>Removed</>;
    if (row.change === "only_head") return <>Added</>;
    if (row.change === "same") return <span className="text-muted-foreground">No change</span>;
    if (row.change === "unknown") return <span className="text-muted-foreground">Not comparable</span>;
    const better = row.change === "better";
    const Icon = better ? ArrowUp : ArrowDown;
    return (
        <span className={cn("inline-flex items-center gap-1", better ? "text-success" : "text-destructive")}>
            <Icon className="size-3" aria-hidden />{row.delta != null && row.unit ? marginText({ value: row.delta, unit: row.unit }) : null} {better ? "Better" : "Worse"}
        </span>
    );
}

function Findings({ title, items }: { title: string; items: SignoffFinding[] }) {
    if (!items.length) return null;
    return (
        <section>
            <h3 className="mb-1 font-semibold">{title} <span className="font-normal text-muted-foreground">{items.length}</span></h3>
            <ul className="divide-y rounded-md border">
                {items.map((item) => (
                    <li key={item.id} className="flex gap-2 px-2.5 py-1.5"><SeverityIcon severity={item.severity} /><span className="min-w-0 break-words">{item.text}</span></li>
                ))}
            </ul>
        </section>
    );
}
