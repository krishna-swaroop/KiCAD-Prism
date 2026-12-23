import { Cable, ExternalLink, Plus } from "lucide-react";
import { Link } from "react-router-dom";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useServerState } from "@/lib/server-state";
import { formatDate } from "@/lib/format-date";

import {
  connectionName, connectorKey, listRevisions, nextId, usedIds,
  type ConnectionEnd, type Op, type Stretch, type SystemDocument, type SystemRecord, type SystemView, type TraceStart, type ViewConnector, type ViewOccurrence,
} from "./api";
import { ConnectorPins, PinMap } from "./pin-map";
import { Fact, Head, Item, Row, Section, Title } from "./rail-parts";
import { pinText } from "./harness/model";
import { freeStretches } from "./harness/stretches";
import { AssemblyFact, SectionField, SectionList, SectionPanel, TypedConnectors } from "./section-rail";
import { connectorOf, endName } from "./sheet/rules";

interface RailProps {
  record: SystemRecord;
  view: SystemView;
  selected: string | null;
  canEdit: boolean;
  onSelect: (id: string | null) => void;
  onTrace: (start: TraceStart) => void;
  onApply: (ops: Op[]) => void;
  onDelete: (id: string) => void;
  onOpenHarness: (id: string) => void;
  /** Make a harness of these links, or ask which. */
  onNewHarness: (links: Stretch[] | null) => void;
  /** The connector the next click in 3D places. */
  pointing?: string | null;
  /** Absent where the selected device has no shape to point at. */
  onPoint?: (name: string | null) => void;
}

/** How a connector is used: the mate that takes it, else its links. */
export function usage(document: SystemDocument, occ: string, conn: string): string {
  const mine = (document.connections ?? []).filter((c) => [c.a, c.b].some((e) => e.occ === occ && e.conn === conn));
  return mine.map((c) => connectionName(c.id)).join(", ");
}

export function SystemRail(props: RailProps) {
  const { record: { document }, view, selected } = props;
  const connection = view.connections.find((c) => c.id === selected);
  if (connection) return <ConnectionPanel key={connection.id} {...props} id={connection.id} />;
  const at = connectorOf(selected);
  const board = view.occurrences.find((o) => o.id === (at?.occ ?? selected));
  const connector = at && board?.connectors.find((c) => c.name === at.conn);
  if (connector && board) return <ConnectorPanel key={selected} {...props} board={board} connector={connector} />;
  if (board) return <BlockPanel key={board.id} {...props} board={board} />;
  if (document.subports?.some((s) => s.id === selected) || document.exports?.some((x) => x.id === selected)) {
    return <NamedPanel key={selected} {...props} id={selected!} />;
  }
  if (document.sections?.some((s) => s.id === selected)) return <SectionPanel key={selected} {...props} document={document} id={selected!} />;
  if (view.suggestions.some((s) => s.key === selected)) return <SuggestionPanel {...props} suggestion={selected!} />;
  return <SystemPanel {...props} />;
}

