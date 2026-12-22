import { useState } from "react";
import { Trash2, Waypoints } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";

import { connectionName, type Op, type SystemDocument, type TraceStart, type ViewBundle, type ViewCable, type ViewEnd, type ViewHarness, type ViewNode, type ViewWire, type WireEnd } from "../api";
import { DeleteButton, Fact, Item, Section, Title } from "../rail-parts";
import { endName } from "../sheet/rules";
import { ColourField, ChoiceField, Fittings, NumberField, PartField, PartList, TextField } from "./fields";
import {
  END_NAMES, NODE_NAMES, common, designator, endOf, endTitle, items, leaf, mm, nodeOf, parsePoint, pinOf, pointKey, pointName, refusal, setItems, unconnected, wiresAt,
} from "./model";
import { WireSwatch } from "./wire-table";

interface RailProps {
  document: SystemDocument;
  harness: ViewHarness;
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
}

const length = (value: number | null) => (value === null ? "Unknown" : `${mm(value)} mm`);

/** What is selected in the harness; the harness itself when nothing is. */
export function HarnessRail(props: RailProps) {
  const { harness, selected } = props;
  const wires = harness.wires.filter((w) => selected.includes(w.id));
  const key = selected.join();
  if (wires.length) return <WiresPanel key={key} {...props} wires={wires} />;
  const [id] = selected;
  const [end, node, bundle, cable] = [endOf(harness, id), nodeOf(harness, id), harness.bundles.find((b) => b.id === id), harness.cables.find((c) => c.id === id)];
  if (end) return <EndPanel key={key} {...props} end={end} />;
  if (node) return <NodePanel key={key} {...props} node={node} />;
  if (bundle) return <BundlePanel key={key} {...props} bundle={bundle} />;
  if (cable) return <CablePanel key={key} {...props} cable={cable} />;
  return <HarnessPanel key={harness.id} {...props} />;
}

