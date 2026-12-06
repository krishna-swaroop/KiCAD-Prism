import { ArrowDown, ArrowUp, TriangleAlert } from "lucide-react";
import { useState } from "react";

import type { ViewHarness } from "../api";
import { connRows, sortRows, type ConnColumn, type ConnRow, type ConnSort, type Endpoint } from "./connections";
import { TD, TH, mm } from "./table-cells";
import { WireChip } from "./wire-chip";
import { adds, toggleWire, wiresOf } from "./multi";

function Conductor({ row }: { row: ConnRow }) {
  const base = row.colour?.base ?? null;
  return (
    <span className="flex items-center gap-2">
      <WireChip base={base} stripe={row.colour?.stripe} />
      <span className="rounded border px-1 font-mono text-xs">{row.ref}</span>
      <span className="capitalize">{row.colour ? (row.colour.stripe ? `${row.colour.base}/${row.colour.stripe}` : row.colour.base) : "—"}</span>
      <span className="text-muted-foreground">{row.awg ? `${row.awg} AWG` : ""}</span>
    </span>
  );
}

function End({ at }: { at: Endpoint }) {
  return (
    <span title={at.title}>
      <span className="font-mono">{at.label}</span>
      {at.signal ? <span className="text-muted-foreground">{` (${at.signal})`}</span> : null}
    </span>
  );
}

const COLUMNS: [ConnColumn, string][] = [
  ["conductor", "Conductor"], ["part", "Part"], ["from", "From"], ["to", "To"], ["cable", "Cable"],
  ["group", "Group"], ["net", "Net"], ["length", "Length"],
];

/** The Connections view: the wiring table, one row per wire, sortable by any column. */
export function WiresTable({ shown, selected, onSelect }: {
  shown: ViewHarness; selected: string | null; onSelect: (item: string | null) => void;
}) {
  const picked = new Set(wiresOf(selected, shown.wires));
  const [sort, setSort] = useState<ConnSort>({ column: "id", descending: false });
  const rows = sortRows(connRows(shown), sort);
  const Arrow = sort.descending ? ArrowDown : ArrowUp;
  return (
    <table className="w-full text-sm">
      <thead className="sticky top-0 z-10 bg-card"><tr className="border-b">
        {COLUMNS.map(([column, label]) => (
          <th key={column} className={column === "length" ? `${TH} text-right` : TH}
            aria-sort={sort.column === column ? (sort.descending ? "descending" : "ascending") : undefined}>
            <button type="button" className="inline-flex items-center gap-1 hover:text-foreground"
              onClick={() => setSort({ column, descending: sort.column === column && !sort.descending })}>
              {label}
              {sort.column === column ? <Arrow className="h-3 w-3" /> : null}
            </button>
          </th>
        ))}
      </tr></thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.id} aria-selected={picked.has(row.id)} className="border-b hover:bg-accent/60 aria-selected:bg-accent">
            <td className={TD}>
              <button type="button" className="hover:underline"
                onClick={(event) => onSelect(adds(event) ? toggleWire(selected, row.id, shown.wires) : row.id)}>
                <Conductor row={row} />
              </button>
            </td>
            <td className={`${TD} font-mono`}>{row.part ?? ""}</td>
            <td className={TD}><End at={row.from} /></td>
            <td className={TD}><End at={row.to} /></td>
            <td className={`${TD} font-mono`} title={row.twisted.join(" ") || undefined}>{row.cable}</td>
            <td className={TD}>{row.group}</td>
            <td className={`${TD} font-mono`}>
              <span className="inline-flex items-center gap-1.5">
                {row.net ?? "—"}
                {row.mismatch ? <span title={row.mismatch}><TriangleAlert className="h-3.5 w-3.5 text-warning" aria-label={row.mismatch} /></span> : null}
              </span>
            </td>
            <td className={`${TD} text-right font-mono`}>{row.lengthMm === null ? "—" : `${mm(row.lengthMm)} mm`}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
