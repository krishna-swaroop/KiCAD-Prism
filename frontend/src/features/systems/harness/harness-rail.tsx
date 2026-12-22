import { useState } from "react";
import { Plus, Waypoints, X } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";

import { connectionName, type DocumentPatch, type Half, type HarnessCad, type Op, type Stretch, type SystemDocument, type TraceStart, type ViewBundle, type ViewCable, type ViewEnd, type ViewHarness, type ViewNode, type ViewWire, type WireEnd } from "../api";
import { Fact, Head, Item, Row, Section, Title } from "../rail-parts";
import { cadProblem, toolName } from "./cad";
import { ColourField, ChoiceField, Fittings, NumberField, PartField, PartList, TextField } from "./fields";
import {
  COVERINGS, END_NAMES, NODE_NAMES, common, designator, endOf, endTitle, items, leaf, mm, nodeOf, parsePoint, pinOf, pointKey, pointName, refusal, setItems, unconnected, wiresAt,
} from "./model";
import { resizeOps } from "./patch";
import { endsOf, freeStretches, linkOf, otherHalf, sameStretch, stretchKey, stretchName } from "./stretches";
import { WireSwatch } from "./wire-table";

interface RailProps {
  document: SystemDocument;
  harness: ViewHarness;
  cad: HarnessCad | null;
  selected: string[];
  pin: string | null;
  canEdit: boolean;
  onSelect: (ids: string[]) => void;
  onPin: (point: WireEnd | null) => void;
  onApply: (ops: Op[]) => void;
  onTrace: (start: TraceStart) => void;
  onDelete: (ids: string[]) => void;
  onDeleteHarness: () => void;
  onOpenLink: (id: string) => void;
  onOpenHarness: (id: string) => void;
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const length = (value: number | null) => (value === null ? "Unknown" : `${mm(value)} mm`);

/** Wires to go to, each with its colour and net. */
function WireList({ title = "Wires", wires, code = (w) => w.designator, detail, onSelect }: {
  title?: string; wires: ViewWire[]; code?: (w: ViewWire) => string; detail?: (w: ViewWire) => string | undefined; onSelect: (ids: string[]) => void;
}) {
  if (!wires.length) return null;
  return (
    <Section title={<>{title}<span className="ml-1.5 font-normal text-muted-foreground">{wires.length}</span></>}
      action={wires.length > 1 ? <Button size="xs" variant="ghost" onClick={() => onSelect(wires.map((w) => w.id))}>Select all</Button> : null}>
      <div>
        {wires.map((w) => (
          <Item key={w.id} code={<span className="flex min-w-14 items-center gap-2"><WireSwatch wire={w} />{code(w)}</span>} onClick={() => onSelect([w.id])} detail={detail?.(w)}>{w.signal}</Item>
        ))}
      </div>
    </Section>
  );
}

/** What is selected in the harness; the harness itself when nothing is. */
export function HarnessRail(props: RailProps) {
  const { harness, selected } = props;
  const wires = harness.wires.filter((w) => selected.includes(w.id));
  const key = selected.join();
  if (wires.length) return <WiresPanel key={key} {...props} wires={wires} />;
  if (selected.length > 1) return <ManyPanel {...props} />;
  const [id] = selected;
  const [end, node, bundle, cable] = [endOf(harness, id), nodeOf(harness, id), harness.bundles.find((b) => b.id === id), harness.cables.find((c) => c.id === id)];
  if (end) return <EndPanel key={key} {...props} end={end} />;
  if (node) return <NodePanel key={key} {...props} node={node} />;
  if (bundle) return <BundlePanel key={key} {...props} bundle={bundle} />;
  if (cable) return <CablePanel key={key} {...props} cable={cable} />;
  return <HarnessPanel key={harness.id} {...props} />;
}

function ManyPanel({ harness, selected, canEdit, onSelect, onDelete }: RailProps) {
  return (
    <>
      <Head name={`${selected.length} selected`} onDelete={canEdit ? () => onDelete(selected) : undefined} />
      <Section>
        {selected.map((id) => {
          const [end, node, bundle] = [endOf(harness, id), nodeOf(harness, id), harness.bundles.find((b) => b.id === id)];
          return <Item key={id} code={designator(id)} onClick={() => onSelect([id])} detail={bundle ? length(bundle.lengthMm ?? null) : null}>{end ? endTitle(end) : node ? NODE_NAMES[node.kind] : bundle ? `${designator(bundle.a)} – ${designator(bundle.b)}` : "Cable"}</Item>;
        })}
      </Section>
    </>
  );
}

/** The end that keeps `links` in the harness: something is on it, and no other link brings it. */
function holding(document: SystemDocument, harness: ViewHarness, links: Stretch[]): ViewEnd | null {
  const [out, kept] = [true, false].map((gone) => new Set(harness.links.filter((s) => links.some((x) => sameStretch(x, s)) === gone).flatMap((s) => endsOf(document, harness, s))));
  return harness.ends.find((e) => out.has(e) && !kept.has(e)
    && (harness.wires.some((w) => w.a.at === e.id || w.b.at === e.id) || harness.bundles.some((b) => b.a === e.id || b.b === e.id))) ?? null;
}

function HarnessPanel({ document, harness, canEdit, onSelect, onApply, onOpenLink, onDeleteHarness }: RailProps) {
  const { defaults, ends } = harness;
  const set = (patch: object) => onApply([{ op: "set-harness", id: harness.id, defaults: patch }]);
  const spare = freeStretches(document);
  const relink = (links: Stretch[]) => onApply([{ op: "set-harness", id: harness.id, links }]);
  return (
    <>
      <Head name={<Title label="Harness name" name={harness.name} canEdit={canEdit} onRename={(name) => onApply([{ op: "set-harness", id: harness.id, name }])} />}
        detail={[plural(harness.wires.length, "wire"), plural(ends.length, "end"), harness.bundles.length ? plural(harness.bundles.length, "bundle") : null].filter(Boolean).join(" · ")}
        onDelete={canEdit ? onDeleteHarness : undefined} deleteLabel="Delete harness" />
      <Section title="Links" action={canEdit && spare.length ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button size="icon-xs" variant="ghost" title="Add a link" aria-label="Add a link"><Plus /></Button></DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {spare.map((s) => <DropdownMenuItem key={stretchKey(s)} onSelect={() => relink([...harness.links, s])}>{`${connectionName(s.link)}  ${stretchName(document, linkOf(document, s.link), s)}`}</DropdownMenuItem>)}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}>
        {harness.links.map((s) => {
          const name = stretchName(document, linkOf(document, s.link), s);
          return (
            <div key={stretchKey(s)} className="flex items-center gap-1" title={name}>
              <div className="min-w-0 flex-1"><Item code={connectionName(s.link)} onClick={() => onOpenLink(s.link)}>{name}</Item></div>
              {canEdit && harness.links.length > 1 && !holding(document, harness, [s]) ? <Button size="icon-xs" variant="ghost" className="-mr-1.5" title="Take out" aria-label={`Take out ${connectionName(s.link)}`} onClick={() => relink(harness.links.filter((x) => x !== s))}><X /></Button> : null}
            </div>
          );
        })}
      </Section>
      <Section title="Wire defaults">
        <NumberField label="Gauge" unit="AWG" whole min={-3} max={50} value={defaults.awg} disabled={!canEdit} onSave={(awg) => set({ awg })} />
        <PartField label="Part" value={defaults.part} disabled={!canEdit} onSave={(part) => set({ part })} />
        <NumberField label="Diameter" unit="mm" value={defaults.odMm} disabled={!canEdit} onSave={(odMm) => set({ odMm })} />
        <NumberField label="Extra per end" unit="mm" value={defaults.endAllowanceMm} disabled={!canEdit} onSave={(endAllowanceMm) => set({ endAllowanceMm })} />
        <NumberField label="Bend radius" unit="× Ø" value={defaults.bendRatio} disabled={!canEdit} onSave={(bendRatio) => set({ bendRatio })} />
      </Section>
      <Section title="Ends">
        {ends.map((e) => <Item key={e.id} onClick={() => onSelect([e.id])} code={e.designator} detail={e.part ?? "No part"}>{endTitle(e)}</Item>)}
      </Section>
    </>
  );
}

function WiresPanel({ harness, wires, canEdit, onSelect, onApply, onTrace, onDelete }: RailProps & { wires: ViewWire[] }) {
  const ids = wires.map((w) => w.id);
  const set = (patch: object) => onApply([setItems(harness, "wires", ids, patch)]);
  const one = wires.length === 1 ? wires[0] : null;
  const field = <K extends keyof ViewWire>(key: K) => common(wires.map((w) => w[key]));
  const gauge = common(wires.map((w) => w.gauge ?? undefined));
  const start = one && [one.a, one.b].flatMap((e) => { const end = endOf(harness, e.at); return end?.occ && end.conn && e.cavity ? [{ at: end.occ, conn: end.conn, pin: e.cavity }] : []; })[0];
  const landing = (side: "a" | "b") => {
    const e = one![side];
    if (!endOf(harness, e.at) || one!.core !== "S") return null;
    const value = e.land ?? "pin";
    return (
      <ChoiceField key={side} label={`At ${designator(e.at)}`} value={value} disabled={!canEdit}
        choices={{ backshell: "Backshell", open: "Not connected", ...(e.cavity ? { pin: `Pin ${e.cavity}` } : {}) } as Record<string, string>}
        onSave={(land) => { if (land !== "pin") set({ [side]: { at: e.at, land } }); }} />
    );
  };
  return (
    <>
      <Head name={one ? <h2 className="flex items-center gap-2 text-base font-semibold"><WireSwatch wire={one} />{one.designator}</h2> : plural(wires.length, "wire")} kind={one ? "Wire" : undefined}
        action={start && one?.signal ? <Button size="xs" variant="outline" onClick={() => onTrace(start)}><Waypoints /> Trace</Button> : null} onDelete={canEdit ? () => onDelete(ids) : undefined} />
      {one ? (
        <Section>
            <EndPoint key={`a${pointKey(one.a)}`} label="From" wire={one} side="a" harness={harness} canEdit={canEdit} onSelect={onSelect} onApply={onApply} />
            <EndPoint key={`b${pointKey(one.b)}`} label="To" wire={one} side="b" harness={harness} canEdit={canEdit} onSelect={onSelect} onApply={onApply} />
            <Fact label="Net">{one.signal ?? "—"}</Fact>
            {landing("a")}{landing("b")}
        </Section>
      ) : null}
      <Section title="Wire">
        <NumberField label="Gauge" unit="AWG" whole min={-3} max={50} value={field("awg").value} mixed={field("awg").mixed} inherited={gauge.value?.toString()} disabled={!canEdit} onSave={(awg) => set({ awg })} />
        <ColourField label="Colour" {...field("color")} disabled={!canEdit} onSave={(color) => set({ color })} />
        <ColourField label="Stripe" {...field("stripe")} disabled={!canEdit} onSave={(stripe) => set({ stripe })} />
        <PartField label="Part" {...field("part")} inherited={harness.defaults.part} disabled={!canEdit} onSave={(part) => set({ part })} />
        <NumberField label="Diameter" unit="mm" {...field("odMm")} inherited={one?.diameterMm ? mm(one.diameterMm) : undefined} disabled={!canEdit} onSave={(odMm) => set({ odMm })} />
        <TextField label="Markers" value={field("markers").value?.join(", ")} mixed={field("markers").mixed} disabled={!canEdit}
          onSave={(text) => set({ markers: text ? text.split(",").map((t) => t.trim()).filter(Boolean) : null })} />
        {one ? <TextField label="Label" value={one.label} disabled={!canEdit} onSave={(label) => set({ label })} /> : null}
        {one ? <TextField label="Note" value={one.note} disabled={!canEdit} onSave={(note) => set({ note })} /> : null}
      </Section>
      <Section title="Length">
        <NumberField label="Typed" unit="mm" {...field("lengthMm")} disabled={!canEdit} onSave={(lengthMm) => set({ lengthMm })} />
        {one ? <Fact label="Cut">{length(one.cutMm)}</Fact> : null}
        {one?.route.length ? <Fact label="Through">{one.route.map(designator).join(", ")}</Fact> : null}
      </Section>
      {wires.some((w) => w.cable || w.twist) ? (
        <Section title="Grouped in" action={canEdit ? <Button size="xs" variant="ghost" onClick={() => set({ cable: null, core: null, twist: null })}>Take out</Button> : null}>
          {[...new Set(wires.flatMap((w) => [w.cable, w.twist]).filter((x): x is string => !!x))].map((id) => (
            <Item key={id} code={designator(id)} onClick={() => onSelect([id])} detail={plural(harness.cables.find((c) => c.id === id)?.wires.length ?? 0, "wire")} />
          ))}
        </Section>
      ) : null}
    </>
  );
}

function EndPoint({ label, wire, side, harness, canEdit, onSelect, onApply }: Pick<RailProps, "harness" | "canEdit" | "onSelect" | "onApply"> & { label: string; wire: ViewWire; side: "a" | "b" }) {
  const point = wire[side];
  const end = endOf(harness, point.at);
  const net = pinOf(harness, point)?.net;
  return (
    <>
      <MovePoint label={label} from={point} harness={harness} wires={[wire.id]} disabled={!canEdit || !!point.land}
        onMove={(to) => onApply([setItems(harness, "wires", [wire.id], { [side]: to })])} />
      <Row label="">
        <button type="button" className="min-w-0 pl-2.5 text-left hover:underline" onClick={() => onSelect([point.at])}>
          <span className="block truncate">{end ? endTitle(end) : NODE_NAMES[nodeOf(harness, point.at)?.kind ?? "splice"]}</span>
          {net && !unconnected(net) ? <span className="block truncate text-muted-foreground" title={leaf(net)}>{leaf(net)}</span> : null}
        </button>
      </Row>
    </>
  );
}

/** Where wires finish, to retype. */
function MovePoint({ label, from, harness, wires, disabled, onMove }: {
  label: string; from: WireEnd; harness: ViewHarness; wires: string[]; disabled: boolean; onMove: (to: WireEnd) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const save = () => {
    if (draft === null || draft.trim() === pointName(from)) { setDraft(null); return; }
    const to = parsePoint(harness, draft);
    const why = "error" in to ? to.error : refusal(harness, from, to, wires)?.message;
    if (why) { setError(why); return; }
    setDraft(null);
    onMove(to as WireEnd);
  };
  return (
    <>
      <Row label={label}>
        <Input className="h-7 w-full px-2.5 font-mono text-xs" aria-label={label} aria-invalid={error ? true : undefined} disabled={disabled} value={draft ?? pointName(from)}
          onChange={(event) => { setDraft(event.target.value); setError(null); }} onBlur={save}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
            if (event.key === "Escape") { event.stopPropagation(); setDraft(null); setError(null); }
          }} />
      </Row>
      {error ? <Row label=""><p role="alert" className="pl-2.5 text-destructive">{error}</p></Row> : null}
    </>
  );
}

