import { Fragment, useState } from "react";
import { ChevronDown, ChevronRight, ChevronUp, Zap } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { formatDate } from "@/lib/format-date";
import { cn } from "@/lib/utils";

import { readable, type Op, type ViewFinding } from "./api";
import { PinNetsTable } from "./pin-nets";

type Severity = ViewFinding["severity"];

const GROUPS: { severity: Severity; one: string; many: string; variant: "destructive" | "warning" | "info" }[] = [
  { severity: "error", one: "error", many: "errors", variant: "destructive" },
  { severity: "warning", one: "warning", many: "warnings", variant: "warning" },
  { severity: "info", one: "note", many: "notes", variant: "info" },
];

/** Wrong on the board, not only in the drawing: these come first. */
const electrical = (f: ViewFinding) => f.code.startsWith("electrical.") || f.code === "mate.names-crossed";

/** Why it was accepted, by whom and when. */
const acceptedBy = (accepted: unknown) => {
  const { note, by, at } = accepted as { note?: string; by?: string | null; at?: string | null };
  return [note, by, at ? formatDate(at) : null].filter(Boolean).join(" · ");
};

/** Everything the engine found, worst first. A row selects what it is about and brings it into view. */
export function ProblemsPanel({ of, findings, canEdit, onShow, onApply }: {
  /** The harness these are of; absent for the whole system. */ of?: string; findings: ViewFinding[]; canEdit: boolean; onShow: (items: string[]) => void; onApply: (ops: Op[]) => void;
}) {
  const [shown, setShown] = useState<Severity | "electrical" | "accepted" | null>(null);
  const [accepting, setAccepting] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [opened, setOpened] = useState<string | null>(null);
  const all = findings.filter((f) => !f.accepted);
  const wrong = all.filter(electrical);
  const open = [...wrong, ...all.filter((f) => !electrical(f))];
  const accepted = findings.filter((f) => f.accepted);
  const rows = shown === "accepted" ? accepted : shown === "electrical" ? wrong : open.filter((f) => f.severity === shown);
  const toggle = (value: typeof shown) => setShown(shown === value ? null : value);
  const accept = (finding: ViewFinding) => {
    if (!note.trim()) return;
    onApply([{ op: "accept-finding", key: finding.key, note: note.trim(), ...(finding.fingerprint ? { fingerprint: finding.fingerprint } : {}) }]);
    setAccepting(null);
  };
  return (
    <section aria-label="Problems" className="shrink-0 border-t bg-card">
      <div className="flex min-h-9 flex-wrap items-center gap-1 px-2 text-xs">
        {of ? <span className="max-w-48 truncate px-1 font-medium" title={of}>{of}</span> : null}
        {GROUPS.map(({ severity, one, many, variant }) => {
          const count = open.filter((f) => f.severity === severity).length;
          return (
            <Button key={severity} variant={shown === severity ? "secondary" : "ghost"} size="xs" aria-pressed={shown === severity} disabled={count === 0}
              onClick={() => toggle(severity)}>
              <Badge variant={count ? variant : "outline"} className="h-4 px-1.5 tabular-nums">{count}</Badge>
              {count === 1 ? one : many}
            </Button>
          );
        })}
        {wrong.length > 0 ? (
          <Button variant={shown === "electrical" ? "secondary" : "ghost"} size="xs" aria-pressed={shown === "electrical"} onClick={() => toggle("electrical")}>
            <Zap />{`${wrong.length} electrical`}
          </Button>
        ) : null}
        {accepted.length > 0 ? (
          <Button variant={shown === "accepted" ? "secondary" : "ghost"} size="xs" aria-pressed={shown === "accepted"} onClick={() => toggle("accepted")}>
            {`${accepted.length} accepted`}
          </Button>
        ) : null}
        {shown && rows.length > 0 ? (
          <Button variant="ghost" size="icon-xs" className="ml-auto" aria-label="Close problems" onClick={() => setShown(null)}><ChevronDown /></Button>
        ) : open.length > 0 ? (
          <Button variant="ghost" size="icon-xs" className="ml-auto" aria-label="Open problems"
            onClick={() => setShown(GROUPS.find((g) => open.some((f) => f.severity === g.severity))!.severity)}><ChevronUp /></Button>
        ) : null}
      </div>
      {shown && rows.length > 0 ? (
        <ul className="max-h-56 overflow-y-auto border-t py-1">
          {rows.map((f) => (
            <Fragment key={f.key}>
            <li className="flex items-center gap-2 px-3 py-0.5 text-xs hover:bg-accent">
              <button type="button" disabled={!f.items.length} aria-expanded={f.pins ? opened === f.key : undefined} onClick={() => { onShow(f.items); if (f.pins) setOpened(opened === f.key ? null : f.key); }} className="flex min-w-0 flex-1 gap-3 py-1 text-left">
                {f.pins ? <ChevronRight aria-hidden className={cn("-mr-2 mt-px size-3.5 shrink-0 text-muted-foreground transition-transform", opened === f.key && "rotate-90")} /> : null}
                <span className="min-w-0 truncate" title={readable(f)}>{readable(f)}</span>
                {f.accepted ? <span className="max-w-[50%] shrink-0 truncate text-muted-foreground" title={acceptedBy(f.accepted)}>{acceptedBy(f.accepted)}</span> : null}
              </button>
              {accepting === f.key ? (
                <Input autoFocus className="h-6 w-64" aria-label="Reason" placeholder="Reason" value={note} onChange={(event) => setNote(event.target.value)}
                  onBlur={() => { if (!note.trim()) setAccepting(null); }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") accept(f);
                    if (event.key === "Escape") setAccepting(null);
                  }} />
              ) : canEdit && f.accepted ? (
                <Button size="xs" variant="ghost" onClick={() => onApply([{ op: "unaccept-finding", key: f.key }])}>Reopen</Button>
              ) : canEdit ? (
                <>
                  {f.action?.kind === "edit" && f.action.ops ? <Button size="xs" variant="outline" onClick={() => onApply(f.action!.ops!)}>{f.action.label}</Button> : null}
                  {f.severity !== "info" ? <Button size="xs" variant="ghost" onClick={() => { setNote(""); setAccepting(f.key); }}>Accept</Button> : null}
                </>
              ) : null}
            </li>
            {f.pins && opened === f.key ? <li className="px-3 pb-2"><PinNetsTable pins={f.pins} /></li> : null}
            </Fragment>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
