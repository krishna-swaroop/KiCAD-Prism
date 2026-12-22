/** The rows and sections the selection rails are made of: one column of labels, one of values. */
import { Fragment, useState, type ReactNode } from "react";
import { Check, Plus, Trash2, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export function Section({ title, action, children }: { title?: ReactNode; /** Sits at the right of the title. */ action?: ReactNode; children?: ReactNode }) {
  return (
    <section className="space-y-1 border-b px-4 py-3 last:border-b-0">
      {title ? (
        <div className="flex min-h-7 items-center justify-between gap-2">
          <h3 className="text-xs font-semibold">{title}</h3>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

/** What is selected: its name, what it is, and what can be done with it. */
export function Head({ name, kind, detail, action, onDelete, deleteLabel = "Delete", onTakeOut }: {
  name: ReactNode; kind?: ReactNode; detail?: ReactNode; action?: ReactNode; /** Absent when it cannot be deleted. */ onDelete?: () => void; deleteLabel?: string;
  /** Takes it out of its harness; it stays in the system. */ onTakeOut?: () => void;
}) {
  return (
    <header className="border-b px-4 py-3">
      <div className="flex min-h-8 items-center gap-2">
        <div className="flex min-w-0 flex-1 items-baseline gap-2">
          {typeof name === "string" ? <h2 className="truncate text-base font-semibold">{name}</h2> : name}
          {kind ? <span className="shrink-0 text-xs text-muted-foreground">{kind}</span> : null}
        </div>
        {action}
        {onDelete ? (
          <Button size="icon-sm" variant="ghost" className="-mr-1.5 text-muted-foreground hover:text-destructive" title={deleteLabel} aria-label={deleteLabel} onClick={onDelete}><Trash2 /></Button>
        ) : null}
        {onTakeOut ? <Button size="icon-sm" variant="ghost" className="-mr-1.5 text-muted-foreground" title="Take out of harness" aria-label="Take out of harness" onClick={onTakeOut}><X /></Button> : null}
      </div>
      {detail ? <div className="text-xs text-muted-foreground">{detail}</div> : null}
    </header>
  );
}

/** A label and what sets it. */
export function Row({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="grid min-h-8 grid-cols-[6rem_minmax(0,1fr)] items-center gap-x-2 text-xs">
      <span className="truncate text-muted-foreground" title={typeof label === "string" ? label : undefined}>{label}</span>
      <div className="flex min-w-0 items-center gap-1">{children}</div>
    </div>
  );
}

/** A label and what it is, lined up with the text of the inputs around it. */
export function Fact({ label, children }: { label: string; children: ReactNode }) {
  return <Row label={label}><span className="min-w-0 py-1 pl-2.5 [overflow-wrap:anywhere]">{children}</span></Row>;
}

/** One line that selects something. */
export function Item({ code, children, detail, wrap, onClick }: { /** Its designator. */ code?: ReactNode; /** Takes a second line rather than cut the text. */ wrap?: boolean; children?: ReactNode; detail?: ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="-mx-2 flex min-h-7 w-[calc(100%+1rem)] items-center gap-2 rounded px-2 text-left text-xs hover:bg-accent">
      {code ? <span className="min-w-9 shrink-0 font-mono font-medium">{code}</span> : null}
      <span className={cn("min-w-0 flex-1", wrap ? "py-1 leading-tight" : "truncate", code && "text-muted-foreground")}>{children}</span>
      {detail === undefined || detail === null ? null : <span className="max-w-[45%] shrink-0 truncate text-muted-foreground">{detail}</span>}
    </button>
  );
}

/** A net's name in full: it only breaks after a separator, so its end is never lost. */
export function NetName({ children }: { children: string }) {
  return <span className="[overflow-wrap:anywhere]">{(children || "—").split(/(?<=[_\-/ ])/).map((part, i) => <Fragment key={i}>{i ? <wbr /> : null}{part}</Fragment>)}</span>;
}

/** Two connectors, on two lines when they do not fit on one. */
export function Between({ children }: { children: string }) {
  const [a, b] = children.split(" – ");
  return b === undefined ? children : <><span className="inline-block">{`${a} –`}</span>{" "}<span className="inline-block">{b}</span></>;
}

/** The first thing outstanding, a tick when nothing is. `null` while that is not known. */
export function State({ children }: { children: string | undefined | null }) {
  if (children === null) return null;
  return children ? <span className="text-warning-text">{children}</span> : <Check aria-label="Done" className="size-3.5 text-success" />;
}

/** What else a section can have, added from its title. */
export function AddMenu({ label, choices, onAdd }: { label: string; choices: { key: string; name: ReactNode }[]; onAdd: (key: string) => void }) {
  if (!choices.length) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild><Button size="icon-xs" variant="ghost" title={label} aria-label={label}><Plus /></Button></DropdownMenuTrigger>
      <DropdownMenuContent align="end">{choices.map((c) => <DropdownMenuItem key={c.key} onSelect={() => onAdd(c.key)}>{c.name}</DropdownMenuItem>)}</DropdownMenuContent>
    </DropdownMenu>
  );
}

/** A name that saves when it is left or Enter is pressed. */
export function Title({ name, canEdit, label, onRename }: { name: string; canEdit: boolean; label: string; onRename: (name: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const save = () => {
    const next = draft?.trim();
    if (next && next !== name) onRename(next);
    setDraft(null);
  };
  return (
    <Input aria-label={label} value={draft ?? name} disabled={!canEdit} maxLength={120} onChange={(event) => setDraft(event.target.value)} onBlur={save}
      className="-ml-2 h-8 border-transparent bg-transparent px-2 text-base font-semibold shadow-none hover:border-input focus-visible:border-input disabled:opacity-100 dark:bg-transparent"
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur();
        if (event.key === "Escape") setDraft(null);
      }} />
  );
}
