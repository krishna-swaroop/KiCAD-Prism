import { useMemo, type ReactNode } from "react";
import { CircleDashed, TriangleAlert, Waypoints, X } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";

import type { HarnessCad, HarnessNode, Point3, TraceStart, ViewBundle, ViewCable, ViewEnd, ViewNode, ViewWire, WireEnd } from "../api";
import { CrossSection, Face, Figure, Progress, Reading, Way } from "../rail-figures";
import { faceOf, sectionOf } from "../rail-geometry";
import { NetName } from "../net-name";
import { AddMenu, Fact, Head, Issues, Item, Row, Section } from "../rail-parts";
import { cadProblem, shapedIn, toolName } from "./cad";
import { asShaped, beginDrag, branchPlaces, clashing, fitted, lengthOf, saveDraft, tightest } from "../scene/shaping";
import { useShaping } from "../scene/shaping-store";
import { EndParts } from "./end-parts";
import { ChoiceField, ColourField, Coverings, NumberField, OtherParts, PartField, SizeField, TextField, useAdded } from "./fields";
import { BundleLengths, Estimate, HarnessPanel, holding, type Wired } from "./harness-panel";
import { BoughtPart, UnusedWires } from "./bought-rows";
import { PinFinish, cavityOp } from "./finish";
import { CutLengthSection, EndLengthsSection, PinLengthsSection } from "./lengths";
import { common, COVERINGS, designator, endOf, endTitle, finishAt, gripOf, gripped, items, mm, NODE_NAMES, nodeOf, pinOf, pinText, pinTitle, pointKey, pointName, setItems, SIDES, sizeText, unconnected, ungroupOps } from "./model";
import type { Missing } from "./missing";
import { NetList } from "./net-list";
import { PartSetsSection } from "./part-sets-section";
import { PatchPanel } from "./patch-panel";
import { PointPick } from "./point-pick";
import { endsOf } from "./stretches";
import { EndWires, SelectAll, WireThese, wireLines } from "./wire-lines";
import { WireSwatch } from "./wire-table";

