import { useMemo } from "react";
import { Cable, ExternalLink, Plus } from "lucide-react";
import { Link } from "react-router-dom";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useServerState } from "@/lib/server-state";
import { formatDate } from "@/lib/format-date";

import {
  STACK_THROUGH, connectionName, connectorKey, listRevisions, nextId, usedIds, when,
  type ConnectionEnd, type Face, type Op, type Stretch, type SystemDocument, type SystemRecord, type SystemView, type TraceStart, type ViewConnection, type ViewConnector, type ViewOccurrence,
} from "./api";
import { CommitField } from "./commit-field";
import { ConnectorPins, PinMap } from "./pin-map";
import { Figure, Progress, Way, type Leg, type Stop } from "./rail-figures";
import { Between, Fact, Folded, Head, Issues, Item, Row, Section, Title, type PanelType } from "./rail-parts";
import { ChoiceField, NumberField } from "./harness/fields";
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

/** Why a connection's pins are not known: how it stands with the board that has not been read. */
function unreadEnd(view: SystemView, { a, b }: { a: ConnectionEnd; b: ConnectionEnd }): string {
  for (const end of [a, b]) {
    const board = view.occurrences.find((o) => o.id === end.occ);
    if (board && board.status !== "ready") return `${board.name} ${UNREAD[board.status] ?? board.status}`;
    if (board && !board.connectors.some((c) => c.name === end.conn)) return `${board.name} has no ${end.conn}`;
  }
  return "Reading";
}
const UNREAD: Record<string, string> = { pending: "is being read", failed: "cannot be read", restricted: "is restricted" };

