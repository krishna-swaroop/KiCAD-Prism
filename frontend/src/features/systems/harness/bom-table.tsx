import { Search } from "lucide-react";
import { useState } from "react";

import { AsyncSearchPicker } from "@/components/workspace/async-search-picker";
import { listComponents } from "@/components/workspace/catalog-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { CatalogComponent } from "@/types/catalog";

import type { DocumentHarness, ViewHarness, ViewHarnessBomLine } from "../api";
import { bomGroups } from "./connections";
import { assignOps, rankParts } from "./parts";
import { TD, TH, mm } from "./table-cells";
import { WireChip } from "./wire-chip";

/** A line's quantity; a length with no known part left blank for its `?`. */
function quantity(line: ViewHarnessBomLine): string {
  if (line.unit !== "mm") return String(line.quantity);
  return line.quantity || !line.unknownLength ? mm(line.quantity) : "";
}

type Op = Record<string, unknown>;

/** A line's part: typed, or picked from the catalog with parts of the line's harness role first. */
function PartCell({ line, disabled, onAssign }: { line: ViewHarnessBomLine; disabled: boolean; onAssign: (mpn: string | null) => void }) {
  const [picking, setPicking] = useState(false);
  const shown = line.mpn ?? "";
  const commit = (text: string) => {
    const next = text.trim();
    if (next !== shown) onAssign(next || null);
  };
  return (
    <span className="flex items-center gap-1">
      <Input key={shown} defaultValue={shown} disabled={disabled} aria-label={`${line.kind} part`}
        className="h-7 w-44 font-mono text-xs"
        onBlur={(event) => commit(event.currentTarget.value)}
        onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }} />
      {disabled ? null : (
        <AsyncSearchPicker<CatalogComponent>
          id={`part-${line.kind}-${line.refs.join("-")}`}
          open={picking}
          onOpenChange={setPicking}
          trigger={<Button variant="ghost" size="icon-xs" title="Catalog" aria-label={`Find ${line.kind} part`}><Search className="h-3 w-3" /></Button>}
          fetchPage={async (query, signal) => {
            const page = await listComponents(new URLSearchParams({ q: query, page_size: "20" }), signal);
            return { items: rankParts(page.items, line.kind), total: page.total };
          }}
          getKey={(c) => c.id}
          renderItem={(c) => (
            <span className="flex min-w-0 flex-col">
              <span className="truncate font-mono">{c.mpn}</span>
              <span className="truncate text-xs text-muted-foreground">
                {[c.manufacturer, c.extra_fields?.harness_role].filter(Boolean).join(" · ")}
              </span>
            </span>
          )}
          isSelected={(c) => c.mpn === line.mpn}
          onSelect={(c) => { setPicking(false); onAssign(c.mpn); }}
          searchPlaceholder="Search the catalog"
          listLabel="Parts"
          emptyMessage="No part matches"
          suggestQuery={line.mpn ?? undefined}
        />
      )}
    </span>
  );
}

/** The Parts view: the harness BOM by category, each line's part set on every item it counts. */
export function BomTable({ harness, shown, canEdit, onApply }: {
  harness: DocumentHarness | undefined; shown: ViewHarness; canEdit: boolean; onApply: (ops: Op[]) => Promise<boolean>;
}) {
  const assembly = new Map(shown.assemblies.map((a) => [a.id, a.name]));
  return (
    <table className="w-full text-sm">
      <thead className="sticky top-0 z-10 bg-card"><tr className="border-b">
        <th className={TH}>Part</th><th className={TH}>Assembly</th><th className={`${TH} text-right`}>Qty</th>
        <th className={TH}>Unit</th><th className={TH}>Refs</th>
      </tr></thead>
      {bomGroups(shown.bom).map(([category, lines]) => (
        <tbody key={category}>
          <tr className="border-b bg-muted/50">
            <td colSpan={5} className="px-2 py-1 text-xs font-medium text-muted-foreground">{`${category} · ${lines.length}`}</td>
          </tr>
          {lines.map((line) => (
            <tr key={`${line.kind}|${line.assembly}|${line.mpn}|${line.awg}|${line.colour}|${line.refs.join(",")}`} className="border-b">
              <td className={TD}>
                {line.kind === "wire" ? (
                  <span className="flex items-center gap-2">
                    <WireChip base={line.colour} />
                    <span className="capitalize">{line.colour ?? "—"}</span>
                    <span className="text-muted-foreground">{line.awg ? `${line.awg} AWG` : ""}</span>
                    <PartCell line={line} disabled={!canEdit || !harness}
                      onAssign={(mpn) => harness && void onApply(assignOps(harness, shown, line, mpn))} />
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <PartCell line={line} disabled={!canEdit || !harness}
                      onAssign={(mpn) => harness && void onApply(assignOps(harness, shown, line, mpn))} />
                    <span className="text-muted-foreground">{line.kind}</span>
                  </span>
                )}
              </td>
              <td className={TD}>{line.assembly ? assembly.get(line.assembly) ?? line.assembly : "—"}</td>
              <td className={`${TD} text-right font-mono`}>
                {quantity(line)}
                {line.unknownLength ? <span className="text-warning">{line.quantity ? ` +${line.unknownLength}?` : "?"}</span> : null}
              </td>
              <td className={TD}>{line.unit}</td>
              <td className={`${TD} font-mono`}>{line.refs.join(" ")}</td>
            </tr>
          ))}
        </tbody>
      ))}
    </table>
  );
}