const PATCH_KINDS = { "plug-socket": "Plug and socket", "feed-through": "Feed-through" };
const MOUNTINGS = { loose: "Loose", panel: "Panel" };

/** What a patch connector is, whichever half it is looked at from. */
export function PatchFields({ document, patch, canEdit, onApply }: { document: SystemDocument; patch: DocumentPatch; canEdit: boolean; onApply: (ops: Op[]) => void }) {
  const set = (what: object) => onApply([{ op: "set-patch", id: patch.id, set: what }]);
  return (
    <>
      <TextField label="Name" value={patch.name} disabled={!canEdit} onSave={(name) => { if (name) set({ name }); }} />
      <ChoiceField label="Kind" value={patch.kind ?? "plug-socket"} choices={PATCH_KINDS} disabled={!canEdit} onSave={(kind) => set({ kind, ...(kind === "plug-socket" ? { part: null } : {}) })} />
      <ChoiceField label="Mounting" value={patch.mounting ?? "loose"} choices={MOUNTINGS} disabled={!canEdit} onSave={(mounting) => set({ mounting })} />
      <NumberField label="Pins" whole min={1} max={1000} value={patch.pinCount} disabled={!canEdit} onSave={(count) => {
        const made = count === null ? null : resizeOps(document, patch.id, count);
        if (made && "error" in made) toast.warning(made.error); else if (made) onApply(made.ops);
      }} />
      {patch.kind === "feed-through" ? <PartField label="Part" value={patch.part} disabled={!canEdit} onSave={(part) => set({ part })} /> : null}
    </>
  );
}