function HarnessPanel({ document, harness, canEdit, onSelect, onApply, onOpenLink, onDeleteHarness }: RailProps) {
  const { defaults, ends } = harness;
  const set = (patch: object) => onApply([{ op: "set-harness", id: harness.id, defaults: patch }]);
  const spare = (document.connections ?? []).filter((c) => c.kind === "link" && !document.harnesses?.some((h) => h.links.includes(c.id)));
  const relink = (links: string[]) => onApply([{ op: "set-harness", id: harness.id, links }]);
  // An end a wire is on holds its link in the harness.
  const held = (id: string) => {
    const link = document.connections?.find((c) => c.id === id);
    const others = (document.connections ?? []).filter((c) => c.id !== id && harness.links.includes(c.id)).flatMap((c) => [c.a, c.b]);
    return ends.some((e) => [link?.a, link?.b].some((x) => x?.occ === e.occ && x?.conn === e.conn)
      && !others.some((x) => x.occ === e.occ && x.conn === e.conn)
      && (harness.wires.some((w) => w.a.at === e.id || w.b.at === e.id) || harness.bundles.some((b) => b.a === e.id || b.b === e.id)));
  };
  return (
    <>
      <Section>
        <Title label="Harness name" name={harness.name} canEdit={canEdit} onRename={(name) => onApply([{ op: "set-harness", id: harness.id, name }])} />
        <Fact label="Wires">{harness.wires.length}</Fact>
        {harness.wires.length > 0 && harness.assemblies > 1 ? <Fact label="Assemblies">{harness.assemblies}</Fact> : null}
      </Section>
      <Section title="Links">
        {harness.links.map((id) => {
          const link = document.connections?.find((c) => c.id === id);
          return (
            <div key={id} className="flex items-center gap-1">
              <div className="min-w-0 flex-1 pl-1.5"><Item onClick={() => onOpenLink(id)}>{`${connectionName(id)}  ${link ? `${endName(document, link.a)} – ${endName(document, link.b)}` : ""}`}</Item></div>
              {canEdit && !held(id) && harness.links.length > 1 ? <Button size="icon-xs" variant="ghost" title="Take out" aria-label={`Take out ${connectionName(id)}`} onClick={() => relink(harness.links.filter((l) => l !== id))}><Trash2 /></Button> : null}
            </div>
          );
        })}
        {canEdit ? spare.map((l) => (
          <Button key={l.id} size="xs" variant="outline" className="max-w-full" onClick={() => relink([...harness.links, l.id])}>
            <span className="truncate">{`Add ${connectionName(l.id)}  ${endName(document, l.a)} – ${endName(document, l.b)}`}</span>
          </Button>
        )) : null}
      </Section>
      <Section title="Wire defaults">
        <NumberField label="AWG" whole min={-3} max={50} value={defaults.awg} disabled={!canEdit} onSave={(awg) => set({ awg })} />
        <PartField label="Wire part" value={defaults.part} disabled={!canEdit} onSave={(part) => set({ part })} />
        <NumberField label="Diameter mm" value={defaults.odMm} disabled={!canEdit} onSave={(odMm) => set({ odMm })} />
        <NumberField label="Extra per end mm" value={defaults.endAllowanceMm} disabled={!canEdit} onSave={(endAllowanceMm) => set({ endAllowanceMm })} />
        <NumberField label="Bend ratio" value={defaults.bendRatio} disabled={!canEdit} onSave={(bendRatio) => set({ bendRatio })} />
      </Section>
      <Section title="Ends">
        {ends.map((e) => <Item key={e.id} onClick={() => onSelect([e.id])} detail={e.part ?? "No part"}>{`${e.designator}  ${endTitle(e)}`}</Item>)}
      </Section>
      {canEdit ? <Section><Button variant="ghost" size="sm" className="text-destructive" onClick={onDeleteHarness}><Trash2 /> Delete harness</Button></Section> : null}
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
      <Section>
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          {one ? <><WireSwatch wire={one} />{one.designator}</> : `${wires.length} wires`}
          {start && one?.signal ? <Button size="xs" variant="outline" className="ml-auto" onClick={() => onTrace(start)}><Waypoints /> Trace</Button> : null}
        </h2>
        {one ? (
          <>
            <EndPoint key={`a${pointKey(one.a)}`} label="From" wire={one} side="a" harness={harness} canEdit={canEdit} onSelect={onSelect} onApply={onApply} />
            <EndPoint key={`b${pointKey(one.b)}`} label="To" wire={one} side="b" harness={harness} canEdit={canEdit} onSelect={onSelect} onApply={onApply} />
            <Fact label="Net">{one.signal ?? "—"}</Fact>
            {landing("a")}{landing("b")}
          </>
        ) : null}
      </Section>
      <Section title="Wire">
        <NumberField label="AWG" whole min={-3} max={50} value={field("awg").value} mixed={field("awg").mixed} inherited={gauge.value?.toString()} disabled={!canEdit} onSave={(awg) => set({ awg })} />
        <ColourField label="Colour" {...field("color")} disabled={!canEdit} onSave={(color) => set({ color })} />
        <ColourField label="Stripe" {...field("stripe")} disabled={!canEdit} onSave={(stripe) => set({ stripe })} />
        <PartField label="Part" {...field("part")} inherited={harness.defaults.part} disabled={!canEdit} onSave={(part) => set({ part })} />
        <NumberField label="Diameter mm" {...field("odMm")} inherited={one?.diameterMm ? mm(one.diameterMm) : undefined} disabled={!canEdit} onSave={(odMm) => set({ odMm })} />
        <TextField label="Markers" value={field("markers").value?.join(", ")} mixed={field("markers").mixed} disabled={!canEdit}
          onSave={(text) => set({ markers: text ? text.split(",").map((t) => t.trim()).filter(Boolean) : null })} />
        {one ? <TextField label="Label" value={one.label} disabled={!canEdit} onSave={(label) => set({ label })} /> : null}
        {one ? <TextField label="Note" value={one.note} disabled={!canEdit} onSave={(note) => set({ note })} /> : null}
      </Section>
      <Section title="Length">
        <NumberField label="Typed mm" {...field("lengthMm")} disabled={!canEdit} onSave={(lengthMm) => set({ lengthMm })} />
        {one ? <Fact label="Cut">{length(one.cutMm)}</Fact> : null}
        {one?.route.length ? <Fact label="Through">{one.route.map(designator).join(", ")}</Fact> : null}
      </Section>
      {wires.some((w) => w.cable || w.twist) ? (
        <Section title="Grouped in">
          {[...new Set(wires.flatMap((w) => [w.cable, w.twist]).filter((x): x is string => !!x))].map((id) => (
            <Item key={id} onClick={() => onSelect([id])} detail={harness.cables.find((c) => c.id === id)?.wires.length}>{designator(id)}</Item>
          ))}
          {canEdit ? <Button size="xs" variant="outline" onClick={() => set({ cable: null, core: null, twist: null })}>Take out</Button> : null}
        </Section>
      ) : null}
      <DeleteButton canEdit={canEdit} onClick={() => onDelete(ids)} />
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
      <Item onClick={() => onSelect([point.at])} detail={net && !unconnected(net) ? leaf(net) : null}>{end ? endTitle(end) : NODE_NAMES[nodeOf(harness, point.at)?.kind ?? "splice"]}</Item>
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
      <div className="flex min-h-7 items-center justify-between gap-3 text-xs">
        <span className="text-muted-foreground">{label}</span>
        <Input className="h-7 w-36 font-mono text-xs" aria-label={label} aria-invalid={error ? true : undefined} disabled={disabled} value={draft ?? pointName(from)}
          onChange={(event) => { setDraft(event.target.value); setError(null); }} onBlur={save}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
            if (event.key === "Escape") { event.stopPropagation(); setDraft(null); setError(null); }
          }} />
      </div>
      {error ? <p role="alert" className="text-right text-xs text-destructive">{error}</p> : null}
    </>
  );
}

