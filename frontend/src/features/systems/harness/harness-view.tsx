import { useEffect, useState } from "react";
import { Cable as CableIcon, ChevronDown, Layers, Merge, Plug, Plus, Spline, Split, Table2, TriangleAlert, Wand2, Waypoints } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { StudioTabsList, StudioTabsTrigger } from "@/components/ui/studio-tabs";
import { Tabs } from "@/components/ui/tabs";
import { useHotkeys } from "@/hooks/use-hotkeys";

import type { HarnessCad, Op, SystemDocument, ViewHarness, ViewOccurrence, WireEnd } from "../api";
import { AutowireDialog } from "./autowire-dialog";
import { CadStatus } from "./cad";
import { AddConnectorDialog } from "./connector-pick";
import { numberer } from "./edits";
import { LayoutCanvas, type LayoutTool } from "./layout-canvas";
import { layoutDraft, planned } from "./layout-edit";
import { places, startOps, unrouted } from "./layout-model";
import { COVERINGS, NODE_NAMES, deleteOps, groupOps, insertOps, items, setItems } from "./model";
import type { Missing } from "./missing";
import { OutputsMenu, PrintMenu, type OutputSource } from "./outputs-menu";
import { patchWires } from "./patch";
import { PartsTable } from "./parts-table";
import { WireTable } from "./wire-table";
import { WiringCanvas } from "./wiring-canvas";

export type HarnessTab = "wiring" | "layout" | "formboard" | "parts";
/** For a button's label that a narrow window has no room for; its icon and title stay. */
export const WIDE = "max-[1400px]:sr-only";
export const harnessTab = (value: string | null): HarnessTab => (value === "layout" || value === "formboard" || value === "parts" ? value : "wiring");

