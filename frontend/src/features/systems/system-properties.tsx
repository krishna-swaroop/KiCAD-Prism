import type { ReactNode } from "react";


import { DefinitionRows } from "@/components/workspace/library-component-chrome";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { ResizablePanel } from "@/components/ui/resizable-panel";

import type {
  DocumentHarness, MateSuggestion, Placement, SystemRecord, SystemView, ViewConnection, ViewFinding, ViewHarness, ViewOccurrence, ViewPin,
} from "./api";
import { traceId } from "./api";
import { ConnectorProperties } from "./connector-properties";
import { MatePair } from "./mate-pair";
import { MateSuggestionProperties, netsText } from "./mate-suggestion-properties";
import { ExportProperties } from "./export-properties";
import { FindingsList } from "./findings-list";
import { PoseFields } from "./pose-fields";
import { PathwayList } from "./pathway-list";
import { NameField, PinNumber } from "./port-parts";
import { SubportProperties } from "./subport-properties";

function sourceText(occurrence: ViewOccurrence): string {
  const source = occurrence.source as Record<string, unknown>;
  if (occurrence.kind === "board") return `${source.projectId} @ ${String(source.commit ?? "").slice(0, 12)}`;
  if (occurrence.kind === "device") return `${source.componentId} · ${source.revisionId}`;
  return `${source.systemId} · release ${source.release}`;
}

const STATUS_VARIANT: Record<string, "success" | "warning" | "destructive"> = {
  mapped: "success", partial: "warning", unmapped: "warning",
};

/** Suggestions by group, then most nets agreeing first. */
function byAgreement(suggestions: MateSuggestion[]): MateSuggestion[] {
  const ratio = (x: MateSuggestion) => (x.nets?.compared ? x.nets.agree / x.nets.compared : -1);
  return [...suggestions].sort((p, q) => p.group - q.group || ratio(q) - ratio(p));
}

function Heading({ children }: { children: React.ReactNode }) {
  return <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{children}</h3>;
}

