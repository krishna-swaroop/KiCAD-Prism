import type { ReactNode } from "react";


import { DefinitionRows } from "@/components/workspace/library-component-chrome";
import { Badge } from "@/components/ui/badge";

import type { SystemRecord, SystemView, ViewConnection, ViewFinding, ViewOccurrence, ViewPin } from "./api";
import { ConnectorProperties } from "./connector-properties";
import { ExportProperties } from "./export-properties";
import { SubportProperties } from "./subport-properties";

function sourceText(occurrence: ViewOccurrence): string {
  const source = occurrence.source as Record<string, unknown>;
  if (occurrence.kind === "board") return `${source.projectId} @ ${String(source.commit ?? "").slice(0, 12)}`;
  if (occurrence.kind === "device") return `${source.componentId} · ${source.revisionId}`;
  return `${source.systemId} · release ${source.release}`;
}

const SEVERITY_VARIANT = { error: "destructive", warning: "warning", info: "info" } as const;
const STATUS_VARIANT: Record<string, "success" | "warning" | "destructive"> = {
  mapped: "success", partial: "warning", unmapped: "warning",
};

function Heading({ children }: { children: React.ReactNode }) {
  return <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{children}</h3>;
}

function Findings({ findings, onSelect }: { findings: ViewFinding[]; onSelect?: (id: string) => void }) {
  if (findings.length === 0) return null;
  return (
    <section className="space-y-1.5">
      <Heading>Findings</Heading>
      <ul className="space-y-0.5">
        {findings.map((finding) => (
          <li key={finding.key}>
            <button type="button" disabled={!onSelect || !finding.items[0]}
              onClick={() => finding.items[0] && onSelect?.(finding.items[0])}
              className="flex w-full items-start gap-2 rounded px-1 py-1 text-left text-xs enabled:hover:bg-accent">
              <Badge variant={SEVERITY_VARIANT[finding.severity]} className="shrink-0">{finding.severity}</Badge>
              <span className="min-w-0 break-words">{finding.message}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function OccurrenceProperties({ occurrence, findings }: { occurrence: ViewOccurrence; findings: ViewFinding[] }) {
  return (
    <div className="space-y-4">
      <DefinitionRows rows={[
        { label: "Name", value: occurrence.name },
        { label: "Id", value: <span className="font-mono">{occurrence.id}</span> },
        { label: "Kind", value: occurrence.kind },
        { label: "Source", value: <span className="font-mono">{sourceText(occurrence)}</span> },
        { label: "Status", value: occurrence.status },
      ]} />
      {occurrence.connectors.length > 0 ? (
        <section className="space-y-1.5">
          <Heading>Connectors</Heading>
          <ul className="divide-y text-xs">
            {occurrence.connectors.map((connector) => (
              <li key={connector.name} className="grid grid-cols-[4rem_minmax(0,1fr)_3.5rem_2.5rem] gap-2 py-1.5">
                <span className="font-medium">{connector.name}</span>
                <span className="truncate text-muted-foreground">{connector.part?.mpn ?? connector.mpn ?? "—"}</span>
                <span className="text-muted-foreground">{connector.mount ?? "—"}</span>
                <span className="text-right tabular-nums">{connector.pinCount}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <Findings findings={findings} />
    </div>
  );
}

function pinCells(pin: ViewPin | null): [string, string] {
  return pin ? [pin.number, pin.net ?? ""] : ["", ""];
}

/** A b2b connection: its ends and basis, the pair data it used, and its pin table (§9 columns). */
function ConnectionProperties({ connection, names, findings }: {
  connection: ViewConnection; names: Map<string, string>; findings: ViewFinding[];
}) {
  const end = (e: ViewConnection["a"]) => `${names.get(e.occ) ?? e.occ} / ${e.conn}${e.subport ? ` / ${e.subport}` : ""}`;
  const rows: { status: string; a: ViewPin | null; b: ViewPin | null }[] = [
    ...connection.pins.map((row) => ({ status: "mapped", a: row.a, b: row.b })),
    ...connection.unpaired.map((u) => ({ status: "unpaired", a: u.side === "a" ? u.pin : null, b: u.side === "b" ? u.pin : null })),
  ];
  const pair = connection.pair;
  const gap = pair?.matedGapMm === null || pair?.matedGapMm === undefined
    ? "—"
    : `${pair.matedGapMm} mm${pair.matedGapTolMm !== null && pair.matedGapTolMm !== undefined ? ` ± ${pair.matedGapTolMm}` : ""}`;
  return (
    <div className="space-y-4">
      <DefinitionRows rows={[
        { label: "Kind", value: connection.kind === "b2b" ? "B2B" : connection.kind },
        { label: "A", value: end(connection.a) },
        { label: "B", value: end(connection.b) },
        { label: "Basis", value: connection.basis ?? "—" },
        { label: "Status", value: <Badge variant={STATUS_VARIANT[connection.status] ?? "outline"}>{connection.status}</Badge> },
      ]} />
      <section className="space-y-1.5">
        <Heading>Pair</Heading>
        <DefinitionRows rows={[
          { label: "Mated gap", value: pair ? gap : "—" },
          { label: "Key relation", value: pair?.keyRelation ?? "—" },
        ]} />
      </section>
      <section className="space-y-1.5">
        <Heading>{`Pins · ${connection.pins.length} mapped`}</Heading>
        {rows.length > 0 ? (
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
              const [an, anet] = pinCells(row.a);
              const [bn, bnet] = pinCells(row.b);
              return (
                <tr key={`${row.status}:${an}:${bn}`} className="align-top">
                  <td className="py-1 font-mono">{an}</td>
                  <td className="truncate py-1" title={anet}>{anet}</td>
                  <td className="py-1 font-mono">{bn}</td>
                  <td className="truncate py-1" title={bnet}>{bnet}</td>
                  <td className={row.status === "unpaired" ? "py-1 text-warning" : "py-1 text-muted-foreground"}>{row.status}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        ) : null}
      </section>
      <Findings findings={findings} />
    </div>
  );
}

interface SystemPropertiesProps {
  system: SystemRecord;
  view: SystemView | undefined;
  selected: string | null;
  onSelect: (id: string | null) => void;
  canEdit?: boolean;
  /** Apply ops at the shown revision; true when they were stored. */
  onApply?: (ops: Record<string, unknown>[]) => Promise<boolean>;
  /** Shown under the system's findings when nothing is selected. */
  children?: ReactNode;
}

const NO_APPLY = async () => false;

/** The properties rail: the selection, or the system and all its findings when nothing is selected. */
export function SystemProperties(props: SystemPropertiesProps) {
  const { system, view, selected, onSelect, canEdit = false, onApply = NO_APPLY, children } = props;
  const document = system.document;
  const occurrence = view?.occurrences.find((o) => o.id === selected);
  const connection = view?.connections.find((c) => c.id === selected);
  const subport = (document.subports ?? []).find((s) => s.id === selected);
  const exported = (document.exports ?? []).find((x) => x.id === selected);
  // A connector is selected as `occ/conn`.
  const [connOcc, connName] = selected?.includes("/") ? [selected.slice(0, selected.indexOf("/")), selected.slice(selected.indexOf("/") + 1)] : [null, null];
  const connectorOwner = view?.occurrences.find((o) => o.id === connOcc);
  const connector = connectorOwner?.connectors.find((c) => c.name === connName);
  const findings = (view?.findings ?? []).filter((f) => (selected ? f.items.includes(selected) : true));
  const names = new Map((view?.occurrences ?? []).map((o) => [o.id, o.name]));
  const title = occurrence?.name ?? connection?.id ?? subport?.name ?? exported?.name
    ?? (connector ? `${connectorOwner?.name} / ${connector.name}` : system.name);
  const portOf = (occ: string, conn: string) => view?.occurrences.find((o) => o.id === occ)?.connectors.find((c) => c.name === conn);
  return (
    <aside className="flex w-80 shrink-0 flex-col border-l bg-card" aria-label="Properties">
      <div className="flex h-10 items-center gap-2 border-b px-3 text-sm font-semibold">
        <span className="min-w-0 flex-1 truncate">{title}</span>
        {connection ? <Badge variant="outline">B2B</Badge> : null}
        {subport ? <Badge variant="outline">Sub-port</Badge> : null}
        {exported ? <Badge variant="outline">Export</Badge> : null}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {occurrence ? (
          <OccurrenceProperties occurrence={occurrence} findings={findings} />
        ) : connection ? (
          <ConnectionProperties connection={connection} names={names} findings={findings} />
        ) : connector && connectorOwner ? (
          <ConnectorProperties occ={connectorOwner.id} occName={connectorOwner.name} connector={connector} document={document}
            suggestions={(view?.subportSuggestions ?? []).filter((s) => s.occ === connectorOwner.id && s.conn === connector.name)}
            canEdit={canEdit} onApply={onApply} onSelect={onSelect} />
        ) : subport ? (
          <SubportProperties subport={subport} connector={portOf(subport.occ, subport.conn)} occName={names.get(subport.occ) ?? subport.occ}
            document={document}
            canEdit={canEdit} onApply={onApply} onSelect={onSelect} />
        ) : exported ? (
          <ExportProperties exported={exported} pins={view?.exports?.find((x) => x.id === exported.id)?.pins ?? []}
            names={new Map([...names, ...(document.subports ?? []).map((s) => [s.id, s.name] as const)])}
            canEdit={canEdit} onApply={onApply} onSelect={onSelect} />
        ) : (
          <div className="space-y-4">
            <DefinitionRows rows={[
              { label: "Id", value: <span className="font-mono">{system.id}</span> },
              { label: "Revision", value: String(system.revision) },
              { label: "Occurrences", value: view ? String(view.occurrences.length) : "—" },
              { label: "Connections", value: view ? String(view.connections.length) : "—" },
            ]} />
            <Findings findings={findings} onSelect={onSelect} />
            {children}
          </div>
        )}
      </div>
    </aside>
  );
}