/** A harness: its wiring with the table under it, its layout, that layout at true lengths, or its parts. */
export function HarnessView({ document, harness, harnesses, tab, onTab, selected, pin, lit, canEdit, source, cad, fitRequest, cancelled, onSelect, onPin, onApply, onFit, onOpen, onAll, onHold, onNew, occurrences, missing }: {
  document: SystemDocument;
  harness: ViewHarness;
  /** The wires its links still ask for. */
  missing: readonly Missing[];
  harnesses: ViewHarness[];
  tab: HarnessTab;
  onTab: (tab: HarnessTab) => void;
  selected: string[];
  pin: string | null;
  lit: ReadonlySet<string> | null;
  canEdit: boolean;
  source: OutputSource;
  /** Null while no CAD design is linked. */
  cad: HarnessCad | null;
  fitRequest: number;
  cancelled: number;
  onSelect: (ids: string[]) => void;
  onPin: (point: WireEnd | null) => void;
  onApply: (ops: Op[]) => void;
  onFit: () => void;
  onOpen: (id: string) => void;
  /** Goes to the wiring of all harnesses. */
  onAll: () => void;
  /** Whether a tool is held, which Escape puts down first. */
  onHold: (held: boolean) => void;
  onNew: () => void;
  occurrences: ViewOccurrence[];
}) {
  const [table, setTable] = useState(false);
  const [proposing, setProposing] = useState(false);
  const [adding, setAdding] = useState(false);
  const wires = harness.wires.filter((w) => selected.includes(w.id));
  // Escape goes back to Select.
  const [held, setHeld] = useState<{ tool: LayoutTool; epoch: number }>({ tool: "select", epoch: cancelled });
  const tool = held.epoch === cancelled ? held.tool : "select";
  const setTool = (next: LayoutTool) => setHeld({ tool: next, epoch: cancelled });
  const holding = tool !== "select" && tab === "layout";
  useEffect(() => { onHold(holding); return () => onHold(false); }, [onHold, holding]);
  const wiring = tab === "wiring";
  useHotkeys([{ combo: "d", handler: () => { if (wiring) setTable((on) => !on); } }]);

  const place = (id: string, patch: object) => onApply([{ op: "set-layout", items: { [`${harness.id}/${id}`]: { ...document.layout?.[`${harness.id}/${id}`], ...patch } } }]);
  const run = ({ ops, id }: { ops: Op[]; id: string }) => { onApply(ops); onSelect([id]); };
  const patch = () => { const made = patchWires(document, harness, wires); if ("error" in made) toast.warning(made.error); else run(made); };
  const insert = (what: "splice" | "resistor" | "diode") => {
    if (wires.length > 1) toast.warning("Select one wire");
    else {
      const made = insertOps(document, harness, what, wires);
      // On a routed wire it takes its place in the longest run.
      const longest = harness.bundles.filter((b) => wires[0]?.route.includes(b.id)).sort((p, q) => (q.lengthMm ?? 0) - (p.lengthMm ?? 0))[0];
      const at = new Map(places(document, harness).map((p) => [p.id, p]));
      const [a, b] = longest ? [at.get(longest.a)!, at.get(longest.b)!] : [];
      const seat = longest && a && b ? planned(document, harness, (d) => d.seat(made.id, longest.id, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })) : null;
      run(seat && "ops" in seat ? { ...made, ops: [...made.ops, ...seat.ops] } : made);
    }
  };
  const addEnd = (kind: "terminal" | "lead") => {
    const id = numberer(document, harness.id)("ends", kind);
    run({ id, ops: [items(harness, "ends", [{ id, kind }])] });
  };
  const shape = (edit: Parameters<typeof planned>[2]) => {
    const plan = planned(document, harness, edit);
    if ("error" in plan) toast.warning(plan.error); else run(plan);
  };
  const merge = () => shape((draft) => draft.merge(selected));
  const split = () => shape((draft) => draft.split(selected[0]));
  const covered = [...harness.bundles.map((item) => ({ list: "bundles" as const, item })), ...harness.nodes.filter((n) => n.kind === "branch").map((item) => ({ list: "nodes" as const, item }))]
    .filter(({ item }) => selected.includes(item.id));
  const cover = (kind: string) => onApply(covered.map(({ list, item }) => setItems(harness, list, [item.id], { coverings: [...(item.coverings ?? []), { kind }] })));
  const unknown = harness.bundles.filter((b) => b.lengthMm === undefined);
  const loose = unrouted(harness).reduce((n, r) => n + r.wires.length, 0);
  const routeWires = () => {
    if (!harness.bundles.length) { onApply(startOps(document, harness)); return; }
    const draft = layoutDraft(document, harness);
    draft.route();
    onApply(draft.ops());
  };
  const layoutKey = (what: () => void) => () => { if (tab === "layout" && canEdit) what(); };
  useHotkeys([
    { combo: "v", handler: () => setTool("select") },
    { combo: "b", handler: layoutKey(() => setTool("bundle")) },
    { combo: "j", handler: layoutKey(() => setTool("branch")) },
    { combo: "p", handler: layoutKey(() => setTool("patch")) },
    { combo: "m", handler: layoutKey(merge) },
  ]);
  const addWire = (a: WireEnd, b: WireEnd, extra?: object) => {
    const id = numberer(document, harness.id)("wires");
    onApply([items(harness, "wires", [{ id, a, b, ...extra }])]);
    onSelect([id]);
  };
  const moveWires = (from: WireEnd, to: WireEnd, extra?: object) => {
    const ids = harness.wires.filter((w) => [w.a, w.b].some((e) => e.at === from.at && e.cavity === from.cavity && e.land === from.land)).map((w) => w.id);
    onApply([...(extra ? [setItems(harness, "wires", ids, extra)] : []), { op: "move-wires", harness: harness.id, from, to }]);
    onSelect(ids);
  };

  const canvas = (
    <WiringCanvas key={harness.id} document={document} harness={harness} missing={missing} selected={selected} pin={pin} lit={lit} canEdit={canEdit} fitRequest={fitRequest} cancelled={cancelled}
      onSelect={onSelect} onPin={onPin} onWire={addWire} onMoveWires={moveWires}
      onRetarget={(id, side, to, extra) => { onApply([setItems(harness, "wires", [id], { [side]: to, ...extra })]); onSelect([id]); }}
      onRemove={(ids) => { const gone = deleteOps(harness, ids); if ("error" in gone) toast.warning(gone.error); else onApply(gone.ops); }} onPlace={(id, at) => place(id, at)} onFit={onFit} />
  );
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex h-11 shrink-0 items-center gap-1.5 border-b px-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button variant="ghost" size="sm" className="font-semibold"><span className="max-w-48 truncate">{harness.name}</span><ChevronDown /></Button></DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem onSelect={onAll}>All harnesses</DropdownMenuItem>
            <DropdownMenuSeparator />
            {harnesses.map((h) => <DropdownMenuItem key={h.id} onSelect={() => onOpen(h.id)}>{h.name}</DropdownMenuItem>)}
          </DropdownMenuContent>
        </DropdownMenu>
        {canEdit ? <Button size="sm" variant="outline" className="mr-2" onClick={onNew}><Plus /> New harness</Button> : null}
        <Tabs value={tab} onValueChange={(v) => onTab(harnessTab(v))}>
          <StudioTabsList aria-label="Harness view">
            <StudioTabsTrigger value="wiring">Wiring</StudioTabsTrigger>
            <StudioTabsTrigger value="layout">Layout</StudioTabsTrigger>
            <StudioTabsTrigger value="formboard">Formboard</StudioTabsTrigger>
            <StudioTabsTrigger value="parts">Parts</StudioTabsTrigger>
          </StudioTabsList>
        </Tabs>
        <div className="ml-auto flex items-center gap-1.5">
          {wiring && canEdit ? (
            <>
              <Button size="sm" variant="outline" title="Add connector" onClick={() => setAdding(true)}><Plug /> <span className={WIDE}>Connector</span></Button>
              <Button size="sm" variant="outline" title="Autowire" disabled={!harness.proposed.length} onClick={() => setProposing(true)}><Wand2 /> <span className={WIDE}>Autowire</span> {harness.proposed.length || null}</Button>
              <Button size="sm" variant="outline" title="Twist" disabled={wires.length < 2} onClick={() => run(groupOps(document, harness, "twist", wires))}><Spline /> <span className={WIDE}>Twist</span></Button>
              <Button size="sm" variant="outline" title="Cable" disabled={!wires.length || wires.some((w) => w.cable)} onClick={() => run(groupOps(document, harness, "cable", wires))}><CableIcon /> <span className={WIDE}>Cable</span></Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild><Button size="sm" variant="outline"><Plus /> {wires.length ? "Insert" : "Add"}</Button></DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => insert("splice")}>Splice</DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => insert("resistor")}>Resistor</DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => insert("diode")}>Diode</DropdownMenuItem>
                  <DropdownMenuItem onSelect={patch}>Patch connector</DropdownMenuItem>
                  {wires.length ? null : (
                    <>
                      <DropdownMenuItem onSelect={() => addEnd("terminal")}>Terminal</DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => addEnd("lead")}>Flying lead</DropdownMenuItem>
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : null}
          {wiring ? <Button size="sm" variant={table ? "secondary" : "outline"} aria-pressed={table} title="Table (D)" onClick={() => setTable(!table)}><Table2 /> <span className={WIDE}>Table</span></Button> : null}
          {tab === "layout" && cad ? <CadStatus harness={harness} cad={cad} canEdit={canEdit} onApply={onApply} /> : null}
          {tab === "layout" && canEdit && loose ? <Button size="sm" onClick={routeWires}><Waypoints /> {`Route ${loose} ${loose === 1 ? "wire" : "wires"}`}</Button> : null}
          {tab === "formboard" ? (
            <>
              {unknown.length ? <Button size="sm" variant="ghost" className="text-warning-text" onClick={() => onSelect(unknown.map((b) => b.id))}><TriangleAlert /> {`${unknown.length} without length`}</Button> : null}
              <PrintMenu harness={harness.id} source={source} blocked={unknown.length > 0 || !harness.bundles.length} />
            </>
          ) : null}
          <OutputsMenu harness={harness.id} source={source} />
        </div>
      </div>
      {wiring ? canvas : tab === "layout" ? (
        <LayoutCanvas cad={cad} key={harness.id} document={document} harness={harness} selected={selected} lit={lit} canEdit={canEdit} fitRequest={fitRequest} cancelled={cancelled}
          tool={tool} onTool={setTool} onSelect={onSelect} onPlan={run} onFit={onFit}
          onMove={(to) => onApply([{ op: "set-layout", items: Object.fromEntries(Object.entries(to).map(([id, at]) => [`${harness.id}/${id}`, { ...document.layout?.[`${harness.id}/${id}`], lx: at.x, ly: at.y }])) }])}
          onLength={(id, lengthMm) => onApply([setItems(harness, "bundles", [id], { lengthMm })])}
          actions={(
            <>
              <Button size="sm" variant="ghost" title="M" disabled={selected.length < 2 || wires.length > 0} onClick={merge}><Merge /> Merge</Button>
              <Button size="sm" variant="ghost" disabled={selected.length !== 1 || !harness.bundles.some((b) => b.id === selected[0])} onClick={split}><Split /> Split</Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild><Button size="sm" variant="ghost" disabled={!covered.length}><Layers /> Cover <ChevronDown /></Button></DropdownMenuTrigger>
                <DropdownMenuContent align="start">{COVERINGS.map((kind) => <DropdownMenuItem key={kind} onSelect={() => cover(kind)}>{kind[0].toUpperCase() + kind.slice(1)}</DropdownMenuItem>)}</DropdownMenuContent>
              </DropdownMenu>
              <DropdownMenu>
                <DropdownMenuTrigger asChild><Button size="sm" variant="ghost" disabled={wires.length !== 1}><Plus /> Insert <ChevronDown /></Button></DropdownMenuTrigger>
                <DropdownMenuContent align="start">{(["splice", "resistor", "diode"] as const).map((what) => <DropdownMenuItem key={what} onSelect={() => insert(what)}>{NODE_NAMES[what]}</DropdownMenuItem>)}</DropdownMenuContent>
              </DropdownMenu>
            </>
          )} />
      ) : tab === "formboard" ? (
        <LayoutCanvas key={`${harness.id} board`} cad={null} document={document} harness={harness} selected={selected} lit={lit} canEdit={canEdit} fitRequest={fitRequest} cancelled={cancelled}
          onSelect={onSelect} onFit={onFit} onLength={(id, lengthMm) => onApply([setItems(harness, "bundles", [id], { lengthMm })])}
          onSwing={(turns) => onApply([{ op: "set-layout", items: Object.fromEntries(Object.entries(turns).map(([id, turn]) => [`${harness.id}/${id}`, { ...document.layout?.[`${harness.id}/${id}`], turn }])) }])} />
      ) : <PartsTable harness={harness} onSelect={onSelect} />}
      {wiring && table ? (
        <section aria-label="Wire table" className="h-2/5 shrink-0 border-t bg-card">
          <WireTable harness={harness} selected={selected} canEdit={canEdit} onSelect={onSelect} onApply={onApply} />
        </section>
      ) : null}
      {adding ? <AddConnectorDialog document={document} occurrences={occurrences} harness={harness} onOpenChange={setAdding} onApply={onApply} /> : null}
      {proposing ? (
        <AutowireDialog harness={harness} onOpenChange={setProposing}
          onAdd={(proposed) => onApply([items(harness, "wires", proposed.map(({ a, b }) => ({ a, b })))])} />
      ) : null}
    </div>
  );
}
