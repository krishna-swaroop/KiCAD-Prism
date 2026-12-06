import { X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ResizablePanel } from "@/components/ui/resizable-panel";
import { useServerState } from "@/lib/server-state";
import { cn } from "@/lib/utils";

import { connectorKey, readTrace, type TraceHop } from "./api";

interface TracePanelProps {
  systemId: string;
  revision: number;
  /** `occ/conn/number`. */
  pin: string;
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

function Via({ hop, onSelect, onOpenHarness }: { hop: TraceHop } & Pick<TracePanelProps, "onSelect" | "onOpenHarness">) {
  const { via } = hop;
  if (via.kind === "mate" && via.id) {
    return <button type="button" className="font-mono hover:underline" onClick={() => onSelect(via.id!)}>{via.id}</button>;
  }
  if (via.kind === "wire" && via.id) {
    const harness = via.id.slice(0, via.id.indexOf("/"));
    return (
      <button type="button" className="truncate hover:underline" title={via.label ?? via.id}
        onClick={() => {
          onOpenHarness(harness);
          onSelect(via.id!);
        }}>
        {via.label ?? via.id}
      </button>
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
  const text = via.kind === "mate" ? via.id : via.kind === "wire" || via.kind === "port" ? via.label : via.kind === "net" ? "net" : null;
  return <span className={via.kind === "mate" ? "font-mono" : "text-muted-foreground"}>{text}</span>;
}

/** A pin's trace through the system: every pin on its net, nearest first, with how each was reached. */
export function TracePanel(props: TracePanelProps) {
  const { systemId, revision, pin, onSelect, onOpenHarness, onClose } = props;
  const trace = useServerState(["systems", "trace", systemId, revision, pin], (signal) => readTrace(systemId, pin, signal),
    { keepPrevious: true });
  const hops = trace.data?.pin === pin ? trace.data.hops : [];
  const depth = depths(hops);
  const order = treeOrder(hops);
  const start = short(hops[0]?.net ?? null);
  const boards = new Set(hops.map((h) => [...(h.within ?? []), h.occ].join(">"))).size;
  return (
    <ResizablePanel side="right" storageKey="prism.systems.railWidth" defaultWidth={320} minWidth={280} maxWidth={640}
      className="bg-card" aria-label="Trace">
      <div className="flex h-10 items-center gap-2 border-b px-3 text-sm font-semibold">
        <span className="min-w-0 flex-1 truncate" title={trace.data?.net?.label}>{trace.data?.net?.label ?? pin}</span>
        <span className="text-xs font-normal tabular-nums text-muted-foreground">{`${hops.length} pins · ${boards} boards`}</span>
        <Button variant="ghost" size="icon-sm" title="Close" aria-label="Close trace" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {trace.error ? <p className="text-xs text-destructive">{trace.error.message}</p> : null}
        <table className="w-full table-fixed text-xs" aria-label="Hops">
          <thead className="text-left text-muted-foreground">
            <tr>
              <th className="font-medium">Pin</th>
              <th className="w-[30%] font-medium">Net</th>
              <th className="w-[24%] font-medium">Via</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {order.map((i) => {
              const hop = hops[i];
              const inside = hop.within?.length ? hop.within : null;
              return (
              <tr key={`${(hop.within ?? []).join(">")}>${hop.occ}/${hop.conn}/${hop.number}`} className={i === 0 ? "bg-accent/50" : undefined}>
                <td className="py-1" style={{ paddingLeft: `${Math.min(depth[i], 8) * 8}px` }}>
                  <button type="button" className="block w-full truncate text-left hover:underline"
                    title={[...(inside ?? []), hop.occurrence].join(" › ")}
                    onClick={() => onSelect(inside ? ownOcc(hops, i) : connectorKey(hop.occ, hop.conn))}>
                    {inside ? <span className="text-muted-foreground">{`${inside.join(" › ")} › `}</span> : null}
                    {`${hop.occurrence} / ${hop.conn} / ${hop.number}`}
                    {hop.name ? <span className="ml-1 text-muted-foreground">{hop.name}</span> : null}
                  </button>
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
      </div>
    </ResizablePanel>
  );
}
