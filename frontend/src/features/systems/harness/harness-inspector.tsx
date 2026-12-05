import { ArrowDown, ArrowUp, ListOrdered } from "lucide-react";

import { DefinitionRows } from "@/components/workspace/library-component-chrome";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import type { DocumentHarness, FreePose, ViewFinding, ViewHarness, ViewHarnessWire } from "../api";
import { PoseGrid } from "../pose-fields";
import { WIRE_COLOURS } from "./geometry";
import { arrangeViaOps, patchWires, shiftViaOps } from "./ops";

type Op = Record<string, unknown>;
const NONE = "__none";
const GAUGES = [16, 18, 20, 22, 24, 26, 28, 30];
const UNPLACED: FreePose = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 };

function Heading({ children }: { children: React.ReactNode }) {
  return <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{children}</h3>;
}

/** A text field that applies on Enter or blur when its value changed. */
function Field({ label, value, disabled, numeric, onCommit }: {
  label: string; value: string | number | null | undefined; disabled: boolean; numeric?: boolean;
  onCommit: (value: string | null) => void;
}) {
  const shown = value === null || value === undefined ? "" : String(value);
  const commit = (text: string) => {
    const next = text.trim();
    if (next !== shown) onCommit(next === "" ? null : next);
  };
  return (
    <label className="grid grid-cols-3 items-center gap-2 text-xs">
      <span className="text-muted-foreground">{label}</span>
      <Input key={shown} defaultValue={shown} disabled={disabled} inputMode={numeric ? "decimal" : undefined}
        className="col-span-2 h-7 text-xs" aria-label={label}
        onBlur={(event) => commit(event.currentTarget.value)}
        onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }} />
    </label>
  );
}

/** A select over `options` with a "—" choice for none. */
function Choice({ label, value, options, disabled, onChange }: {
  label: string; value: string | null | undefined; options: string[]; disabled: boolean;
  onChange: (value: string | null) => void;
}) {
  const all = value && !options.includes(value) ? [value, ...options] : options;
  return (
    <label className="grid grid-cols-3 items-center gap-2 text-xs">
      <span className="text-muted-foreground">{label}</span>
      <Select value={value ?? NONE} disabled={disabled} onValueChange={(v) => onChange(v === NONE ? null : v)}>
        <SelectTrigger className="col-span-2 h-7 w-full text-xs" aria-label={label}><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE}>—</SelectItem>
          {all.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
        </SelectContent>
      </Select>
    </label>
  );
}

function length(mm: number | null | undefined): string {
  return mm === null || mm === undefined ? "—" : `${Math.round(mm)} mm`;
}

function wireEnd(end: ViewHarnessWire["a"], names: Map<string, string>): string {
  return `${end.end.toUpperCase()} ${names.get(end.occ) ?? end.occ} ${end.conn}.${end.cavity}`;
}

interface InspectorProps {
  harness: DocumentHarness;
  shown: ViewHarness | undefined;
  /** The selected item inside the harness, or null for the harness itself. */
  item: string | null;
  findings: ViewFinding[];
  canEdit: boolean;
  names: Map<string, string>;
  onApply: (ops: Op[]) => Promise<boolean>;
}

