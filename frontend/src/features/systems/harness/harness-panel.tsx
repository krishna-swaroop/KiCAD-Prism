/** A harness in the side panel: its links, its connectors with their housings, its bundles with their lengths, its wire defaults. */
import { useMemo } from "react";
import { Copy, Maximize2, X } from "lucide-react";

import { Button } from "@/components/ui/button";

import { connectionName, type HarnessCad, type Op, type Stretch, type SystemDocument, type SystemView, type ViewBundle, type ViewEnd, type ViewHarness, type ViewWire } from "../api";
import { Figure, Progress } from "../rail-figures";
import { AddMenu, Between, Head, Issues, Item, Section, State, Title } from "../rail-parts";
import { notCopied } from "./copy";
import { designator, endTitle, finishAt, finishText, gripped, holds, lacksLength, setItems, unsure } from "./model";
import { NumberField, PartField, SizeField, TextField, useAdded } from "./fields";
import { wireOps, type LinkPins } from "./route";
import { endsOf, freeStretches, linkOf, sameStretch, stretchKey, stretchName } from "./stretches";
import type { Run, WiringModel } from "./system-wiring-geometry";
import { sayRefused } from "./wire-lines";

export interface Wired { document: SystemDocument; view: SystemView; model: WiringModel; pins: LinkPins; canEdit: boolean; onApply: (ops: Op[]) => void }

const openIn = (runs: Run[]) => (runs[0]?.strands ?? []).filter((_, i) => runs.some((r) => !r.strands[i].done)).length;

/** The first thing a link still needs. */
export function linkState(runs: Run[]): string | undefined | null {
  if (!runs.length || runs.some((r) => r.unread)) return null;
  if (!runs[0].strands.length) return "Not mapped";
  const open = openIn(runs);
  return open ? `${open} not wired` : undefined;
}

/** A housing mates it, or is to be chosen. */
const unhoused = (e: ViewEnd) => !e.comesWith && !e.part && (!e.finish || e.finish === "prewired");
const housed = (e: ViewEnd) => e.kind === "connector" || e.kind === "patch";

/** The first thing a harness still needs. */
export function harnessState(harness: ViewHarness | undefined, runs: Run[]): string | undefined | null {
  if (!harness || runs.some((r) => r.unread)) return null;
  if (!runs.length) return "No links";
  if (runs.some((r) => !r.strands.length)) return "Not mapped";
  const open = runs.reduce((n, r) => n + r.strands.length - r.done, 0);
  if (open) return `${open} not wired`;
  const bare = harness.ends.find((e) => housed(e) && unhoused(e));
  if (bare) return bare.finish ? "No part" : "No housing";
  if (harness.cables.some((c) => c.bought && !c.part)) return "No part";
  return harness.bundles.some((b) => b.lengthMm === undefined) ? "No length" : harness.bundles.some(unsure) ? "Estimated length" : undefined;
}

/** Makes what is missing of some links, all of them or the part a harness carries. */
export function WireMissing({ document, model, pins, links, harness, onApply }: Omit<Wired, "view" | "canEdit"> & { links: string[]; harness?: string }) {
  const linkKey = links.join("\u0000");
  const { ops, refused } = useMemo(() => wireOps(document, pins, links, { harness }), [document, pins, linkKey, harness]); // eslint-disable-line react-hooks/exhaustive-deps
  const count = useMemo(() => {
    const wanted = new Set(links);
    const openByLink = new Map<string, Run[]>();
    for (const r of model.runs) {
      if (wanted.has(r.link) && r.harness && (!harness || r.harness === harness)) {
        let list = openByLink.get(r.link);
        if (!list) openByLink.set(r.link, (list = []));
        list.push(r);
      }
    }
    let total = 0;
    for (const link of links) total += openIn(openByLink.get(link) ?? []);
    return total;
  }, [model.runs, linkKey, harness]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!count || (!ops.length && !refused.length)) return null;
  return (
    <Button size="xs" onClick={() => {
      if (ops.length) onApply(ops);
      sayRefused(refused, count);
    }}>{`Wire ${count}`}</Button>
  );
}