const count = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`;
/** The name of the pins a connection ends on, which is a sub-port's where it has one. */
const endKey = (end: ConnectionEnd) => end.subport ?? connectorKey(end.occ, end.conn);
const joined = (view: SystemView, occ: string, conn: string) => {
  const on = new Map<string, string>();
  for (const c of view.connections) {
    for (const side of ["a", "b"] as const) {
      if (c[side].occ !== occ || c[side].conn !== conn) continue;
      // A stacked connector's pin is in the mates on both its sides.
      for (const { [side]: pin } of c.pins) on.set(pin.number, [on.get(pin.number), connectionName(c.id)].filter(Boolean).join(", "));
    }
  }
  return on;
};

const KINDS: { kind: ViewOccurrence["kind"]; title: string }[] = [{ kind: "board", title: "Boards" }, { kind: "package", title: "Packages" }, { kind: "device", title: "Devices" }];

/** The whole system: how far it is, and what is in it. */
function SystemPanel({ record, view, canEdit, onSelect, onApply, onOpenHarness, onNewHarness }: RailProps) {
  const { document } = record;
  const revisions = useServerState(["systems", "revisions", record.id, record.latestRevision?.number ?? 0], (signal) => listRevisions(record.id, signal));
  const clear = view.suggestions.filter((s) => !s.ambiguous);
  const mates = view.connections.filter((c) => c.kind === "mate");
  const links = view.connections.filter((c) => c.kind === "link" && !c.testOnly);
  const carried = (c: (typeof links)[number]) => c.stretches.length > 0 && c.stretches.every((s) => s.harness);
  // One whose boards cannot be read yet is neither joined nor not.
  const read = (c: (typeof links)[number]) => c.pins.length > 0 || (c.status !== "pending" && c.status !== "unknown");
  const unjoined = (list: typeof links) => list.find((c) => read(c) && !c.pins.length);
  const loose = links.find((c) => !carried(c));
  const unwired = links.find((c) => c.wired < c.pins.length);
  const items = revisions.data?.items ?? [];
  const shown = (r: (typeof items)[number]) => <Fact key={r.number} label={`Revision ${r.number}`}><span title={when(r.exportedAt)}>{[r.label, r.exportedBy, formatDate(r.exportedAt)].filter(Boolean).join(" · ")}</span></Fact>;
  const to = (c: { id: string } | undefined) => c && (() => onSelect(c.id));
  return (
    <>
      <Head type="system" name={record.name} note={record.latestRevision ? `Revision ${record.latestRevision.number}` : "Not exported"} />
      {mates.length + links.length > 0 ? (
        <Figure>
          <Progress rows={[
            { label: "Mates joined", done: mates.filter((c) => c.pins.length).length, of: mates.filter(read).length, onNext: to(unjoined(mates)) },
            { label: "Links in harness", done: links.filter(carried).length, of: links.length, onNext: to(loose) },
            { label: "Pins wired", done: links.reduce((n, c) => n + c.wired, 0), of: links.reduce((n, c) => n + c.pins.length, 0), onNext: to(unwired) },
          ]} />
        </Figure>
      ) : null}
      {view.suggestions.length > 0 ? (
        <Section title="Suggested mates" count={view.suggestions.length} action={canEdit && clear.length > 0 ? (
          <Button size="xs" variant="outline" onClick={() => onApply([{ op: "accept-suggestions", all: true }])}>{`Accept ${clear.length}`}</Button>
        ) : null}>
          {view.suggestions.map((s) => (
            <Item key={s.key} onClick={() => onSelect(s.key)} detail={s.ambiguous ? "?" : null}>{`${endName(document, s.a)} – ${endName(document, s.b)}`}</Item>
          ))}
        </Section>
      ) : null}
      {KINDS.map(({ kind, title }) => {
        const own = view.occurrences.filter((o) => o.kind === kind);
        return own.length ? (
          <Section key={kind} title={title} count={own.length}>
            {own.map((o) => (
              <Item key={o.id} type={kind} onClick={() => onSelect(o.id)} detail={o.status === "ready" ? <UsedOf board={o} document={document} /> : <Badge variant="outline">{o.status}</Badge>}>{o.name}</Item>
            ))}
          </Section>
        ) : null;
      })}
      {view.harnesses.length > 0 || (canEdit && links.length > 0) ? (
        <Section title="Harnesses" count={view.harnesses.length} action={canEdit ? <Button size="icon-xs" variant="ghost" title="New harness" aria-label="New harness" onClick={() => onNewHarness(null)}><Plus /></Button> : null}>
          {view.harnesses.map((h) => (
            <Item key={h.id} type="harness" onClick={() => onOpenHarness(h.id)} detail={count(h.wires.length, "wire")}>{h.name}</Item>
          ))}
        </Section>
      ) : null}
      <SectionList document={document} canEdit={canEdit} onApply={onApply} onSelect={onSelect} />
      {items.length > 0 ? <Folded title="Revisions" count={items.length}>{items.map(shown)}</Folded> : null}
    </>
  );
}

/** How many of its connectors something is on. */
function UsedOf({ board, document }: { board: ViewOccurrence; document: SystemDocument }) {
  const used = board.connectors.filter((c) => usage(document, board.id, c.name)).length;
  if (!board.connectors.length) return <>No connectors</>;
  return <span className="tabular-nums" title="Connectors in use">{`${used} / ${board.connectors.length}`}</span>;
}

/** Blocks, mates and links selected together on the Sheet. */
export function SheetManyPanel({ document, ids, canEdit, onSelect, onDelete, ...harness }: Pick<RailProps, "onApply" | "onOpenHarness" | "onNewHarness" | "canEdit"> & { document: SystemDocument; ids: string[]; onSelect: (id: string) => void; onDelete: () => void }) {
  const blocks = (document.occurrences ?? []).filter((o) => ids.includes(o.id));
  const wires = (document.connections ?? []).filter((c) => ids.includes(c.id));
  const free = canEdit ? freeStretches(document).filter((s) => ids.includes(s.link)) : [];
  const carriers = (id: string) => (document.harnesses ?? []).filter((h) => h.links.some((s) => s.link === id)).map((h) => h.name).join(", ");
  return (
    <>
      <Head type="several" name={`${ids.length} selected`} onDelete={canEdit ? onDelete : undefined} />
      {free.length ? <Section><Row label="Harness"><span className="flex flex-wrap gap-1.5"><HarnessButtons document={document} free={free} {...harness} /></span></Row></Section> : null}
      {blocks.length ? <Section title="Boards and devices" count={blocks.length}>{blocks.map((o) => <Item key={o.id} type={o.kind} onClick={() => onSelect(o.id)}>{o.name}</Item>)}</Section> : null}
      {(["mate", "link"] as const).map((kind) => {
        const own = wires.filter((c) => c.kind === kind);
        return own.length ? <Section key={kind} title={kind === "mate" ? "Mates" : "Links"} count={own.length}>{own.map((c) => <Item key={c.id} wrap code={connectionName(c.id)} detail={carriers(c.id) || null} onClick={() => onSelect(c.id)}><Between>{`${endName(document, c.a)} – ${endName(document, c.b)}`}</Between></Item>)}</Section> : null;
      })}
    </>
  );
}

/** Where a block's source opens in Prism. */
export function sourceUrl({ source }: Pick<ViewOccurrence, "source">): string | null {
  if (source.projectId) return `/project/${encodeURIComponent(source.projectId)}`;
  if (source.systemId) return `/system/${encodeURIComponent(source.systemId)}`;
  if (source.componentId) return `/?section=library-manager&libraryView=devices&component=${encodeURIComponent(source.componentId)}&componentTab=connectors`;
  return null;
}

function BlockPanel({ board, ...props }: RailProps & { board: ViewOccurrence }) {
  const { record, view, canEdit, onSelect, onApply, onDelete } = props;
  const { document } = record;
  const url = sourceUrl(board);
  const { commit, revision, follow } = board.source;
  const typed = document.occurrences?.find((o) => o.id === board.id)?.connectors;
  // Ports of a package are there to be used; a board has many connectors that are not.
  const used = board.connectors.flatMap((c) => {
    const on = view.connections.flatMap((x) => (["a", "b"] as const).flatMap((side) => (x[side].occ === board.id && x[side].conn === c.name ? [{ id: x.id, far: x[side === "a" ? "b" : "a"] }] : [])));
    return on.length ? [{ c, on }] : [];
  });
  const free = board.connectors.filter((c) => !used.some((u) => u.c === c));
  const missing = board.status === "ready" ? (document.connections ?? []).flatMap((c) => [c.a, c.b].flatMap((e) => (e.occ === board.id && !board.connectors.some((x) => x.name === e.conn) ? [{ id: c.id, conn: e.conn }] : []))) : [];
  const word = board.kind === "package" ? "ports" : "connectors";
  return (
    <>
      <Head type={board.kind} name={<Title label="Name" name={board.name} canEdit={canEdit} onRename={(name) => onApply([{ op: "rename-occurrence", id: board.id, name }])} />}
        of={{ word: "in", name: record.name, onSelect: () => onSelect(null) }}
        action={url ? <Button asChild variant="ghost" size="icon-sm" title="Open" aria-label="Open"><Link to={url}><ExternalLink /></Link></Button> : null} onDelete={canEdit ? () => onDelete(board.id) : undefined} />
      {board.status !== "ready" ? <Section><Fact label="Status"><Badge variant="outline">{board.status}</Badge></Fact></Section> : null}
      <Issues findings={view.findings} match={{ prefix: board.id }} />
      {used.length + missing.length ? (
        <Section title="In use" count={used.length + missing.length}>
          {missing.map((m) => <Item key={`${m.id}/${m.conn}`} code={m.conn} onClick={() => onSelect(m.id)} detail={<span className="font-mono">{connectionName(m.id)}</span>}><span className="text-destructive-text">Missing</span></Item>)}
          {used.map(({ c, on }) => (
            <Item key={c.name} wrap code={c.name} onClick={() => onSelect(connectorKey(board.id, c.name))} detail={<span className="block font-mono">{on.map((x) => <span key={x.id} className="block">{connectionName(x.id)}</span>)}</span>}>
              <span className="text-foreground">{on.map((x) => <span key={x.id} className="block truncate">{endName(document, x.far)}</span>)}</span>
            </Item>
          ))}
        </Section>
      ) : null}
      {typed ? <TypedConnectors id={board.id} document={document} connectors={typed} canEdit={canEdit} pointing={props.pointing} onPoint={props.onPoint} onApply={onApply} /> : null}
      {free.length && !typed ? (() => {
        const list = free.map((c) => <Item key={c.name} code={c.name} onClick={() => onSelect(connectorKey(board.id, c.name))} detail={`${c.pinCount} pins`}>{c.mpn ?? "—"}</Item>);
        return used.length ? <Folded title={`Free ${word}`} count={free.length}>{list}</Folded> : <Section title={`Free ${word}`} count={free.length}>{list}</Section>;
      })() : null}
      <Section title="Source">
        {commit ? <CommitField id={board.id} projectId={board.source.projectId} commit={commit} canEdit={canEdit} onApply={onApply} /> : null}
        {revision !== undefined ? <Fact label="Revision">{revision}</Fact> : null}
        {board.kind !== "device" ? (
          <Row label="Watch updates">
            <Switch aria-label="Watch for updates" checked={follow !== false} disabled={!canEdit}
              onCheckedChange={(on) => onApply([{ op: "set-follow", id: board.id, follow: on }])} />
          </Row>
        ) : board.source.componentId ? <Fact label="From">Catalog</Fact> : <Fact label="From">Typed here</Fact>}
        <SectionField id={board.id} document={document} canEdit={canEdit} onApply={onApply} />
        <AssemblyFact id={board.id} document={document} />
      </Section>
    </>
  );
}

function ConnectorPanel({ record: { document }, view, board, connector, canEdit, onSelect, onTrace, onApply }: RailProps & { board: ViewOccurrence; connector: ViewConnector }) {
  const here = (e: { occ: string; conn: string }) => e.occ === board.id && e.conn === connector.name;
  const connections = view.connections.filter((c) => here(c.a) || here(c.b));
  const taken = joined(view, board.id, connector.name);
  const key = connectorKey(board.id, connector.name);
  const stacks = connector.mount === STACK_THROUGH;
  const marked = !!document.stackThrough?.includes(key);
  const subports = (document.subports ?? []).filter(here);
  const exported = (document.exports ?? []).filter((x) => here(x.end));
  const offered = view.subportSuggestions.filter((s) => here(s) && !subports.some((p) => p.pins.some((n) => s.pins.includes(n))));
  return (
    <>
      <Head type="connector" name={connector.name} of={{ word: "on", name: board.name, onSelect: () => onSelect(board.id) }} />
      <Figure>
        <Progress rows={[{ label: "Pins joined", done: taken.size, of: connector.pinCount }]} />
        <Fact label="Part"><span className="font-mono">{connector.mpn ?? "—"}</span></Fact>
      </Figure>
      <Issues findings={view.findings} match={{ prefix: key }} />
      {connections.length > 0 ? (
        <Section title="Goes to" count={connections.length}>
          {connections.map((c) => (
            <Item key={c.id} code={connectionName(c.id)} onClick={() => onSelect(c.id)} detail={[here(c.a) ? c.faces?.a : c.faces?.b, c.pins.length ? count(c.pins.length, "pin") : "no pins"].filter(Boolean).join(" · ").replace(/^./, (first) => first.toUpperCase())}><span className="text-foreground">{endName(document, here(c.a) ? c.b : c.a)}</span></Item>
          ))}
        </Section>
      ) : null}
      {board.kind !== "package" && connector.mount !== "cable" ? (
        <Section title="Settings">
          <Row label="Stack-through">
            <Switch aria-label="Stack-through" checked={stacks} disabled={!canEdit || (stacks && !marked)}
              onCheckedChange={(on) => onApply([{ op: "set-stack-through", items: { [key]: on } }])} />
            {stacks && !marked ? <span className="text-muted-foreground">Set in the catalog or KiCad</span> : null}
          </Row>
        </Section>
      ) : null}
      {subports.length > 0 ? (
        <Section title="Sub-ports" count={subports.length}>
          {subports.map((s) => <Item key={s.id} onClick={() => onSelect(s.id)} detail={count(s.pins.length, "pin")}>{s.name}</Item>)}
        </Section>
      ) : null}
      {exported.length > 0 ? (
        <Section title="Exported as">{exported.map((x) => <Item key={x.id} onClick={() => onSelect(x.id)}>{x.name}</Item>)}</Section>
      ) : null}
      {canEdit && offered.length > 0 ? (
        <Section title="Suggested sub-ports" count={offered.length}>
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
        <Section title="Pins" count={connector.pins.length}>
          <ConnectorPins pins={connector.pins} takenBy={taken} unit={board.kind === "device"} onTrace={(pin) => onTrace({ at: board.id, conn: connector.name, pin })} />
        </Section>
      ) : null}
    </>
  );
}

const BASIS: Record<string, string> = {
  geometry: "Position", "by-number": "Pin number", "pin-map": "Catalog", system: "Hand",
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

const SIDES: Record<Face, string> = { top: "Top", bottom: "Bottom" };
const across = (face: Face): Face => (face === "top" ? "bottom" : "top");

/** The sides of its stack-through connectors a mate takes, and how far apart its boards are. */
function MateSettings({ connection: { id, a, b, faces, gapMm }, names, view, canEdit, onApply }: { connection: ViewConnection; names: { a: string; b: string }; view: SystemView; canEdit: boolean; onApply: (ops: Op[]) => void }) {
  const board = (end: ConnectionEnd) => view.occurrences.find((o) => o.id === end.occ);
  const ends = { a, b };
  const stacks = (["a", "b"] as const).filter((side) => board(ends[side])?.connectors.find((c) => c.name === ends[side].conn)?.mount === STACK_THROUGH);
  // A top plugs into a bottom, so both ends turn over together.
  const turned = (side: "a" | "b", face: Face) => Object.fromEntries(stacks.map((s) => [s, s === side ? face : across(face)]));
  const taken = (side: "a" | "b", face: Face) => view.connections.some((c) => c.id !== id && c.kind === "mate" && (["a", "b"] as const).some((s) => endKey(c[s]) === endKey(ends[side]) && c.faces?.[s] === face));
  const canTurn = (side: "a" | "b") => { const now = faces?.[side]; return !now || Object.entries(turned(side, across(now))).every(([s, face]) => !taken(s as "a" | "b", face)); };
  return (
    <>
      {stacks.map((side) => (
        <ChoiceField key={side} label={names[side]} value={faces?.[side] ?? ("" as Face)} choices={SIDES} disabled={!canEdit} waiting={canEdit && !canTurn(side)}
          onSave={(face) => onApply([{ op: "set-mate", id, faces: turned(side, face) }])} />
      ))}
      {board(a)?.kind === "board" && board(b)?.kind === "board" ? (
        <NumberField label="Board gap" unit="mm" max={1000} inherited="10" value={gapMm} disabled={!canEdit} onSave={(gap) => onApply([{ op: "set-mate", id, gapMm: gap }])} />
      ) : null}
    </>
  );
}

function ConnectionPanel(props: RailProps & { id: string }) {
  const { record: { document }, view, id, canEdit, onSelect, onTrace, onApply, onDelete, onOpenHarness, onNewHarness } = props;
  const connection = view.connections.find((c) => c.id === id)!;
  const connectionNets = useMemo(() => new Set(connection.pins.map((p) => p.net)), [connection.pins]);
  const { record } = props;
  const names = { a: endName(document, connection.a), b: endName(document, connection.b) };
  const mate = connection.kind === "mate";
  const free = freeStretches(document).filter((s) => s.link === id).slice(0, 1);
  const placed = document.layout?.[id]?.route;
  const authored = document.connections?.some((c) => c.id === id && c.mapping);
  const unread = connection.status === "pending" || connection.status === "unknown";
  const pins = connection.pins.length ? count(connection.pins.length, "pin") : unread ? unreadEnd(view, connection) : "No pins joined";
  const patchName = (patch: string) => document.patches?.find((p) => p.id === patch)?.name ?? patch;
  // A link goes through its patch connectors, with a harness on each stretch between them.
  const stretches = connection.stretches.length ? connection.stretches : [{ from: null, to: null, harness: null, pins: 0, wired: 0 }];
  const stops: Stop[] = [
    { key: "a", name: names.a, onSelect: () => onSelect(endKey(connection.a)) },
    ...stretches.slice(0, -1).map((s) => ({ key: s.to!, name: patchName(s.to!) })),
    { key: "b", name: names.b, onSelect: () => onSelect(endKey(connection.b)) },
  ];
  const legs: Leg[] = mate ? [{ look: "mate", children: pins }] : stretches.map((s, i) => {
    const harness = view.harnesses.find((h) => h.id === s.harness);
    return {
      look: harness ? "harness" : "open",
      children: (
        <>
          {harness ? <Button size="xs" variant="outline" onClick={() => onOpenHarness(harness.id)}><Cable /> {harness.name}</Button> : null}
          {!harness && canEdit && !connection.testOnly ? <HarnessButtons document={document} free={free} without={connection.harnesses} onApply={onApply} onOpenHarness={onOpenHarness} onNewHarness={onNewHarness} /> : null}
          {i ? null : pins}
        </>
      ),
    };
  });
  return (
    <>
      <Head type={mate ? "mate" : "link"} name={connectionName(id)} of={{ word: "in", name: record.name, onSelect: () => onSelect(null) }} note={connection.testOnly ? "Test only" : undefined} onDelete={canEdit ? () => onDelete(id) : undefined} />
      <Figure><Way stops={stops} legs={legs} /></Figure>
      <Issues findings={view.findings} match={{ exact: id }} nets={connectionNets} />
      {connection.status === "pending" && !connection.pins.length && !connection.unpaired.length ? null : (
        <Section title="Pins">
          <PinMap connection={connection} names={names} canEdit={canEdit} onMap={(mapping) => onApply([{ op: "set-mapping", id, mapping }])}
            onTrace={(pin) => onTrace({ at: connection.a.occ, conn: connection.a.conn, pin })} />
        </Section>
      )}
      <Section title="Settings">
        {mate ? <MateSettings connection={connection} names={names} view={view} canEdit={canEdit} onApply={onApply} /> : null}
        {mate ? (
          <Fact label="Pins joined by">
            {connection.basis ? BASIS[connection.basis] ?? connection.basis : "—"}
            {canEdit && authored ? <Button size="xs" variant="ghost" className="ml-1" onClick={() => onApply([{ op: "set-mapping", id, mapping: null }])}>Reset</Button> : null}
          </Fact>
        ) : (
          <>
            {connection.basis === "wires" ? <Fact label="Pins joined by">Wires</Fact> : null}
            <Row label="Test only"><Switch aria-label="Test only" checked={!!connection.testOnly} disabled={!canEdit} onCheckedChange={(testOnly) => onApply([{ op: "set-link", id, testOnly }])} /></Row>
          </>
        )}
        {placed ? (
          <Fact label="Line">
            Moved
            {canEdit ? <Button size="xs" variant="ghost" className="ml-1" onClick={() => onApply([{ op: "set-layout", items: { [id]: null } }])}>Reset</Button> : null}
          </Fact>
        ) : null}
      </Section>
    </>
  );
}

/** A sub-port or an export. */
function NamedPanel({ record, view, id, canEdit, onSelect, onTrace, onApply, onDelete }: RailProps & { id: string }) {
  const { document } = record;
  const subport = document.subports?.find((s) => s.id === id);
  const exported = document.exports?.find((x) => x.id === id);
  const end: ConnectionEnd = subport ? { occ: subport.occ, conn: subport.conn, subport: id } : exported!.end;
  const type: PanelType = subport ? "subport" : "export";
  const inner = document.subports?.find((s) => s.id === end.subport);
  const board = view.occurrences.find((o) => o.id === end.occ);
  const own = inner && new Set(inner.pins.flat());
  const pins = (board?.connectors.find((c) => c.name === end.conn)?.pins ?? []).filter((p) => !own || own.has(p.number));
  const on = view.connections.filter((c) => endKey(c.a) === endKey(end) || endKey(c.b) === endKey(end));
  return (
    <>
      <Head name={<Title label="Name" name={(subport ?? exported)!.name} canEdit={canEdit}
        onRename={(name) => onApply([{ op: subport ? "rename-subport" : "rename-export", id, name }])} />} type={type} of={{ word: subport ? "on" : "in", name: subport ? endName(document, { occ: end.occ, conn: end.conn }) : record.name, onSelect: () => onSelect(subport ? connectorKey(end.occ, end.conn) : null) }} onDelete={canEdit ? () => onDelete(id) : undefined} />
      <Issues findings={view.findings} match={{ exact: id }} />
      {subport ? null : <Section title="Port for"><Item type={inner ? "subport" : "connector"} onClick={() => onSelect(endKey(end))}><span className="text-foreground">{endName(document, end)}</span></Item></Section>}
      {on.length ? <Section title="Goes to" count={on.length}>{on.map((c) => <Item key={c.id} code={connectionName(c.id)} detail={c.pins.length ? count(c.pins.length, "pin") : "No pins"} onClick={() => onSelect(c.id)}><span className="text-foreground">{endName(document, endKey(c.a) === endKey(end) ? c.b : c.a)}</span></Item>)}</Section> : null}
      {pins.length ? <Section title="Pins" count={pins.length}><ConnectorPins pins={pins} unit={board?.kind === "device"} takenBy={joined(view, end.occ, end.conn)} onTrace={(pin) => onTrace({ at: end.occ, conn: end.conn, pin })} /></Section> : subport ? <Section><Fact label="Pins">{[...new Set(subport.pins.map(pinText))].join(", ")}</Fact></Section> : null}
    </>
  );
}

function SuggestionPanel({ record: { document }, view, suggestion, canEdit, onSelect, onApply }: RailProps & { suggestion: string }) {
  const s = view.suggestions.find((x) => x.key === suggestion)!;
  const id = nextId("m", usedIds(document));
  return (
    <>
    <Head type="suggestion" name={`${endName(document, s.a)} – ${endName(document, s.b)}`} />
    <Figure><Way stops={[{ key: "a", name: endName(document, s.a) }, { key: "b", name: endName(document, s.b) }]} legs={[{ look: "open", children: `${s.nets.agree} of ${s.nets.compared} net names match` }]} /></Figure>
    <Section>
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
