import { useEffect } from "react";
import { Printer } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

import { SeverityIcon } from "../suite/verdict";
import type { QuestionId } from "../types";

import "./print.css";

import { STATE, StateBadge, StateIcon } from "./check-state";
import { groupAssumptions, marginText, QUESTIONS, questionOn, railName, type SignoffCheck, type SignoffReport } from "./signoff-model";

const COLUMNS: QuestionId[] = ["dc-drop", "impedance", "decoupling", "droop", "thermal", "converter-layout"];
const head = "border-b px-2 py-1 text-left font-medium text-muted-foreground";
const cell = "border-b border-border/50 px-2 py-1 align-top";

/** The sign-off report as a document: on screen, and on paper or as a PDF through the browser's print (`print.css`). */
export function ReportDialog({ report, onClose }: { report: SignoffReport; onClose: () => void }) {
    useEffect(printLight, []);
    return (
        <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
            <DialogContent data-print-sheet className="flex max-h-[90vh] flex-col sm:max-w-5xl">
                <DialogHeader className="flex-row items-center gap-3 pr-8">
                    <DialogTitle>Power integrity sign-off</DialogTitle>
                    <DialogDescription className="sr-only">{report.name}</DialogDescription>
                    <span className="flex-1" />
                    <Button size="sm" data-print-hide onClick={() => window.print()}><Printer aria-hidden /> Print</Button>
                </DialogHeader>
                <div className="themed-scrollbar min-h-0 flex-1 space-y-5 overflow-y-auto text-xs" data-print-body>
                    <Heading report={report} />
                    <Block title="Checks"><Checks report={report} /></Block>
                    <Block title={`Findings (${report.findings.length})`}>
                        {report.findings.length === 0 ? <p>None</p> : (
                            <table className="w-full border-collapse">
                                <thead><tr>{["", "Finding", "Check", "Rail", "Margin"].map((title) => <th key={title} className={head}>{title}</th>)}</tr></thead>
                                <tbody>
                                    {report.findings.map((item) => (
                                        <tr key={item.id}>
                                            <td className={cell}><SeverityIcon severity={item.severity} /></td>
                                            <td className={cell}>{item.text}{item.stale && " (out of date)"}</td>
                                            <td className={cell}>{QUESTIONS[item.question].title}</td>
                                            <td className={`${cell} font-mono`}>{item.rail && railName(report, item.rail)}</td>
                                            <td className={`${cell} whitespace-nowrap tabular-nums`}>
                                                {item.margin_db != null ? marginText({ value: item.margin_db, unit: "dB" }) : item.margin_pct != null ? marginText({ value: item.margin_pct, unit: "%" }) : ""}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </Block>
                    <Block title={`Assumed values (${report.assumptions.length})`}>
                        {report.assumptions.length === 0 ? <p>None</p> : (
                            <table className="w-full border-collapse">
                                <thead><tr>{["Value", "", "Used by", "Note"].map((title, k) => <th key={k} className={head}>{title}</th>)}</tr></thead>
                                <tbody>
                                    {groupAssumptions(report.assumptions).map(({ id, label, value, items: [item] }) => (
                                        <tr key={id}>
                                            <td className={cell}>{label}</td><td className={`${cell} tabular-nums`}>{value}</td>
                                            <td className={cell}>{item.questions.map((id) => QUESTIONS[id].title).join(", ")}</td><td className={cell}>{item.note}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </Block>
                    {report.missing.length > 0 && (
                        <Block title={`Missing facts (${report.missing.length})`}><ul className="list-disc space-y-0.5 pl-4">{report.missing.map((item) => <li key={item.key}>{item.message}</li>)}</ul></Block>
                    )}
                    <Block title="Runs"><Runs report={report} /></Block>
                    <Block title="Not covered"><ul className="list-disc space-y-0.5 pl-4">{report.not_covered.map((item) => <li key={item}>{item}</li>)}</ul></Block>
                </div>
            </DialogContent>
        </Dialog>
    );
}

/** Paper is white: a dark page prints with the light colours. Returns the clean-up. */
function printLight(): () => void {
    const root = document.documentElement;
    let dark = false;
    const before = () => { dark = root.classList.contains("dark"); root.classList.remove("dark"); };
    const after = () => { if (dark) root.classList.add("dark"); dark = false; };
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return () => { after(); window.removeEventListener("beforeprint", before); window.removeEventListener("afterprint", after); };
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
    return <section><h3 className="mb-1 text-sm font-semibold">{title}</h3>{children}</section>;
}

function Heading({ report }: { report: SignoffReport }) {
    const facts: [string, string][] = [["Setup", report.name], ["Setup revision", String(report.revision)], ["Board commit", report.commit ?? "Unknown"], ["Printed", new Date().toLocaleString()]];
    return (
        <div className="flex flex-wrap items-start gap-x-8 gap-y-2">
            <StateBadge state={report.state} />
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5">
                {facts.map(([name, value]) => <div key={name} className="contents"><dt className="text-muted-foreground">{name}</dt><dd className="break-all">{value}</dd></div>)}
            </dl>
        </div>
    );
}

function Checks({ report }: { report: SignoffReport }) {
    return (
        <table className="w-full border-collapse">
            <thead><tr><th className={head}>Rail or part</th>{COLUMNS.map((id) => <th key={id} className={head}>{QUESTIONS[id].title}</th>)}</tr></thead>
            <tbody>
                {report.rows.map((row) => (
                    <tr key={row.node}>
                        <td className={`${cell} ${row.kind === "load" || row.kind === "converter" ? "pl-5" : "font-medium"}`}>{row.label}{row.rail && row.kind !== "rail" && <span className="text-muted-foreground"> on {railName(report, row.rail)}</span>}</td>
                        {COLUMNS.map((id) => <td key={id} className={cell}><Verdict check={row.checks.find((item) => item.question === id)} /></td>)}
                    </tr>
                ))}
            </tbody>
        </table>
    );
}

function Verdict({ check }: { check?: SignoffCheck }) {
    if (!check || check.state === "off") return null;
    return (
        <span className="block">
            <span className="flex items-center gap-1 whitespace-nowrap"><StateIcon state={check.state} className="size-3" /> {STATE[check.state].label}</span>
            {check.margin && check.state !== "failed" && <span className="block tabular-nums text-muted-foreground">{marginText(check.margin)}</span>}
        </span>
    );
}

function Runs({ report }: { report: SignoffReport }) {
    return (
        <table className="w-full border-collapse">
            <thead><tr>{["Analysis", "State", "Setup revision", "Finished", "Changed since"].map((title) => <th key={title} className={head}>{title}</th>)}</tr></thead>
            <tbody>
                {report.analyses.map((item) => (
                    <tr key={item.analysis_id}>
                        <td className={cell}>{questionOn(report, item.question, item.rails)}</td>
                        <td className={cell}>{item.state === "done" ? "Up to date" : STATE[item.state].label}</td>
                        <td className={`${cell} tabular-nums`}>{item.revision}</td>
                        <td className={cell}>{item.finished_at ? new Date(item.finished_at).toLocaleString() : ""}</td>
                        <td className={cell}>{item.message ?? item.changed.slice(0, 5).join(", ")}</td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
}
