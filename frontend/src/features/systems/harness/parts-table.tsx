import { useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import type { BomUse, SystemBomLine, ViewHarness } from "../api";
import { mm } from "./model";
import { itemRuns, kindName, kinds } from "./parts";

const amount = ({ quantity, lengthMm, unknownLengths }: Pick<BomUse, "quantity" | "lengthMm" | "unknownLengths">) => (lengthMm === null && !unknownLengths ? String(quantity) : [
  lengthMm === null || (!lengthMm && unknownLengths) ? null : `${mm(lengthMm)} mm`, unknownLengths ? `${unknownLengths} without length` : null,
].filter(Boolean).join(" + "));

/** The harness's own parts, as lines of a system that has only it. */
export const ownParts = (h: ViewHarness): SystemBomLine[] => h.bom.map(({ items, ...line }) => ({
  ...line, uses: [{ harness: h.id, quantity: line.quantity, lengthMm: line.lengthMm, unknownLengths: line.unknownLengths, items: items.map((name) => ({ id: name.toLowerCase(), name })) }],
}));

/** What to buy and cut. With `names` it says what each harness takes; items open where they are. */
export function PartsTable({ lines, reading = false, names, onOpen }: { lines: SystemBomLine[]; /** Boards are still being read, so more may come. */ reading?: boolean; names?: ReadonlyMap<string, string>; /** `harness` is null for what belongs to none. */ onOpen: (harness: string | null, ids: string[]) => void }) {
  const [open, setOpen] = useState(false);
  const lacking = lines.filter((l) => l.mpn === null).length;
  const only = open && lacking > 0;
  if (!lines.length) return <p className="p-6 text-center text-sm text-muted-foreground">{reading ? "Reading boards" : "No parts yet"}</p>;
  return (
    <div className="min-h-0 flex-1 overflow-auto">
      <table className="w-full text-xs" aria-label="Parts">
        <thead className="sticky top-0 z-10 bg-card text-left text-muted-foreground">
          <tr className="h-10 border-b [&>th]:px-4 [&>th]:font-medium">
            <th className="w-72">
              <span className="flex items-center gap-2">
                Part
                {lacking ? <Button size="xs" variant={only ? "secondary" : "ghost"} className="text-warning-text" aria-pressed={only} onClick={() => setOpen(!only)}>{`${lacking} not chosen`}</Button> : null}
              </span>
            </th>
            <th>Description</th><th className="w-52 text-right">Quantity</th><th className="w-2/5">Used by</th>
          </tr>
        </thead>
        {kinds(only ? lines.filter((l) => l.mpn === null) : lines).map(({ kind, lines: own }) => (
          <tbody key={kind} aria-label={kindName(kind)}>
            <tr className="border-b bg-muted/40"><th colSpan={4} scope="rowgroup" className="px-4 py-1.5 text-left font-semibold">{kindName(kind)}</th></tr>
            {own.map((line, i) => (
              <tr key={i} className="border-b align-top [&>td]:px-4 [&>td]:py-2">
                <td className={cn("break-all", line.mpn === null ? "text-warning-text" : "font-mono")}>{line.mpn ?? "Not chosen"}</td>
                <td>{[line.manufacturer, line.description].filter(Boolean).join(" · ")}</td>
                <td className="text-right font-medium tabular-nums">{amount(line)}</td>
                <td>
                  <ul className="space-y-0.5">
                    {line.uses.map((use) => (
                      <li key={use.harness ?? ""} className="flex items-baseline gap-2">
                        {names && use.harness ? <span className="w-28 shrink-0 truncate" title={names.get(use.harness)}>{names.get(use.harness) ?? use.harness}</span> : null}
                        {names && use.harness && line.uses.length > 1 ? <span className="shrink-0 tabular-nums text-muted-foreground">{line.lengthMm === null ? `×${use.quantity}` : amount(use)}</span> : null}
                        <span className="flex flex-wrap gap-x-1">
                          {itemRuns(use.items).map(({ text, ids }) => <Button key={ids[0]} size="xs" variant="link" className="h-4 px-0.5 font-mono" onClick={() => onOpen(use.harness, ids)}>{text}</Button>)}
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