function OccurrenceProperties({ occurrence, findings, canEdit, onApply, onSelect, placement }: {
  occurrence: ViewOccurrence; findings: ViewFinding[]; canEdit: boolean; onSelect: (id: string) => void;
  onApply: (ops: Record<string, unknown>[]) => Promise<boolean>; placement: Placement | null | undefined;
}) {
  const follow = occurrence.kind === "board" && occurrence.source.follow === true;
  return (
    <div className="space-y-4">
      <NameField key={occurrence.name} value={occurrence.name} disabled={!canEdit}
        onSave={(name) => void onApply([{ op: "rename-occurrence", id: occurrence.id, name }])} />
      <DefinitionRows rows={[
        { label: "Id", value: <span className="font-mono">{occurrence.id}</span> },
        { label: "Kind", value: occurrence.kind },
        { label: "Source", value: <span className="font-mono">{sourceText(occurrence)}</span> },
        ...(occurrence.kind === "board" ? [{ label: "Follow", value: (
          <Switch aria-label="Follow branch" checked={follow} disabled={!canEdit}
            onCheckedChange={(checked) => void onApply([{ op: "set-follow", id: occurrence.id, follow: checked }])} />
        ) }] : []),
        { label: "Status", value: occurrence.status },
      ]} />
      {occurrence.connectors.length > 0 ? (
        <section className="space-y-1.5">
          <Heading>Connectors</Heading>
          <ul className="divide-y text-xs">
            {occurrence.connectors.map((connector) => (
              <li key={connector.name}>
                <button type="button" onClick={() => onSelect(`${occurrence.id}/${connector.name}`)}
                  className="grid w-full grid-cols-[4rem_minmax(0,1fr)_3.5rem_2.5rem] gap-2 rounded py-1.5 text-left hover:bg-accent">
                  <span className="font-medium">{connector.name}</span>
                  <span className="truncate text-muted-foreground">{connector.part?.mpn ?? connector.mpn ?? "—"}</span>
                  <span className="text-muted-foreground">{connector.mount ?? "—"}</span>
                  <span className="text-right tabular-nums">{connector.pinCount}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <PoseFields occ={occurrence.id} placement={placement} canEdit={canEdit} onApply={onApply} />
      <FindingsList findings={findings} canEdit={canEdit} onApply={onApply} />
    </div>
  );
}

/** Both pins are on nets, and the nets' short names differ. */
export function renamed(a: ViewPin, b: ViewPin): boolean {
  const name = (net: string | null) => (net ?? "").split("/").pop()!.toLowerCase();
  return Boolean(a.net && b.net && !a.net.toLowerCase().startsWith("unconnected-") && !b.net.toLowerCase().startsWith("unconnected-")
    && name(a.net) !== name(b.net));
}

function pinCells(pin: ViewPin | null): [string, string] {
  return pin ? [pin.number, pin.net ?? ""] : ["", ""];
}

/** A b2b connection: its ends and basis, the pair data it used, and its pin table (§9 columns). */
function ConnectionProperties({ connection, names, findings, pair, canEdit, onApply, onSelect }: {
  connection: ViewConnection; names: Map<string, string>; findings: ViewFinding[]; pair: ReactNode;
  canEdit: boolean; onApply: (ops: Record<string, unknown>[]) => Promise<boolean>; onSelect: (id: string) => void;
}) {
  const end = (e: ViewConnection["a"]) => `${names.get(e.occ) ?? e.occ} / ${e.conn}${e.subport ? ` / ${e.subport}` : ""}`;
  const rows: { status: string; a: ViewPin | null; b: ViewPin | null }[] = [
    ...connection.pins.map((row) => ({ status: renamed(row.a, row.b) ? "renamed" : "mapped", a: row.a, b: row.b })),
    ...connection.unpaired.map((u) => ({ status: "unpaired", a: u.side === "a" ? u.pin : null, b: u.side === "b" ? u.pin : null })),
  ];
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
        {pair}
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
                  <td className="py-1 font-mono">
                    <PinNumber number={an} onTrace={(n) => onSelect(traceId(connection.a.occ, connection.a.conn, n))} />
                  </td>
                  <td className="truncate py-1" title={anet}>{anet}</td>
                  <td className="py-1 font-mono">
                    <PinNumber number={bn} onTrace={(n) => onSelect(traceId(connection.b.occ, connection.b.conn, n))} />
                  </td>
                  <td className="truncate py-1" title={bnet}>{bnet}</td>
                  <td className={row.status === "mapped" ? "py-1 text-muted-foreground" : "py-1 text-warning"}>{row.status}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        ) : null}
      </section>
      <FindingsList findings={findings} canEdit={canEdit} onApply={onApply} />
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
  /** The viewer may write the catalog: a mate's pair data is editable in place (D29). */
  canPair?: boolean;
  /** A mate just drawn: offer to pair its parts when they are not paired. */
  offerPair?: string | null;
  /** The pair offer was closed. */
  onPairOffered?: () => void;
  /** The catalog changed under the view. */
  onCatalogChanged?: () => void;
  /** Open a harness's editor tab. */
  onOpenHarness?: (id: string) => void;
  /** Shown under the system's findings when nothing is selected. */
  children?: ReactNode;
}

const NO_APPLY = async () => false;

/** The system's harnesses with their counts; a click opens one's editor. Draw one with the Harness tool (W). */
function HarnessList({ harnesses, documentHarnesses, findings, onOpen }: {
  harnesses: ViewHarness[]; documentHarnesses: DocumentHarness[]; findings: ViewFinding[]; onOpen?: (id: string) => void;
}) {
  if (!documentHarnesses.length) return null;
  const derived = new Map(harnesses.map((h) => [h.id, h]));
  return (
    <section className="space-y-1.5" aria-label="Harnesses">
      <Heading>{`Harnesses · ${documentHarnesses.length}`}</Heading>
      <ul className="space-y-0.5 text-xs">
        {documentHarnesses.map((h) => {
          const open = findings.filter((f) => !f.accepted && f.items.includes(h.id) && f.severity !== "info").length;
          return (
            <li key={h.id}>
              <button type="button" disabled={!onOpen} onClick={() => onOpen?.(h.id)}
                className="flex w-full items-center gap-2 rounded px-1 py-1 text-left enabled:hover:bg-accent">
                <span className="min-w-0 flex-1 truncate">{h.name}</span>
                <span className="tabular-nums text-muted-foreground">
                  {`${h.ends.length} · ${derived.get(h.id)?.wires.length ?? h.wires.length}`}
                </span>
                {open ? <Badge variant="warning">{open}</Badge> : null}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** The properties rail: the selection, or the system and all its findings when nothing is selected. */
export function SystemProperties(props: SystemPropertiesProps) {
  const { system, view, selected, onSelect, canEdit = false, onApply = NO_APPLY, canPair = false, offerPair = null,
    onPairOffered, onCatalogChanged = () => undefined, onOpenHarness, children } = props;
  const document = system.document;
  const occurrence = view?.occurrences.find((o) => o.id === selected);
  const connection = view?.connections.find((c) => c.id === selected);
  const subport = (document.subports ?? []).find((s) => s.id === selected);
  const exported = (document.exports ?? []).find((x) => x.id === selected);
  const suggestions = view?.suggestions ?? [];
  const suggestion = suggestions.find((x) => x.key === selected);
  // A connector is selected as `occ/conn`.
  const [connOcc, connName] = selected?.includes("/") ? [selected.slice(0, selected.indexOf("/")), selected.slice(selected.indexOf("/") + 1)] : [null, null];
  const connectorOwner = view?.occurrences.find((o) => o.id === connOcc);
  const connector = connectorOwner?.connectors.find((c) => c.name === connName);
  // Selections the rail shows its own properties for; anything else (a harness part) keeps the system's findings.
  const shown = occurrence ?? connection ?? subport ?? exported ?? suggestion ?? connector;
  const findings = (view?.findings ?? []).filter((f) => (selected && shown ? f.items.includes(selected) : true));
  const names = new Map((view?.occurrences ?? []).map((o) => [o.id, o.name]));
  const title = occurrence?.name ?? connection?.id ?? subport?.name ?? exported?.name
    ?? (suggestion ? "Suggested mate" : undefined)
    ?? (connector ? `${connectorOwner?.name} / ${connector.name}` : system.name);
  const portOf = (occ: string, conn: string) => view?.occurrences.find((o) => o.id === occ)?.connectors.find((c) => c.name === conn);
  return (
    <ResizablePanel side="right" storageKey="prism.systems.railWidth" defaultWidth={320} minWidth={280} maxWidth={640}
      className="bg-card" aria-label="Properties">
      <div className="flex h-10 items-center gap-2 border-b px-3 text-sm font-semibold">
        <span className="min-w-0 flex-1 truncate">{title}</span>
        {connection ? <Badge variant="outline">B2B</Badge> : null}
        {subport ? <Badge variant="outline">Sub-port</Badge> : null}
        {exported ? <Badge variant="outline">Export</Badge> : null}
        {suggestion?.ambiguous ? <Badge variant="warning">{`group ${suggestion.group}`}</Badge> : null}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {occurrence ? (
          <OccurrenceProperties key={occurrence.id} occurrence={occurrence} findings={findings} canEdit={canEdit} onApply={onApply}
            onSelect={onSelect}
            placement={view?.placement} />
        ) : connection ? (
          <ConnectionProperties connection={connection} names={names} findings={findings} canEdit={canEdit} onApply={onApply}
            onSelect={onSelect}
            pair={<MatePair key={connection.id} connection={connection} a={portOf(connection.a.occ, connection.a.conn)?.part ?? null}
              b={portOf(connection.b.occ, connection.b.conn)?.part ?? null} canPair={canPair}
              offer={offerPair === connection.id} onOffered={onPairOffered} onSaved={onCatalogChanged} />} />
        ) : suggestion ? (
          <MateSuggestionProperties suggestion={suggestion} names={names} document={document} canEdit={canEdit}
            rivals={suggestions.filter((x) => x.group === suggestion.group && x.key !== suggestion.key)}
            onApply={onApply} onSelect={onSelect} />
        ) : connector && connectorOwner ? (
          <ConnectorProperties occ={connectorOwner.id} occName={connectorOwner.name} connector={connector} document={document}
            suggestions={(view?.subportSuggestions ?? []).filter((s) => s.occ === connectorOwner.id && s.conn === connector.name)}
            canEdit={canEdit} onApply={onApply} onSelect={onSelect} />
        ) : subport ? (
          <SubportProperties subport={subport} connector={portOf(subport.occ, subport.conn)} occName={names.get(subport.occ) ?? subport.occ}
            document={document}
            canEdit={canEdit} onApply={onApply} onSelect={onSelect} />
        ) : exported ? (
          <ExportProperties exported={exported} pins={view?.exports?.find((x) => x.id === exported.id)?.pins}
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
            <FindingsList findings={findings} canEdit={canEdit} onSelect={onSelect} onApply={onApply} />
            {suggestions.length > 0 ? (
              <section className="space-y-1.5" aria-label="Suggested mates">
                <Heading>{`Suggested mates · ${suggestions.length}`}</Heading>
                <ul className="space-y-0.5 text-xs">
                  {byAgreement(suggestions).map((x) => (
                    <li key={x.key}>
                      <button type="button" onClick={() => onSelect(x.key)}
                        className="flex w-full items-center gap-2 rounded px-1 py-1 text-left hover:bg-accent">
                        <span className="min-w-0 flex-1 truncate">
                          {`${names.get(x.a.occ) ?? x.a.occ} / ${x.a.conn} ↔ ${names.get(x.b.occ) ?? x.b.occ} / ${x.b.conn}`}
                        </span>
                        {x.ambiguous ? <span className="tabular-nums text-muted-foreground">{`nets ${netsText(x)}`}</span> : null}
                        {x.ambiguous ? <Badge variant="warning">{`group ${x.group}`}</Badge> : null}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
            <HarnessList harnesses={view?.harnesses ?? []} documentHarnesses={document.harnesses ?? []}
              findings={view?.findings ?? []} onOpen={onOpenHarness} />
            <PathwayList pathways={document.pathways ?? []} canEdit={canEdit} onApply={onApply} />
            {children}
          </div>
        )}
      </div>
    </ResizablePanel>
  );
}
