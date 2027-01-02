import { Fragment, memo, useCallback, useMemo, useState } from "react";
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
  { severity: "info", one: "info", many: "info", variant: "info" },
];

/** Wrong on the board, not only in the drawing: these come first. */
const electrical = (f: ViewFinding) => f.code.startsWith("electrical.") || f.code === "mate.names-crossed";

/** Why it was accepted, by whom and when. */
const acceptedBy = (accepted: unknown) => {
  const { note, by, at } = accepted as { note?: string; by?: string | null; at?: string | null };
  return [note, by, at ? formatDate(at) : null].filter(Boolean).join(" · ");
};

/** Owns the reason draft so typing only re-renders this single input instead of the whole findings list. */
function AcceptReason({ onSubmit, onCancel }: { onSubmit: (note: string) => void; onCancel: () => void }) {
  const [note, setNote] = useState("");
  return (
    <Input autoFocus className="h-6 w-64" aria-label="Reason" placeholder="Reason" value={note} onChange={(event) => setNote(event.target.value)}
      onBlur={() => { if (!note.trim()) onCancel(); }}
      onKeyDown={(event) => {
        if (event.key === "Enter" && note.trim()) onSubmit(note.trim());
        if (event.key === "Escape") onCancel();
      }} />
  );
}

const FindingRow = memo(function FindingRow({ finding, canEdit, accepting, opened, onShow, onToggleOpen, onStartAccept, onAccept, onCancelAccept, onApply }: {
  finding: ViewFinding; canEdit: boolean; accepting: boolean; opened: boolean;
  onShow: (items: string[]) => void;
  onToggleOpen: (key: string) => void;
  onStartAccept: (key: string) => void;
  onAccept: (finding: ViewFinding, note: string) => void;
  onCancelAccept: () => void;
  onApply: (ops: Op[]) => void;
}) {
  const text = readable(finding);
  const acceptedText = finding.accepted ? acceptedBy(finding.accepted) : null;
  return (
    <Fragment>
      <li className="flex items-center gap-2 px-3 py-0.5 text-xs hover:bg-accent">
        <button type="button" disabled={!finding.items.length} aria-expanded={finding.pins ? opened : undefined}
          onClick={() => { onShow(finding.items); if (finding.pins) onToggleOpen(finding.key); }} className="flex min-w-0 flex-1 gap-3 py-1 text-left">
          {finding.pins ? <ChevronRight aria-hidden className={cn("-mr-2 mt-px size-3.5 shrink-0 text-muted-foreground transition-transform", opened && "rotate-90")} /> : null}
          <span className="min-w-0 truncate" title={text}>{text}</span>
          {acceptedText ? <span className="max-w-[50%] shrink-0 truncate text-muted-foreground" title={acceptedText}>{acceptedText}</span> : null}
        </button>
        {accepting ? (
          <AcceptReason onSubmit={(note) => onAccept(finding, note)} onCancel={onCancelAccept} />
        ) : canEdit && finding.accepted ? (
          <Button size="xs" variant="ghost" onClick={() => onApply([{ op: "unaccept-finding", key: finding.key }])}>Reopen</Button>
        ) : canEdit ? (
          <>
            {finding.action?.kind === "edit" && finding.action.ops ? <Button size="xs" variant="outline" onClick={() => onApply(finding.action!.ops!)}>{finding.action.label}</Button> : null}
            {finding.severity !== "info" ? <Button size="xs" variant="ghost" onClick={() => onStartAccept(finding.key)}>Accept</Button> : null}
          </>
        ) : null}
      </li>
      {finding.pins && opened ? <li className="px-3 pb-2"><PinNetsTable pins={finding.pins} /></li> : null}
    </Fragment>
  );
});