/** The end that keeps `links` in the harness: something is on it, and no other link brings it. */
export function holding(document: SystemDocument, harness: ViewHarness, links: Stretch[]): ViewEnd | null {
  const [out, kept] = [true, false].map((gone) => new Set(harness.links.filter((s) => links.some((x) => sameStretch(x, s)) === gone).flatMap((s) => endsOf(document, harness, s))));
  return harness.ends.find((e) => out.has(e) && !kept.has(e)
    && (harness.wires.some((w) => w.a.at === e.id || w.b.at === e.id) || harness.bundles.some((b) => b.a === e.id || b.b === e.id))) ?? null;
}

/** Says a length is a guess, until someone lets it stand. */
export const Estimate = ({ harness, bundle, canEdit, onApply }: { harness: ViewHarness; bundle: ViewBundle; canEdit: boolean; onApply: (ops: Op[]) => void }) => (
  canEdit ? <Button size="xs" variant="outline" className="text-warning-text" title="Keep this length" onClick={() => onApply([setItems(harness, "bundles", [bundle.id], { estimated: null })])}>Estimated</Button>
    : <span className="shrink-0 text-xs text-warning-text">Estimated</span>);

/** Lengths one under the other; Enter goes to the next. */
export function BundleLengths({ harness, bundles, from, canEdit, onSelect, onApply }: {
  harness: ViewHarness; bundles: ViewBundle[]; /** Only the other end is named. */ from?: string; canEdit: boolean; onSelect: (id: string) => void; onApply: (ops: Op[]) => void;
}) {
  return (
    <div data-fields>
      {[...bundles].sort((p, q) => p.designator.localeCompare(q.designator, undefined, { numeric: true })).map((b) => (
        <NumberField key={b.id} label={`${b.designator} length`} unit="mm" missing="No length" value={b.lengthMm} disabled={!canEdit}
          name={<button type="button" className="flex gap-2 hover:underline" onClick={() => onSelect(b.id)}><span className="min-w-6 font-mono font-medium text-foreground">{b.designator}</span>{from ? designator(b.a === from ? b.b : b.a) : `${designator(b.a)} – ${designator(b.b)}`}</button>}
          onSave={(lengthMm) => onApply([setItems(harness, "bundles", [b.id], { lengthMm })])}
          after={b.estimated ? <Estimate harness={harness} bundle={b} canEdit={canEdit} onApply={onApply} /> : undefined} />
      ))}
    </div>
  );
}

/** Said by the progress. */
const SAID = ["harness.no-housing", "harness.no-contact", "harness.no-terminal", "harness.link-unwired"];
const EXTRA = { odMm: "Diameter", endAllowanceMm: "Extra per end", bendRatio: "Bend radius" };

