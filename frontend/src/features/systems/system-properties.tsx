import type { ReactNode } from "react";


import { Box, ExternalLink } from "lucide-react";

import { DefinitionRows } from "@/components/workspace/library-component-chrome";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";

import {
  boardViewerUrl,
  type DocumentHarness, type MateSuggestion, type Placement, type SystemRecord, type SystemView,
  type ViewConnection, type ViewFinding, type ViewHarness, type ViewOccurrence,
} from "./api";
import { ConnectorProperties } from "./connector-properties";
import { LogicalRequirementsForm } from "./logical-requirements-form";
import { MatePair } from "./mate-pair";
import { MateSuggestionProperties, netsText } from "./mate-suggestion-properties";
import { ExportProperties } from "./export-properties";
import { FindingsList } from "./findings-list";
import { PoseFields } from "./pose-fields";
import { PathwayList } from "./pathway-list";
import { Heading, NameField } from "./port-parts";
import { MatePinTable } from "./mate-pin-table";
import { SubportProperties } from "./subport-properties";
import { SystemRail } from "./systems-ui";

function sourceText(occurrence: ViewOccurrence): string {
  const source = occurrence.source as Record<string, unknown>;
  if (occurrence.kind === "board") return `${source.projectId} @ ${String(source.commit ?? "").slice(0, 12)}`;
  if (occurrence.kind === "device") return `${source.componentId} · ${source.revisionId}`;
  return `${source.systemId} · release ${source.release}`;
}

const STATUS_VARIANT: Record<string, "success" | "warning" | "destructive"> = {
  mapped: "success", partial: "warning", unmapped: "warning",
};

const ALLOC_VARIANT: Record<string, "success" | "warning" | "outline"> = {
  routed: "success", partial: "warning", unallocated: "outline",
};

function allocLabel(alloc: NonNullable<ViewConnection["allocation"]>): string {
  if (alloc.status === "routed") return `Routed (${alloc.wiredPins}/${alloc.totalPins})`;
  if (alloc.status === "partial") return `Partial (${alloc.wiredPins}/${alloc.totalPins})`;
  return `Unallocated (0/${alloc.totalPins})`;
}

/** Suggestions by group, then most nets agreeing first. */
function byAgreement(suggestions: MateSuggestion[]): MateSuggestion[] {
  const ratio = (x: MateSuggestion) => (x.nets?.compared ? x.nets.agree / x.nets.compared : -1);
  return [...suggestions].sort((p, q) => p.group - q.group || ratio(q) - ratio(p));
}

