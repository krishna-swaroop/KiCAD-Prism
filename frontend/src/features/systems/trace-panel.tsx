import { useState } from "react";
import { ExternalLink, X } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useServerState } from "@/lib/server-state";
import { cn } from "@/lib/utils";

import { boardViewerUrl, connectorKey, readTrace, type DocumentOccurrence, type TraceHop } from "./api";
import { SystemRail } from "./systems-ui";

interface TracePanelProps {
  systemId: string;
  revision: number;
  /** `occ/conn/number`. */
  pin: string;
  /** Document occurrences, used to build Schematic deep-links for board hops. */
  occurrences?: DocumentOccurrence[];
  /** Select an item on the sheet: a connector, a mate, a harness wire. */
  onSelect: (id: string) => void;
  onOpenHarness: (id: string) => void;
  onClose: () => void;
}

/** A net's short name: its last path segment, case folded. */
function short(net: string | null): string {
  return (net ?? "").split("/").pop()!.toLowerCase();
}

/** Each hop's depth: how many hops lie between it and the start. */
export function depths(hops: TraceHop[]): number[] {
  const out: number[] = [];
  for (const hop of hops) out.push(hop.from === null ? 0 : (out[hop.from] ?? 0) + 1);
  return out;
}

/** Hop indexes in tree order: each hop, then the hops reached from it, in reach order. */
export function treeOrder(hops: TraceHop[]): number[] {
  const children = new Map<number, number[]>();
  const roots: number[] = [];
  hops.forEach((hop, i) => {
    if (hop.from === null) roots.push(i);
    else children.set(hop.from, [...(children.get(hop.from) ?? []), i]);
  });
  const out: number[] = [];
  const stack = [...roots].reverse();
  while (stack.length > 0) {
    const i = stack.pop()!;
    out.push(i);
    stack.push(...[...(children.get(i) ?? [])].reverse());
  }
  return out;
}

/** The system's own occurrence a hop belongs to: inside a package, the package it was entered from. */
export function ownOcc(hops: TraceHop[], i: number): string {
  let at = i;
  while ((hops[at].within?.length ?? 0) > 0 && hops[at].from !== null) at = hops[at].from!;
  return hops[at].occ;
}

function roleLabel(role: TraceHop["role"]): string | null {
  if (role === "ic") return "IC";
  if (role === "test_point") return "TP";
  if (role === "passive") return "R/L";
  return null;
}

function Via({ hop, onSelect, onOpenHarness }: { hop: TraceHop } & Pick<TracePanelProps, "onSelect" | "onOpenHarness">) {
  const { via } = hop;
  if (via.kind === "mate" && via.id) {
    return <button type="button" className="font-mono hover:underline" onClick={() => onSelect(via.id!)}>{via.id}</button>;
  }
  if (via.kind === "wire" && via.id) {
    const harness = via.id.slice(0, via.id.indexOf("/"));
    const tip = via.detail ? `${via.label ?? via.id} · ${via.detail}` : (via.label ?? via.id);
    return (
      <div className="min-w-0">
        <button type="button" className="block max-w-full truncate hover:underline" title={tip}
          onClick={() => {
            onOpenHarness(harness);
            onSelect(via.id!);
          }}>
          {via.label ?? via.id}
        </button>
        {via.detail ? (
          <span className="block truncate text-[10px] text-muted-foreground" title={via.detail}>{via.detail}</span>
        ) : null}
      </div>
    );
  }
  if (via.kind === "passive_bridge") {
    return (
      <span className="font-mono text-[11px] text-amber-600 dark:text-amber-400" title={via.detail ?? via.label ?? "series passive"}>
        {via.label ?? "bridge"}
      </span>
    );
  }
  if (via.kind === "package") return <span title={(hop.path ?? []).join(" › ")}>{hop.occurrence}</span>;
  if (via.kind === "port") return <span className="text-muted-foreground">{via.label}</span>;
  if (via.kind === "net") return <span className="text-muted-foreground">net</span>;
  return null;
}

/** How an inner hop was reached, as text: its mate or wire is not on this sheet. */
function ViaText({ hop }: { hop: TraceHop }) {
  const { via } = hop;
  const text = via.kind === "mate" ? via.id
    : via.kind === "wire" || via.kind === "port" || via.kind === "passive_bridge" ? via.label
      : via.kind === "net" ? "net" : null;
  return <span className={via.kind === "mate" || via.kind === "passive_bridge" ? "font-mono" : "text-muted-foreground"}>{text}</span>;
}