function PatchSection({ document, harness, patch, half, canEdit, onApply, onOpenHarness }: RailProps & { patch: DocumentPatch; half: Half }) {
  const on = (side: Half) => (document.harnesses ?? []).filter((h) => h.id !== harness.id && h.ends?.some((e) => e.patch === patch.id && e.half === side));
  const list = (label: string, found: ReturnType<typeof on>) => (found.length ? (
    <Fact label={label}>{found.map((h) => <button key={h.id} type="button" className="mr-2 hover:underline" onClick={() => onOpenHarness(h.id)}>{h.name}</button>)}</Fact>
  ) : null);
  return (
    <Section title="Patch connector">
      <PatchFields document={document} patch={patch} canEdit={canEdit} onApply={onApply} />
      {list("Plugs into", on(otherHalf(half)))}
      {list("Shared with", on(half))}
    </Section>
  );
}

/** A connector saver on a connector. */
export function SaverSection({ document, at, canEdit, onApply }: { document: SystemDocument; at: string; canEdit: boolean; onApply: (ops: Op[]) => void }) {
  const saver = document.savers?.[at];
  const set = (item: { part?: string } | null) => onApply([{ op: "set-savers", items: { [at]: item } }]);
  return (
    <Section title="Connector saver">
      <Row label="Fitted"><Switch aria-label="Connector saver" checked={!!saver} disabled={!canEdit} onCheckedChange={(on) => set(on ? {} : null)} /></Row>
      {saver ? <PartField label="Part" value={saver.part} disabled={!canEdit} onSave={(part) => set(part ? { part } : {})} /> : null}
    </Section>
  );
}

