import { useState, type ReactNode } from "react";
import { ExternalLink, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useServerState } from "@/lib/server-state";
import { formatDate } from "@/lib/format-date";

import {
  connectionName, connectorKey, listRevisions, nextId, usedIds,
  type ConnectionEnd, type Op, type SystemDocument, type SystemRecord, type SystemView, type TraceStart, type ViewConnector, type ViewOccurrence,
} from "./api";
import { ConnectorPins, PinMap } from "./pin-map";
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
}

function Section({ title, children }: { title?: ReactNode; children: ReactNode }) {
  return (
    <section className="space-y-1.5 border-b px-3 py-3 last:border-b-0">
      {title ? <h3 className="text-xs font-medium text-muted-foreground">{title}</h3> : null}
      {children}
    </section>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-6 items-center justify-between gap-3 text-xs">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span className="min-w-0 truncate">{children}</span>
    </div>
  );
}

/** One line that selects something. */
function Item({ children, detail, onClick }: { children: ReactNode; detail?: ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="-mx-1.5 flex w-[calc(100%+0.75rem)] items-center justify-between gap-2 rounded px-1.5 py-1 text-left text-xs hover:bg-accent">
      <span className="min-w-0 truncate">{children}</span>
      <span className="shrink-0 text-muted-foreground">{detail}</span>
    </button>
  );
}

/** A name that saves when it is left or Enter is pressed. */
function Title({ name, canEdit, label, onRename }: { name: string; canEdit: boolean; label: string; onRename: (name: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const save = () => {
    const next = draft?.trim();
    if (next && next !== name) onRename(next);
    setDraft(null);
  };
  return (
    <Input aria-label={label} value={draft ?? name} disabled={!canEdit} maxLength={120} onChange={(event) => setDraft(event.target.value)} onBlur={save}
      className="-mx-2 h-8 border-transparent px-2 text-sm font-semibold hover:border-input disabled:opacity-100"
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur();
        if (event.key === "Escape") setDraft(null);
      }} />
  );
}

function DeleteButton({ canEdit, onClick }: { canEdit: boolean; onClick: () => void }) {
  return canEdit ? <Section><Button variant="ghost" size="sm" className="text-destructive" onClick={onClick}><Trash2 /> Delete</Button></Section> : null;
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
  if (view.suggestions.some((s) => s.key === selected)) return <SuggestionPanel {...props} suggestion={selected!} />;
  return <SystemPanel {...props} />;
}

function SystemPanel({ record, view, canEdit, onSelect, onApply }: RailProps) {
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
            <Item key={o.id} onClick={() => onSelect(o.id)} detail={o.status === "ready" ? o.connectors.length : <Badge variant="outline">{o.status}</Badge>}>{o.name}</Item>
          ))}
        </Section>
      ) : null}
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

/** Where a block's source opens in Prism. */
export function sourceUrl({ source }: Pick<ViewOccurrence, "source">): string | null {
  if (source.projectId) return `/project/${encodeURIComponent(source.projectId)}`;
  if (source.systemId) return `/system/${encodeURIComponent(source.systemId)}`;
  return null;
}

