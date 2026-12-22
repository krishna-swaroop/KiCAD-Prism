import { useState } from "react";
import { Cable as CableIcon, ChevronDown, GitFork, Plus, Spline, Table2, Wand2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { StudioTabsList, StudioTabsTrigger } from "@/components/ui/studio-tabs";
import { Tabs } from "@/components/ui/tabs";
import { useHotkeys } from "@/hooks/use-hotkeys";

import type { Op, SystemDocument, ViewHarness, WireEnd } from "../api";
import { AutowireDialog } from "./autowire-dialog";
import { numberer } from "./edits";
import { LayoutCanvas } from "./layout-canvas";
import { branchOps, places, startOps } from "./layout-model";
import { groupOps, insertOps, items, setItems } from "./model";
import { PartsTable } from "./parts-table";
import { WireTable } from "./wire-table";
import { WiringCanvas } from "./wiring-canvas";

export type HarnessTab = "wiring" | "layout" | "parts";
export const harnessTab = (value: string | null): HarnessTab => (value === "layout" || value === "parts" ? value : "wiring");

/** A harness: its wiring with the table under it, its layout, or its parts. */
export function HarnessView({ document, harness, harnesses, tab, onTab, selected, pin, lit, canEdit, fitRequest, cancelled, onSelect, onPin, onApply, onFit, onOpen, onNew }: {
  document: SystemDocument;
  harness: ViewHarness;
  harnesses: ViewHarness[];
  tab: HarnessTab;
  onTab: (tab: HarnessTab) => void;
  selected: string[];
  pin: string | null;
  lit: ReadonlySet<string> | null;
  canEdit: boolean;
  fitRequest: number;
  cancelled: number;
  onSelect: (ids: string[]) => void;
  onPin: (point: WireEnd | null) => void;
  onApply: (ops: Op[]) => void;
  onFit: () => void;
  onOpen: (id: string) => void;
  /** Absent when every link is in a harness. */
  onNew?: () => void;
}) {
  const [table, setTable] = useState(false);
  const [proposing, setProposing] = useState(false);
  const wires = harness.wires.filter((w) => selected.includes(w.id));
  const bundle = harness.bundles.find((b) => b.id === selected[0]) ?? null;
  const wiring = tab === "wiring";
  useHotkeys([{ combo: "d", handler: () => { if (wiring) setTable((on) => !on); } }]);

  const place = (id: string, patch: object) => onApply([{ op: "set-layout", items: { [`${harness.id}/${id}`]: { ...document.layout?.[`${harness.id}/${id}`], ...patch } } }]);
  const run = ({ ops, id }: { ops: Op[]; id: string }) => { onApply(ops); onSelect([id]); };
  const insert = (what: "splice" | "resistor" | "diode" | "inline") => {
    if (wires.length > 1 && what !== "inline") toast.warning("Select one wire"); else run(insertOps(document, harness, what, wires));
  };
  const addEnd = (kind: "terminal" | "lead") => {
    const id = numberer(document, harness.id)("ends", kind);
    run({ id, ops: [items(harness, "ends", [{ id, kind }])] });
  };
  const branch = () => {
    const at = new Map(places(document, harness).map((p) => [p.id, p]));
    const [a, b] = bundle ? [at.get(bundle.a)!, at.get(bundle.b)!] : [];
    const all = [...at.values()];
    const mean = (k: "x" | "y") => all.reduce((sum, p) => sum + p[k], 0) / Math.max(1, all.length);
    run(branchOps(document, harness, bundle, a && b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : { x: mean("x"), y: mean("y") }));
  };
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
    <WiringCanvas key={harness.id} document={document} harness={harness} selected={selected} pin={pin} lit={lit} canEdit={canEdit} fitRequest={fitRequest} cancelled={cancelled}
      onSelect={onSelect} onPin={onPin} onWire={addWire} onMoveWires={moveWires} onPlace={(id, at) => place(id, at)} onFit={onFit} />
  );
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex h-11 shrink-0 items-center gap-1.5 border-b px-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button variant="ghost" size="sm" className="font-semibold"><span className="max-w-48 truncate">{harness.name}</span><ChevronDown /></Button></DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            {harnesses.map((h) => <DropdownMenuItem key={h.id} onSelect={() => onOpen(h.id)}>{h.name}</DropdownMenuItem>)}
            {canEdit && onNew ? <DropdownMenuItem onSelect={onNew}><Plus /> New harness</DropdownMenuItem> : null}
          </DropdownMenuContent>
        </DropdownMenu>
        <Tabs value={tab} onValueChange={(v) => onTab(harnessTab(v))}>
          <StudioTabsList aria-label="Harness view">
            <StudioTabsTrigger value="wiring">Wiring</StudioTabsTrigger>
            <StudioTabsTrigger value="layout">Layout</StudioTabsTrigger>
            <StudioTabsTrigger value="parts">Parts</StudioTabsTrigger>
          </StudioTabsList>
        </Tabs>
        <div className="ml-auto flex items-center gap-1.5">
          {wiring && canEdit ? (
            <>
              <Button size="sm" variant="outline" disabled={!harness.proposed.length} onClick={() => setProposing(true)}><Wand2 /> {harness.proposed.length ? `Autowire ${harness.proposed.length}` : "Autowire"}</Button>
              <Button size="sm" variant="outline" disabled={wires.length < 2} onClick={() => run(groupOps(document, harness, "twist", wires))}><Spline /> Twist</Button>
              <Button size="sm" variant="outline" disabled={!wires.length || wires.some((w) => w.cable)} onClick={() => run(groupOps(document, harness, "cable", wires))}><CableIcon /> Cable</Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild><Button size="sm" variant="outline"><Plus /> {wires.length ? "Insert" : "Add"}</Button></DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => insert("splice")}>Splice</DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => insert("resistor")}>Resistor</DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => insert("diode")}>Diode</DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => insert("inline")}>Inline connector</DropdownMenuItem>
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
          {wiring ? <Button size="sm" variant={table ? "secondary" : "outline"} aria-pressed={table} title="Table (D)" onClick={() => setTable(!table)}><Table2 /> Table</Button> : null}
          {tab === "layout" && canEdit ? (
            <>
              {harness.bundles.length === 0 && harness.ends.length > 1 ? <Button size="sm" onClick={() => onApply(startOps(document, harness))}>Add bundles</Button> : null}
              <Button size="sm" variant="outline" onClick={branch}><GitFork /> Branch</Button>
            </>
          ) : null}
        </div>
      </div>
      {wiring ? canvas : tab === "layout" ? (
        <LayoutCanvas key={harness.id} document={document} harness={harness} selected={selected} lit={lit} canEdit={canEdit} fitRequest={fitRequest} cancelled={cancelled}
          onSelect={onSelect} onPlace={(id, at) => place(id, { lx: at.x, ly: at.y })} onFit={onFit}
          onBundle={(a, b) => { const id = numberer(document, harness.id)("bundles"); run({ id, ops: [items(harness, "bundles", [{ id, a, b }])] }); }} />
      ) : <PartsTable harness={harness} onSelect={onSelect} />}
      {wiring && table ? (
        <section aria-label="Wire table" className="h-2/5 shrink-0 border-t bg-card">
          <WireTable harness={harness} selected={selected} canEdit={canEdit} onSelect={onSelect} onApply={onApply} />
        </section>
      ) : null}
      {proposing ? (
        <AutowireDialog harness={harness} onOpenChange={setProposing}
          onAdd={(proposed) => onApply([items(harness, "wires", proposed.map(({ a, b }) => ({ a, b })))])} />
      ) : null}
    </div>
  );
}