function EndPanel(props: RailProps & { end: ViewEnd }) {
  const { document, harness, end, pin, canEdit, onSelect, onPin, onApply, onDelete } = props;
  const patch = document.patches?.find((p) => p.id === end.patch);
  const set = (patch: object) => onApply([setItems(harness, "ends", [end.id], patch)]);
  const point = pin?.startsWith(`${end.id}/`) ? end.pins.find((p) => `${end.id}/${p.number}` === pin) : undefined;
  const cavities = end.kind === "connector" || end.kind === "patch";
  const wires = harness.wires.filter((w) => w.a.at === end.id || w.b.at === end.id);
  // A connector goes with the links that bring it; they stay on the Sheet.
  const brings = harness.links.filter((s) => endsOf(document, harness, s).includes(end));
  const takeOut = () => {
    const left = harness.links.filter((s) => !brings.includes(s));
    const holder = holding(document, harness, brings);
    if (holder) toast.warning(`${holder.designator} has wires or bundles`);
    else if (!left.length) toast.warning("A harness needs a link");
    else { onApply([{ op: "set-harness", id: harness.id, links: left }]); onSelect([]); }
  };
  return (
    <>
      <Head name={end.designator} kind={END_NAMES[end.kind]} onDelete={!canEdit ? undefined : end.kind === "connector" ? takeOut : () => onDelete([end.id])} deleteLabel={end.kind === "connector" ? "Take out of harness" : patch ? "Take out and join" : undefined} />
      <Section>
        {end.name && !patch ? <Fact label="Mates">{end.name}</Fact> : null}
        <TextField label="Label" value={end.label} disabled={!canEdit} onSave={(label) => set({ label })} />
      </Section>
      {patch ? <PatchSection {...props} patch={patch} half={end.half!} /> : null}
      {point ? (
        <Section title={`Pin ${point.number}`} action={end.occ && end.conn && !unconnected(point.net)
          ? <Button size="xs" variant="outline" onClick={() => props.onTrace({ at: end.occ!, conn: end.conn!, pin: point.number })}><Waypoints /> Trace</Button> : null}>
          <Fact label="Net">{unconnected(point.net) ? "—" : leaf(point.net)}</Fact>
          {point.reserved ? <Fact label="Reserved"><Badge variant="warning">Do not connect</Badge></Fact> : null}
          {point.wires.length ? (
            <Fact label={point.wires.length === 1 ? "Wire" : "Wires"}>
              {point.wires.map((id) => <button key={id} type="button" className="mr-2 font-mono hover:underline" onClick={() => onSelect([id])}>{designator(id)}</button>)}
            </Fact>
          ) : null}
          {point.wires.length ? (
            <MovePoint label="Move to" from={{ at: end.id, cavity: point.number }} harness={harness} wires={point.wires} disabled={!canEdit}
              onMove={(to) => { onApply([{ op: "move-wires", harness: harness.id, from: { at: end.id, cavity: point.number }, to }]); onPin(to); }} />
          ) : null}
          {(["contact", "seal"] as const).map((what) => (
            <PartField key={what} label={what === "contact" ? "Contact" : "Seal"} value={end.cavities?.[point.number]?.[what]} inherited={point[what] ?? undefined} disabled={!canEdit}
              onSave={(mpn) => {
                const own = Object.fromEntries(Object.entries({ ...end.cavities?.[point.number], [what]: mpn }).filter(([, v]) => v !== null));
                const all = Object.fromEntries(Object.entries({ ...end.cavities, [point.number]: own }).filter(([, v]) => Object.keys(v).length));
                set({ cavities: Object.keys(all).length ? all : null });
              }} />
          ))}
        </Section>
      ) : null}
      {end.kind === "lead" ? null : (
        <Section title="Parts">
          <PartField label={cavities ? "Housing" : "Terminal"} value={end.part} offered={end.proposedParts} disabled={!canEdit} onSave={(part) => set({ part })} />
          {cavities ? (
            <>
              <PartList label="Contacts" values={end.contacts ?? []} disabled={!canEdit} onSave={(contacts) => set({ contacts: contacts.length ? contacts : null })} />
              <PartList label="Seals" values={end.seals ?? []} disabled={!canEdit} onSave={(seals) => set({ seals: seals.length ? seals : null })} />
              <PartField label="Cavity plug" value={end.plug} disabled={!canEdit} onSave={(plug) => set({ plug })} />
            </>
          ) : null}
        </Section>
      )}
      {cavities ? <SaverSection document={document} at={end.patch ?? `${end.occ}/${end.conn}`} canEdit={canEdit} onApply={onApply} /> : null}
      <Fittings title="Accessories" kinds={["backshell", "boot", "strain relief", "label"]} values={end.accessories ?? []} disabled={!canEdit} onSave={(accessories) => set({ accessories })} />
      <WireList wires={wires} onSelect={onSelect} code={(w) => { const here = w.a.at === end.id ? w.a : w.b; return here.cavity ?? w.designator; }}
        detail={(w) => pointName(w.a.at === end.id ? w.b : w.a)} />
    </>
  );
}