export function HarnessPanel(props: Wired & {
  id: string; /** Its lengths are what is being worked on. */ lengths?: boolean; cad?: HarnessCad | null;
  onOpen?: () => void; /** Goes to what a link still needs. */ onMissing?: (key: string) => void; onCopy: (id: string) => void; onDelete: () => void; onLink: (id: string) => void; onEnd: (end: ViewEnd) => void; onBundle?: (id: string) => void;
}) {
  const { document, view, model, id, lengths, canEdit, onApply, onOpen, onMissing, onCopy, onDelete, onLink, onEnd, onBundle } = props;
  const [added, add] = useAdded();
  const own = document.harnesses!.find((h) => h.id === id)!;
  const harness = view.harnesses.find((h) => h.id === id);
  const harnessNets = useMemo(() => new Set(harness?.wires.map((w) => w.net)), [harness?.wires]);
  const uncopied = notCopied(own);
  const defaults = own.defaults ?? {};
  const set = (patch: object) => onApply([{ op: "set-harness", id, defaults: patch }]);
  const relink = (links: Stretch[]) => onApply([{ op: "set-harness", id, links }]);
  const nameOf = (s: Stretch) => stretchName(document, linkOf(document, s.link), s);
  const ends = harness?.ends ?? [];
  const others = ends.filter((e) => !housed(e));
  const seats = ends.filter(housed).sort((p, q) => p.designator.localeCompare(q.designator, undefined, { numeric: true }));
  const taking = (e: ViewEnd) => (e.comesWith ? [] : e.pins.filter((p) => p.wires.length && gripped(finishAt(e, p.number))));
  const filled = seats.flatMap(taking);
  const toHouse = seats.filter((e) => !e.comesWith && (!e.finish || e.finish === "prewired"));
  const bundles = harness?.bundles ?? [];
  const unmeasured = bundles.find(unsure);
  // A wire is as sure as its bundles and what its ends take.
  const guessed = new Set(bundles.filter(unsure).map((b) => b.id));
  const cuts = harness?.wires ?? [];
  const doubtful = (w: ViewWire) => w.cutMm === null || lacksLength(w) || (w.lengthMm === undefined && w.lengthBasis !== "bought" && w.route.some((b) => guessed.has(b)));
  const toMeasure = unmeasured?.id ?? cuts.find(doubtful)?.id;
  const strands = model.runs.filter((r) => r.harness === id);
  const openLink = strands.find((r) => r.done < r.strands.length);
  const go = (end: ViewEnd | undefined) => end && (() => onEnd(end));
  const extras = (Object.keys(EXTRA) as (keyof typeof EXTRA)[]).filter((key) => defaults[key] !== undefined || added(key));
  return (
    <>
      <Head type="harness" name={<Title label="Harness name" name={own.name} canEdit={canEdit} onRename={(name) => onApply([{ op: "set-harness", id, name }])} />} note={designator(id)}
        action={(
          <>
            {onOpen ? <Button size="sm" variant="outline" onClick={onOpen}><Maximize2 /> Open</Button> : null}
            {canEdit ? <Button size="icon-sm" variant="ghost" className="text-muted-foreground" title={uncopied ?? "Copy harness"} aria-label="Copy harness" disabled={uncopied !== null} onClick={() => onCopy(id)}><Copy /></Button> : null}
          </>
        )} onDelete={canEdit ? onDelete : undefined} deleteLabel="Delete harness" />
      <Figure>
        <Progress rows={[
          { label: "Pins wired", done: strands.reduce((n, r) => n + r.done, 0), of: strands.reduce((n, r) => n + r.strands.length, 0), onNext: openLink && onMissing ? () => onMissing(openLink.key) : undefined },
          { label: "Housings", done: toHouse.filter((e) => e.part).length, of: toHouse.length, onNext: go(seats.find(unhoused)) },
          { label: "Contacts", done: filled.filter((p) => p.contact).length, of: filled.length, onNext: go(seats.find((e) => taking(e).some((p) => !p.contact))) },
          { label: "Lengths", ...(cuts.length ? { done: cuts.filter((w) => !doubtful(w)).length, of: cuts.length } : { done: bundles.length - guessed.size, of: bundles.length }), onNext: toMeasure && onBundle ? () => onBundle(toMeasure) : undefined },
        ]} />
      </Figure>
      <Issues findings={view.findings} skip={SAID} match={{ exact: id }} nets={harnessNets} />
      {canEdit || own.partNumber ? (
        <Section>
          <div data-fields>
            <TextField label="Part number" value={own.partNumber} disabled={!canEdit} onSave={(partNumber) => onApply([{ op: "set-harness", id, partNumber }])} />
            {own.partNumber ? <TextField label="Part revision" value={own.partRevision} disabled={!canEdit} parse={(text) => (text.length <= 40 ? text : null)} refusal="Up to 40 characters" onSave={(partRevision) => onApply([{ op: "set-harness", id, partRevision }])} /> : null}
          </div>
        </Section>
      ) : null}
      {lengths && harness?.bundles.length ? <Section title="Bundles" count={bundles.length}><BundleLengths harness={harness} bundles={harness.bundles} canEdit={canEdit} onSelect={(b) => onBundle?.(b)} onApply={onApply} /></Section> : null}
      <Section title="Links" count={own.links.length} action={canEdit ? (
        <span className="flex items-center gap-1">
          <WireMissing {...props} links={[...new Set(own.links.map((s) => s.link))]} harness={id} />
          <AddMenu label="Add a link" choices={freeStretches(document).map((s) => ({ key: stretchKey(s), name: `${connectionName(s.link)}  ${nameOf(s)}` }))}
            onAdd={(key) => relink([...own.links, freeStretches(document).find((s) => stretchKey(s) === key)!])} />
        </span>
      ) : null}>
        {own.links.map((s) => {
          const key = stretchKey(s);
          const state = <State>{linkState(model.runs.filter((r) => r.key === key))}</State>;
          const open = onMissing && model.runs.some((r) => r.key === key && r.done < r.strands.length);
          return (
            <div key={key} className="group flex items-center gap-1">
              <div className="min-w-0 flex-1">
                <Item wrap code={connectionName(s.link)} onClick={() => onLink(s.link)}><Between>{nameOf(s)}</Between></Item>
              </div>
              {canEdit && harness && own.links.length > 1 && !holding(document, harness, [s]) ? (
                <Button size="icon-xs" variant="ghost" className="-mr-1.5 opacity-0 focus-visible:opacity-100 group-hover:opacity-100" title="Take out" aria-label={`Take out ${connectionName(s.link)}`} onClick={() => relink(own.links.filter((x) => x !== s))}><X /></Button>
              ) : null}
              {open ? <button type="button" className="shrink-0 rounded text-xs hover:underline" onClick={() => onMissing(key)}>{state}</button> : <span className="shrink-0 text-xs">{state}</span>}
            </div>
          );
        })}
      </Section>
      {ends.length ? (
        <Section title="Connectors" count={seats.length}>
          <div data-fields className="space-y-2">
            {seats.map((e) => (
              <div key={e.id}>
                <Item wrap code={e.designator} detail={e.comesWith || e.finish === "prewired" ? holds(e).text : finishText(e)} onClick={() => onEnd(e)}><span className="text-foreground">{e.patch ? document.patches?.find((p) => p.id === e.patch)?.name : endTitle(e)}</span></Item>
                {e.finish || e.comesWith ? null : <PartField bare label={`Housing of ${e.designator}`} missing="No housing" value={e.part} offered={e.proposedParts} disabled={!canEdit} onSave={(part) => onApply([setItems(harness!, "ends", [e.id], { part })])} />}
              </div>
            ))}
          </div>
        </Section>
      ) : null}
      {others.length ? <Section title="Terminals and leads" count={others.length}>{others.map((e) => <Item key={e.id} code={e.designator} detail={e.part} onClick={() => onEnd(e)}>{endTitle(e)}</Item>)}</Section> : null}
      <Section title="Wire defaults" action={canEdit ? <AddMenu label="Add a default" choices={Object.entries(EXTRA).filter(([key]) => !extras.includes(key as keyof typeof EXTRA)).map(([key, name]) => ({ key, name }))} onAdd={add} /> : null}>
        <SizeField awg={defaults.awg} mm2={defaults.mm2} missing={harness?.wires.some((w) => w.gauge === null && w.sizeMm2 === null) ? "No size" : undefined} disabled={!canEdit} onSave={set} />
        <PartField label="Part" value={defaults.part} disabled={!canEdit} onSave={(part) => set({ part })} />
        {extras.map((key) => <NumberField key={key} label={EXTRA[key]} unit={key === "bendRatio" ? "× Ø" : "mm"} value={defaults[key]} disabled={!canEdit} onSave={(value) => set({ [key]: value })} />)}
      </Section>
    </>
  );
}