function EndPanel(props: RailProps & { end: ViewEnd }) {
  const { harness, end, pin, canEdit, onSelect, onPin, onApply, onDelete } = props;
  const set = (patch: object) => onApply([setItems(harness, "ends", [end.id], patch)]);
  const point = pin?.startsWith(`${end.id}/`) ? end.pins.find((p) => `${end.id}/${p.number}` === pin) : undefined;
  const cavities = end.kind === "connector" || end.kind === "inline";
  const wires = harness.wires.filter((w) => w.a.at === end.id || w.b.at === end.id);
  return (
    <>
      <Section>
        <h2 className="flex items-center gap-2 text-sm font-semibold">{end.designator}<Badge variant="outline">{END_NAMES[end.kind]}</Badge></h2>
        {end.name ? <Fact label="Mates">{end.name}</Fact> : null}
        {end.mate ? <Fact label="Mates"><button type="button" className="hover:underline" onClick={() => onSelect([end.mate!])}>{designator(end.mate)}</button></Fact> : null}
        <TextField label="Label" value={end.label} disabled={!canEdit} onSave={(label) => set({ label })} />
      </Section>
      {point ? (
        <Section title={`Pin ${point.number}`}>
          <Fact label="Net">{unconnected(point.net) ? "—" : leaf(point.net)}</Fact>
          {point.reserved ? <Fact label="Reserved"><Badge variant="warning">Do not connect</Badge></Fact> : null}
          {point.wires.map((id) => <Item key={id} onClick={() => onSelect([id])}>{designator(id)}</Item>)}
          {point.wires.length ? (
            <MovePoint label={point.wires.length > 1 ? `Move ${point.wires.length} wires to` : "Move wire to"} from={{ at: end.id, cavity: point.number }} harness={harness} wires={point.wires} disabled={!canEdit}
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
          {end.occ && end.conn && !unconnected(point.net) ? <Button size="xs" variant="outline" onClick={() => props.onTrace({ at: end.occ!, conn: end.conn!, pin: point.number })}><Waypoints /> Trace</Button> : null}
        </Section>
      ) : null}
      {end.kind === "lead" ? null : (
        <Section title="Parts">
          <PartField label={cavities ? "Housing" : "Terminal"} value={end.part} offered={end.proposedParts} disabled={!canEdit} onSave={(part) => set({ part })} />
          {cavities ? (
            <>
              <PartList label="Contacts" values={end.contacts ?? []} disabled={!canEdit} onSave={(contacts) => set({ contacts: contacts.length ? contacts : null })} />
              <PartList label="Seals" values={end.seals ?? []} disabled={!canEdit} onSave={(seals) => set({ seals: seals.length ? seals : null })} />
              <PartField label="Plug for empty pins" value={end.plug} disabled={!canEdit} onSave={(plug) => set({ plug })} />
            </>
          ) : null}
        </Section>
      )}
      <Section title="Accessories">
        <Fittings kinds={["backshell", "boot", "strain relief", "label"]} values={end.accessories ?? []} disabled={!canEdit} onSave={(accessories) => set({ accessories: accessories.length ? accessories : null })} />
      </Section>
      <Section title={`Wires · ${wires.length}`}>
        {wires.map((w) => <Item key={w.id} onClick={() => onSelect([w.id])} detail={pointName(w.a.at === end.id ? w.b : w.a)}>{`${pointName(w.a.at === end.id ? w.a : w.b)}  ${w.signal ?? ""}`}</Item>)}
        {wires.length > 1 ? <Button size="xs" variant="outline" onClick={() => onSelect(wires.map((w) => w.id))}>Select all</Button> : null}
      </Section>
      {end.kind === "connector" ? null : <DeleteButton canEdit={canEdit} onClick={() => onDelete([end.id])} />}
    </>
  );
}

const COVERINGS = ["braid", "heat-shrink", "sleeve", "tape", "boot"];

function NodePanel({ harness, node, canEdit, onSelect, onApply, onDelete }: RailProps & { node: ViewNode }) {
  const set = (patch: object) => onApply([setItems(harness, "nodes", [node.id], patch)]);
  const wires = [...new Set([{ at: node.id }, { at: node.id, cavity: "1" }, { at: node.id, cavity: "2" }, { at: node.id, cavity: "a" }, { at: node.id, cavity: "k" }].flatMap((e) => wiresAt(harness, e)))];
  return (
    <>
      <Section>
        <h2 className="flex items-center gap-2 text-sm font-semibold">{node.designator}<Badge variant="outline">{NODE_NAMES[node.kind]}</Badge></h2>
        <TextField label="Label" value={node.label} disabled={!canEdit} onSave={(label) => set({ label })} />
        {node.kind === "resistor" || node.kind === "diode" ? <TextField label="Value" value={node.value} disabled={!canEdit} onSave={(value) => set({ value })} /> : null}
        {node.kind === "branch" ? null : <PartField label="Part" value={node.part} disabled={!canEdit} onSave={(part) => set({ part })} />}
      </Section>
      <Section title="Coverings">
        <Fittings kinds={COVERINGS} cut="" values={node.coverings ?? []} disabled={!canEdit} onSave={(coverings) => set({ coverings: coverings.length ? coverings : null })} />
      </Section>
      {wires.length ? <Section title="Wires">{wires.map((w) => <Item key={w.id} onClick={() => onSelect([w.id])} detail={`${pointName(w.a)} – ${pointName(w.b)}`}>{w.designator}</Item>)}</Section> : null}
      <DeleteButton canEdit={canEdit} onClick={() => onDelete([node.id])} />
    </>
  );
}

function BundlePanel({ harness, bundle, canEdit, onSelect, onApply, onDelete }: RailProps & { bundle: ViewBundle }) {
  const set = (patch: object) => onApply([setItems(harness, "bundles", [bundle.id], patch)]);
  return (
    <>
      <Section>
        <h2 className="flex items-center gap-2 text-sm font-semibold">{bundle.designator}<Badge variant="outline">Bundle</Badge></h2>
        <Fact label="Runs">{`${designator(bundle.a)} – ${designator(bundle.b)}`}</Fact>
        <NumberField label="Length mm" value={bundle.lengthMm} inherited="Unknown" disabled={!canEdit} onSave={(lengthMm) => set({ lengthMm })} />
        <Fact label="Diameter">{length(bundle.diameterMm)}</Fact>
        <Fact label="Smallest bend">{length(bundle.minBendMm)}</Fact>
        <TextField label="Label" value={bundle.label} disabled={!canEdit} onSave={(label) => set({ label })} />
      </Section>
      <Section title="Coverings">
        <Fittings kinds={COVERINGS} cut={bundle.lengthMm === undefined ? "Unknown" : mm(bundle.lengthMm)} values={bundle.coverings ?? []} disabled={!canEdit}
          onSave={(coverings) => set({ coverings: coverings.length ? coverings : null })} />
      </Section>
      <Section title={`Wires · ${bundle.wires.length}`}>
        {bundle.wires.map((id) => <Item key={id} onClick={() => onSelect([id])} detail={harness.wires.find((w) => w.id === id)?.signal}>{designator(id)}</Item>)}
      </Section>
      <DeleteButton canEdit={canEdit} onClick={() => onDelete([bundle.id])} />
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
      <Section>
        <h2 className="flex items-center gap-2 text-sm font-semibold">{cable.designator}<Badge variant="outline">{cable.kind === "cable" ? "Cable" : "Twisted"}</Badge></h2>
        <TextField label="Label" value={cable.label} disabled={!canEdit} onSave={(label) => set({ label })} />
        {cable.kind === "cable" ? (
          <>
            <PartField label="Part" value={cable.part} disabled={!canEdit} onSave={(part) => set({ part })} />
            <NumberField label="Diameter mm" value={cable.odMm} disabled={!canEdit} onSave={(odMm) => set({ odMm })} />
            <Fact label="Shield">
              <Switch aria-label="Shield" checked={!!cable.shielded} disabled={!canEdit || (!cable.shielded && !lands)}
                onCheckedChange={(on) => {
                  if (on && !shield) addShield();
                  else onApply([...(shield ? [{ op: "remove-harness-items", harness: harness.id, list: "wires", ids: [shield.id] }] : []), setItems(harness, "cables", [cable.id], { shielded: null })]);
                }} />
            </Fact>
          </>
        ) : null}
        <Fact label="Cut">{length(cable.cutMm)}</Fact>
      </Section>
      <Section title={cable.kind === "cable" ? "Cores" : "Wires"}>
        {cores.map((w) => <Item key={w.id} onClick={() => onSelect([w.id])} detail={w.signal}>{[w.core === "S" ? "Shield" : w.core, w.designator].filter(Boolean).join("  ")}</Item>)}
      </Section>
      <DeleteButton canEdit={canEdit} onClick={() => onDelete([cable.id])} />
    </>
  );
}
