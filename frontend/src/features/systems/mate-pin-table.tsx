import { Fragment, useState } from "react";

import { traceId, type ViewConnection, type ViewPin } from "./api";
import { acceptFindingOps, NoteField } from "./findings-list";
import { PinNumber } from "./port-parts";

/** Both pins are on nets, and the nets' short names differ. */
export function renamed(a: ViewPin, b: ViewPin): boolean {
  const name = (net: string | null) => (net ?? "").split("/").pop()!.toLowerCase();
  return Boolean(a.net && b.net && !a.net.toLowerCase().startsWith("unconnected-") && !b.net.toLowerCase().startsWith("unconnected-")
    && name(a.net) !== name(b.net));
}

/** The key that accepts one renamed pin of a connection, by its A side's pin (as the engine reads it). */
export function pinRenamedKey(connection: ViewConnection, number: string): string {
  return `mate.pin-renamed:${connection.id}/${connection.a.conn}/${number}`;
}

function cells(pin: ViewPin | null): [string, string] {
  return pin ? [pin.number, pin.net ?? ""] : ["", ""];
}

type Row = { status: "mapped" | "renamed" | "accepted" | "unpaired"; a: ViewPin | null; b: ViewPin | null; note?: string };

/** A mate's pin rows: mapped, renamed (accept each with a note), accepted (reopen), unpaired. Pin numbers trace. */
export function MatePinTable({ connection, accepted, canEdit, onApply, onSelect }: {
  connection: ViewConnection;
  accepted: { key: string; note: string }[];
  canEdit: boolean;
  onApply: (ops: Record<string, unknown>[]) => Promise<boolean>;
  onSelect: (id: string) => void;
}) {
  const [noting, setNoting] = useState<string | null>(null);
  const notes = new Map(accepted.map((f) => [f.key, f.note]));
  const rows: Row[] = [];
  for (const row of connection.pins) {
    const note = notes.get(pinRenamedKey(connection, row.a.number));
    const status = !renamed(row.a, row.b) ? "mapped" : note !== undefined ? "accepted" : "renamed";
    rows.push({ status, a: row.a, b: row.b, note });
  }
  for (const u of connection.unpaired) rows.push({ status: "unpaired", a: u.side === "a" ? u.pin : null, b: u.side === "b" ? u.pin : null });
  if (rows.length === 0) return null;
  const status = (row: Row, an: string) => {
    const key = pinRenamedKey(connection, an);
    if (canEdit && row.status === "renamed") {
      return <button type="button" className="text-warning hover:underline" onClick={() => setNoting(key)}>renamed</button>;
    }
    if (canEdit && row.status === "accepted") {
      return (
        <button type="button" className="text-muted-foreground hover:underline" title={row.note}
          onClick={() => void onApply(acceptFindingOps(key, null))}>accepted</button>
      );
    }
    const tone = row.status === "mapped" || row.status === "accepted" ? "text-muted-foreground" : "text-warning";
    return <span className={tone} title={row.note}>{row.status}</span>;
  };
  return (
    <table className="w-full table-fixed text-xs">
      <thead className="text-left text-muted-foreground">
        <tr>
          <th className="w-10 font-medium">A</th>
          <th className="font-medium">Net</th>
          <th className="w-10 font-medium">B</th>
          <th className="font-medium">Net</th>
          <th className="w-16 font-medium">Status</th>
        </tr>
      </thead>
      <tbody className="divide-y">
        {rows.map((row) => {
          const [an, anet] = cells(row.a);
          const [bn, bnet] = cells(row.b);
          const key = pinRenamedKey(connection, an);
          return (
            <Fragment key={`${row.status}:${an}:${bn}`}>
              <tr className="align-top">
                <td className="py-1 font-mono">
                  <PinNumber number={an} onTrace={(n) => onSelect(traceId(connection.a.occ, connection.a.conn, n))} />
                </td>
                <td className="truncate py-1" title={anet}>{anet}</td>
                <td className="py-1 font-mono">
                  <PinNumber number={bn} onTrace={(n) => onSelect(traceId(connection.b.occ, connection.b.conn, n))} />
                </td>
                <td className="truncate py-1" title={bnet}>{bnet}</td>
                <td className="py-1">{status(row, an)}</td>
              </tr>
              {noting === key && row.status === "renamed" ? (
                <tr>
                  <td colSpan={5}>
                    <NoteField onCancel={() => setNoting(null)} onSubmit={(note) => onApply(acceptFindingOps(key, note))} />
                  </td>
                </tr>
              ) : null}
            </Fragment>
          );
        })}
      </tbody>
    </table>
  );
}