interface RailProps extends Wired {
  harness: Wired["view"]["harnesses"][number];
  /** The wires its links still ask for. */
  missing: readonly Missing[];
  cad: HarnessCad | null;
  /** The drawing is what is worked on, so lengths come first. */
  layout: boolean;
  selected: string[];
  pin: string | null;
  onSelect: (ids: string[]) => void;
  onPin: (point: WireEnd | null) => void;
  onTrace: (start: TraceStart) => void;
  onDelete: (ids: string[]) => void;
  onDeleteHarness: () => void;
  onCopyHarness: (id: string) => void;
  onOpenLink: (id: string) => void;
  onOpenHarness: (id: string) => void;
  /** Has the linked design draw a bundle anew as it is shaped here. */
  onKeepPath: (bundle: string, keep?: boolean) => void;
  /** The connectors drawn by their part's 3D model, by end, where 3D is in view. */
  shapes?: ReadonlyMap<string, string>;
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
/** What is selected in the harness; the harness itself when nothing is. */
export function HarnessRail(props: RailProps) {
  const { document, harness, selected, pin } = props;
  const chosen = new Set(selected);
  const wires = harness.wires.filter((w) => chosen.has(w.id));
  // Two harnesses number their things alike, and a panel keeps what is being typed.
  const key = `${harness.id}/${selected.join()}`;
  if (wires.length && wires.length === selected.length) return <WiresPanel key={key} {...props} wires={wires} />;
  if (selected.length > 1) return <ManyPanel {...props} />;
  const [id] = selected;
  const [end, node, bundle, cable] = [endOf(harness, id), nodeOf(harness, id), harness.bundles.find((b) => b.id === id), harness.cables.find((c) => c.id === id)];
  if (end) {
    const number = pin?.startsWith(`${end.id}/`) ? pin.slice(end.id.length + 1) : null;
    if (end.pins.some((p) => p.number === number)) return <PinPanel key={`${harness.id}/${pin}`} {...props} end={end} number={number!} />;
    const patch = document.patches?.find((p) => p.id === end.patch);
    return patch ? <PatchPanel key={key} {...props} patch={patch} onDelete={() => props.onDelete([end.id])} onHarness={props.onOpenHarness} onLink={props.onOpenLink} /> : <EndPanel key={key} {...props} end={end} />;
  }
  if (node) return <NodePanel key={key} {...props} node={node} />;
  if (bundle) return <BundlePanel key={key} {...props} bundle={bundle} />;
  if (cable) return <CablePanel key={key} {...props} cable={cable} />;
  const toMissing = (key: string) => {
    const open = props.missing.filter((m) => m.key === key);
    if (open.length === 1) props.onPin(open[0].a); else if (open.length) props.onSelect([open[0].a.at]);
  };
  return <HarnessPanel key={harness.id} {...props} id={harness.id} onMissing={toMissing} lengths={props.layout} onCopy={props.onCopyHarness} onDelete={props.onDeleteHarness} onLink={props.onOpenLink} onEnd={(e) => props.onSelect([e.id])} onBundle={(b) => props.onSelect([b])} />;
}

function ManyPanel({ harness, selected, canEdit, onSelect, onApply, onDelete }: RailProps) {
  const bundles = harness.bundles.filter((b) => selected.includes(b.id));
  const rest = selected.filter((id) => !bundles.some((b) => b.id === id));
  return (
    <>
      <Head type={bundles.length === selected.length ? "bundle" : "several"} name={bundles.length === selected.length ? plural(bundles.length, "bundle") : `${selected.length} selected`} of={{ word: "in", name: harness.name, onSelect: () => onSelect([]) }} onDelete={canEdit ? () => onDelete(selected) : undefined} />
      {bundles.length ? <Section title="Lengths"><BundleLengths harness={harness} bundles={bundles} canEdit={canEdit} onSelect={(id) => onSelect([id])} onApply={onApply} /></Section> : null}
      {rest.length ? (
        <Section>
          {rest.map((id) => {
            const [end, node, wire] = [endOf(harness, id), nodeOf(harness, id), harness.wires.find((w) => w.id === id)];
            return <Item key={id} code={designator(id)} onClick={() => onSelect([id])}>{end ? endTitle(end) : node ? NODE_NAMES[node.kind] : wire ? wire.signal ?? "Wire" : harness.cables.some((c) => c.id === id && c.kind === "twist") ? "Twisted wires" : "Cable"}</Item>;
          })}
        </Section>
      ) : null}
    </>
  );
}

/** Its designator, and its own name when it has one. */
const called = (x: { designator: string; label?: string }) => [x.designator, x.label].filter(Boolean).join(" ");

function WiresPanel({ view, harness, wires, canEdit, onSelect, onApply, onTrace, onDelete }: RailProps & { wires: ViewWire[] }) {
  const [added, add] = useAdded();
  const ids = wires.map((w) => w.id);
  const issueItems = useMemo(() => wires.map((w) => `${harness.id}/${w.id}`), [harness.id, wires]);
  const wireNets = useMemo(() => new Set(wires.map((w) => w.net)), [wires]);
  const set = (patch: object) => onApply([setItems(harness, "wires", ids, patch)]);
  const one = wires.length === 1 ? wires[0] : null;
  const field = <K extends keyof ViewWire>(key: K) => common(wires.map((w) => w[key]));
  const size = common(wires.map((w) => sizeText(w.gauge, w.sizeMm2)));
  const ownSize = common(wires.map((w) => sizeText(w.awg, w.mm2)));
  const cut = common(wires.map((w) => w.cutMm ?? undefined));
  const net = common(wires.map((w) => w.signal ?? undefined));
  const start = one && [one.a, one.b].some((e) => endOf(harness, e.at)) ? { at: "", item: `${harness.id}/${one.id}` } : null;
  const EXTRA: Record<string, string> = { stripe: "Stripe", odMm: "Diameter", markers: "Markers", label: "Label", note: "Note" };
  const has = (key: string) => added(key) || wires.some((w) => { const v = w[key as keyof ViewWire]; return Array.isArray(v) ? v.length > 0 : v !== undefined; });
  const point = (side: "a" | "b") => {
    const [here, there] = side === "a" ? [one!.a, one!.b] : [one!.b, one!.a];
    const pin = pinOf(harness, here);
    const own = pin && pinTitle(pin);
    const at = endOf(harness, here.at);
    const node = nodeOf(harness, here.at);
    const shield = one!.core === "S" && at;
    return {
      key: side, onSelect: () => onSelect([here.at]), name: at ? endTitle(at) : node ? `${node.designator} ${NODE_NAMES[node.kind]}` : designator(here.at),
      detail: (
        <>
          {own && own !== one!.signal ? <span className="block"><NetName>{own}</NetName></span> : null}
          <span className="mt-1 block max-w-52">
            {shield ? <ShieldEnd harness={harness} wire={one!} side={side} canEdit={canEdit} onApply={onApply} />
              : <PointPick bare label={side === "a" ? "From" : "To"} harness={harness} from={there} value={here} wires={[one!.id]} disabled={!canEdit} onMove={(to, extra) => set({ [side]: to, ...extra })} />}
          </span>
        </>
      ),
    };
  };
  return (
    <>
      <Head type={one ? "wire" : "several"} name={one ? called(one) : plural(wires.length, "wire")} of={{ word: "in", name: harness.name, onSelect: () => onSelect([]) }} note={!net.mixed && net.value ? net.value : undefined}
        action={start && one?.signal ? <Button size="xs" variant="outline" onClick={() => onTrace(start)}><Waypoints /> Trace</Button> : null} onDelete={canEdit ? () => onDelete(ids) : undefined} />
      {one ? (
        <Figure>
          <Way stops={[point("a"), point("b")]} legs={[{
            look: one,
            children: (
              <>
                {one.route.map((id) => <Button key={id} size="xs" variant="outline" className="font-mono" onClick={() => onSelect([id])}>{designator(id)}</Button>)}
                {one.cutMm === null ? "No length" : `${mm(one.cutMm)} mm`}
              </>
            ),
          }]} />
        </Figure>
      ) : null}
      <Issues findings={view.findings} match={{ exact: issueItems }} nets={wireNets} />
      <Section title={one ? "Wire" : "All of them"} action={canEdit ? <AddMenu label="Add to the wire" choices={Object.keys(EXTRA).filter((key) => !has(key) && ((key !== "note" && key !== "label") || one)).map((key) => ({ key, name: EXTRA[key] }))} onAdd={add} /> : null}>
        <SizeField missing="No size" awg={field("awg").value} mm2={field("mm2").value} mixed={ownSize.mixed || (size.mixed && ownSize.value === undefined)} inherited={size.value} disabled={!canEdit} onSave={set} />
        <ColourField label="Color" {...field("color")} disabled={!canEdit} onSave={(color) => set({ color })} />
        {has("stripe") ? <ColourField label="Stripe" {...field("stripe")} disabled={!canEdit} onSave={(stripe) => set({ stripe })} /> : null}
        {wires.every((w) => w.comesWith) ? null : <PartField label="Part" {...field("part")} inherited={harness.defaults.part} disabled={!canEdit} onSave={(part) => set({ part })} />}
        {one || wires.some((w) => w.lengthBasis === "bought") ? null : <NumberField label="Length" unit="mm" value={field("lengthMm").value} mixed={field("lengthMm").mixed || (cut.mixed && field("lengthMm").value === undefined)} missing="No length" inherited={cut.value === undefined ? undefined : mm(cut.value)} disabled={!canEdit} onSave={(lengthMm) => set({ lengthMm })} />}
        {has("odMm") ? <NumberField label="Diameter" unit="mm" {...field("odMm")} inherited={one?.diameterMm ? mm(one.diameterMm) : undefined} disabled={!canEdit} onSave={(odMm) => set({ odMm })} /> : null}
        {has("markers") ? (
          <TextField label="Markers" value={field("markers").value?.join(", ")} mixed={field("markers").mixed} disabled={!canEdit}
            onSave={(text) => set({ markers: text ? text.split(",").map((t) => t.trim()).filter(Boolean) : null })} />
        ) : null}
        {one && has("label") ? <TextField label="Label" value={one.label} disabled={!canEdit} onSave={(label) => set({ label })} /> : null}
        {one && has("note") ? <TextField label="Note" value={one.note} disabled={!canEdit} onSave={(note) => set({ note })} /> : null}
        {one ? [one.a, one.b].map((e) => { const end = endOf(harness, e.at); return end && e.cavity ? <PinFinish key={pointKey(e)} label={`At ${pointName(e)}`} harness={harness} end={end} number={e.cavity} canEdit={canEdit} onApply={onApply} /> : null; }) : null}
        {(["twist", "cable"] as const).filter((key) => wires.some((w) => w[key])).map((key) => {
          const { value, mixed } = field(key);
          return (
            <Row key={key} label={key === "twist" ? "Twist" : "Cable"}>
              {mixed || !value ? <span className="pl-2.5 text-muted-foreground">Mixed</span> : (
                <>
                  <span className="min-w-0 flex-1 pl-2.5"><button type="button" className="font-mono hover:underline" onClick={() => onSelect([value])}>{designator(value)}</button></span>
                  {canEdit ? <Button size="icon-xs" variant="ghost" className="-mr-1.5 text-muted-foreground" title="Take out" aria-label={`Take out of the ${key}`} onClick={() => onApply(ungroupOps(harness, key, ids))}><X /></Button> : null}
                </>
              )}
            </Row>
          );
        })}
      </Section>
      {one ? <CutLengthSection key={one.id} harness={harness} wire={one} canEdit={canEdit} onApply={onApply} /> : (
        <Section title="Wires" count={wires.length}>
          {wires.map((w) => (
            <div key={w.id} className="group flex items-center gap-1">
              <div className="min-w-0 flex-1">
                <Item wrap code={<span className="flex min-w-14 items-center gap-2"><WireSwatch wire={w} />{w.designator}</span>} onClick={() => onSelect([w.id])}>
                  <span className="font-mono">{`${pointName(w.a)} → ${pointName(w.b)}`}</span>{net.mixed ? <span className="block"><NetName>{w.signal ?? ""}</NetName></span> : null}
                </Item>
              </div>
              <Button size="icon-xs" variant="ghost" className="-mr-1.5 opacity-0 focus-visible:opacity-100 group-hover:opacity-100" title="Leave out" aria-label={`Leave out ${w.designator}`} onClick={() => onSelect(ids.filter((id) => id !== w.id))}><X /></Button>
            </div>
          ))}
        </Section>
      )}
    </>
  );
}

/** What a shield does at one end. */
function ShieldEnd({ harness, wire, side, canEdit, onApply }: Pick<RailProps, "harness" | "canEdit" | "onApply"> & { wire: ViewWire; side: "a" | "b" }) {
  const e = wire[side];
  return (
    <ChoiceField label={`At ${designator(e.at)}`} value={e.land ?? "pin"} disabled={!canEdit}
      choices={{ backshell: "Backshell", open: "Not connected", ...(e.cavity ? { pin: `Pin ${pinText(e.cavity)}` } : {}) } as Record<string, string>}
      onSave={(land) => { if (land !== "pin") onApply([setItems(harness, "wires", [wire.id], { [side]: { at: e.at, land } })]); }} />
  );
}

function PinPanel({ document, pins, missing, harness, end, number, canEdit, onSelect, onPin, onApply, onTrace }: RailProps & { end: ViewEnd; number: string }) {
  const point = end.pins.find((p) => p.number === number)!;
  const here = { at: end.id, cavity: number };
  const wires = harness.wires.filter((w) => point.wires.includes(w.id));
  const first = wires[0];
  const unit = document.occurrences?.find((o) => o.id === end.occ)?.kind === "device";
  const finish = finishAt(end, number);
  const asked = missing.flatMap((m) => (m.a.at === end.id && m.a.cavity === number ? [{ ...m, far: m.b }] : m.b.at === end.id && m.b.cavity === number ? [{ ...m, far: m.a }] : []));
  const there = first && (first.a.at === end.id && first.a.cavity === number ? first.b : first.a);
  return (
    <>
      <Head type="pin" name={`${end.designator}-${pinText(number)}`} of={{ word: "on", name: endTitle(end), onSelect: () => onSelect([end.id]) }}
        action={end.occ && end.conn && (unit || !unconnected(point.net)) ? <Button size="xs" variant="outline" onClick={() => onTrace({ at: end.occ!, conn: end.conn!, pin: number })}><Waypoints /> Trace</Button> : null} />
      <EndFace harness={harness} end={end} missing={missing} picked={number} onPin={onPin} />
      <Section>
        <Row label={unit ? "Name" : "Net"}><span className="pl-2.5"><NetName>{unit || !unconnected(point.net) ? pinTitle(point) : ""}</NetName></span></Row>
        {point.reserved ? <Fact label="Reserved"><Badge variant="warning">Do not connect</Badge></Fact> : null}
        <PinFinish label="Finish" harness={harness} end={end} number={number} canEdit={canEdit} onApply={onApply} />
        {gripped(finish) && !end.comesWith && (point.contact !== null || end.cavities?.[number]?.contact || wires.length) ? <Cavity harness={harness} end={end} number={number} what="contact" inherited={point.contact} canEdit={canEdit} onApply={onApply} /> : null}
        {!finish && !end.comesWith && (end.seals?.length || end.cavities?.[number]?.seal) ? <Cavity harness={harness} end={end} number={number} what="seal" inherited={point.seal} canEdit={canEdit} onApply={onApply} /> : null}
        {point.unchecked?.length ? <Fact label="Not checked"><span className="text-warning-text">{`${point.unchecked.map((what) => (what === "contact" ? "Contact" : "Seal")).join(", ")} for this wire`}</span></Fact> : null}
      </Section>
      {first ? (
        <Section title={wires.length === 1 ? "Wire" : "Wires"}>
          {wires.map((w) => { const far = w.a.at === end.id && w.a.cavity === number ? w.b : w.a; return <Item key={w.id} code={<span className="flex min-w-14 items-center gap-2"><WireSwatch wire={w} />{w.designator}</span>} onClick={() => onSelect([w.id])}><span className="font-mono">{`→ ${pointName(far)}`}</span></Item>; })}
          <PointPick label="Move to" harness={harness} from={there!} value={here} wires={point.wires} disabled={!canEdit}
            onMove={(to, extra) => { onApply([...(extra ? [setItems(harness, "wires", point.wires, extra)] : []), { op: "move-wires", harness: harness.id, from: here, to }]); onPin(to); }} />
        </Section>
      ) : asked.length ? null : <Section><p className="text-xs text-muted-foreground">Unused</p></Section>}
      <PinLengthsSection harness={harness} at={here} wires={wires} canEdit={canEdit} onApply={onApply} />
      {asked.length ? (
        <Section title="Not wired">
          {asked.map((m) => (
            <div key={m.id} className="flex min-h-7 items-center gap-2 text-xs">
              <CircleDashed aria-hidden className="size-3 w-4 text-muted-foreground" />
              <button type="button" className="min-w-0 flex-1 text-left font-mono hover:underline" onClick={() => onPin(m.far)}>{`→ ${pointName(m.far)}`}</button>
              {canEdit ? <WireThese document={document} pins={pins} harness={harness.id} wanted={[m]} onApply={onApply} /> : null}
            </div>
          ))}
        </Section>
      ) : null}
    </>
  );
}

/** The contact or seal of one cavity, when it is not the one chosen by wire size. */
function Cavity({ harness, end, number, what, inherited, canEdit, onApply }: Pick<RailProps, "harness" | "canEdit" | "onApply"> & { end: ViewEnd; number: string; what: "contact" | "seal"; inherited: string | null }) {
  const [grip] = gripOf(finishAt(end, number));
  return (
    <PartField label={what === "contact" ? grip : "Seal"} missing={what === "contact" ? `No ${grip.toLowerCase()}` : undefined} value={end.cavities?.[number]?.[what]} inherited={inherited ?? undefined} disabled={!canEdit}
      onSave={(mpn) => onApply([cavityOp(harness, end, number, { [what]: mpn })])} />
  );
}

/** Said by the fields and the progress of the panel. */
const SAID = ["harness.no-housing", "harness.no-contact", "harness.no-terminal", "harness.no-gauge", "harness.link-unwired"];

/** A connector as its wires see it, where every contact's place is known, and how much of it is wired. */
function EndFace({ harness, end, missing, picked, title, onPin }: Pick<RailProps, "harness" | "missing" | "onPin"> & { end: ViewEnd; picked?: string; title?: string }) {
  const face = useMemo(() => (end.pins.length ? faceOf(end.at, end.pins.map((p) => p.number)) : null), [end.at, end.pins]);
  const asked = useMemo(() => new Set(missing.flatMap((m) => [m.a, m.b].filter((e) => e.at === end.id).map((e) => e.cavity))), [missing, end.id]);
  const cavities = useMemo(() => {
    if (!face) return null;
    const wires = new Map(harness.wires.map((w) => [w.id, w]));
    const pinByNumber = new Map(end.pins.map((p) => [p.number, p]));
    return face.map((c) => {
      const pin = pinByNumber.get(c.number)!;
      const wire = pin.wires.length ? wires.get(pin.wires[0]) ?? null : null;
      return { ...c, title: [pinText(c.number), pinTitle(pin)].filter(Boolean).join(" "), look: wire, asked: asked.has(c.number) };
    });
  }, [face, end.pins, harness.wires, asked]);
  if (!end.pins.length) return null;
  // What is to be wired: a pin no link asks for is not work left over.
  const wired = end.pins.filter((p) => p.wires.length).length;
  const open = end.pins.filter((p) => !p.wires.length && asked.has(p.number)).length;
  if (picked === undefined ? !cavities && !wired && !open : !cavities) return null;
  return (
    <Figure className="space-y-2">
      {title ? <div className="text-xs font-medium [overflow-wrap:anywhere]">{title}</div> : null}
      {cavities ? <Face picked={picked} onPick={(number) => onPin({ at: end.id, cavity: number })} cavities={cavities} /> : null}
      {picked === undefined && wired + open ? <Progress rows={[{ label: "Pins wired", done: wired, of: wired + open }]} /> : null}
    </Figure>
  );
}

function EndPanel(props: RailProps & { end: ViewEnd }) {
  const { document, view, harness, end, canEdit, onSelect, onApply, onDelete } = props;
  const [added, add] = useAdded();
  const labelled = end.kind !== "connector" || end.label !== undefined || added("label");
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
      <Head type={end.kind === "terminal" || end.kind === "lead" ? end.kind : "end"} name={end.designator} of={{ word: "in", name: harness.name, onSelect: () => onSelect([]) }}
        action={canEdit && !labelled ? <AddMenu label="Add a label" choices={[{ key: "label", name: "Label" }]} onAdd={add} /> : null}
        onDelete={canEdit && end.kind !== "connector" ? () => onDelete([end.id]) : undefined} onTakeOut={canEdit && end.kind === "connector" ? takeOut : undefined} />
      <EndFace harness={harness} end={end} missing={props.missing} onPin={props.onPin} title={endTitle(end)} />
      <Issues findings={view.findings} skip={SAID} match={{ exact: `${harness.id}/${end.id}` }} />
      {!labelled ? null : (
        <Section><TextField label="Label" value={end.label} disabled={!canEdit} onSave={(label) => onApply([setItems(harness, "ends", [end.id], { label })])} /></Section>
      )}
      <EndParts document={document} view={view} harness={harness} end={end} shapes={props.shapes} canEdit={canEdit} onApply={onApply} />
      {canEdit ? <PartSetsSection harness={harness} end={end} onApply={onApply} /> : null}
      <OtherParts values={end.parts ?? []} disabled={!canEdit} onSave={(parts) => onApply([setItems(harness, "ends", [end.id], { parts })])} />
      <EndLengthsSection harness={harness} end={end} canEdit={canEdit} onApply={onApply} />
      <EndWires document={document} pins={props.pins} harness={harness.id} end={end.id} wires={harness.wires} missing={props.missing} canEdit={canEdit} onPick={onSelect} onMissing={(m) => props.onPin(m.a.at === end.id ? m.a : m.b)} onApply={onApply} />
      <UnusedWires harness={harness} end={end} />
    </>
  );
}