function OccurrenceProperties({ occurrence, findings, canEdit, onApply, onSelect, placement }: {
  occurrence: ViewOccurrence; findings: ViewFinding[]; canEdit: boolean; onSelect: (id: string) => void;
  onApply: (ops: Record<string, unknown>[]) => Promise<boolean>; placement: Placement | null | undefined;
}) {
  const follow = occurrence.kind === "board" && occurrence.source.follow === true;
  const schUrl = boardViewerUrl(occurrence, "sch");
  const pcbUrl = boardViewerUrl(occurrence, "pcb");
  return (
    <div className="space-y-4">
      <NameField key={occurrence.name} value={occurrence.name} disabled={!canEdit}
        onSave={(name) => void onApply([{ op: "rename-occurrence", id: occurrence.id, name }])} />
      {schUrl && pcbUrl ? (
        <div className="flex flex-wrap gap-1.5">
          <Button variant="outline" size="xs" className="gap-1" asChild>
            <a href={schUrl} target="_blank" rel="noreferrer">
              <ExternalLink className="h-3 w-3" />
              Schematic
            </a>
          </Button>
          <Button variant="outline" size="xs" className="gap-1" asChild>
            <a href={pcbUrl} target="_blank" rel="noreferrer">
              <ExternalLink className="h-3 w-3" />
              PCB
            </a>
          </Button>
        </div>
      ) : null}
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
            {occurrence.connectors.map((connector) => {
              const mpn = connector.part?.mpn ?? connector.mpn ?? "—";
              return (
                <li key={connector.name}>
                  <button type="button" onClick={() => onSelect(`${occurrence.id}/${connector.name}`)}
                    className="block w-full rounded px-1 py-1.5 text-left hover:bg-accent">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="min-w-0 truncate font-medium" title={connector.name}>{connector.name}</span>
                      <span className="shrink-0 tabular-nums text-muted-foreground">{connector.pinCount}</span>
                    </div>
                    <div className="mt-0.5 flex items-baseline justify-between gap-2 text-[11px] text-muted-foreground">
                      <span className="min-w-0 truncate font-mono" title={mpn}>{mpn}</span>
                      {connector.mount ? <span className="shrink-0">{connector.mount}</span> : null}
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
      <PoseFields occ={occurrence.id} placement={placement} canEdit={canEdit} onApply={onApply} />
      <FindingsList findings={findings} canEdit={canEdit} onApply={onApply} />
    </div>
  );
}

/** A b2b or logical connection: its ends, allocation/pair data, requirements, and pin table. */
function ConnectionProperties({ connection, names, subportNames, findings, pair, accepted, canEdit, onApply, onSelect, onOpenHarness, onRouteIn3d }: {
  connection: ViewConnection; names: Map<string, string>; subportNames: Map<string, string>; findings: ViewFinding[]; pair: ReactNode;
  accepted: { key: string; note: string }[];
  canEdit: boolean; onApply: (ops: Record<string, unknown>[]) => Promise<boolean>; onSelect: (id: string) => void;
  onOpenHarness?: (id: string) => void;
  onRouteIn3d?: (connection: ViewConnection) => void;
}) {
  const isLogical = connection.kind === "logical";
  const alloc = connection.allocation;
  const end = (e: ViewConnection["a"]) => {
    const sp = e.subport ? subportNames.get(e.subport) ?? e.subport : null;
    return `${names.get(e.occ) ?? e.occ} / ${e.conn}${sp ? ` {${sp}}` : ""}`;
  };
  return (
    <div className="space-y-4">
      <DefinitionRows rows={[
        { label: "Kind", value: connection.kind === "b2b" ? "B2B" : isLogical ? "Logical" : connection.kind },
        { label: "A", value: end(connection.a) },
        { label: "B", value: end(connection.b) },
        { label: "Basis", value: connection.basis ?? "—" },
        { label: "Status", value: <Badge variant={STATUS_VARIANT[connection.status] ?? "outline"}>{connection.status}</Badge> },
        ...(isLogical && alloc ? [
          { label: "Allocation", value: <Badge variant={ALLOC_VARIANT[alloc.status] ?? "outline"}>{allocLabel(alloc)}</Badge> },
          ...(alloc.estimatedOdMm != null ? [{ label: "Est. OD", value: <span className="font-mono">{`${alloc.estimatedOdMm.toFixed(1)} mm`}</span> }] : []),
        ] : []),
      ]} />
      {isLogical && onRouteIn3d ? (
        <div className="space-y-1.5">
          <Button
            size="sm"
            variant={alloc?.status === "routed" ? "outline" : "default"}
            className="w-full gap-1.5"
            disabled={!canEdit && alloc?.status !== "routed"}
            onClick={() => onRouteIn3d(connection)}
          >
            <Box className="h-3.5 w-3.5" />
            {alloc?.status === "routed" ? "View Routed Harness in 3D" : "Route in 3D"}
          </Button>
          {alloc && alloc.harnessIds.length > 0 && onOpenHarness ? (
            <div className="flex flex-wrap items-center gap-1 text-[11px] text-muted-foreground">
              <span>Harnesses:</span>
              {alloc.harnessIds.map((hid) => (
                <button key={hid} type="button" onClick={() => onOpenHarness(hid)}
                  className="rounded border px-1.5 py-0.5 font-mono text-foreground hover:bg-accent">
                  {hid}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
      {isLogical ? (
        <section className="space-y-1.5">
          <Heading>Electrical requirements</Heading>
          <LogicalRequirementsForm
            key={connection.id}
            connectionId={connection.id}
            requirements={connection.requirements}
            canEdit={canEdit}
            onApply={onApply}
          />
        </section>
      ) : (
        <section className="space-y-1.5">
          <Heading>Pair</Heading>
          {pair}
        </section>
      )}
      <section className="space-y-1.5">
        <Heading>{`Pins · ${connection.pins.length} mapped`}</Heading>
        <MatePinTable connection={connection} accepted={accepted} canEdit={canEdit} onApply={onApply} onSelect={onSelect} />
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
  /** Realize (if needed) and open a logical connection in the 3D tab. */
  onRouteIn3d?: (connection: ViewConnection) => void;
  /** Shown under the system's findings when nothing is selected. */
  children?: ReactNode;
}

const NO_APPLY = async () => false;

/** Decoupled logical links defined on the Sheet with their physical harness realization status. */
function LogicalLinksList({ connections, names, onSelect }: {
  connections: ViewConnection[]; names: Map<string, string>; onSelect: (id: string) => void;
}) {
  const links = connections.filter((c) => c.kind === "logical");
  if (!links.length) return null;
  return (
    <section className="space-y-1.5" aria-label="Logical links">
      <Heading>{`Logical links · ${links.length}`}</Heading>
      <ul className="space-y-0.5 text-xs">
        {links.map((c) => {
          const label = c.requirements?.signalClass
            ? `${c.requirements.signalClass} (${c.id})`
            : `${names.get(c.a.occ) ?? c.a.occ}/${c.a.conn} ↔ ${names.get(c.b.occ) ?? c.b.occ}/${c.b.conn}`;
          const alloc = c.allocation;
          return (
            <li key={c.id}>
              <button type="button" onClick={() => onSelect(c.id)}
                className="flex w-full items-center gap-2 rounded px-1 py-1 text-left hover:bg-accent">
                <span className="min-w-0 flex-1 truncate" title={label}>{label}</span>
                {alloc ? (
                  <Badge variant={ALLOC_VARIANT[alloc.status] ?? "outline"}>
                    {alloc.status === "routed" ? "Routed" : alloc.status === "partial" ? `${alloc.wiredPins}/${alloc.totalPins}` : "Unrouted"}
                  </Badge>
                ) : null}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** The system's harnesses with their counts; a click opens one's editor. */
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
    onPairOffered, onCatalogChanged = () => undefined, onOpenHarness, onRouteIn3d, children } = props;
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
  const subportNames = new Map((document.subports ?? []).map((s) => [s.id, s.name]));
  const title = occurrence?.name ?? connection?.id ?? subport?.name ?? exported?.name
    ?? (suggestion ? "Suggested mate" : undefined)
    ?? (connector ? `${connectorOwner?.name} / ${connector.name}` : system.name);
  const portOf = (occ: string, conn: string) => view?.occurrences.find((o) => o.id === occ)?.connectors.find((c) => c.name === conn);
  return (
    <SystemRail
      ariaLabel="Properties"
      title={title}
      bodyClassName="min-h-0 flex-1 overflow-y-auto p-3"
      headerExtra={(
        <>
          {connection ? <Badge variant="outline">{connection.kind === "logical" ? "Logical" : "B2B"}</Badge> : null}
          {subport ? <Badge variant="outline">Sub-port</Badge> : null}
          {exported ? <Badge variant="outline">Export</Badge> : null}
          {suggestion?.ambiguous ? <Badge variant="warning">{`group ${suggestion.group}`}</Badge> : null}
        </>
      )}
    >
        {occurrence ? (
          <OccurrenceProperties key={occurrence.id} occurrence={occurrence} findings={findings} canEdit={canEdit} onApply={onApply}
            onSelect={onSelect}
            placement={view?.placement} />
        ) : connection ? (
          <ConnectionProperties connection={connection} names={names} subportNames={subportNames} findings={findings} canEdit={canEdit} onApply={onApply}
            onSelect={onSelect} accepted={document.acceptedFindings ?? []}
            onOpenHarness={onOpenHarness} onRouteIn3d={onRouteIn3d}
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
            <LogicalLinksList connections={view?.connections ?? []} names={names} onSelect={onSelect} />
            <HarnessList harnesses={view?.harnesses ?? []} documentHarnesses={document.harnesses ?? []}
              findings={view?.findings ?? []} onOpen={onOpenHarness} />
            <PathwayList pathways={document.pathways ?? []} canEdit={canEdit} onApply={onApply} />
            {children}
          </div>
        )}
    </SystemRail>
  );
}
