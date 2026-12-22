import { type ReactNode } from "react";
import { CircleDashed } from "lucide-react";

import { cn } from "@/lib/utils";

import { NetName } from "../rail-parts";
import { netBlocks, type NetLine } from "./net-lines";
import { WireSwatch } from "./wire-table";

export interface WireLine extends NetLine { wire?: { color?: string; stripe?: string } }

/** `look` of a line: wires of one colour are alike, and what is not wired is alike. */
export const lookOf = (wire: { color?: string; stripe?: string } | undefined) => (wire ? `${wire.color} ${wire.stripe}` : "none");

/** Pins by net; a net with another name at the far end is `NEAR → FAR`. The name stands for all of its wires, a line for its own. */
export function NetList({ label = "Nets", lines, single, action, children, onPick }: {
  label?: string; lines: WireLine[]; /** A net of one wire takes one line. */ single?: boolean; /** At the end of a line. */ action?: (lines: WireLine[]) => ReactNode; /** Replaces what a line says. */ children?: (lines: WireLine[]) => ReactNode;
  onPick?: (ids: string[]) => void;
}) {
  const row = "-mx-2 flex min-h-6 w-[calc(100%+1rem)] items-center gap-2 rounded px-2 text-left text-xs enabled:hover:bg-accent";
  return (
    <ul aria-label={label} className={single ? "space-y-1.5" : "space-y-2.5"}>
      {netBlocks(lines).map((block) => (single && block.count === 1 ? (
        <li key={block.net}>
          <button type="button" disabled={!onPick} className={row} onClick={() => onPick?.([block.runs[0].lines[0].id])}>
            <WireSwatch wire={block.runs[0].lines[0].wire ?? {}} /><span className="min-w-0 flex-1 font-medium"><NetName>{block.net}</NetName></span>
            <span className="font-mono text-muted-foreground">{block.runs[0].stops[0].text}</span>
          </button>
        </li>
      ) : (
        <li key={block.net}>
          <button type="button" disabled={!onPick} className={cn(row, "min-h-5 items-baseline")} onClick={() => onPick?.(block.runs.flatMap((r) => r.lines.map((l) => l.id)))}>
            <span className="min-w-0 font-medium">{block.net.split(" → ").map((name, i) => <span key={i} className={cn(i > 0 && "inline-block font-normal text-muted-foreground")}>{i ? "→ " : ""}<NetName>{name}</NetName>{" "}</span>)}</span>
            {block.count > 1 ? <span className="shrink-0 tabular-nums text-muted-foreground">{`×${block.count}`}</span> : null}
          </button>
          {block.runs.map((run) => (
            <div key={run.lines[0].id} className="group flex items-center gap-1">
              {children?.(run.lines) ?? (
                <button type="button" disabled={!onPick} className={cn(row, "min-w-0 flex-1 text-muted-foreground")} onClick={() => onPick?.(run.lines.map((l) => l.id))}>
                  {run.lines[0].wire ? <WireSwatch wire={run.lines[0].wire} /> : <CircleDashed aria-label="Not wired" className="size-3 w-4 shrink-0" />}
                  <span className="min-w-0 font-mono">
                    {run.stops.map((s, i) => (
                      <span key={i} className={cn("whitespace-nowrap", !i && "text-foreground")}>{i ? " → " : ""}{s.place ? `${s.place} ` : ""}{s.text ?? "◌"}</span>
                    ))}
                  </span>
                </button>
              )}
              {action?.(run.lines)}
            </div>
          ))}
        </li>
      )))}
    </ul>
  );
}
