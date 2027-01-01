import type { PinNets } from "./api";
import { NetName } from "./net-name";

/** Pins whose net the schematic and the PCB do not agree on. */
export function PinNetsTable({ pins }: { pins: readonly PinNets[] }) {
  return (
    <div className="max-h-48 max-w-2xl overflow-auto rounded-md border">
      <table className="w-full text-left text-xs">
        <thead className="sticky top-0 bg-card text-muted-foreground"><tr className="border-b"><th className="px-2 py-1 font-medium">Pin</th><th className="px-2 py-1 font-medium">Schematic</th><th className="px-2 py-1 font-medium">PCB</th></tr></thead>
        <tbody className="font-mono">
          {pins.map((p) => (
            <tr key={p.number} className="border-b last:border-b-0">
              <td className="px-2 py-1 align-top">{p.number}</td>
              {[p.schematic, p.pcb.join(", ")].map((net, i) => <td key={i ? "pcb" : "schematic"} className="px-2 py-1 align-top">{net ? <NetName>{net}</NetName> : <span className="font-sans text-muted-foreground">Unconnected</span>}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
