import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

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

const TH = "px-2 py-1.5 text-left font-medium text-muted-foreground";
const TD = "px-2 py-1.5 whitespace-nowrap";

/** The inner item a harness finding is about, from its key (`code:h1/e1`). */
export function findingItem(finding: ViewFinding, harness: string): string | null {
  const at = finding.key.indexOf(`:${harness}/`);
  return at < 0 ? null : finding.key.slice(at + harness.length + 2);
}

type Where = (end: { end: string; occ: string; conn: string; cavity: string }) => string;

/** The Connections view: one row per wire. */
export function WiresTable({ shown, selected, where, onSelect }: {
  shown: ViewHarness; selected: string | null; where: Where; onSelect: (item: string) => void;
}) {
  return (
    <table className="w-full text-sm">
      <thead className="sticky top-0 z-10 bg-card"><tr className="border-b">
        <th className={TH}>Wire</th><th className={TH}>Signal</th><th className={TH}>From</th><th className={TH}>To</th>
        <th className={TH}>AWG</th><th className={TH}>Colour</th><th className={TH}>Twist</th>
        <th className={TH}>Net</th><th className={`${TH} text-right`}>mm</th>
      </tr></thead>
      <tbody>
        {shown.wires.map((w) => (
          <tr key={w.id} aria-selected={selected === w.id} className="border-b hover:bg-accent/60 aria-selected:bg-accent">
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
            <td className={`${TD} font-mono`}>{w.net ?? "—"}</td>
            <td className={`${TD} text-right font-mono`}>{mm(w.lengthMm)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const KIND_ORDER = ["housing", "contact", "backshell", "plug", "receptacle", "wire"];

function rank(kind: string): number {
  return KIND_ORDER.includes(kind) ? KIND_ORDER.indexOf(kind) : KIND_ORDER.length;
}

/** The Parts view: the harness BOM, grouped by kind. */
export function BomTable({ shown }: { shown: ViewHarness }) {
  const byKind = new Map<string, ViewHarness["bom"]>();
  for (const line of shown.bom) byKind.set(line.kind, [...(byKind.get(line.kind) ?? []), line]);
  const kinds = [...byKind.keys()].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
  return (
    <table className="w-full text-sm">
      <thead className="sticky top-0 z-10 bg-card"><tr className="border-b">
        <th className={TH}>MPN</th><th className={TH}>Assembly</th><th className={`${TH} text-right`}>Qty</th>
        <th className={TH}>Unit</th><th className={TH}>Refs</th>
      </tr></thead>
      {kinds.map((kind) => (
        <tbody key={kind}>
          <tr className="border-b bg-muted/50"><td colSpan={5} className="px-2 py-1 text-xs font-medium text-muted-foreground">{kind}</td></tr>
          {byKind.get(kind)!.map((line) => (
            <tr key={`${line.assembly}|${line.mpn}|${line.awg}|${line.colour}|${line.refs.join(",")}`} className="border-b">
              <td className={`${TD} font-mono`}>
                {line.kind === "wire" ? `${line.awg ?? "—"} AWG${line.colour ? ` ${line.colour}` : ""}` : line.mpn ?? "—"}
              </td>
              <td className={`${TD} font-mono`}>{line.assembly ?? "—"}</td>
              <td className={`${TD} text-right font-mono`}>
                {line.unit === "mm" ? mm(line.quantity) : line.quantity}
                {line.unknownLength ? <span className="text-warning">{` +${line.unknownLength}?`}</span> : null}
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

/** The harness's findings, each with its fix when it has one. */
export function FindingsList({ shown, findings, canEdit, onSelect, onApply }: {
  shown: ViewHarness; findings: ViewFinding[]; canEdit: boolean; onSelect: (item: string) => void; onApply: (ops: Op[]) => Promise<boolean>;
}) {
  return (
    <ul className="text-xs">
      {findings.map((f) => {
        const item = findingItem(f, shown.id);
        const op = f.action?.op;
        return (
          <li key={f.key} className="flex items-center gap-2 border-t px-2 py-1 first:border-t-0">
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
  );
}
