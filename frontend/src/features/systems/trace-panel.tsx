import { memo, useMemo, useState } from "react";
import { CircuitBoard, FileText, Loader2, X } from "lucide-react";
import { Link } from "react-router-dom";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { connectionName, connectorKey, spelt, type SystemDocument, type SystemTrace, type TracePin, type TraceStop } from "./api";
import { Fact, Head, Section } from "./rail-parts";
import { boardUrl, itemName, traceRows, type TraceRequest, type TraceRow } from "./trace";

const SHOWN = 6;

const STOPS: Record<TraceStop["reason"], string> = {
  unconnected: "Not connected", unmapped: "Pin not joined", exported: "Port", restricted: "Restricted", pending: "Reading",
  failed: "Cannot be read", missing: "Connector missing", unwired: "No wire", loose: "Loose end", part: "Stops at",
};

function groupBy<T>(items: T[], key: (item: T) => string): [string, T[]][] {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const k = key(item);
    let list = groups.get(k);
    if (!list) groups.set(k, (list = []));
    list.push(item);
  }
  return [...groups];
}

/** A connector's pins on the net, one line per outcome. */
interface PinLine { conn: string; pins: string[]; stop: TraceStop | null; to: string[] }

function pinLines(pins: TracePin[]): PinLine[] {
  return groupBy(pins, (p) => `${p.conn}\n${p.stop ? `${p.stop.reason}\n${p.stop.at ?? ""}` : p.to.map((t) => t.connection.path + t.connection.id).join()}`)
    .map(([, group]) => ({
      conn: group[0].conn, pins: group.map((p) => p.number), stop: group[0].stop,
      to: [...new Set(group[0].to.map((t) => connectionName(t.connection.id)))],
    }));
}

/** The first few, then a button for the rest. */
function Few<T>({ items, children }: { items: T[]; children: (item: T) => React.ReactNode }) {
  const [all, setAll] = useState(false);
  return (
    <>
      {(all ? items : items.slice(0, SHOWN)).map(children)}
      {!all && items.length > SHOWN ? (
        <Button size="xs" variant="ghost" className="h-5 text-muted-foreground" onClick={() => setAll(true)}>{`+${items.length - SHOWN}`}</Button>
      ) : null}
    </>
  );
}

const few = (all: string[]) => (all.length > SHOWN ? [...all.slice(0, SHOWN), `+${all.length - SHOWN}`] : all);

const LANE = 14;
/** How far down a board is that was reached from another: what it was reached through is above it. */
const HOP = 48;
const laneAt = (lane: number) => 16 + Math.min(lane, 8) * LANE;
const LINE = "absolute w-0.5 bg-kind-link/60";

