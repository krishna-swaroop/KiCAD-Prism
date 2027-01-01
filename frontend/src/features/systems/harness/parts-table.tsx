import { useState } from "react";
import { Loader2, Package } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import type { BomUse, SystemBomLine, SystemDocument, ViewHarness } from "../api";
import { designator, lacksLength, mm } from "./model";
import { itemRuns, kindName, kinds } from "./parts";

const amount = ({ quantity, lengthMm, unknownLengths }: Pick<BomUse, "quantity" | "lengthMm" | "unknownLengths">) => (lengthMm === null && !unknownLengths ? String(quantity) : [
  lengthMm === null || (!lengthMm && unknownLengths) ? null : `${mm(lengthMm)} mm`, unknownLengths ? `${unknownLengths} without length` : null,
].filter(Boolean).join(" + "));

/** A part this harness needs that another one brings. */
type Line = SystemBomLine & { with?: string };

/** The harness's own parts, as lines of a system that has only it, and the housings it shares with one that brings them. */
export const ownParts = (h: ViewHarness, document: SystemDocument): Line[] => [...h.bom.map(({ items, ...line }) => ({
  ...line, uses: [{ harness: h.id, quantity: line.quantity, lengthMm: line.lengthMm, unknownLengths: line.unknownLengths, items: items.map((name) => ({ id: name.toLowerCase(), name })) }],
})), ...h.ends.flatMap((e): Line[] => (e.housingIn ? [{
  kind: "housing", mpn: e.part ?? null, manufacturer: null, description: null, quantity: 0, lengthMm: null, unknownLengths: 0, with: document.harnesses?.find((x) => x.id === e.housingIn)?.name ?? e.housingIn,
  uses: [{ harness: h.id, quantity: 0, lengthMm: null, unknownLengths: 0, items: [{ id: e.id, name: designator(e.id) }] }],
}] : []))];

/** The wires and cables whose cut counts a length the catalog lacks as none, as `h1/w1`. */
export const shortCuts = (harnesses: readonly ViewHarness[]): ReadonlySet<string> => new Set(harnesses.flatMap((h) => h.wires.filter(lacksLength).flatMap((w) => [w.id, ...(w.cable ? [w.cable] : [])].map((id) => `${h.id}/${id}`))));

/** What to buy and cut. With `names` it says what each harness takes; items open where they are. */
export function PartsTable({ lines, reading = false, names, short, selected = [], onOpen }: { /** What may be cut too short, by `shortCuts`. */ short: ReadonlySet<string>; lines: Line[]; /** Items to mark. */ selected?: readonly string[]; /** Boards are still being read, so more may come. */ reading?: boolean; names?: ReadonlyMap<string, string>; /** `harness` is null for what belongs to none. */ onOpen: (harness: string | null, ids: string[]) => void }) {
  const [open, setOpen] = useState(false);
  const lacks = (l: Line) => l.mpn === null && !l.with;
  const lacking = lines.filter(lacks).length;
  // With the last one chosen the filter ends, and does not come back by itself.
  if (open && !lacking) setOpen(false);
  const only = open && lacking > 0;
  if (!lines.length) return <div className="flex flex-col items-center gap-2 p-10 text-sm text-muted-foreground">{reading ? <Loader2 className="size-6 animate-spin" aria-hidden /> : <Package className="size-6" aria-hidden />}{reading ? "Reading boards" : "No parts yet"}</div>;
  return (
    <div className="min-h-0 flex-1 overflow-auto">
      <table className="w-full text-xs" aria-label="Parts">
        <thead className="sticky top-0 z-sticky bg-card text-left text-muted-foreground">
          <tr className="h-10 border-b [&>th]:px-4 [&>th]:font-medium">
            <th className="w-72">
              <span className="flex items-center gap-2">
                Part
                {lacking ? <Button size="xs" variant={only ? "secondary" : "ghost"} className="text-warning-text" aria-pressed={only} onClick={() => setOpen(!only)}>{`${lacking} not chosen`}</Button> : null}
              </span>
            </th>
            <th>Description</th><th className="w-40 text-right">Quantity</th><th className="w-1/4">Used by</th>
          </tr>
        </thead>
        {kinds(only ? lines.filter(lacks) : lines).map(({ kind, lines: own }) => (
          <tbody key={kind} aria-label={kindName(kind)}>
            <tr className="border-b bg-muted/40"><th colSpan={4} scope="rowgroup" className="px-4 py-1.5 text-left font-semibold">{kindName(kind)}</th></tr>
            {(own as Line[]).map((line, i) => (
              <tr key={i} className="border-b align-top [&>td]:px-4 [&>td]:py-2">
                <td className={cn("break-all", lacks(line) ? "text-warning-text" : line.mpn ? "font-mono" : undefined)}>{line.mpn ?? (line.with ? "Shared" : "Not chosen")}</td>
                <td>{[line.manufacturer, line.description].filter(Boolean).join(" · ")}</td>
                <td className={cn("text-right font-medium tabular-nums", !line.unknownLengths && !line.with && "whitespace-nowrap", line.lengthMm !== null && line.uses.some((use) => use.items.some((item) => short.has(`${use.harness}/${item.id}`))) && "text-warning-text")}>{line.with ? `With ${line.with}` : amount(line)}</td>
                <td>
                  <ul className="space-y-0.5">
                    {line.uses.map((use) => (
                      <li key={use.harness ?? ""} className="flex items-baseline gap-2">
                        {names && use.harness ? <span className="w-28 shrink-0 truncate" title={names.get(use.harness)}>{names.get(use.harness) ?? use.harness}</span> : null}
                        {names && use.harness && line.uses.length > 1 ? <span className="shrink-0 tabular-nums text-muted-foreground">{line.lengthMm === null ? `×${use.quantity}` : amount(use)}</span> : null}
                        <span className="flex flex-wrap gap-x-1">
                          {itemRuns(use.items).map(({ text, ids }) => <Button key={ids[0]} size="xs" variant="link" aria-pressed={ids.some((id) => selected.includes(id))} className={cn("h-4 px-0.5 font-mono", ids.some((id) => selected.includes(id)) && "bg-primary/20")} onClick={() => onOpen(use.harness, ids)}>{text}</Button>)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </td>
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </div>
  );
}
