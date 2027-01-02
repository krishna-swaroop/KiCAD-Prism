/** What the side panel is made of. Each panel opens with a `Head` that says what is shown and what it is part of, then draws
 *  it (`rail-figures.tsx`), then says what is wrong, what it joins, what can be set and what is in it. */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ArrowRightFromLine, Box, Boxes, Cable, Check, ChevronRight, CircleAlert, CircleDot, CircuitBoard, Component, Cpu, FileBox, GitFork, Group, Layers, Link2, Merge, Network, Plug, Plus, Spline, Trash2,
  TriangleAlert, Unplug, type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import type { ViewFinding } from "./api";
import { PinNetsTable } from "./pin-nets";

export function Section({ title, count, action, children }: { title?: ReactNode; /** How many are in it. */ count?: number | string; /** Sits at the right of the title. */ action?: ReactNode; children?: ReactNode }) {
  return (
    <section className="space-y-1 border-b px-4 py-3 last:border-b-0">
      {title ? (
        <div className="flex min-h-7 items-center justify-between gap-2">
          <h3 className="flex min-w-0 items-baseline gap-1.5 text-xs font-semibold"><span className="truncate">{title}</span>{count === undefined ? null : <span className="font-normal tabular-nums text-muted-foreground">{count}</span>}</h3>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

/** A section that stays shut until it is asked for. */
export function Folded({ title, count, children }: { title: string; count?: number; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <section className="border-b px-4 py-1.5 last:border-b-0">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="-mx-2 flex h-8 w-[calc(100%+1rem)] items-center gap-1.5 rounded px-2 text-left text-xs font-semibold hover:bg-accent">
        {title}{count === undefined ? null : <span className="font-normal tabular-nums text-muted-foreground">{count}</span>}
        <ChevronRight aria-hidden className={cn("ml-auto size-3.5 text-muted-foreground transition-transform", open && "rotate-90")} />
      </button>
      {open ? <div className="space-y-1 pb-1.5 pt-1">{children}</div> : null}
    </section>
  );
}

const TINT = { board: "bg-kind-board/10 text-kind-board", module: "bg-kind-module/10 text-kind-module", subsystem: "bg-kind-subsystem/10 text-kind-subsystem", harness: "bg-kind-harness/10 text-kind-harness", link: "bg-kind-link/10 text-kind-link", plain: "bg-muted text-foreground" };
/** Everything the panel can show: what people call it, its icon and the colour of its sort. */
const TYPES = {
  system: ["System", Boxes, "subsystem"], board: ["Board", CircuitBoard, "board"], device: ["Device", Cpu, "module"], package: ["Package", Box, "subsystem"],
  connector: ["Connector", Plug, "plain"], pin: ["Pin", CircleDot, "plain"], subport: ["Sub-port", Plug, "plain"], export: ["Export", ArrowRightFromLine, "plain"],
  mate: ["Mate", Unplug, "link"], link: ["Link", Link2, "link"], suggestion: ["Suggested mate", Unplug, "link"], net: ["Net", Network, "link"],
  harness: ["Harness", Cable, "harness"], harnesses: ["Wiring", Cable, "harness"], patch: ["Patch connector", Unplug, "harness"], end: ["Connector", Plug, "harness"], terminal: ["Terminal", Plug, "harness"], lead: ["Flying lead", Plug, "harness"], wire: ["Wire", Spline, "harness"],
  cable: ["Cable", Cable, "harness"], twist: ["Twisted wires", Spline, "harness"], bundle: ["Bundle", Spline, "harness"], branch: ["Branch", GitFork, "harness"], splice: ["Splice", Merge, "harness"],
  resistor: ["Resistor", Component, "harness"], diode: ["Diode", Component, "harness"], fuse: ["Fuse", Component, "harness"], section: ["Section", Group, "plain"], model: ["Model", FileBox, "plain"], several: ["Selection", Layers, "plain"],
} satisfies Record<string, [string, LucideIcon, keyof typeof TINT]>;
export type PanelType = keyof typeof TYPES;

/** The icon of a sort of thing, small, at the start of a line. */
export function TypeIcon({ type }: { type: PanelType }) {
  const [, Icon, tint] = TYPES[type];
  return <Icon aria-hidden className={cn("size-3.5 shrink-0", TINT[tint].split(" ")[1])} />;
}

/** What the panel shows: its name, what sort of thing it is, what it is part of, and what can be done with it. */
export function Head({ type, name, of, mark, note, action, onDelete, deleteLabel = "Delete", onTakeOut }: {
  type: PanelType; name: ReactNode; /** What it is part of, after `in` or `on`. */ of?: { word: "in" | "on"; name: ReactNode; onSelect?: () => void }; /** In place of the icon. */ mark?: ReactNode; /** After what it is. */ note?: ReactNode;
  action?: ReactNode; /** Absent when it cannot be deleted. */ onDelete?: () => void; deleteLabel?: string; /** Takes it out of its harness; it stays in the system. */ onTakeOut?: () => void;
}) {
  const [word, Icon, tint] = TYPES[type];
  return (
    <header className="sticky top-0 z-sticky flex items-center gap-3 border-b bg-card px-4 py-3">
      <span aria-hidden className={cn("flex size-9 shrink-0 items-center justify-center rounded-md", TINT[tint])}>{mark ?? <Icon className="size-[18px]" />}</span>
      <div className="min-w-0 flex-1">
        {typeof name === "string" ? <h2 className="truncate text-sm font-semibold leading-5" title={name}>{name}</h2> : name}
        {/* The note goes under what it is part of where there is no room beside it, and the dot before it goes out of view. */}
        <div className="overflow-hidden text-xs leading-4 text-muted-foreground">
          <div className="-ml-3 flex flex-wrap">
            <span className="flex min-w-0 max-w-full pl-3">
              <span className="shrink-0 whitespace-pre">{of ? `${word} ${of.word} ` : word}</span>
              {of?.onSelect ? <button type="button" className="min-w-0 truncate text-foreground hover:underline" onClick={of.onSelect}>{of.name}</button> : of ? <span className="min-w-0 truncate text-foreground">{of.name}</span> : null}
            </span>
            {note ? <span className="relative min-w-0 max-w-full truncate pl-3 before:absolute before:left-1 before:content-['·']">{note}</span> : null}
          </div>
        </div>
      </div>
      <div className="-mr-1.5 flex shrink-0 items-center gap-0.5">
        {action}
        {onDelete ? (
          <Button size="icon-sm" variant="ghost" className="text-muted-foreground hover:text-destructive-text" title={deleteLabel} aria-label={deleteLabel} onClick={onDelete}><Trash2 /></Button>
        ) : null}
        {onTakeOut ? <Button size="xs" variant="outline" title="Take out of harness" onClick={onTakeOut}>Take out</Button> : null}
      </div>
    </header>
  );
}

/** A finding beside what it is about, which need not be named again. */
export function shortly({ code, message }: Pick<ViewFinding, "code" | "message">): string {
  if (code === "conn.part-unresolved" || code === "harness.part-unresolved") return message.replace(/( is not in the catalog): .*$/, "$1");
  const text = code.startsWith("harness.") ? message.slice(message.indexOf(": ") + 1).trim() : message;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Wrong because of what is joined to what, so said on the join too. Their keys end in the net. */
const JOINING = ["electrical.ground", "electrical.voltage", "electrical.supply-on-signal", "electrical.outputs-joined", "electrical.pair-swapped"];
const JOINING_SET = new Set(JOINING);
export const joins = ({ code, key }: ViewFinding, nets: ReadonlySet<string | null>) => JOINING_SET.has(code) && nets.has(`net:${key.slice(code.length + 1)}`);

interface FindingsIndex {
  /** Non-info, unaccepted findings, errors first. */
  relevant: ViewFinding[];
  byExact: Map<string, ViewFinding[]>;
  byPrefix: Map<string, ViewFinding[]>;
  byNet: Map<string, ViewFinding[]>;
}

/** Per-view findings lookup index; stale only when `findings` array reference changes. */
const findingsCache = new WeakMap<readonly ViewFinding[], FindingsIndex>();

function indexFindings(findings: readonly ViewFinding[]): FindingsIndex {
  let cached = findingsCache.get(findings);
  if (cached) return cached;
  const errors: ViewFinding[] = [];
  const warnings: ViewFinding[] = [];
  for (let i = 0; i < findings.length; i += 1) {
    const f = findings[i];
    if (f.severity === "info" || f.accepted) continue;
    if (f.severity === "error") errors.push(f); else warnings.push(f);
  }
  const relevant = [...errors, ...warnings];
  const byExact = new Map<string, ViewFinding[]>();
  const byPrefix = new Map<string, ViewFinding[]>();
  const byNet = new Map<string, ViewFinding[]>();
  const add = (map: Map<string, ViewFinding[]>, key: string, f: ViewFinding) => {
    let list = map.get(key);
    if (!list) map.set(key, (list = []));
    if (list.at(-1) !== f) list.push(f);
  };
  for (let i = 0; i < relevant.length; i += 1) {
    const f = relevant[i];
    for (let j = 0; j < f.items.length; j += 1) {
      const item = f.items[j];
      add(byExact, item, f);
      add(byPrefix, item, f);
      for (let cut = item.indexOf("/"); cut >= 0; cut = item.indexOf("/", cut + 1)) {
        add(byPrefix, item.slice(0, cut), f);
      }
    }
    if (JOINING_SET.has(f.code)) add(byNet, `net:${f.key.slice(f.code.length + 1)}`, f);
  }
  cached = { relevant, byExact, byPrefix, byNet };
  findingsCache.set(findings, cached);
  return cached;
}

export interface IssueMatch {
  exact?: string | readonly string[];
  prefix?: string;
}

/** A finding whose pins open under it. */
function PinsIssue({ finding, pins }: { finding: ViewFinding; pins: NonNullable<ViewFinding["pins"]> }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-w-0 flex-1 space-y-1.5">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full items-start gap-1 text-left hover:underline">
        <span className="min-w-0 [overflow-wrap:anywhere]">{shortly(finding)}</span><ChevronRight aria-hidden className={cn("mt-px size-3.5 shrink-0 text-muted-foreground transition-transform", open && "rotate-90")} />
      </button>
      {open ? <PinNetsTable pins={pins} /> : null}
    </div>
  );
}

const EMPTY_SKIP: readonly string[] = [];

/** A finding in a few lines; the rest of a long one opens with a press. */
function Said({ finding }: { finding: ViewFinding }) {
  const [open, setOpen] = useState(false);
  const [cut, setCut] = useState(false);
  const said = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const element = said.current;
    if (!element || open) return;
    // Whether it is cut depends on how wide the panel is.
    const observer = new ResizeObserver(() => setCut(element.scrollHeight > element.clientHeight + 1));
    observer.observe(element);
    return () => observer.disconnect();
  }, [open]);
  return (
    <div className="min-w-0">
      <span ref={said} className={cn("[overflow-wrap:anywhere]", open ? "block" : "line-clamp-4")} title={finding.message}>{shortly(finding)}</span>
      {cut ? <Button size="xs" variant="ghost" className="-ml-2 text-muted-foreground" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Less" : "More"}</Button> : null}
    </div>
  );
}

/** What is wrong with what is shown, the worst first. Notes stay in the list at the bottom of the page. */
export function Issues({ findings, about, match, nets, skip = EMPTY_SKIP }: {
  findings: readonly ViewFinding[];
  /** Whether a finding's item is what the panel shows. Prefer `match` for indexed O(1) lookup. */
  about?: (item: string) => boolean;
  /** Indexed item/prefix lookup against `findings`. */
  match?: IssueMatch;
  /** The nets it joins. */
  nets?: ReadonlySet<string | null>;
  /** Codes the panel says in another way. */
  skip?: readonly string[];
}) {
  const [all, setAll] = useState(false);
  const exactKey = match?.exact === undefined ? undefined : Array.isArray(match.exact) ? match.exact.join("\u0000") : match.exact;
  const prefix = match?.prefix;
  const own = useMemo(() => {
    const idx = indexFindings(findings);
    const skipSet = skip.length ? new Set(skip) : null;
    if (about) {
      return idx.relevant.filter((f) => (!skipSet || !skipSet.has(f.code)) && (f.items.some(about) || (nets && joins(f, nets))));
    }
    const found = new Set<ViewFinding>();
    if (match?.exact !== undefined) {
      if (typeof match.exact === "string") {
        for (const f of idx.byExact.get(match.exact) ?? []) found.add(f);
      } else {
        for (const id of match.exact) for (const f of idx.byExact.get(id) ?? []) found.add(f);
      }
    }
    if (prefix !== undefined) {
      for (const f of idx.byPrefix.get(prefix) ?? []) found.add(f);
    }
    if (nets) {
      for (const net of nets) {
        if (net) for (const f of idx.byNet.get(net) ?? []) found.add(f);
      }
    }
    if (!found.size) return [];
    return idx.relevant.filter((f) => found.has(f) && !skipSet?.has(f.code));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [findings, about, exactKey, prefix, nets, skip]);
  if (!own.length) return null;
  const shown = all || own.length === 3 ? own : own.slice(0, 2);
  return (
    <section aria-label="Problems here" className="border-b px-4 py-2.5">
      <ul className="space-y-1.5 text-xs">
        {shown.map((f) => {
          const Icon = f.severity === "error" ? CircleAlert : TriangleAlert;
          return (
            <li key={f.key} className="flex gap-2 leading-4">
              <Icon aria-label={f.severity} className={cn("mt-px size-3.5 shrink-0", f.severity === "error" ? "text-destructive-text" : "text-warning-text")} />
              {f.pins ? <PinsIssue finding={f} pins={f.pins} /> : <Said finding={f} />}
            </li>
          );
        })}
      </ul>
      {shown.length < own.length ? <Button size="xs" variant="ghost" className="-ml-1 mt-1 text-muted-foreground" onClick={() => setAll(true)}>{`${own.length - shown.length} more`}</Button> : null}
    </section>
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
export function Item({ type, code, children, detail, wrap, onClick }: { /** What sort of thing it is, where a list mixes them. */ type?: PanelType; /** Its designator. */ code?: ReactNode; /** Takes a second line rather than cut the text. */ wrap?: boolean; children?: ReactNode; detail?: ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="-mx-2 flex min-h-7 w-[calc(100%+1rem)] items-center gap-2 rounded px-2 text-left text-xs hover:bg-accent">
      {type ? <TypeIcon type={type} /> : null}
      {code ? <span className="min-w-9 shrink-0 font-mono font-medium">{code}</span> : null}
      <span className={cn("min-w-0 flex-1", wrap ? "py-1 leading-tight" : "truncate", code && "text-muted-foreground")}>{children}</span>
      {detail === undefined || detail === null ? null : <span className="max-w-[45%] shrink-0 truncate text-muted-foreground">{detail}</span>}
    </button>
  );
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
  if (!canEdit) return <h2 className="truncate text-sm font-semibold leading-5" title={name}>{name}</h2>;
  return (
    <Input aria-label={label} title={name} value={draft ?? name} maxLength={120} onChange={(event) => setDraft(event.target.value)} onBlur={save}
      className="-ml-2 block h-5 text-ellipsis rounded border-transparent bg-transparent px-2 py-0 text-sm font-semibold leading-5 shadow-none hover:border-input focus-visible:border-input dark:bg-transparent"
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur();
        if (event.key === "Escape") setDraft(null);
      }} />
  );
}