const SegmentView = memo(function SegmentView({ row, known, request, onSelect, onTrace }: {
  /** The name at the top of the panel; a board that calls the net so does not say it again. */
  known: string | undefined;
  row: TraceRow; request: TraceRequest; onSelect: (id: string) => void; onTrace: (request: TraceRequest) => void;
}) {
  const { segment, lane, past, turns, goesOn } = row;
  const x = laneAt(lane);
  const [own, ...inner] = segment.at.split("/");
  const { from } = segment;
  const outer = from?.connection?.path === "";
  const landing = from ? `${from.b.conn}.${from.b.number}` : undefined;
  const carried = [
    ...few(from?.connection?.patches ?? []),
    ...(from?.connection?.harnesses ?? []).map((h) => {
      const crossed = [...h.wires.map((w) => `${h.id.toUpperCase()}-${w}`), ...h.parts];
      return `${h.name} ${few(crossed).join(", ")}`.trim();
    }),
  ].join(" · ") || null;
  const [sch, pcb] = [boardUrl(segment, "sch", landing), boardUrl(segment, "pcb", landing)];
  const lines = useMemo(() => pinLines(segment.pins), [segment.pins]);
  const differsByNet = useMemo(() => {
    const differs = segment.pins.filter((p) => p.schematicNet);
    return differs.length ? groupBy(differs, (p) => p.schematicNet!) : [];
  }, [segment.pins]);
  const net = (segment.net && spelt(segment.net)) ?? ([...new Set(segment.pins.flatMap((p) => (p.name && p.name !== p.number ? [p.name] : [])))].join(", ") || (segment.source.projectId ? "No net" : "No name"));
  return (
    <li className="relative pb-3 pr-4 text-xs" style={{ paddingLeft: x + 20 }}>
      <span aria-hidden>
        {past.map((l) => <span key={l} className={cn(LINE, "inset-y-0")} style={{ left: laneAt(l) }} />)}
        {turns ? <span className="absolute top-2 h-0.5 bg-kind-link/60" style={{ left: laneAt(lane - 1), width: LANE }} /> : null}
        {from ? <span className={cn(LINE, turns ? "top-2" : "top-0", "bottom-0")} style={{ left: x, ...(goesOn ? {} : { bottom: "auto", height: turns ? HOP - 8 : HOP }) }} /> : goesOn ? <span className={cn(LINE, "bottom-0 top-3")} style={{ left: x }} /> : null}
        <span className="absolute size-3.5 rounded-[4px] border-2 border-kind-link bg-card" style={{ left: x - 6, top: from ? HOP : 5 }} />
      </span>
      {from ? (
        <div className="flex flex-col justify-center overflow-hidden text-muted-foreground" style={{ height: HOP - 5 }}>
          <div className="truncate">
            {from.connection ? (
              <button type="button" disabled={!outer} className="font-medium text-foreground enabled:hover:underline" onClick={() => onSelect(from.connection!.id)}>
                {connectionName(from.connection.id)}
              </button>
            ) : <span className="font-medium text-foreground">{from.part}</span>}
            {carried ? <span title={carried}>{` · ${carried}`}</span> : null}
          </div>
          <span className="truncate font-mono">{`${from.a.conn}.${from.a.number} → ${from.b.conn}.${from.b.number}`}{from.pins > 1 ? ` · ${from.pins} pins` : null}</span>
        </div>
      ) : null}
      <div className="flex min-h-6 items-center gap-1">
        <button type="button" className="min-w-0 flex-1 text-left text-[13px] font-semibold [overflow-wrap:anywhere] hover:underline" onClick={() => onSelect(own)}>
          {segment.within.length ? (
            <span className="block truncate text-xs font-normal leading-4 text-muted-foreground" title={segment.within.map((w) => w.name).join(" › ")}>
              {`${segment.within.map((w) => (w.revision === null ? w.name : `${w.name} (rev ${w.revision})`)).join(" › ")} › `}
            </span>
          ) : null}
          {segment.name}
        </button>
        {sch ? <Button asChild variant="ghost" size="icon-xs"><Link to={sch} title="Schematic" aria-label={`Open ${segment.name} schematic`}><FileText /></Link></Button> : null}
        {pcb ? <Button asChild variant="ghost" size="icon-xs"><Link to={pcb} title="PCB" aria-label={`Open ${segment.name} PCB`}><CircuitBoard /></Link></Button> : null}
      </div>
      {net.slice(net.lastIndexOf("/") + 1) === known ? null : <div className="font-mono [overflow-wrap:anywhere]">{net}</div>}
      <ul className="space-y-0.5" aria-label={`${segment.name} pins`}>
        {lines.map((line) => (
          <li key={`${line.conn}${line.pins[0]}`} className="flex items-baseline justify-between gap-2">
            <button type="button" className="min-w-0 truncate text-left font-mono enabled:hover:underline" title={`${line.conn} ${line.pins.join(", ")}`}
              onClick={() => onSelect(inner.length ? own : connectorKey(own, line.conn))}>
              {line.pins.length > SHOWN ? `${line.conn} · ${line.pins.length} pins` : `${line.conn}.${line.pins.join(", ")}`}
            </button>
            <span className="shrink-0 text-muted-foreground">
              {line.stop ? [STOPS[line.stop.reason], line.stop.reason === "unconnected" ? null : line.stop.at].filter(Boolean).join(" ") : line.to.join(", ")}
            </span>
          </li>
        ))}
      </ul>
      {differsByNet.length > 0 ? (
        <div className="mt-1 text-warning-text">
          {differsByNet.map(([net, pins]) => (
            <div key={net}>{`Schematic: ${net} at ${pins.map((p) => `${p.conn}.${p.number}`).join(", ")}`}</div>
          ))}
        </div>
      ) : null}
      {segment.parts.length > 0 ? (
        <div className="mt-1 flex flex-wrap items-center gap-1">
          <Few items={segment.parts}>
            {({ ref, value, mpn, dnp, pins }) => {
              const url = boardUrl(segment, "sch", pins.length === 1 ? `${ref}.${pins[0].number}` : ref);
              const text = [ref, pins.length === 1 ? pins[0].name : null, dnp ? "DNP" : null].filter(Boolean).join(" ");
              return (
                <Badge key={ref} asChild={url !== null} variant="secondary" className="max-w-full truncate font-mono font-normal"
                  title={[mpn ?? value, pins.map((p) => p.number).join(", ")].filter(Boolean).join(" · ")}>
                  {url ? <Link to={url}>{text}</Link> : <span>{text}</span>}
                </Badge>
              );
            }}
          </Few>
        </div>
      ) : null}
      {segment.series.filter((s) => s.segment === null).map((s) => (
        <div key={s.id} className="mt-1 flex items-center justify-between gap-2">
          <span className="min-w-0 font-mono text-muted-foreground [overflow-wrap:anywhere]" title={s.value ?? undefined}>
            {`${s.harness ? `${s.harness} ` : ""}${s.ref}${s.dnp ? " DNP" : ""}${s.net ? ` → ${spelt(s.net)}` : ""}`}
          </span>
          <Button size="xs" variant="outline" onClick={() => onTrace({ ...request, through: [...request.through, s.id] })}>Continue</Button>
        </div>
      ))}
    </li>
  );
});

