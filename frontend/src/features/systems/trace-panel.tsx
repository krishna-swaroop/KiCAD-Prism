import { Fragment, useState } from "react";
import { CircuitBoard, FileText, Loader2, X } from "lucide-react";
import { Link } from "react-router-dom";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { connectionName, connectorKey, type SystemDocument, type SystemTrace, type TracePin, type TraceSegment, type TraceStop } from "./api";
import { boardUrl, itemName, traceTree, type TraceRequest } from "./trace";

const SHOWN = 6;

const STOPS: Record<TraceStop["reason"], string> = {
  unconnected: "Not connected", unmapped: "Pin not joined", exported: "Port", restricted: "Restricted", pending: "Reading",
  failed: "Cannot be read", missing: "Connector missing", unwired: "No wire", loose: "Loose end", part: "Stops at",
};

function groupBy<T>(items: T[], key: (item: T) => string): [string, T[]][] {
  const groups = new Map<string, T[]>();
  for (const item of items) groups.set(key(item), [...(groups.get(key(item)) ?? []), item]);
  return [...groups];
}

/** A connector's pins on the net, one line per outcome. */
interface PinLine { conn: string; pins: string[]; stop: TraceStop | null; to: string[] }

export function pinLines(pins: TracePin[]): PinLine[] {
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

function SegmentView({ segment, known, depth, request, onSelect, onTrace }: {
  /** The name at the top of the panel; a board that calls the net so does not say it again. */
  known: string | undefined;
  segment: TraceSegment; depth: number; request: TraceRequest; onSelect: (id: string) => void; onTrace: (request: TraceRequest) => void;
}) {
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
  const differs = segment.pins.filter((p) => p.schematicNet);
  const net = segment.net ?? ([...new Set(segment.pins.flatMap((p) => (p.name && p.name !== p.number ? [p.name] : [])))].join(", ") || (segment.source.projectId ? "No net" : "No name"));
  return (
    <li className="border-b py-2 pr-3 text-xs" style={{ paddingLeft: 12 + Math.min(depth, 6) * 12 }}>
      {from ? (
        <div className="mb-1 text-muted-foreground">
          {from.connection ? (
            <button type="button" disabled={!outer} className="font-medium enabled:hover:underline" onClick={() => onSelect(from.connection!.id)}>
              {connectionName(from.connection.id)}
            </button>
          ) : <span className="font-medium">{from.part}</span>}
          {carried ? <span className="text-foreground">{` · ${carried}`}</span> : null}
          <span className={cn("font-mono", carried ? "block" : "ml-2")}>{`${from.a.conn}.${from.a.number} → ${from.b.conn}.${from.b.number}`}{from.pins > 1 ? ` · ${from.pins} pins` : null}</span>
        </div>
      ) : null}
      <div className="flex min-h-6 items-center gap-1">
        <button type="button" className="min-w-0 flex-1 text-left text-[13px] font-semibold [overflow-wrap:anywhere] hover:underline" onClick={() => onSelect(own)}>
          {[...segment.within.map((w) => (w.revision === null ? w.name : `${w.name} (rev ${w.revision})`)), segment.name].join(" › ")}
        </button>
        {sch ? <Button asChild variant="ghost" size="icon-xs"><Link to={sch} title="Schematic" aria-label={`Open ${segment.name} schematic`}><FileText /></Link></Button> : null}
        {pcb ? <Button asChild variant="ghost" size="icon-xs"><Link to={pcb} title="PCB" aria-label={`Open ${segment.name} PCB`}><CircuitBoard /></Link></Button> : null}
      </div>
      {net.slice(net.lastIndexOf("/") + 1) === known ? null : <div className="font-mono [overflow-wrap:anywhere]">{net}</div>}
      <ul className="space-y-0.5" aria-label={`${segment.name} pins`}>
        {pinLines(segment.pins).map((line) => (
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
      {differs.length > 0 ? (
        <div className="mt-1 text-warning-text">
          {groupBy(differs, (p) => p.schematicNet!).map(([net, pins]) => (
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
            {`${s.harness ? `${s.harness} ` : ""}${s.ref}${s.dnp ? " DNP" : ""}${s.net ? ` → ${s.net}` : ""}`}
          </span>
          <Button size="xs" variant="outline" onClick={() => onTrace({ ...request, through: [...request.through, s.id] })}>Continue</Button>
        </div>
      ))}
    </li>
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
  const boards = new Set(trace?.segments.map((s) => s.at)).size;
  const pins = trace?.segments.reduce((n, s) => n + s.pins.length, 0) ?? 0;
  return (
    <section aria-label="Trace">
      <header className="sticky top-0 z-10 flex items-start gap-2 border-b bg-card px-3 py-2">
        <div className="min-w-0 flex-1">
          <h2 className="font-mono text-sm font-semibold [overflow-wrap:anywhere]">
            {names[0] ?? start.net ?? item ?? `${start.conn}.${start.pin}`}
          </h2>
          {item && names.length ? <div className="font-mono text-xs [overflow-wrap:anywhere]">{item}</div> : null}
          {names.length > 1 ? <div className="font-mono text-xs text-muted-foreground [overflow-wrap:anywhere]">{names.slice(1).join(", ")}</div> : null}
          {trace ? (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              {`${boards} ${boards === 1 ? "board" : "boards"} · ${pins} ${pins === 1 ? "pin" : "pins"}`}
              {trace.status === "pending" ? <><Loader2 className="size-3 animate-spin" /> Reading boards</> : null}
            </div>
          ) : null}
        </div>
        <Button variant="ghost" size="icon-xs" title="Close (Esc)" aria-label="Close trace" onClick={onClose}><X /></Button>
      </header>
      {error ? <p role="alert" className="p-3 text-xs text-destructive">{error}</p> : null}
      {!trace && !error ? <div className="p-3"><Loader2 className="size-4 animate-spin text-muted-foreground" aria-label="Tracing" /></div> : null}
      <ol aria-label="Boards">
        {traceTree(trace?.segments ?? []).map(({ segment, index, depth }) => (
          <Fragment key={index}>
            <SegmentView segment={segment} known={names[0]} depth={depth} request={request} onSelect={onSelect} onTrace={onTrace} />
          </Fragment>
        ))}
      </ol>
    </section>
  );
}