/** A pin's trace through the system: every pin on its net, nearest first, with how each was reached. */
export function TracePanel(props: TracePanelProps) {
  const { systemId, revision, pin, occurrences, onSelect, onOpenHarness, onClose } = props;
  const [silicon, setSilicon] = useState(false);
  const trace = useServerState(
    ["systems", "trace", systemId, revision, pin, silicon ? "silicon" : "connector"],
    (signal) => readTrace(systemId, pin, signal, silicon ? { depth: "silicon", bridgePassives: true } : undefined),
    { keepPrevious: true },
  );
  const hops = trace.data?.pin === pin ? trace.data.hops : [];
  const depth = depths(hops);
  const order = treeOrder(hops);
  const heading = trace.data?.net?.label ?? hops[0]?.net ?? pin;
  const start = short(hops[0]?.net ?? null);
  const boards = new Set(hops.map((h) => [...(h.within ?? []), h.occ].join(">"))).size;
  const occById = new Map((occurrences ?? []).map((o) => [o.id, o]));
  return (
    <SystemRail
      ariaLabel="Trace"
      bodyClassName="min-h-0 flex-1 overflow-y-auto p-3"
      title={<span className="truncate" title={heading}>{heading}</span>}
      headerExtra={(
        <>
          <span className="text-xs font-normal tabular-nums text-muted-foreground">{`${hops.length} pins · ${boards} boards`}</span>
          <Button variant="ghost" size="icon-sm" title="Close" aria-label="Close trace" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </>
      )}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="inline-flex rounded-md border p-0.5 text-[11px]" role="group" aria-label="Trace depth">
          <button type="button" onClick={() => setSilicon(false)} aria-pressed={!silicon}
            className={cn("rounded px-2 py-0.5 font-medium transition-colors",
              !silicon ? "bg-secondary text-secondary-foreground" : "text-muted-foreground hover:text-foreground")}>
            Connectors
          </button>
          <button type="button" onClick={() => setSilicon(true)} aria-pressed={silicon}
            className={cn("rounded px-2 py-0.5 font-medium transition-colors",
              silicon ? "bg-secondary text-secondary-foreground" : "text-muted-foreground hover:text-foreground")}>
            Silicon (+ passives)
          </button>
        </div>
      </div>
      {trace.error ? <p className="text-xs text-destructive">{trace.error.message}</p> : null}
      <table className="w-full table-fixed text-xs" aria-label="Hops">
        <thead className="text-left text-muted-foreground">
          <tr>
            <th className="font-medium">Pin</th>
            <th className="w-[28%] font-medium">Net</th>
            <th className="w-[26%] font-medium">Via</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {order.map((i) => {
            const hop = hops[i];
            const inside = hop.within?.length ? hop.within : null;
            const role = roleLabel(hop.role);
            const schUrl = !inside ? boardViewerUrl(occById.get(hop.occ), "sch", hop.conn) : null;
            return (
              <tr key={`${(hop.within ?? []).join(">")}>${hop.occ}/${hop.conn}/${hop.number}`} className={i === 0 ? "bg-accent/50" : undefined}>
                <td className="py-1" style={{ paddingLeft: `${Math.min(depth[i], 8) * 8}px` }}>
                  <div className="flex items-center gap-1 min-w-0">
                    <button type="button" className="min-w-0 flex-1 truncate text-left hover:underline"
                      title={[...(inside ?? []), hop.occurrence, hop.mpn ?? ""].filter(Boolean).join(" › ")}
                      onClick={() => onSelect(inside ? ownOcc(hops, i) : connectorKey(hop.occ, hop.conn))}>
                      {`${hop.occurrence} / ${hop.conn} / ${hop.number}`}
                      {hop.name ? <span className="ml-1 text-muted-foreground">{hop.name}</span> : null}
                    </button>
                    {role ? <Badge variant="outline" className="h-4 px-1 text-[9px]">{role}</Badge> : null}
                    {hop.dnp ? <Badge variant="destructive" className="h-4 px-1 text-[9px]">DNP</Badge> : null}
                    {schUrl ? (
                      <a href={schUrl} target="_blank" rel="noreferrer" title={`Open ${hop.conn} in Schematic`}
                        aria-label={`Open ${hop.conn} in Schematic`}
                        className="shrink-0 text-muted-foreground hover:text-foreground">
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : null}
                  </div>
                </td>
                <td className={cn("truncate py-1 font-mono", hop.net && short(hop.net) !== start && "text-warning")}
                  title={hop.net ?? ""}>
                  {hop.net ?? "—"}
                </td>
                <td className="truncate py-1">
                  {inside ? <ViaText hop={hop} /> : <Via hop={hop} onSelect={onSelect} onOpenHarness={onOpenHarness} />}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </SystemRail>
  );
}