function SystemPanel({ record, view, canEdit, onSelect, onApply, onOpenHarness, onNewHarness }: RailProps) {
  const revisions = useServerState(["systems", "revisions", record.id, record.latestRevision?.number ?? 0], (signal) => listRevisions(record.id, signal));
  const clear = view.suggestions.filter((s) => !s.ambiguous);
  const count = (kind: string) => view.connections.filter((c) => c.kind === kind).length;
  const items = revisions.data?.items ?? [];
  return (
    <>
      <Section>
        <Fact label="Mates">{count("mate")}</Fact>
        <Fact label="Links">{count("link")}</Fact>
      </Section>
      {view.occurrences.length > 0 ? (
        <Section title="Blocks">
          {view.occurrences.map((o) => (
            <Item key={o.id} onClick={() => onSelect(o.id)} detail={o.status === "ready" ? `${o.connectors.length} ${o.connectors.length === 1 ? "connector" : "connectors"}` : <Badge variant="outline">{o.status}</Badge>}>{o.name}</Item>
          ))}
        </Section>
      ) : null}
      {view.harnesses.length > 0 || (canEdit && view.occurrences.length > 0) ? (
        <Section title="Harnesses">
          {view.harnesses.map((h) => (
            <Item key={h.id} onClick={() => onOpenHarness(h.id)} detail={`${h.wires.length} ${h.wires.length === 1 ? "wire" : "wires"}`}>{h.name}</Item>
          ))}
          {canEdit ? (
            <Button size="sm" variant="outline" onClick={() => onNewHarness(null)}><Plus /> New harness</Button>
          ) : null}
        </Section>
      ) : null}
      <SectionList document={record.document} canEdit={canEdit} onApply={onApply} onSelect={onSelect} />
      {view.suggestions.length > 0 ? (
        <Section title="Suggested mates">
          {view.suggestions.map((s) => (
            <Item key={s.key} onClick={() => onSelect(s.key)} detail={s.ambiguous ? "?" : null}>{`${endName(record.document, s.a)} – ${endName(record.document, s.b)}`}</Item>
          ))}
          {canEdit && clear.length > 0 ? (
            <Button size="sm" variant="outline" onClick={() => onApply([{ op: "accept-suggestions", all: true }])}>{`Accept ${clear.length}`}</Button>
          ) : null}
        </Section>
      ) : null}
      {items.length > 0 ? (
        <Section title="Revisions">
          {items.map((r) => <Fact key={r.number} label={`${r.number}${r.label ? ` · ${r.label}` : ""}`}>{formatDate(r.exportedAt)}</Fact>)}
        </Section>
      ) : null}
    </>
  );
}

/** Blocks, mates and links selected together on the Sheet. */
export function SheetManyPanel({ document, ids, canEdit, onSelect, onDelete, ...harness }: Pick<RailProps, "onApply" | "onOpenHarness" | "onNewHarness" | "canEdit"> & { document: SystemDocument; ids: string[]; onSelect: (id: string) => void; onDelete: () => void }) {
  const blocks = (document.occurrences ?? []).filter((o) => ids.includes(o.id));
  const wires = (document.connections ?? []).filter((c) => ids.includes(c.id));
  const free = canEdit ? freeStretches(document).filter((s) => ids.includes(s.link)) : [];
  const carriers = (id: string) => (document.harnesses ?? []).filter((h) => h.links.some((s) => s.link === id)).map((h) => h.name).join(", ");
  return (
    <>
      <Head name={`${ids.length} selected`} onDelete={canEdit ? onDelete : undefined} />
      {free.length ? <Section><Row label="Harness"><span className="flex flex-wrap gap-1.5"><HarnessButtons document={document} free={free} {...harness} /></span></Row></Section> : null}
      {blocks.length ? <Section title="Blocks">{blocks.map((o) => <Item key={o.id} onClick={() => onSelect(o.id)}>{o.name}</Item>)}</Section> : null}
      {(["mate", "link"] as const).map((kind) => {
        const own = wires.filter((c) => c.kind === kind);
        return own.length ? <Section key={kind} title={kind === "mate" ? "Mates" : "Links"}>{own.map((c) => <Item key={c.id} code={connectionName(c.id)} detail={carriers(c.id) || null} onClick={() => onSelect(c.id)}>{`${endName(document, c.a)} – ${endName(document, c.b)}`}</Item>)}</Section> : null;
      })}
    </>
  );
}

/** Where a block's source opens in Prism. */
export function sourceUrl({ source }: Pick<ViewOccurrence, "source">): string | null {
  if (source.projectId) return `/project/${encodeURIComponent(source.projectId)}`;
  if (source.systemId) return `/system/${encodeURIComponent(source.systemId)}`;
  return null;
}