function NodePanel({ view, harness, node, cad, canEdit, onSelect, onApply, onDelete }: RailProps & { node: ViewNode }) {
  const [added, add] = useAdded();
  const set = (patch: object) => onApply([setItems(harness, "nodes", [node.id], patch)]);
  const wires = harness.wires.filter((w) => w.a.at === node.id || w.b.at === node.id);
  const bundles = harness.bundles.filter((b) => b.a === node.id || b.b === node.id);
  const sides = SIDES[node.kind];
  const net = common(wires.map((w) => w.signal ?? undefined));
  const labelled = node.label !== undefined || added("label");
  const far = (w: ViewWire) => pointName(w.a.at === node.id ? w.b : w.a);
  const near = (w: ViewWire) => (w.a.at === node.id ? w.a : w.b).cavity;
  return (
    <>
      <Head type={node.kind} name={called(node)} of={{ word: "in", name: harness.name, onSelect: () => onSelect([]) }} note={!sides && !net.mixed && net.value ? net.value : undefined} onDelete={canEdit ? () => onDelete([node.id]) : undefined}
        action={canEdit && !labelled ? <AddMenu label="Add a label" choices={[{ key: "label", name: "Label" }]} onAdd={add} /> : null} />
      {node.kind === "branch" && !labelled ? null : (
        <Section>
          {sides ? <TextField label="Value" missing="No value" value={node.value} disabled={!canEdit} onSave={(value) => set({ value })} /> : null}
          {node.kind === "fuse" ? <PartField label="Fuse" missing="No fuse" value={node.fuse} disabled={!canEdit} onSave={(fuse) => set({ fuse })} /> : null}
          {node.kind === "branch" ? null : <PartField label={node.kind === "fuse" ? "Holder" : "Part"} missing={node.kind === "fuse" ? undefined : "No part"} value={node.part} disabled={!canEdit} onSave={(part) => set({ part })} />}
          {labelled ? <TextField label="Label" value={node.label} disabled={!canEdit} onSave={(label) => set({ label })} /> : null}
        </Section>
      )}
      <Issues findings={view.findings} match={{ exact: `${harness.id}/${node.id}` }} />
      {bundles.flatMap((b) => (clashing(cad, b.id) ? [(
        <Section key={b.id}>
          <div className="flex items-start gap-2 text-xs leading-4">
            <TriangleAlert aria-hidden className="mt-px size-3.5 shrink-0 text-warning-text" />
            <span className="min-w-0 flex-1">{`${called(b)} changed here and in ${toolName(cad!.link!.tool)}`}</span>
            <Button size="xs" variant="outline" onClick={() => onSelect([b.id])}>Show</Button>
          </div>
        </Section>
      )] : []))}
      <PointSection harness={harness} node={node} canEdit={canEdit} onApply={onApply} />
      {bundles.length ? <Section title="Bundles" count={bundles.length}><BundleLengths harness={harness} bundles={bundles} from={node.id} canEdit={canEdit} onSelect={(id) => onSelect([id])} onApply={onApply} /></Section> : null}
      <Coverings kinds={COVERINGS} cut="Unknown" values={node.coverings ?? []} disabled={!canEdit} onSave={(coverings) => set({ coverings })} />
      {wires.length ? (
        <Section title="Wires" count={wires.length}>
          {[...wires].sort((p, q) => (near(p) ?? "").localeCompare(near(q) ?? "")).map((w) => (
            <Item key={w.id} code={<span className="flex min-w-14 items-center gap-2">{near(w)?.toUpperCase()}<WireSwatch wire={w} />{w.designator}</span>} detail={<span className="font-mono">{far(w)}</span>} onClick={() => onSelect([w.id])} />
          ))}
        </Section>
      ) : null}
    </>
  );
}

