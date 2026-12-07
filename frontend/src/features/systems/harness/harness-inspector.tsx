import { toast } from "sonner";
import { ArrowDown, ArrowUp, ExternalLink, ListOrdered } from "lucide-react";

import { DefinitionRows } from "@/components/workspace/library-component-chrome";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import { designator, type DocumentHarness, type DocumentHarnessWire, type FreePose, type HarnessNumbering, type Op, type ViewFinding, type ViewHarness, type ViewHarnessWire } from "../api";
import { findingItem, FindingsList } from "../findings-list";
import { PoseGrid } from "../pose-fields";
import { SystemRail } from "../systems-ui";
import { CableFields } from "./cable-fields";
import { CrossSection } from "./cross-section";
import { EndBinding, type bindTargets } from "./end-binding";
import { BundleCovering, EndParts } from "./end-parts";
import { Choice, Field, Group, Heading, LengthField, ROW_CLASS } from "./rail-fields";
import { WIRE_COLOURS } from "./geometry";
import { colourOption, gaugeOption } from "./rail-options";
import { GAUGES, wiresOf } from "./multi";
import { arrangeViaOps, patchWires, shiftViaOps } from "./ops";
import { WireChip } from "./wire-chip";
import { WireSpecFields } from "./wire-spec-fields";
import { WireEnd } from "./wire-ends";

const NODE_KIND: Record<string, string> = { patch: "Patch", splice: "Splice" };
const NUMBERING: HarnessNumbering[] = ["static", "position"];
const UNPLACED: FreePose = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 };

function shared(values: (string | null | undefined)[]): string | null {
  const first = values[0] ?? null;
  return values.every((v) => (v ?? null) === first) ? first : null;
}

/** Shared conductor fields for one or several selected wires (gauge, colour, stripe, type). */
function ConductorFields({ harnessId, defaults, wires, canEdit, onApply }: {
  harnessId: string; defaults: DocumentHarness["defaults"]; wires: DocumentHarnessWire[];
  canEdit: boolean; onApply: (ops: Op[]) => Promise<boolean>;
}) {
  const all = (fields: (w: DocumentHarnessWire) => Op) =>
    void onApply(wires.map((w) => ({ harness: harnessId, op: "set-wire", id: w.id, ...fields(w) })));
  return (
    <>
      <Choice label="Gauge" value={shared(wires.map((w) => (w.awg ? String(w.awg) : null)))} options={GAUGES.map(String)}
        render={gaugeOption} disabled={!canEdit}
        placeholder={defaults?.awg ? String(defaults.awg) : undefined}
        onChange={(v) => all(() => ({ awg: v === null ? null : Number(v) }))} />
      <Choice label="Colour" value={shared(wires.map((w) => w.colour?.base))} options={WIRE_COLOURS} render={colourOption} disabled={!canEdit}
        onChange={(v) => all((w) => ({ colour: v ? { base: v, ...(w.colour?.stripe ? { stripe: w.colour.stripe } : {}) } : null }))} />
      <Choice label="Stripe" value={shared(wires.map((w) => w.colour?.stripe))} options={WIRE_COLOURS} render={colourOption}
        disabled={!canEdit || wires.some((w) => !w.colour)}
        onChange={(v) => all((w) => ({ colour: { base: w.colour!.base, ...(v ? { stripe: v } : {}) } }))} />
      <Field label="Type" value={shared(wires.map((w) => w.type))} placeholder={defaults?.type} disabled={!canEdit}
        onCommit={(type) => all(() => ({ type }))} />
    </>
  );
}

function length(mm: number | null | undefined): string {
  return mm === null || mm === undefined ? "—" : `${Math.round(mm)} mm`;
}

function portName(end: ViewHarnessWire["a"], names: Map<string, string>): string {
  return end.cavity || end.termination ? `${end.end.toUpperCase()} ${names.get(end.occ) ?? end.occ} ${end.conn}` : end.end.toUpperCase();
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
  /** An unused id for a pathway made from a routed bundle (R4). */
  pathwayId?: string;
  /** What a port can bind to, by label (U-2). */
  targets?: ReturnType<typeof bindTargets>;
  /** Select a harness item (`harness/item`) from a finding row. */
  onSelect?: (id: string) => void;
  /** Open this harness in the Harness Designer tab (shown when inspecting from Sheet/3D). */
  onOpenDesigner?: () => void;
}

/** One decimal place, as the length field shows it. */
const mm1 = (value: number) => String(Math.round(value * 10) / 10);