function BlockPanel({ board, ...props }: RailProps & { board: ViewOccurrence }) {
  const { record: { document }, canEdit, onSelect, onApply, onDelete } = props;
  const url = sourceUrl(board);
  const { commit, revision, follow } = board.source;
  const typed = document.occurrences?.find((o) => o.id === board.id)?.connectors;
  return (
    <>
      <Head name={<Title label="Name" name={board.name} canEdit={canEdit} onRename={(name) => onApply([{ op: "rename-occurrence", id: board.id, name }])} />}
        action={url ? <Button asChild variant="ghost" size="icon-sm" title="Open" aria-label="Open"><Link to={url}><ExternalLink /></Link></Button> : null} onDelete={canEdit ? () => onDelete(board.id) : undefined} />
      <Section>
        {commit ? <Fact label="Commit"><span className="font-mono">{commit.slice(0, 7)}</span></Fact> : null}
        {revision !== undefined ? <Fact label="Revision">{revision}</Fact> : null}
        {board.status !== "ready" ? <Fact label="Status"><Badge variant="outline">{board.status}</Badge></Fact> : null}
        {board.kind !== "device" ? (
          <Row label="Watch updates">
            <Switch aria-label="Watch for updates" checked={follow !== false} disabled={!canEdit}
              onCheckedChange={(on) => onApply([{ op: "set-follow", id: board.id, follow: on }])} />
          </Row>
        ) : null}
        <SectionField id={board.id} document={document} canEdit={canEdit} onApply={onApply} />
        <AssemblyFact id={board.id} document={document} />
      </Section>
      {typed ? <TypedConnectors id={board.id} document={document} connectors={typed} canEdit={canEdit} pointing={props.pointing} onPoint={props.onPoint} onApply={onApply} /> : null}
      {board.connectors.length > 0 ? (
        <Section title={typed ? "Used by" : board.kind === "package" ? "Ports" : "Connectors"}>
          {board.connectors.map((c) => (
            <Item key={c.name} code={c.name} onClick={() => onSelect(connectorKey(board.id, c.name))} detail={usage(document, board.id, c.name) || "—"}>{c.mpn}</Item>
          ))}
        </Section>
      ) : null}
    </>
  );
}

function ConnectorPanel({ record: { document }, view, board, connector, canEdit, onSelect, onTrace, onApply }: RailProps & { board: ViewOccurrence; connector: ViewConnector }) {
  const here = (e: { occ: string; conn: string }) => e.occ === board.id && e.conn === connector.name;
  const connections = view.connections.filter((c) => here(c.a) || here(c.b));
  const subports = (document.subports ?? []).filter(here);
  const exported = (document.exports ?? []).filter((x) => here(x.end));
  const offered = view.subportSuggestions.filter((s) => here(s) && !subports.some((p) => p.pins.some((n) => s.pins.includes(n))));
  return (
    <>
      <Head name={`${board.name} ${connector.name}`} kind="Connector" />
      <Section>
        <Fact label="Part">{connector.mpn ?? "—"}</Fact>
        <Fact label="Pins">{connector.pinCount}</Fact>
      </Section>
      {connections.length > 0 ? (
        <Section title="Connections">
          {connections.map((c) => (
            <Item key={c.id} code={connectionName(c.id)} onClick={() => onSelect(c.id)} detail={c.pins.length || "—"}>{endName(document, here(c.a) ? c.b : c.a)}</Item>
          ))}
        </Section>
      ) : null}
      {subports.length > 0 ? (
        <Section title="Sub-ports">
          {subports.map((s) => <Item key={s.id} onClick={() => onSelect(s.id)} detail={s.pins.length}>{s.name}</Item>)}
        </Section>
      ) : null}
      {exported.length > 0 ? (
        <Section title="Exported as">{exported.map((x) => <Item key={x.id} onClick={() => onSelect(x.id)}>{x.name}</Item>)}</Section>
      ) : null}
      {canEdit && offered.length > 0 ? (
        <Section title="Suggested sub-ports">
          {offered.map((s) => (
            <div key={s.key} className="flex items-center gap-1 text-xs">
              <span className="min-w-0 flex-1 truncate" title={s.pins.join(", ")}>{s.name}</span>
              <span className="text-muted-foreground">{s.pins.length}</span>
              <Button size="xs" variant="ghost" onClick={() => onApply([{ op: "dismiss-subport-suggestion", key: s.key }])}>Dismiss</Button>
              <Button size="xs" variant="outline" onClick={() => onApply([{ ...s.accept, id: nextId("sp", usedIds(document)) }])}>Add</Button>
            </div>
          ))}
        </Section>
      ) : null}
      {connector.pins.length > 0 ? (
        <Section title={board.kind === "device" ? "Pins" : "Nets"}>
          <ConnectorPins pins={connector.pins} unit={board.kind === "device"} onTrace={(pin) => onTrace({ at: board.id, conn: connector.name, pin })} />
        </Section>
      ) : null}
    </>
  );
}

