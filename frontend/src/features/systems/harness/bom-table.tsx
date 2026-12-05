import type { ViewHarness, ViewHarnessBomLine } from "../api";
import { bomGroups } from "./connections";
import { TD, TH, mm } from "./table-cells";
import { WireChip } from "./wire-chip";

/** A line's quantity; a length with no known part left blank for its `?`. */
function quantity(line: ViewHarnessBomLine): string {
  if (line.unit !== "mm") return String(line.quantity);
  return line.quantity || !line.unknownLength ? mm(line.quantity) : "";
}

/** The Parts view: the harness BOM in Connectors, Terminals, Wires, Cables and Splices. */
export function BomTable({ shown }: { shown: ViewHarness }) {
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
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <span className="font-mono">{line.mpn ?? "—"}</span>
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
