import { useState, type ReactNode } from "react";
import { CircleDashed, type LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

import { NetName } from "../rail-parts";
import { netBlocks, type NetLine } from "./net-lines";
import { WireSwatch } from "./wire-table";

export interface WireLine extends NetLine { wire?: { color?: string; stripe?: string } }
/** Something done with the pins of a line. */
export interface LineTool { name: string; icon: LucideIcon; run: () => void }

/** `look` of a line: wires of one colour are alike, and what is not wired is alike. */
export const lookOf = (wire: { color?: string; stripe?: string } | undefined) => (wire ? `${wire.color} ${wire.stripe}` : "none");

type Run = { lines: WireLine[]; stops: { place?: string; text: string | null }[] };
const spelled = (stops: Run["stops"]) => stops.map((s) => `${s.place ? `${s.place} ` : ""}${s.text ?? "◌"}`);
/** `1 → C2 3`, or one name where every side has the same. */
const pinsOf = (run: Run) => { const all = spelled(run.stops); const [{ text }] = run.stops; return run.stops.length > 1 && run.stops.every((s) => s.text === text && (run.stops.length > 2 || !s.place)) ? text ?? "◌" : all.join(" → "); };

/** A ground has dozens of pins; more than this many runs stay behind a button. */
const RUNS = 10;

/** A net and what else its far end calls it. */
function Net({ name }: { name: string }) {
  const [near, far] = name.split(" → ");
  return <><span className="font-medium"><NetName>{near}</NetName></span>{far ? <>{" "}<span className="inline-block text-muted-foreground"><NetName>{far}</NetName></span></> : null}</>;
}

function Some({ runs, of, children }: { runs: number; of: Run[]; children: (run: Run) => ReactNode }) {
  const [all, setAll] = useState(false);
  const shown = all || of.length <= runs + 2 ? of : of.slice(0, runs);
  const rest = of.slice(shown.length).reduce((n, r) => n + r.lines.length, 0);
  return <>{shown.map(children)}{rest ? <Button size="xs" variant="ghost" className="h-[22px] text-muted-foreground" onClick={() => setAll(true)}>{`${rest} more`}</Button> : null}</>;
}

/** Pins by net, one line a net; the pins of a net with many stand together under its name. */
export function NetList({ label = "Nets", lines, action, tools, lead, onPick }: {
  label?: string; lines: WireLine[]; /** At the end of a net, for its lines. */ action?: (lines: WireLine[]) => ReactNode;
  /** What can be done with some pins: buttons on a net of its own line, a menu on pins that share a net. */ tools?: (lines: WireLine[]) => LineTool[];
  /** Replaces what a line says of its pins. */ lead?: (lines: WireLine[]) => ReactNode;
  onPick?: (ids: string[]) => void;
}) {
  const blocks = netBlocks(lines);
  // Swatches only where there are wires to speak of, and the nets of all lines under each other.
  const wired = lines.some((l) => l.look !== "");
  const wide = Math.min(20, Math.max(2, ...blocks.filter((b) => b.runs.length === 1).map((b) => pinsOf(b.runs[0]).length)));
  const swatch = (line: WireLine) => (wired ? line.wire ? <WireSwatch wire={line.wire} /> : <CircleDashed aria-label="Not wired" className="size-3 w-4 shrink-0 text-muted-foreground" /> : null);
  return (
    <ul aria-label={label} className="text-xs">
      {blocks.map((block) => {
        const all = block.runs.flatMap((r) => r.lines);
        const [run] = block.runs;
        if (block.runs.length === 1) {
          return (
            <li key={block.key} className="group -mx-2 flex min-h-7 items-center gap-2 rounded px-2 hover:bg-accent/60">
              {lead ? lead(run.lines) : null}
              <button type="button" disabled={!onPick} className="flex min-w-0 flex-1 items-start gap-2 py-1 text-left leading-4" onClick={() => onPick?.(all.map((l) => l.id))}>
                {lead ? null : <span className="flex h-4 items-center gap-2">{swatch(run.lines[0])}<span className="shrink-0 whitespace-nowrap font-mono text-muted-foreground" style={{ minWidth: `${wide}ch` }}>{pinsOf(run)}</span></span>}
                <span className="min-w-0 flex-1" title={block.key}><Net name={block.net} /></span>
              </button>
              {tools?.(run.lines).map(({ name, icon: Icon, run: act }) => (
                <Button key={name} variant="ghost" size="icon-xs" className="-my-1 opacity-0 focus-visible:opacity-100 group-hover:opacity-100" title={name} aria-label={`${name} ${run.stops[0].text}`} onClick={act}><Icon /></Button>
              ))}
              {action?.(run.lines)}
            </li>
          );
        }
        return (
          <li key={block.key} className="py-1">
            <div className="-mx-2 flex min-h-6 items-center gap-2 rounded px-2 hover:bg-accent/60">
              <button type="button" disabled={!onPick} className="flex min-w-0 flex-1 items-baseline gap-1.5 py-0.5 text-left leading-4" onClick={() => onPick?.(all.map((l) => l.id))}>
                <span className="min-w-0" title={block.key}><Net name={block.net} /></span><span className="shrink-0 tabular-nums text-muted-foreground">{`×${block.count}`}</span>
              </button>
              {action?.(all)}
            </div>
            <div className={cn("flex flex-wrap gap-1 pt-0.5", lead && "flex-col gap-0")}>
              <Some runs={lead ? block.runs.length : RUNS} of={block.runs}>{(own) => {
                const ids = own.lines.map((l) => l.id);
                if (lead) return <div key={ids[0]}>{lead(own.lines)}</div>;
                const mark = <>{swatch(own.lines[0])}{pinsOf(own)}</>;
                const chip = "inline-flex h-[22px] items-center gap-1.5 whitespace-nowrap rounded border bg-background px-1.5 font-mono text-[11px] text-muted-foreground enabled:hover:border-foreground/30 enabled:hover:text-foreground";
                if (!tools) return <button key={ids[0]} type="button" disabled={!onPick} className={chip} onClick={() => onPick?.(ids)}>{mark}</button>;
                return (
                  <DropdownMenu key={ids[0]}>
                    <DropdownMenuTrigger asChild><button type="button" className={chip}>{mark}</button></DropdownMenuTrigger>
                    <DropdownMenuContent align="start">{tools(own.lines).map(({ name, icon: Icon, run: act }) => <DropdownMenuItem key={name} onSelect={act}><Icon /> {name}</DropdownMenuItem>)}</DropdownMenuContent>
                  </DropdownMenu>
                );
              }}</Some>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