const BASIS: Record<string, string> = {
  geometry: "Pin positions", "pin-map": "Catalog", system: "Set here",
};

/** Puts links no harness has yet in one: a new one, or one that already ends on their connectors. */
function HarnessButtons({ document, free, without = [], onApply, onOpenHarness, onNewHarness }: Pick<RailProps, "onApply" | "onOpenHarness" | "onNewHarness"> & { document: SystemDocument; free: Stretch[]; without?: string[] }) {
  if (!free.length) return null;
  const ends = (links: Stretch[]) => (document.connections ?? []).filter((c) => links.some((s) => s.link === c.id)).flatMap((c) => [c.a, c.b].map((e) => connectorKey(e.occ, e.conn)));
  const at = ends(free);
  const near = (document.harnesses ?? []).filter((h) => !without.includes(h.id) && ends(h.links).some((key) => at.includes(key)));
  return (
    <>
      {near.map((h) => (
        <Button key={h.id} size="xs" variant="outline" onClick={() => { onApply([{ op: "set-harness", id: h.id, links: [...h.links, ...free] }]); onOpenHarness(h.id); }}>
          <Plus /> {free.length > 1 ? `Add ${free.length} links to ${h.name}` : `Add to ${h.name}`}
        </Button>
      ))}
      <Button size="xs" variant="outline" onClick={() => onNewHarness(free)}><Plus /> {free.length > 1 ? `Create from ${free.length} links` : "Create harness"}</Button>
    </>
  );
}