function NodePanel({ harness, node, canEdit, onSelect, onApply, onDelete }: RailProps & { node: ViewNode }) {
  const set = (patch: object) => onApply([setItems(harness, "nodes", [node.id], patch)]);
  const wires = [...new Set([{ at: node.id }, { at: node.id, cavity: "1" }, { at: node.id, cavity: "2" }, { at: node.id, cavity: "a" }, { at: node.id, cavity: "k" }].flatMap((e) => wiresAt(harness, e)))];
  return (
    <>
      <Head name={node.designator} kind={NODE_NAMES[node.kind]} onDelete={canEdit ? () => onDelete([node.id]) : undefined} />
      <Section>
        <TextField label="Label" value={node.label} disabled={!canEdit} onSave={(label) => set({ label })} />
        {node.kind === "resistor" || node.kind === "diode" ? <TextField label="Value" value={node.value} disabled={!canEdit} onSave={(value) => set({ value })} /> : null}
        {node.kind === "branch" ? null : <PartField label="Part" value={node.part} disabled={!canEdit} onSave={(part) => set({ part })} />}
      </Section>
      <Fittings title="Coverings" kinds={COVERINGS} cut="Unknown" values={node.coverings ?? []} disabled={!canEdit} onSave={(coverings) => set({ coverings })} />
      <WireList wires={wires} onSelect={onSelect} detail={(w) => `${pointName(w.a)} – ${pointName(w.b)}`} />
    </>
  );
}

