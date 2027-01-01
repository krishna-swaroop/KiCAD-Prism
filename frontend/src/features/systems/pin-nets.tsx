import { cn } from "@/lib/utils";

import type { PinNets } from "./api";
import { NetName } from "./net-name";

/** Pins with the two nets each has, by where it has them. */
export function NetsTable({ heads, rows, className }: { heads: [string, string]; rows: readonly { number: string; nets: [string | null, string | null] }[]; className?: string }) {
  return (
    <div className={cn("max-h-48 max-w-2xl overflow-auto rounded-md border", className)}>
      <table className="w-full text-left text-xs">
        <thead className="sticky top-0 bg-card text-muted-foreground"><tr className="border-b"><th className="px-2 py-1 font-medium">Pin</th>{heads.map((head) => <th key={head} className="px-2 py-1 font-medium">{head}</th>)}</tr></thead>
        <tbody className="font-mono">
          {rows.map((row) => (
            <tr key={row.number} className="border-b last:border-b-0">
              <td className="px-2 py-1 align-top">{row.number}</td>
              {row.nets.map((net, i) => <td key={heads[i]} className="px-2 py-1 align-top">{net ? <NetName>{net}</NetName> : <span className="font-sans text-muted-foreground">Unconnected</span>}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Pins whose net the schematic and the PCB do not agree on. */
export const PinNetsTable = ({ pins }: { pins: readonly PinNets[] }) => (
  <NetsTable heads={["Schematic", "PCB"]} rows={pins.map((p) => ({ number: p.number, nets: [p.schematic, p.pcb.join(", ")] }))} />
);