/** The harness designer's rail: the selected end, node, bundle or wire, else the harness. */
export function HarnessInspector({ harness, shown, item, findings, canEdit, names, onApply, pathwayId, targets, onSelect, onOpenDesigner }: InspectorProps) {
  const h = harness.id;
  const apply = (op: Op) => void onApply([{ harness: h, ...op }]);
  const end = harness.ends.find((e) => e.id === item);
  const node = harness.nodes.find((n) => n.id === item);
  const bundleKey = item?.includes(":") ? item.slice(0, item.lastIndexOf(":")) : item;
  const bundle = harness.bundles.find((b) => b.id === bundleKey);
  const wire = harness.wires.find((w) => w.id === item);
  const several = wiresOf(item, harness.wires);
  const title = several.length > 1 ? `${several.length} wires` : end ? (end.occ ? `${end.id.toUpperCase()} · ${names.get(end.occ) ?? end.occ} ${end.conn}` : end.id.toUpperCase())
    : node ? node.name || node.id : bundle ? bundle.id : wire ? wire.id : harness.name;

  let body: React.ReactNode;
  if (several.length > 1) {
    const wanted = new Set(several);
    body = (
      <section className="space-y-2" aria-label="Selected wires">
        <ConductorFields harnessId={h} defaults={harness.defaults} wires={harness.wires.filter((w) => wanted.has(w.id))} canEdit={canEdit} onApply={onApply} />
      </section>
    );
  } else if (end) {
    const v = shown?.ends.find((e) => e.id === end.id);
    body = (
      <section className="space-y-2">
        {targets ? <EndBinding harness={harness} end={end.id} targets={targets} canEdit={canEdit} onApply={onApply} /> : null}
        <DefinitionRows rows={[
          { label: "Board part", value: v?.mpn ? <span className="font-mono">{v.mpn}</span> : null },
          { label: "Assembly", value: v?.assembly },
          { label: "Cavities", value: v ? `${v.cavities.filter((c) => c.wire).length} / ${v.cavities.length}` : null },
        ]} />
        <EndParts end={end} shown={v} canEdit={canEdit} apply={apply} />
      </section>
    );
  } else if (node) {
    const v = shown?.nodes.find((n) => n.id === node.id);
    const seats = node.kind === "patch" ? patchWires(harness, node.id) : [];
    body = (
      <section className="space-y-2">
        <Field label="Name" value={node.name} disabled={!canEdit}
          onCommit={(name) => apply({ op: "set-harness-node", node: node.id, name: name ?? "" })} />
        {node.kind === "splice" ? (
          <Field label="MPN" value={node.mpn} disabled={!canEdit}
            onCommit={(mpn) => apply({ op: "set-harness-node", node: node.id, mpn })} />
        ) : null}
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
          { label: "Diameter", value: v?.section ? `${v.section.packedMm.toFixed(2)} mm` : null },
          { label: "Assembly", value: v?.assembly },
        ]} />
        {v?.section && shown ? <CrossSection section={v.section} wires={shown.wires} /> : null}
        <LengthField label="Length (mm)" value={bundle.lengthMm} disabled={!canEdit}
          fallback={v?.usedMm != null && v.lengthSource !== "typed" ? `${mm1(v.usedMm)} · ${v.lengthSource}` : undefined}
          onCommit={(lengthMm) => apply({ op: "set-bundle", bundle: bundle.id, lengthMm })} />
        {v?.suggestedMm && !bundle.route ? (
          <Button size="sm" variant="outline" className="w-full" disabled={!canEdit}
            onClick={() => apply({ op: "set-bundle-route", bundle: bundle.id, route: v.suggestedMm!.map(([x, y, z]) => ({ x, y, z })) })}>
            Use suggested route
          </Button>
        ) : null}
        {bundle.route && v?.pointsMm && pathwayId ? (
          <Button size="sm" variant="outline" className="w-full" disabled={!canEdit}
            onClick={() => {
              const name = `${harness.name} ${bundle.id.toUpperCase()}`;
              void onApply([{ op: "add-pathway", id: pathwayId, name, points: v.pointsMm!.map(([x, y, z]) => ({ x, y, z })) }])
                .then((done) => { if (done) toast.success(name); });
            }}>
            Make pathway
          </Button>
        ) : null}
        <BundleCovering bundle={bundle} canEdit={canEdit} apply={apply} />
      </section>
    );
  } else if (wire) {
    const v = shown?.wires.find((w) => w.id === wire.id);
    body = (
      <>
        {v && shown ? (
          <Group title="Ends">
            <WireEnd label="From" port={portName(v.a, names)} wire={v} side="a" shown={shown} canEdit={canEdit} apply={apply} />
            <WireEnd label="To" port={portName(v.b, names)} wire={v} side="b" shown={shown} canEdit={canEdit} apply={apply} />
          </Group>
        ) : null}
        <Group title="Conductor">
          <Field label="Signal" value={wire.signal} placeholder={v && !v.signalTyped ? v.signal : undefined} disabled={!canEdit}
            onCommit={(signal) => apply({ op: "set-wire", id: wire.id, signal })} />
          <ConductorFields harnessId={h} defaults={harness.defaults} wires={[wire]} canEdit={canEdit} onApply={onApply} />
          <div className={ROW_CLASS}>
            <span className="text-muted-foreground">Length</span>
            <span className="font-mono">{length(v?.lengthMm)}</span>
          </div>
        </Group>
        <Group title="Construction">
          <WireSpecFields spec={wire.spec} under={harness.defaults?.spec} disabled={!canEdit} odMm={v?.odMm ?? null}
            onChange={(spec) => apply({ op: "set-wire-spec", wires: [wire.id], spec })} />
        </Group>
        <Group title="Cable">
          <CableFields harness={harness} wire={wire} canEdit={canEdit} apply={apply} />
        </Group>
      </>
    );
  } else {
    body = (
      <section className="space-y-2">
        <Field label="Name" value={harness.name} disabled={!canEdit}
          onCommit={(name) => name && apply({ op: "set-harness", name })} />
        <Choice label="Gauge" value={harness.defaults?.awg ? String(harness.defaults.awg) : null} options={GAUGES.map(String)} render={gaugeOption}
          disabled={!canEdit}
          onChange={(awg) => apply({ op: "set-harness", defaults: { ...harness.defaults, awg: awg === null ? undefined : Number(awg) } })} />
        <Field label="Wire type" value={harness.defaults?.type} disabled={!canEdit}
          onCommit={(type) => apply({ op: "set-harness", defaults: { ...harness.defaults, type: type ?? undefined } })} />
        <LengthField label="End allowance (mm)" value={harness.defaults?.endAllowanceMm} disabled={!canEdit}
          onCommit={(mm) => apply({ op: "set-harness", defaults: { ...harness.defaults, endAllowanceMm: mm ?? undefined } })} />
        <Field label="Bend ratio (×OD)" value={harness.defaults?.bendRatio} numeric disabled={!canEdit} placeholder="off"
          onCommit={(ratio) => {
            const parsed = ratio === null ? undefined : Number(ratio);
            apply({ op: "set-harness", defaults: { ...harness.defaults, bendRatio: parsed !== undefined && parsed > 0 ? parsed : undefined } });
          }} />
        <Heading>Wire construction</Heading>
        <WireSpecFields spec={harness.defaults?.spec} disabled={!canEdit}
          onChange={(spec) => apply({ op: "set-harness", defaults: { ...harness.defaults, spec: spec ?? undefined } })} />
        <Choice label="Numbering" value={harness.numbering ?? "static"} options={NUMBERING} disabled={!canEdit}
          onChange={(numbering) => apply({ op: "set-harness", numbering: numbering ?? "static" })} />
        <Heading>{`Assemblies · ${shown?.assemblies.length ?? 0}`}</Heading>
        <ul className="space-y-0.5 text-xs">
          {(shown?.assemblies ?? []).map((a) => (
            <li key={a.id} className="flex gap-2">
              <span className="font-mono">{a.name}</span>
              <span className="min-w-0 flex-1 truncate text-muted-foreground">
                {[...a.ends, ...a.nodes].map((id) => (shown ? designator(shown, id) : id)).join(" ")}
              </span>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  const mine = findings.filter((f) => (item ? findingItem(f, h) === item : true));
  return (
    <SystemRail
      ariaLabel="Harness properties"
      bodyClassName="min-h-0 flex-1 space-y-5 overflow-y-auto p-3"
      title={(
        <>
          {wire && several.length <= 1 ? <WireChip base={wire.colour?.base ?? null} stripe={wire.colour?.stripe} /> : null}
          <span className="min-w-0 flex-1 truncate">{title}</span>
        </>
      )}
      headerExtra={(
        <div className="flex shrink-0 items-center gap-1">
          {node ? <Badge variant="outline">{NODE_KIND[node.kind] ?? "Breakout"}</Badge> : null}
          {onOpenDesigner ? (
            <Button variant="outline" size="sm" className="h-6 gap-1 px-2 text-xs" onClick={onOpenDesigner}>
              Designer
              <ExternalLink className="h-3 w-3" />
            </Button>
          ) : null}
        </div>
      )}
    >
      {body}
      <FindingsList findings={mine} canEdit={canEdit} onApply={onApply}
        itemOf={onSelect ? (f) => findingItem(f, h) : undefined}
        onSelect={onSelect ? (inner) => onSelect(`${h}/${inner}`) : undefined} />
    </SystemRail>
  );
}