function BundlePanel({ harness, bundle, cad, canEdit, onSelect, onApply, onDelete }: RailProps & { bundle: ViewBundle }) {
  const set = (patch: object) => onApply([setItems(harness, "bundles", [bundle.id], patch)]);
  const routed = cad?.bundles.find((b) => b.bundle === bundle.id);
  return (
    <>
      <Head name={bundle.designator} kind={`Bundle, ${designator(bundle.a)} – ${designator(bundle.b)}`} onDelete={canEdit ? () => onDelete([bundle.id]) : undefined} />
      <Section>
        <NumberField label="Length" unit="mm" value={bundle.lengthMm} inherited="Unknown" disabled={!canEdit} onSave={(lengthMm) => set({ lengthMm })} />
        {bundle.measured ? <Fact label="Source">{`${toolName(bundle.measured.tool)} · ${bundle.measured.design}`}</Fact> : null}
        {routed && routed.state !== "same" ? <Fact label="In CAD">{routed.lengthMm === null ? cadProblem(routed) : length(routed.lengthMm)}</Fact> : null}
        <Fact label="Diameter">{length(bundle.diameterMm)}</Fact>
        <Fact label="Min. bend">{length(bundle.minBendMm)}</Fact>
        <TextField label="Label" value={bundle.label} disabled={!canEdit} onSave={(label) => set({ label })} />
      </Section>
      <Fittings title="Coverings" kinds={COVERINGS} cut={bundle.lengthMm === undefined ? "Unknown" : mm(bundle.lengthMm)} values={bundle.coverings ?? []} disabled={!canEdit}
          onSave={(coverings) => set({ coverings })} />
      <WireList wires={harness.wires.filter((w) => bundle.wires.includes(w.id))} onSelect={onSelect} />
    </>
  );
}