function BlockPanel({ record: { document }, board, canEdit, onSelect, onApply, onDelete }: RailProps & { board: ViewOccurrence }) {
  const url = sourceUrl(board);
  const { commit, revision, follow } = board.source;
  return (
    <>
      <Section>
        <Title label="Name" name={board.name} canEdit={canEdit} onRename={(name) => onApply([{ op: "rename-occurrence", id: board.id, name }])} />
        {commit ? <Fact label="Commit"><span className="font-mono">{commit.slice(0, 7)}</span></Fact> : null}
        {revision !== undefined ? <Fact label="Revision">{revision}</Fact> : null}
        {board.status !== "ready" ? <Fact label="Status"><Badge variant="outline">{board.status}</Badge></Fact> : null}
        {board.kind !== "device" ? (
          <Fact label="Watch for updates">
            <Switch aria-label="Watch for updates" checked={follow !== false} disabled={!canEdit}
              onCheckedChange={(on) => onApply([{ op: "set-follow", id: board.id, follow: on }])} />
          </Fact>
        ) : null}
        {url ? <Button asChild variant="outline" size="sm"><Link to={url}><ExternalLink /> Open</Link></Button> : null}
      </Section>
      {board.connectors.length > 0 ? (
        <Section title={board.kind === "package" ? "Ports" : "Connectors"}>
          {board.connectors.map((c) => (
            <Item key={c.name} onClick={() => onSelect(connectorKey(board.id, c.name))} detail={usage(document, board.id, c.name) || "—"}>
              <span className="mr-2 font-mono font-medium">{c.name}</span><span className="text-muted-foreground">{c.mpn}</span>
            </Item>
          ))}
        </Section>
      ) : null}
      <DeleteButton canEdit={canEdit} onClick={() => onDelete(board.id)} />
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
      <Section>
        <h2 className="text-sm font-semibold">{`${board.name} ${connector.name}`}</h2>
        <Fact label="Part">{connector.mpn ?? "—"}</Fact>
        <Fact label="Pins">{connector.pinCount}</Fact>
      </Section>
      {connections.length > 0 ? (
        <Section title="Connections">
          {connections.map((c) => (
            <Item key={c.id} onClick={() => onSelect(c.id)} detail={c.pins.length || "—"}>
              {`${connectionName(c.id)}  ${endName(document, here(c.a) ? c.b : c.a)}`}
            </Item>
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
        <Section title="Nets">
          <ConnectorPins pins={connector.pins} onTrace={(pin) => onTrace({ at: board.id, conn: connector.name, pin })} />
        </Section>
      ) : null}
    </>
  );
}

const BASIS: Record<string, string> = {
  geometry: "Pin positions", "pin-map": "Catalog", system: "Set here",
};

function ConnectionPanel({ record: { document }, view, id, canEdit, onSelect, onTrace, onApply, onDelete }: RailProps & { id: string }) {
  const connection = view.connections.find((c) => c.id === id)!;
  const names = { a: endName(document, connection.a), b: endName(document, connection.b) };
  const select = (end: ConnectionEnd) => onSelect(end.subport ?? connectorKey(end.occ, end.conn));
  const authored = document.connections?.some((c) => c.id === id && c.mapping);
  return (
    <>
      <Section>
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          {connectionName(id)}
          <Badge variant="outline">{connection.kind === "mate" ? "Mate" : "Link"}</Badge>
        </h2>
        <Fact label="From"><button type="button" className="hover:underline" onClick={() => select(connection.a)}>{names.a}</button></Fact>
        <Fact label="To"><button type="button" className="hover:underline" onClick={() => select(connection.b)}>{names.b}</button></Fact>
        <Fact label="Joined pins">{connection.status === "pending" ? "…" : connection.pins.length}</Fact>
        {connection.basis ? (
          <Fact label="Pins from">
            {BASIS[connection.basis] ?? connection.basis}
            {canEdit && authored && connection.kind === "mate" ? (
              <Button size="xs" variant="ghost" className="ml-1" onClick={() => onApply([{ op: "set-mapping", id, mapping: null }])}>Reset</Button>
            ) : null}
          </Fact>
        ) : null}
      </Section>
      <Section>
        <PinMap connection={connection} names={names} canEdit={canEdit} onMap={(mapping) => onApply([{ op: "set-mapping", id, mapping }])}
          onTrace={(pin) => onTrace({ at: connection.a.occ, conn: connection.a.conn, pin })} />
      </Section>
      <DeleteButton canEdit={canEdit} onClick={() => onDelete(id)} />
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
      <Section>
        <Title label="Name" name={(subport ?? exported)!.name} canEdit={canEdit}
          onRename={(name) => onApply([{ op: subport ? "rename-subport" : "rename-export", id, name }])} />
        <Fact label={subport ? "Connector" : "Exports"}>
          <button type="button" className="hover:underline" onClick={() => onSelect(end.subport ?? connectorKey(end.occ, end.conn))}>{endName(document, end)}</button>
        </Fact>
        {subport ? <Fact label="Pins">{subport.pins.join(", ")}</Fact> : null}
      </Section>
      <DeleteButton canEdit={canEdit} onClick={() => onDelete(id)} />
    </>
  );
}

function SuggestionPanel({ record: { document }, view, suggestion, canEdit, onSelect, onApply }: RailProps & { suggestion: string }) {
  const s = view.suggestions.find((x) => x.key === suggestion)!;
  const id = nextId("m", usedIds(document));
  return (
    <Section>
      <h2 className="flex items-center gap-2 text-sm font-semibold">Suggested mate</h2>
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
  );
}