const NAMES_SHOWN = 8;

/** The other names of a net. A ground can have hundreds. */
function OtherNames({ names }: { names: string[] }) {
  const [all, setAll] = useState(false);
  const shown = all || names.length <= NAMES_SHOWN + 1 ? names : names.slice(0, NAMES_SHOWN);
  return (
    <Fact label="Also called">
      <span className="font-mono [overflow-wrap:anywhere]">{shown.join(", ")}</span>
      {shown.length < names.length ? <Button size="xs" variant="ghost" className="-ml-1 mt-1 text-muted-foreground" onClick={() => setAll(true)}>{`${names.length - shown.length} more`}</Button> : null}
    </Fact>
  );
}

/** A net's way through the system: each board it reaches, how it got there and where it stops. */
export function TracePanel({ request, patches, trace, error, onSelect, onTrace, onClose }: {
  request: TraceRequest; patches?: SystemDocument["patches"];
  trace: SystemTrace | undefined;
  error: string | null;
  /** Selects a block, connector or connection and brings it into view. */
  onSelect: (id: string) => void;
  onTrace: (request: TraceRequest) => void;
  onClose: () => void;
}) {
  const { start } = request;
  const item = start.item ? itemName(start.item, start.at ? undefined : patches) : null;
  const names = trace?.names ?? [];
  const count = (n: number, one: string) => (n ? [`${n} ${n === 1 ? one : `${one}s`}`] : []);
  const reached = [...new Map(trace?.segments.map((s) => [s.at, s.source])).values()];
  const boards = reached.filter((s) => s.commit).length;
  const pins = trace?.segments.reduce((n, s) => n + s.pins.length, 0) ?? 0;
  return (
    <section aria-label="Trace">
      <Head type="net" name={names[0] ?? (start.net && spelt(start.net)) ?? item ?? `${start.conn}.${start.pin}`}
        note={trace ? [...count(boards, "board"), ...count(reached.length - boards, "device"), ...count(pins, "pin")].join(", ") : undefined}
        action={<Button variant="ghost" size="icon-sm" title="Close (Esc)" aria-label="Close trace" onClick={onClose}><X /></Button>} />
      {names.length > 1 || (item && names.length) ? (
        <Section>
          {item && names.length ? <Fact label="From"><span className="font-mono [overflow-wrap:anywhere]">{item}</span></Fact> : null}
          {names.length > 1 ? <OtherNames key={names[0]} names={names.slice(1)} /> : null}
        </Section>
      ) : null}
      {error ? <p role="alert" className="p-3 text-xs text-destructive-text">{error}</p> : null}
      {!trace && !error ? <div className="p-3"><Loader2 className="size-4 animate-spin text-muted-foreground" aria-label="Tracing" /></div> : null}
      {trace?.status === "pending" ? <p className="flex items-center gap-1.5 px-4 pt-3 text-xs text-muted-foreground"><Loader2 className="size-3 animate-spin" /> Reading boards</p> : null}
      <ol aria-label="Boards" className="pb-2 pt-3">
        {traceRows(trace?.segments ?? []).map((row) => <SegmentView key={row.index} row={row} known={names[0]} request={request} onSelect={onSelect} onTrace={onTrace} />)}
      </ol>
    </section>
  );
}