/** Everything the engine found, worst first. A row selects what it is about and brings it into view. */
export function ProblemsPanel({ of, findings, canEdit, onShow, onApply }: {
  /** The harness these are of; absent for the whole system. */ of?: string; findings: ViewFinding[]; canEdit: boolean; onShow: (items: string[]) => void; onApply: (ops: Op[]) => void;
}) {
  const [shown, setShown] = useState<Severity | "electrical" | "accepted" | null>(null);
  const [accepting, setAccepting] = useState<string | null>(null);
  const [opened, setOpened] = useState<string | null>(null);

  const grouped = useMemo(() => {
    const wrong: ViewFinding[] = [];
    const rest: ViewFinding[] = [];
    const accepted: ViewFinding[] = [];
    for (let i = 0; i < findings.length; i += 1) {
      const f = findings[i];
      if (f.accepted) accepted.push(f);
      else if (electrical(f)) wrong.push(f);
      else rest.push(f);
    }
    const open = [...wrong, ...rest];
    const bySeverity: Record<Severity, ViewFinding[]> = { error: [], warning: [], info: [] };
    for (let i = 0; i < open.length; i += 1) bySeverity[open[i].severity].push(open[i]);
    return { wrong, open, accepted, bySeverity };
  }, [findings]);

  const rows = shown === null ? [] : shown === "accepted" ? grouped.accepted : shown === "electrical" ? grouped.wrong : grouped.bySeverity[shown];
  const toggle = (value: typeof shown) => setShown(shown === value ? null : value);
  const toggleOpen = useCallback((key: string) => setOpened((prev) => (prev === key ? null : key)), []);
  const cancelAccept = useCallback(() => setAccepting(null), []);
  const accept = useCallback((finding: ViewFinding, note: string) => {
    onApply([{ op: "accept-finding", key: finding.key, note, ...(finding.fingerprint ? { fingerprint: finding.fingerprint } : {}) }]);
    setAccepting(null);
  }, [onApply]);

  return (
    <section aria-label="Problems" className="shrink-0 border-t bg-card">
      <div className="flex min-h-9 flex-wrap items-center gap-1 px-2 text-xs">
        {of ? <span className="max-w-48 truncate px-1 font-medium" title={of}>{of}</span> : null}
        {GROUPS.map(({ severity, one, many, variant }) => {
          const count = grouped.bySeverity[severity].length;
          return (
            <Button key={severity} variant={shown === severity ? "secondary" : "ghost"} size="xs" aria-pressed={shown === severity} disabled={count === 0}
              onClick={() => toggle(severity)}>
              <Badge variant={count ? variant : "outline"} className="h-4 px-1.5 tabular-nums">{count}</Badge>
              {count === 1 ? one : many}
            </Button>
          );
        })}
        {grouped.wrong.length > 0 ? (
          <Button variant={shown === "electrical" ? "secondary" : "ghost"} size="xs" aria-pressed={shown === "electrical"} onClick={() => toggle("electrical")}>
            <Zap />{`${grouped.wrong.length} electrical`}
          </Button>
        ) : null}
        {grouped.accepted.length > 0 ? (
          <Button variant={shown === "accepted" ? "secondary" : "ghost"} size="xs" aria-pressed={shown === "accepted"} onClick={() => toggle("accepted")}>
            {`${grouped.accepted.length} accepted`}
          </Button>
        ) : null}
        {shown && rows.length > 0 ? (
          <Button variant="ghost" size="icon-xs" className="ml-auto" aria-label="Close problems" onClick={() => setShown(null)}><ChevronDown /></Button>
        ) : grouped.open.length > 0 ? (
          <Button variant="ghost" size="icon-xs" className="ml-auto" aria-label="Open problems"
            onClick={() => setShown(GROUPS.find((g) => grouped.bySeverity[g.severity].length > 0)?.severity ?? null)}><ChevronUp /></Button>
        ) : null}
      </div>
      {shown && rows.length > 0 ? (
        <ul className="max-h-56 overflow-y-auto border-t py-1">
          {rows.map((f) => (
            <FindingRow key={f.key} finding={f} canEdit={canEdit} accepting={accepting === f.key} opened={opened === f.key}
              onShow={onShow} onToggleOpen={toggleOpen} onStartAccept={setAccepting} onAccept={accept} onCancelAccept={cancelAccept} onApply={onApply} />
          ))}
        </ul>
      ) : null}
    </section>
  );
}