function ConnectionPanel({ record: { document }, view, id, canEdit, onSelect, onTrace, onApply, onDelete, onOpenHarness, onNewHarness }: RailProps & { id: string }) {
  const connection = view.connections.find((c) => c.id === id)!;
  const names = { a: endName(document, connection.a), b: endName(document, connection.b) };
  const select = (end: ConnectionEnd) => onSelect(end.subport ?? connectorKey(end.occ, end.conn));
  const carriers = view.harnesses.filter((h) => connection.harnesses.includes(h.id));
  const free = freeStretches(document).filter((s) => s.link === id).slice(0, 1);
  const placed = document.layout?.[id]?.route;
  const authored = document.connections?.some((c) => c.id === id && c.mapping);
  return (
    <>
      <Head name={connectionName(id)} kind={connection.kind === "mate" ? "Mate" : "Link"} onDelete={canEdit ? () => onDelete(id) : undefined}
        detail={<><button type="button" className="hover:underline" onClick={() => select(connection.a)}>{names.a}</button>{" – "}<button type="button" className="inline-block hover:underline" onClick={() => select(connection.b)}>{names.b}</button></>} />
      <Section>
        {connection.kind === "link" ? (
          <Row label="Harness">
            {carriers.length || (canEdit && free.length) ? (
              <span className="flex flex-wrap gap-1.5">
                {carriers.map((h) => <Button key={h.id} size="xs" variant="outline" onClick={() => onOpenHarness(h.id)}><Cable /> {h.name}</Button>)}
                {canEdit ? <HarnessButtons document={document} free={free} without={connection.harnesses} onApply={onApply} onOpenHarness={onOpenHarness} onNewHarness={onNewHarness} /> : null}
              </span>
            ) : <span className="pl-2.5">—</span>}
          </Row>
        ) : null}
        {connection.kind === "link" ? (
          <Row label="Test only"><Switch aria-label="Test only" checked={!!connection.testOnly} disabled={!canEdit} onCheckedChange={(testOnly) => onApply([{ op: "set-link", id, testOnly }])} /></Row>
        ) : null}
        {placed ? (
          <Fact label="Route">
            Moved
            {canEdit ? <Button size="xs" variant="ghost" className="ml-1" onClick={() => onApply([{ op: "set-layout", items: { [id]: null } }])}>Reset</Button> : null}
          </Fact>
        ) : null}
        {/* A link's pins are always joined here. */}
        {connection.kind === "mate" ? (
          <Fact label="Pins from">
            {connection.basis ? BASIS[connection.basis] ?? connection.basis : "—"}
            {canEdit && authored ? <Button size="xs" variant="ghost" className="ml-1" onClick={() => onApply([{ op: "set-mapping", id, mapping: null }])}>Reset</Button> : null}
          </Fact>
        ) : null}
      </Section>
      {connection.status === "pending" && !connection.pins.length && !connection.unpaired.length ? null : <Section>
        <PinMap connection={connection} names={names} canEdit={canEdit} onMap={(mapping) => onApply([{ op: "set-mapping", id, mapping }])}
          onTrace={(pin) => onTrace({ at: connection.a.occ, conn: connection.a.conn, pin })} />
      </Section>}
    </>
  );
}

/** A sub-port or an export. */
function NamedPanel({ record: { document }, id, canEdit, onSelect, onApply, onDelete }: RailProps & { id: string }) {
  const subport = document.subports?.find((s) => s.id === id);
  const exported = document.exports?.find((x) => x.id === id);
  const end = subport ? { occ: subport.occ, conn: subport.conn } : exported!.end;
  return (
    <>
      <Head name={<Title label="Name" name={(subport ?? exported)!.name} canEdit={canEdit}
        onRename={(name) => onApply([{ op: subport ? "rename-subport" : "rename-export", id, name }])} />} kind={subport ? "Sub-port" : "Export"} onDelete={canEdit ? () => onDelete(id) : undefined} />
      <Section>
        <Fact label={subport ? "Connector" : "Exports"}>
          <button type="button" className="hover:underline" onClick={() => onSelect(end.subport ?? connectorKey(end.occ, end.conn))}>{endName(document, end)}</button>
        </Fact>
        {subport ? <Fact label="Pins">{[...new Set(subport.pins.map(pinText))].join(", ")}</Fact> : null}
      </Section>
    </>
  );
}

function SuggestionPanel({ record: { document }, view, suggestion, canEdit, onSelect, onApply }: RailProps & { suggestion: string }) {
  const s = view.suggestions.find((x) => x.key === suggestion)!;
  const id = nextId("m", usedIds(document));
  return (
    <>
    <Head name="Suggested mate" />
    <Section>
      <Fact label="From">{endName(document, s.a)}</Fact>
      <Fact label="To">{endName(document, s.b)}</Fact>
      <Fact label="Matching nets">{`${s.nets.agree} of ${s.nets.compared}`}</Fact>
      {canEdit ? (
        <div className="flex gap-1.5 pt-1">
          <Button size="sm" onClick={() => { onApply([{ op: "accept-suggestions", keys: [s.key], ids: [id] }]); onSelect(id); }}>Accept</Button>
          <Button size="sm" variant="ghost" onClick={() => { onApply([{ op: "dismiss-suggestion", key: s.key }]); onSelect(null); }}>Dismiss</Button>
        </div>
      ) : null}
    </Section>
    </>
  );
}