function CablePanel({ harness, cable, canEdit, onSelect, onApply, onDelete }: RailProps & { cable: ViewCable }) {
  const set = (patch: object) => onApply([setItems(harness, "cables", [cable.id], patch)]);
  const cores = harness.wires.filter((w) => cable.wires.includes(w.id));
  const shield = cores.find((w) => w.core === "S");
  const first = cores.find((w) => w.core !== "S");
  const addShield = () => {
    const land = (e: WireEnd) => (endOf(harness, e.at) ? { at: e.at, land: "backshell" } : { at: e.at });
    onApply([
      setItems(harness, "cables", [cable.id], { shielded: true }),
      items(harness, "wires", [{ a: land(first!.a), b: land(first!.b), cable: cable.id, core: "S" }]),
    ]);
  };
  // A part's sides are taken by its own wires, so a shield can only land on an end.
  const lands = first && endOf(harness, first.a.at) && endOf(harness, first.b.at);
  return (
    <>
      <Head name={cable.designator} kind={cable.kind === "cable" ? "Cable" : "Twisted"} onDelete={canEdit ? () => onDelete([cable.id]) : undefined} />
      <Section>
        <TextField label="Label" value={cable.label} disabled={!canEdit} onSave={(label) => set({ label })} />
        {cable.kind === "cable" ? (
          <>
            <PartField label="Part" value={cable.part} disabled={!canEdit} onSave={(part) => set({ part })} />
            <NumberField label="Diameter" unit="mm" value={cable.odMm} disabled={!canEdit} onSave={(odMm) => set({ odMm })} />
            <Row label="Shield">
              <Switch aria-label="Shield" checked={!!cable.shielded} disabled={!canEdit || (!cable.shielded && !lands)}
                onCheckedChange={(on) => {
                  if (on && !shield) addShield();
                  else onApply([...(shield ? [{ op: "remove-harness-items", harness: harness.id, list: "wires", ids: [shield.id] }] : []), setItems(harness, "cables", [cable.id], { shielded: null })]);
                }} />
            </Row>
          </>
        ) : null}
        <Fact label="Cut">{length(cable.cutMm)}</Fact>
      </Section>
      <WireList title={cable.kind === "cable" ? "Cores" : "Wires"} wires={cores} onSelect={onSelect} detail={(w) => (w.core === "S" ? "Shield" : w.core)} />
    </>
  );
}
