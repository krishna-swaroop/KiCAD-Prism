import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import type { ViewHarness } from "../api";
import { mm } from "./model";

/** What the harness is made of; an item opens its panel. */
export function PartsTable({ harness, onSelect }: { harness: ViewHarness; onSelect: (ids: string[]) => void }) {
  if (!harness.bom.length) return <p className="p-6 text-center text-sm text-muted-foreground">No parts yet</p>;
  return (
    <div className="min-h-0 flex-1 overflow-auto">
      <table className="w-full text-xs" aria-label="Parts">
        <thead className="sticky top-0 bg-card text-left text-muted-foreground">
          <tr className="border-b [&>th]:px-3 [&>th]:py-1.5 [&>th]:font-medium"><th>Kind</th><th>Part</th><th>Description</th><th className="text-right">Quantity</th><th>Used by</th></tr>
        </thead>
        <tbody>
          {harness.bom.map((line, i) => (
            <tr key={i} className="border-b align-top [&>td]:px-3 [&>td]:py-1.5">
              <td className="capitalize">{line.kind}</td>
              <td className="font-mono">{line.mpn ?? <Badge variant="warning">Not chosen</Badge>}</td>
              <td>{[line.manufacturer, line.description].filter(Boolean).join(" · ")}</td>
              <td className="whitespace-nowrap text-right tabular-nums">
                {line.lengthMm === null && !line.unknownLengths ? line.quantity : [
                  line.lengthMm === null || (!line.lengthMm && line.unknownLengths) ? null : `${mm(line.lengthMm)} mm`, line.unknownLengths ? `${line.unknownLengths} of unknown length` : null,
                ].filter(Boolean).join(" + ")}
              </td>
              <td>
                <span className="flex flex-wrap gap-x-1">
                  {line.items.map((item) => <Button key={item} size="xs" variant="link" className="h-5 px-0.5 font-mono" onClick={() => onSelect([item.toLowerCase()])}>{item}</Button>)}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