/** What runs in a bundle, cable or twist. A click on a wire goes to it. */
function CutThrough({ harness, wires, laid, covers, children, onSelect }: Pick<RailProps, "harness" | "onSelect"> & { wires: string[]; laid?: { id: string; x: number; y: number; d: number }[]; covers?: string[]; children: ReactNode }) {
  const byId = useMemo(() => new Map(harness.wires.map((w) => [w.id, w])), [harness.wires]);
  // Key packing on the wire ids, diameters, cores, and cables that actually affect this cross-section,
  // so editing an unrelated wire in the same harness does not re-run sectionOf.
  const signature = useMemo(() => {
    const inside = new Set(wires);
    const wirePart = wires.map((id) => { const w = byId.get(id); return `${id}:${w?.diameterMm ?? ""}:${w?.core ?? ""}`; }).join(",");
    const cableParts: string[] = [];
    for (const c of harness.cables) {
      const ownWires = c.wires.filter((id) => inside.has(id));
      if (ownWires.length) cableParts.push(`${c.id}:${c.kind}:${c.odMm ?? ""}:${ownWires.join(".")}`);
    }
    return `${wirePart}|${cableParts.join(";")}`;
  }, [wires, byId, harness.cables]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const cut = useMemo(() => sectionOf(harness, wires, laid), [signature, laid]);
  if (!cut) return null;
  return (
    <Figure>
      <CrossSection covers={covers} diameterMm={cut.diameterMm} onPick={(id) => onSelect([id])}
        discs={cut.discs.map((d) => { const w = byId.get(d.id); return { ...d, title: w ? [w.designator, w.signal].filter(Boolean).join(" ") : "", look: { color: w?.color, stripe: w?.stripe } }; })}>{children}</CrossSection>
    </Figure>
  );
}

/** The run a bundle has in Prism's own 3D view, its length there, and the point being moved. */
function ShapedRows({ view, harness, bundle, clash, canEdit, onApply }: Pick<RailProps, "view" | "harness" | "canEdit" | "onApply"> & { bundle: ViewBundle; /** It was shaped in the linked design too. */ clash: boolean }) {
  const { draft } = useShaping();
  const now = useMemo(() => asShaped(harness, draft).bundles.find((b) => b.id === bundle.id)?.run ?? null, [harness, draft, bundle.id]);
  const set = (patch: object) => onApply([setItems(harness, "bundles", [bundle.id], patch)]);
  if (!now) return <Fact label="Path in 3D">Not placed</Fact>;
  const long = Math.round(lengthOf(now.points));
  const tight = draft && bundle.minBendMm !== null ? tightest(now.points, Math.max(2, bundle.minBendMm / 4)) : null;
  // What is wrong with it once it is saved is among the problems above.
  const said = view.findings.some((f) => f.code === "harness.bend-radius" && f.items.includes(`${harness.id}/${bundle.id}`));
  return (
    <>
      {now.source === "cad" ? null : (
        <Row label="In 3D">
          <span className="min-w-0 flex-1 pl-2.5 tabular-nums">{`${now.source === "estimated" ? "~" : ""}${long} mm`}</span>
          {canEdit && now.source === "shaped" && !draft && bundle.lengthMm !== long ? <Button size="xs" variant="outline" onClick={() => set({ lengthMm: long })}>Use</Button> : null}
        </Row>
      )}
      <Row label="Path in 3D">
        <span className="min-w-0 flex-1 pl-2.5">{{ cad: "From CAD", shaped: "Shaped here", estimated: "Estimated" }[now.source]}</span>
        {canEdit && bundle.points && !clash ? <Button size="xs" variant="outline" onClick={() => set({ points: null })}>Reset</Button> : null}
      </Row>
      {tight !== null && tight < bundle.minBendMm! && !said ? <Row label=""><span className="pl-2.5 text-warning-text">{`Bends to ${mm(Math.round(tight))} mm`}</span></Row> : null}
    </>
  );
}

/** Where the point selected in 3D is. */
function PointSection({ harness, bundle, node, canEdit, onApply }: Pick<RailProps, "harness" | "canEdit" | "onApply"> & { bundle?: ViewBundle; node?: ViewNode }) {
  const { chosen, draft, on } = useShaping();
  if (!on) return null;
  const places = branchPlaces(harness, draft);
  const index = bundle && chosen?.startsWith(`${bundle.id}:`) ? Number(chosen.split(":")[1]) : null;
  const points = bundle ? draft?.points.get(bundle.id) ?? fitted(harness, bundle, places) : [];
  const branch = node?.id ?? (chosen && harness.nodes.some((n) => n.id === chosen) ? chosen : null);
  const at = index === null ? (branch ? places.get(branch) : undefined) : points[index];
  if (!at) return null;
  const put = index === null && (harness.nodes as readonly HarnessNode[]).some((n) => n.id === branch && n.at);
  const move = (axis: number, to: number | null) => {
    if (to === null) return;
    const next = at.map((v, k) => (k === axis ? to : v)) as Point3;
    const drag = beginDrag(harness, bundle, index === null ? { kind: "branch-point", id: branch! } : { kind: "waypoint", id: chosen! }, at);
    if (drag) onApply(saveDraft(harness, drag.at(next)));
  };
  return (
    <Section title={index === null ? "Position" : "Point"}
      action={canEdit && !draft && put ? <Button size="xs" variant="ghost" onClick={() => onApply([setItems(harness, "nodes", [branch!], { at: null })])}>Reset</Button> : null}>
      <div data-fields>{["X", "Y", "Z"].map((name, k) => <NumberField key={name} label={name} unit="mm" min={-100_000} max={100_000} value={Math.round(at[k] * 100) / 100} disabled={!canEdit} onSave={(to) => move(k, to)} />)}</div>
    </Section>
  );
}

function BundlePanel({ view, harness, bundle, cad, canEdit, onSelect, onApply, onDelete, onKeepPath }: RailProps & { bundle: ViewBundle }) {
  const set = (patch: object) => onApply([setItems(harness, "bundles", [bundle.id], patch)]);
  const routed = cad?.bundles.find((b) => b.bundle === bundle.id);
  const clash = clashing(cad, bundle.id);
  const waits = Boolean(cad?.keep?.includes(bundle.id));
  // A branch moves in the design once every bundle on it may.
  const first = cad?.link && (waits || (bundle.points && routed?.state === "missing"))
    ? harness.bundles.filter((b) => b.id !== bundle.id && [b.a, b.b].some((id) => (id === bundle.a || id === bundle.b) && !endOf(harness, id)) && clashing(cad, b.id)) : [];
  const waiting = first.length ? `Choose a path for ${first.map((b) => designator(b.id)).join(", ")} first`
    : waits ? (cad!.shape?.state === "proposed" ? "Accept the new branches in Layout first" : `Waiting for ${toolName(cad!.link!.tool)} to draw this path`) : null;
  const wires = harness.wires.filter((w) => bundle.wires.includes(w.id));
  const at = (id: string) => <button type="button" className="font-mono hover:underline" onClick={() => onSelect([id])}>{designator(id)}</button>;
  return (
    <>
      <Head type="bundle" name={called(bundle)} of={{ word: "in", name: harness.name, onSelect: () => onSelect([]) }}
        note={<>{at(bundle.a)} – {at(bundle.b)}</>} onDelete={canEdit ? () => onDelete([bundle.id]) : undefined} />
      <CutThrough harness={harness} wires={bundle.wires} laid={bundle.run?.section} covers={(bundle.coverings ?? []).map((c) => c.kind)} onSelect={onSelect}>
        <Reading label="Wires">{wires.length}</Reading>
        {bundle.diameterMm === null ? null : <Reading label="Diameter">{mm(bundle.diameterMm)} mm</Reading>}
        {bundle.minBendMm === null ? null : <Reading label="Min. bend">{mm(bundle.minBendMm)} mm</Reading>}
      </CutThrough>
      <Issues findings={view.findings} match={{ exact: `${harness.id}/${bundle.id}` }} />
      {clash && cad ? (
        <Section>
          <p className="flex gap-2 text-xs leading-4"><TriangleAlert aria-hidden className="mt-px size-3.5 shrink-0 text-warning-text" />{`Path changed here and in ${toolName(cad.link!.tool)}`}</p>
          {canEdit ? (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {cad.link!.draws ? <Button size="xs" variant="outline" onClick={() => onKeepPath(bundle.id)}>Keep mine</Button> : null}
              <Button size="xs" variant="outline" onClick={() => set(shapedIn(cad, clash))}>{`Use ${toolName(cad.link!.tool)}'s`}</Button>
            </div>
          ) : null}
        </Section>
      ) : null}
      {waiting ? (
        <Section>
          <div className="flex items-center gap-2 text-xs leading-4">
            <span className="min-w-0 flex-1" role="status">{waiting}</span>
            {canEdit && waits ? <Button size="xs" variant="outline" onClick={() => onKeepPath(bundle.id, false)}>Cancel</Button> : null}
          </div>
        </Section>
      ) : null}
      <PointSection harness={harness} bundle={bundle} canEdit={canEdit} onApply={onApply} />
      <Section title="Bundle">
        {canEdit || bundle.label ? <TextField label="Label" value={bundle.label} disabled={!canEdit} onSave={(label) => set({ label })} /> : null}
        <NumberField label="Length" unit="mm" missing="No length" value={bundle.lengthMm} disabled={!canEdit} onSave={(lengthMm) => set({ lengthMm })} after={bundle.estimated ? <Estimate harness={harness} bundle={bundle} canEdit={canEdit} onApply={onApply} /> : undefined} />
        {bundle.measured ? <Fact label="Measured in">{bundle.measured.design}</Fact> : null}
        <ShapedRows view={view} harness={harness} bundle={bundle} clash={clash !== null} canEdit={canEdit} onApply={onApply} />
        {routed && routed.state !== "same" && !clash && !waits && !(bundle.points && routed.state === "missing") ? (
          <Row label="In CAD">
            <span className="min-w-0 flex-1 pl-2.5">{routed.lengthMm === null ? cadProblem(routed) : `${mm(routed.lengthMm)} mm`}</span>
            {canEdit && routed.lengthMm !== null ? <Button size="xs" variant="outline" onClick={() => set(shapedIn(cad!, routed))}>Use</Button> : null}
          </Row>
        ) : null}
      </Section>
      <Coverings kinds={COVERINGS} cut={bundle.lengthMm === undefined ? "Unknown" : mm(bundle.lengthMm)} values={bundle.coverings ?? []} disabled={!canEdit} onSave={(coverings) => set({ coverings })} />
      <OtherParts values={bundle.parts ?? []} disabled={!canEdit} onSave={(parts) => set({ parts })} />
      {wires.length ? <Section title="Wires" count={wires.length} action={<SelectAll wires={wires} onSelect={onSelect} />}><NetList label="Wires" lines={wireLines(wires)} onPick={onSelect} /></Section> : null}
    </>
  );
}

function CablePanel({ view, harness, cable, canEdit, onSelect, onApply, onDelete }: RailProps & { cable: ViewCable }) {
  const [added, add] = useAdded();
  const isCable = cable.kind === "cable";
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
      <Head type={cable.kind} name={called(cable)} of={{ word: "in", name: harness.name, onSelect: () => onSelect([]) }} onDelete={canEdit ? () => onDelete([cable.id]) : undefined} />
      <CutThrough harness={harness} wires={cable.wires} covers={cable.shielded ? ["braid"] : undefined} onSelect={onSelect}>
        <Reading label={isCable ? "Cores" : "Wires"}>{cores.filter((w) => w.core !== "S").length}</Reading>
        {cable.cutMm === null ? null : <Reading label="Length">{mm(cable.cutMm)} mm</Reading>}
      </CutThrough>
      <Issues findings={view.findings} match={{ exact: `${harness.id}/${cable.id}` }} />
      {isCable ? (
        <Section title="Cable" action={canEdit ? <AddMenu label="Add to the cable" choices={[...(cable.odMm === undefined && !added("odMm") ? [{ key: "odMm", name: "Diameter" }] : []), ...(cable.label === undefined && !added("label") ? [{ key: "label", name: "Label" }] : [])]} onAdd={add} /> : null}>
          <ChoiceField label="Made" value={cable.bought ? "bought" : "cut"} choices={{ cut: "Cut from a reel", bought: "Bought finished" }} disabled={!canEdit} onSave={(made) => set({ bought: made === "bought" || null, part: null })} />
          {cable.bought ? (
            <>
              <BoughtPart harness={harness} item={{ cable }} pinout={cable.pinout} canEdit={canEdit} onApply={onApply} />
              {first ? ([["From", first.a], ["To", first.b]] as const).map(([label, { at }]) => { const end = endOf(harness, at); return <Fact key={label} label={label}><span className="font-mono">{designator(at)}</span>{end ? ` ${endTitle(end)}` : null}</Fact>; }) : null}
            </>
          ) : <PartField label="Part" missing="No part" value={cable.part} disabled={!canEdit} onSave={(part) => set({ part })} />}
          {cable.bought && !cable.shielded ? null : <Row label="Shield">
            <Switch aria-label="Shield" checked={!!cable.shielded} disabled={!canEdit || (!cable.shielded && !lands)}
              onCheckedChange={(on) => {
                if (on && !shield) addShield();
                else onApply([...(shield ? [{ op: "remove-harness-items", harness: harness.id, list: "wires", ids: [shield.id] }] : []), setItems(harness, "cables", [cable.id], { shielded: null })]);
              }} />
          </Row>}
          {shield ? (["a", "b"] as const).filter((side) => endOf(harness, shield[side].at)).map((side) => <ShieldEnd key={side} harness={harness} wire={shield} side={side} canEdit={canEdit} onApply={onApply} />) : null}
          {cable.odMm !== undefined || added("odMm") ? <NumberField label="Diameter" unit="mm" value={cable.odMm} disabled={!canEdit} onSave={(odMm) => set({ odMm })} /> : null}
          {cable.label !== undefined || added("label") ? <TextField label="Label" value={cable.label} disabled={!canEdit} onSave={(label) => set({ label })} /> : null}
        </Section>
      ) : null}
      <Section title={isCable ? "Cores" : "Wires"} action={<SelectAll wires={cores} onSelect={onSelect} />}>
        {cores.map((w) => (
          <Item key={w.id} wrap code={<span className="flex min-w-14 items-center gap-2"><WireSwatch wire={w} />{isCable ? w.core : w.designator}</span>} onClick={() => onSelect([w.id])}>
            <span className="text-foreground"><NetName>{w.signal ?? (w.core === "S" ? "Shield" : "")}</NetName></span><span className="block font-mono">{`${pointName(w.a)} → ${pointName(w.b)}`}</span>
          </Item>
        ))}
      </Section>
    </>
  );
}