/** The harness editor's rail (PHASE2-DESIGN §6): the selected end, node, bundle or wire, else the harness. */
export function HarnessInspector({ harness, shown, item, findings, canEdit, names, onApply }: InspectorProps) {
  const h = harness.id;
  const apply = (op: Op) => void onApply([{ harness: h, ...op }]);
  const end = harness.ends.find((e) => e.id === item);
  const node = harness.nodes.find((n) => n.id === item);
  const bundle = harness.bundles.find((b) => b.id === item);
  const wire = harness.wires.find((w) => w.id === item);
  const title = end ? (end.occ ? `${end.id.toUpperCase()} · ${names.get(end.occ) ?? end.occ} ${end.conn}` : end.id.toUpperCase())
    : node ? node.name || node.id : bundle ? bundle.id : wire ? wire.id : harness.name;

  let body: React.ReactNode;
  if (end) {
    const v = shown?.ends.find((e) => e.id === end.id);
    body = (
      <section className="space-y-2">
        <DefinitionRows rows={[
          { label: "Board part", value: v?.mpn ? <span className="font-mono">{v.mpn}</span> : null },
          { label: "Assembly", value: v?.assembly },
          { label: "Cavities", value: v ? `${v.cavities.filter((c) => c.wire).length} / ${v.cavities.length}` : null },
        ]} />
        <Heading>Parts</Heading>
        <Choice label="Housing" value={end.housing} options={v?.proposals.housing ?? []} disabled={!canEdit}
          onChange={(housing) => apply({ op: "set-harness-end-parts", end: end.id, housing })} />
        <Choice label="Contact" value={end.contact} options={v?.proposals.contact ?? []} disabled={!canEdit}
          onChange={(contact) => apply({ op: "set-harness-end-parts", end: end.id, contact })} />
        <Field label="Backshell" value={end.backshell} disabled={!canEdit}
          onCommit={(backshell) => apply({ op: "set-harness-end-parts", end: end.id, backshell })} />
      </section>
    );
  } else if (node) {
    const v = shown?.nodes.find((n) => n.id === node.id);
    const seats = node.kind === "patch" ? patchWires(harness, node.id) : [];
    body = (
      <section className="space-y-2">
        <Field label="Name" value={node.name} disabled={!canEdit}
          onCommit={(name) => apply({ op: "set-harness-node", node: node.id, name: name ?? "" })} />
        {node.kind === "patch" ? (
          <>
            <Field label="Ways" value={node.ways} numeric disabled={!canEdit}
              onCommit={(ways) => apply({ op: "set-harness-node", node: node.id, ways: ways === null ? null : Number(ways) })} />
            <Field label="Plug" value={node.plug} disabled={!canEdit}
              onCommit={(plug) => apply({ op: "set-harness-node", node: node.id, plug })} />
            <Field label="Receptacle" value={node.receptacle} disabled={!canEdit}
              onCommit={(receptacle) => apply({ op: "set-harness-node", node: node.id, receptacle })} />
            <div className="flex items-center justify-between pt-1">
              <Heading>{`Cavities · ${seats.length}${node.ways ? ` / ${node.ways}` : ""}`}</Heading>
              <Button variant="ghost" size="icon-sm" title="Arrange" aria-label="Arrange" disabled={!canEdit || seats.length < 2}
                onClick={() => void onApply(arrangeViaOps(harness, node.id))}>
                <ListOrdered className="h-4 w-4" />
              </Button>
            </div>
            <ul className="space-y-0.5 text-xs">
              {seats.map(({ wire: w, cavity }, i) => (
                <li key={w.id} className="flex items-center gap-2">
                  <span className="w-8 font-mono">{cavity}</span>
                  <span className="min-w-0 flex-1 truncate">{shown?.wires.find((x) => x.id === w.id)?.signal ?? w.id}</span>
                  <Button variant="ghost" size="icon-xs" title="Up" aria-label={`Move ${w.id} up`} disabled={!canEdit || i === 0}
                    onClick={() => void onApply(shiftViaOps(harness, node.id, w.id, -1))}>
                    <ArrowUp className="h-3 w-3" />
                  </Button>
                  <Button variant="ghost" size="icon-xs" title="Down" aria-label={`Move ${w.id} down`}
                    disabled={!canEdit || i === seats.length - 1}
                    onClick={() => void onApply(shiftViaOps(harness, node.id, w.id, 1))}>
                    <ArrowDown className="h-3 w-3" />
                  </Button>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <DefinitionRows rows={[{ label: "Wires", value: String(v?.used ?? 0) }]} />
        )}
        <div className="flex items-center justify-between">
          <Heading>Position</Heading>
          {canEdit && node.pose ? (
            <Button variant="ghost" size="xs" onClick={() => apply({ op: "set-node-pose", node: node.id, pose: null })}>
              Clear
            </Button>
          ) : null}
        </div>
        <PoseGrid pose={node.pose ?? UNPLACED} keys={["x", "y", "z"]} disabled={!canEdit}
          onSet={(key, value) => apply({ op: "set-node-pose", node: node.id, pose: { [key]: value } })} />
      </section>
    );
  } else if (bundle) {
    const v = shown?.bundles.find((b) => b.id === bundle.id);
    body = (
      <section className="space-y-2">
        <DefinitionRows rows={[
          { label: "Between", value: `${bundle.a.toUpperCase()} – ${bundle.b.toUpperCase()}` },
          { label: "Wires", value: String(v?.wires.length ?? 0) },
          { label: "Assembly", value: v?.assembly },
        ]} />
        <Field label="Length (mm)" value={bundle.lengthMm} numeric disabled={!canEdit}
          onCommit={(mm) => apply({ op: "set-bundle", bundle: bundle.id, lengthMm: mm === null ? null : Number(mm) })} />
      </section>
    );
  } else if (wire) {
    const v = shown?.wires.find((w) => w.id === wire.id);
    const colour = (base: string | null, stripe: string | null) =>
      apply({ op: "set-wire", id: wire.id, colour: base ? { base, ...(stripe ? { stripe } : {}) } : null });
    body = (
      <section className="space-y-2">
        <DefinitionRows rows={[
          { label: "Signal", value: v?.signal },
          { label: "From", value: v ? wireEnd(v.a, names) : null },
          { label: "To", value: v ? wireEnd(v.b, names) : null },
          { label: "Length", value: length(v?.lengthMm) },
        ]} />
        <Choice label="Gauge" value={wire.awg ? String(wire.awg) : null} options={GAUGES.map(String)} disabled={!canEdit}
          onChange={(awg) => apply({ op: "set-wire", id: wire.id, awg: awg === null ? null : Number(awg) })} />
        <Choice label="Colour" value={wire.colour?.base} options={WIRE_COLOURS} disabled={!canEdit}
          onChange={(base) => colour(base, wire.colour?.stripe ?? null)} />
        <Choice label="Stripe" value={wire.colour?.stripe} options={WIRE_COLOURS} disabled={!canEdit || !wire.colour}
          onChange={(stripe) => colour(wire.colour?.base ?? null, stripe)} />
        <Field label="Type" value={wire.type} disabled={!canEdit}
          onCommit={(type) => apply({ op: "set-wire", id: wire.id, type })} />
        {wire.twist ? <DefinitionRows rows={[{ label: "Twist", value: wire.twist }]} /> : null}
      </section>
    );
  } else {
    body = (
      <section className="space-y-2">
        <Field label="Name" value={harness.name} disabled={!canEdit}
          onCommit={(name) => name && apply({ op: "set-harness", name })} />
        <Choice label="Gauge" value={harness.defaults?.awg ? String(harness.defaults.awg) : null} options={GAUGES.map(String)}
          disabled={!canEdit}
          onChange={(awg) => apply({ op: "set-harness", defaults: { ...harness.defaults, awg: awg === null ? undefined : Number(awg) } })} />
        <Field label="Wire type" value={harness.defaults?.type} disabled={!canEdit}
          onCommit={(type) => apply({ op: "set-harness", defaults: { ...harness.defaults, type: type ?? undefined } })} />
        <Heading>{`Assemblies · ${shown?.assemblies.length ?? 0}`}</Heading>
        <ul className="space-y-0.5 text-xs">
          {(shown?.assemblies ?? []).map((a) => (
            <li key={a.id} className="flex gap-2">
              <span className="font-mono">{a.name}</span>
              <span className="min-w-0 flex-1 truncate text-muted-foreground">
                {[...a.ends, ...a.nodes].map((id) => id.toUpperCase()).join(" ")}
              </span>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  const mine = findings.filter((f) => (item ? f.key.endsWith(`:${h}/${item}`) : true));
  return (
    <aside className="flex w-80 shrink-0 flex-col border-l bg-card" aria-label="Harness properties">
      <div className="flex h-10 items-center gap-2 border-b px-3 text-sm font-semibold">
        <span className="min-w-0 flex-1 truncate">{title}</span>
        {node ? <Badge variant="outline">{node.kind === "patch" ? "Patch" : "Breakout"}</Badge> : null}
      </div>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-3">
        {body}
        {mine.length ? (
          <section className="space-y-1.5">
            <Heading>Findings</Heading>
            <ul className="space-y-1 text-xs">
              {mine.map((f) => <li key={f.key}>{f.message}</li>)}
            </ul>
          </section>
        ) : null}
      </div>
    </aside>
  );
}
