import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import type { ViewFinding, ViewHarness } from "../api";
import { insulation } from "./geometry";

type Op = Record<string, unknown>;
const SEVERITY_VARIANT = { error: "destructive", warning: "warning", info: "info" } as const;

function mm(value: number | null): string {
  return value === null ? "—" : String(Math.round(value));
}

function Swatch({ base, stripe }: { base: string; stripe?: string | null }) {
  return (
    <span className="inline-block h-2.5 w-5 shrink-0 rounded-sm border align-middle"
      style={{ background: stripe ? `linear-gradient(${insulation(base)} 60%, ${insulation(stripe)} 60%)` : insulation(base) }} />
  );
}

const TH = "px-2 py-1 text-left font-medium text-muted-foreground";
const TD = "px-2 py-1";

/** The inner item a harness finding is about, from its key (`code:h1/e1`). */
export function findingItem(finding: ViewFinding, harness: string): string | null {
  const at = finding.key.indexOf(`:${harness}/`);
  return at < 0 ? null : finding.key.slice(at + harness.length + 2);
}

/** The editor's bottom tabs (PHASE2-DESIGN §6): Wires, BOM and Findings. */
export function HarnessTables({ shown, findings, selected, canEdit, names, onSelect, onApply }: {
  shown: ViewHarness | undefined;
  findings: ViewFinding[];
  selected: string | null;
  canEdit: boolean;
  names: Map<string, string>;
  onSelect: (item: string | null) => void;
  onApply: (ops: Op[]) => Promise<boolean>;
}) {
  const [open, setOpen] = useState(true);
  const [tab, setTab] = useState("wires");
  if (!shown) return null;
  const where = (end: { end: string; occ: string; conn: string; cavity: string }) =>
    `${names.get(end.occ) ?? end.occ} ${end.conn}.${end.cavity}`;

  return (
    <Tabs value={tab} onValueChange={(t) => { setTab(t); setOpen(true); }}
      className="flex shrink-0 flex-col gap-0 border-t bg-card" aria-label="Harness tables">
      <div className="flex h-9 items-center gap-2 px-2">
        <TabsList className="h-7">
          <TabsTrigger value="wires" className="text-xs">{`Wires · ${shown.wires.length}`}</TabsTrigger>
          <TabsTrigger value="bom" className="text-xs">{`BOM · ${shown.bom.length}`}</TabsTrigger>
          <TabsTrigger value="findings" className="text-xs">{`Findings · ${findings.length}`}</TabsTrigger>
        </TabsList>
        <span className="flex-1" />
        <Button variant="ghost" size="icon-sm" title={open ? "Collapse" : "Expand"} aria-label={open ? "Collapse" : "Expand"}
          onClick={() => setOpen((o) => !o)}>
          {open ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
        </Button>
      </div>
      {open ? (
        <div className="h-52 overflow-auto border-t text-xs">
          <TabsContent value="wires" className="m-0">
            <table className="w-full">
              <thead className="sticky top-0 bg-card"><tr>
                <th className={TH}>Wire</th><th className={TH}>Signal</th><th className={TH}>From</th><th className={TH}>To</th>
                <th className={TH}>AWG</th><th className={TH}>Colour</th><th className={TH}>Twist</th>
                <th className={TH}>Route</th><th className={`${TH} text-right`}>mm</th>
              </tr></thead>
              <tbody>
                {shown.wires.map((w) => (
                  <tr key={w.id} aria-selected={selected === w.id} className="border-t hover:bg-accent aria-selected:bg-accent">
                    <td className={`${TD} font-mono`}>
                      <button type="button" className="hover:underline" onClick={() => onSelect(w.id)}>{w.id}</button>
                    </td>
                    <td className={TD}>{w.signal}</td>
                    <td className={TD}>{where(w.a)}</td>
                    <td className={TD}>{where(w.b)}</td>
                    <td className={TD}>{w.awg ?? "—"}</td>
                    <td className={TD}>
                      {w.colour ? <span className="flex items-center gap-1.5"><Swatch base={w.colour.base} stripe={w.colour.stripe} />
                        {w.colour.stripe ? `${w.colour.base}/${w.colour.stripe}` : w.colour.base}</span> : "—"}
                    </td>
                    <td className={TD}>{w.twist ?? ""}</td>
                    <td className={`${TD} font-mono`}>{w.route?.join(" ") ?? "—"}</td>
                    <td className={`${TD} text-right font-mono`}>{mm(w.lengthMm)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TabsContent>
          <TabsContent value="bom" className="m-0">
            <table className="w-full">
              <thead className="sticky top-0 bg-card"><tr>
                <th className={TH}>Assembly</th><th className={TH}>Kind</th><th className={TH}>MPN</th>
                <th className={`${TH} text-right`}>Qty</th><th className={TH}>Unit</th><th className={TH}>Refs</th>
              </tr></thead>
              <tbody>
                {shown.bom.map((line) => (
                  <tr key={`${line.assembly}|${line.kind}|${line.mpn}|${line.refs.join(",")}`} className="border-t">
                    <td className={`${TD} font-mono`}>{line.assembly ?? "—"}</td>
                    <td className={TD}>
                      {line.kind === "wire" ? `wire ${line.awg ?? "—"} AWG${line.colour ? ` ${line.colour}` : ""}` : line.kind}
                    </td>
                    <td className={`${TD} font-mono`}>{line.mpn ?? "—"}</td>
                    <td className={`${TD} text-right font-mono`}>
                      {line.unit === "mm" ? mm(line.quantity) : line.quantity}
                      {line.unknownLength ? <span className="text-warning">{` +${line.unknownLength}?`}</span> : null}
                    </td>
                    <td className={TD}>{line.unit}</td>
                    <td className={`${TD} font-mono`}>{line.refs.join(" ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TabsContent>
          <TabsContent value="findings" className="m-0">
            <ul>
              {findings.map((f) => {
                const item = findingItem(f, shown.id);
                const op = f.action?.op;
                return (
                  <li key={f.key} className="flex items-center gap-2 border-t px-2 py-1">
                    <Badge variant={SEVERITY_VARIANT[f.severity]} className="shrink-0">{f.severity}</Badge>
                    <button type="button" className="min-w-0 flex-1 truncate text-left enabled:hover:underline" disabled={!item}
                      onClick={() => item && onSelect(item)}>{f.message}</button>
                    {op && canEdit ? (
                      <Button variant="outline" size="xs" onClick={() => void onApply([op])}>Apply</Button>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </TabsContent>
        </div>
      ) : null}
    </Tabs>
  );
}
