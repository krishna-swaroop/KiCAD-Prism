import { ChevronDown, Maximize2, Plus, X } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import { connectionName, type Op, type SystemDocument, type TraceStart } from "../api";
import { AddMenu, Between, Fact, Head, Item, Section, State } from "../rail-parts";
import { endName } from "../sheet/rules";
import { EndParts, SaverRow, boardPart, fitSaver } from "./end-parts";
import { HarnessPanel, WireMissing, harnessState, linkState, type Wired } from "./harness-panel";
import { NetList, lookOf, type WireLine } from "./net-list";
import { PatchPanel } from "./patch-panel";
import { dropOnto, legsOf, reroute, takeOut, waysOnto, type LinkPins, type Routed, type Target } from "./route";
import { linkOf } from "./stretches";
import { missingIn } from "./missing";
import { linkTitle } from "./system-wiring";
import { EndWires, WireThese, netTitle, pinCount } from "./wire-lines";

interface RailProps extends Wired {
  selected: string[];
  onSelect: (ids: string[]) => void;
  onDelete: () => void;
  onTrace: (start: TraceStart) => void;
  onOpen: (harness: string, wires?: string[]) => void;
  /** Shows the link on the Sheet, where its pins are mapped. */
  onSheet: (link: string) => void;
}

/** What is selected in the wiring of all harnesses; what still needs something when nothing is. */
export function SystemWiringRail(props: RailProps) {
  const { document, selected, pins, onSelect, onDelete } = props;
  const [id] = selected;
  if (selected.length > 1) return <LinksPanel {...props} />;
  if (id && pins.has(id) && linkOf(document, id)) return <LinkPanel key={id} {...props} id={id} />;
  const patch = document.patches?.find((p) => p.id === id);
  if (patch) return <PatchPanel key={id} {...props} patch={patch} onHarness={(h) => onSelect([h])} onLink={(l) => onSelect([l])} />;
  if (document.harnesses?.some((h) => h.id === id)) {
    return <HarnessPanel key={id} {...props} id={id} onOpen={() => props.onOpen(id)} onDelete={onDelete} onLink={(l) => onSelect([l])} onEnd={(e) => { if (e.patch || e.occ) onSelect([e.patch ?? `${e.occ}/${e.conn}`]); else props.onOpen(id); }} />;
  }
  if (id?.includes("/")) return <ConnectorPanel key={id} {...props} id={id} />;
  return <FreePanel {...props} />;
}

function LinkItem({ document, model, link, onSelect }: Pick<RailProps, "document" | "model" | "onSelect"> & { link: string }) {
  return <Item wrap code={connectionName(link)} onClick={() => onSelect([link])} detail={<State>{linkState(model.runs.filter((r) => r.link === link))}</State>}><Between>{linkTitle(document, link)}</Between></Item>;
}

function FreePanel(props: RailProps) {
  const { document, view, model, onSelect } = props;
  const free = [...new Set(model.runs.filter((r) => !r.harness && !r.testOnly).map((r) => r.link))];
  return (
    <>
      {free.length ? (
        <Section title="Without a harness" action={free.length > 1 ? <Button size="xs" variant="ghost" onClick={() => onSelect(free)}>Select all</Button> : null}>
          {free.map((link) => (
            <Item key={link} wrap code={connectionName(link)} onClick={() => onSelect([link])} detail={linkState(model.runs.filter((r) => r.link === link)) === "Not mapped" ? <State>Not mapped</State> : null}><Between>{linkTitle(document, link)}</Between></Item>
          ))}
        </Section>
      ) : null}
      {document.harnesses?.length ? (
        <Section title="Harnesses">
          {document.harnesses.map((h) => (
            <Item key={h.id} code={h.id.toUpperCase()} onClick={() => onSelect([h.id])} detail={<State>{harnessState(view.harnesses.find((x) => x.id === h.id), model.runs.filter((r) => r.harness === h.id))}</State>}><span className="font-medium">{h.name}</span></Item>
          ))}
        </Section>
      ) : null}
    </>
  );
}

/** The harness that carries a part of a link. */
function Carrier({ document, value, label, canEdit, onSave }: { document: SystemDocument; value: string | undefined; label: string; canEdit: boolean; onSave: (to: string) => void }) {
  return (
    <Select value={value ?? ""} disabled={!canEdit} onValueChange={onSave}>
      <SelectTrigger size="sm" aria-label={label} className="h-7 w-full border-transparent bg-input/30 px-2.5 text-xs shadow-none hover:border-input data-[size=sm]:h-7 dark:bg-input/30"><SelectValue placeholder="Mixed" /></SelectTrigger>
      <SelectContent>
        <SelectItem value="none">No harness</SelectItem>
        {document.harnesses?.map((h) => <SelectItem key={h.id} value={h.id}>{h.name}</SelectItem>)}
        <SelectItem value="new">New harness</SelectItem>
      </SelectContent>
    </Select>
  );
}

function ThroughMenu({ choices, disabled, onPick }: { choices: { id: string; name: string }[]; disabled?: boolean; onPick: (id: string) => void }) {
  if (!choices.length) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild><Button size="xs" variant="outline" disabled={disabled}><Plus /> Through <ChevronDown /></Button></DropdownMenuTrigger>
      <DropdownMenuContent align="start">{choices.map((p) => <DropdownMenuItem key={p.id} onSelect={() => onPick(p.id)}>{p.name}</DropdownMenuItem>)}</DropdownMenuContent>
    </DropdownMenu>
  );
}

function LinksPanel(props: RailProps) {
  const { document, model, pins, selected, canEdit, onDelete, onApply, onSelect } = props;
  const runs = model.runs.filter((r) => selected.includes(r.link));
  const carriers = new Set(runs.map((r) => r.harness ?? "none"));
  const send = (target: Target) => {
    const made = dropOnto(document, pins, selected.map((link) => ({ link, index: 0 })), target, 0, () => true);
    if (made && "error" in made) toast.warning(made.error); else if (made) onApply(made.ops);
  };
  return (
    <>
      <Head name={`${selected.length} links`} onTakeOut={canEdit && runs.some((r) => r.harness) ? onDelete : undefined} />
      {canEdit ? (
        <Section>
          <div className="space-y-1.5">
            <Carrier document={document} label="Harness" canEdit value={carriers.size === 1 ? [...carriers][0] : undefined} onSave={(to) => { if (to === "none") onDelete(); else send(to === "new" ? "new" : { harness: to }); }} />
            <ThroughMenu choices={document.patches ?? []} onPick={(patch) => send({ patch })} />
          </div>
        </Section>
      ) : null}
      <Section title="Links" action={canEdit ? <WireMissing document={document} model={model} pins={pins} links={selected} onApply={onApply} /> : null}>
        {selected.map((link) => (
          <div key={link} className="group flex items-center gap-1">
            <div className="min-w-0 flex-1"><LinkItem {...props} link={link} /></div>
            <Button size="icon-xs" variant="ghost" className="-mr-1.5 opacity-0 focus-visible:opacity-100 group-hover:opacity-100" title="Leave out" aria-label={`Leave out ${connectionName(link)}`} onClick={() => onSelect(selected.filter((x) => x !== link))}><X /></Button>
          </div>
        ))}
      </Section>
    </>
  );
}

function LinkPanel(props: RailProps & { id: string }) {
  const { document, model, pins, id, canEdit, onApply, onDelete, onTrace, onOpen, onSheet, onSelect } = props;
  const link = linkOf(document, id)!;
  const own = pins.get(id)!;
  const runs = model.runs.filter((r) => r.link === id);
  const legs = legsOf(document, link);
  const through = link.through ?? [];
  const carriers = legs.map((l) => l.harness);
  const patchOf = (patch: string) => document.patches?.find((p) => p.id === patch)?.name ?? patch;
  const go = (made: Routed) => { if ("error" in made) toast.warning(made.error); else onApply(made.ops); };
  const others = (document.patches ?? []).filter((p) => !through.some((t) => t.patch === p.id));
  const stops = [
    { key: `${link.a.occ}/${link.a.conn}`, name: endName(document, { occ: link.a.occ, conn: link.a.conn }) },
    ...through.map((t) => ({ key: t.patch, name: patchOf(t.patch) })),
    { key: `${link.b.occ}/${link.b.conn}`, name: endName(document, { occ: link.b.occ, conn: link.b.conn }) },
  ];
  const lines = own.map((p, i): WireLine => {
    const made = runs.every((r) => r.strands[i].done);
    const wire = runs.map((r) => r.strands[i].wire).find(Boolean);
    return {
      id: p.a, net: netTitle(p.ends, p.net), look: `${made} ${runs.map((r) => r.strands[i].done)} ${lookOf(wire)}`, wire: made ? wire ?? {} : undefined,
      stops: [{ pin: p.a }, ...runs.slice(0, -1).map((r, k) => ({ place: patchOf(through[k].patch), pin: r.strands[i].b })), { pin: p.b }],
    };
  });
  return (
    <>
      <Head name={connectionName(id)} kind={link.testOnly ? <Badge variant="outline">Test only</Badge> : "Link"} onTakeOut={canEdit && carriers.some(Boolean) ? onDelete : undefined} />
      <Section>
        <ol className="text-xs">
          {stops.map((stop, i) => (
            <li key={stop.key} className="relative pl-5">
              {i < stops.length - 1 ? <span aria-hidden className="absolute bottom-0 left-[3.5px] top-3 w-px translate-y-1 bg-jacket-edge" /> : null}
              <span aria-hidden className="absolute left-0 top-2.5 size-2 rounded-[2px] border border-foreground/70 bg-connector" />
              <div className="flex min-h-7 items-center gap-1">
                <button type="button" className="min-w-0 flex-1 text-left font-medium hover:underline" onClick={() => onSelect([stop.key])}>{stop.name}</button>
                {canEdit && i && i < stops.length - 1 ? (
                  <Button size="icon-xs" variant="ghost" className="-mr-1.5 text-muted-foreground" title="Take out" aria-label={`Take out ${stop.name}`} onClick={() => go(reroute(document, own, id, through.filter((_, k) => k !== i - 1), carriers.filter((_, k) => k !== i)))}><X /></Button>
                ) : null}
              </div>
              {i < legs.length ? (
                <div className="flex items-center gap-1 pb-1">
                  <Carrier document={document} label={`Harness from ${stop.name}`} canEdit={canEdit} value={legs[i].harness ?? "none"} onSave={(to) => go(reroute(document, own, id, through, carriers.map((c, k) => (k === i ? (to === "none" ? null : to) : c))))} />
                  {legs[i].harness ? <Button size="icon-xs" variant="ghost" className="-mr-1.5 text-muted-foreground" title="Open wiring" aria-label="Open wiring" onClick={() => onOpen(legs[i].harness!)}><Maximize2 /></Button> : null}
                </div>
              ) : null}
            </li>
          ))}
        </ol>
        {canEdit ? <div className="pt-1"><ThroughMenu choices={others} disabled={!own.length} onPick={(patch) => go(waysOnto(document, own, id, legs.length - 1, { patch })[0])} /></div> : null}
      </Section>
      {own.length ? (
        <Section title="Nets" action={canEdit && carriers.every(Boolean) ? <WireMissing document={document} model={model} pins={pins} links={[id]} onApply={onApply} /> : null}>
          <NetList lines={lines} onPick={(ids) => onTrace({ at: link.a.occ, conn: link.a.conn, pin: ids[0] })}
            action={(some) => (canEdit && !some[0].wire && carriers.every(Boolean) ? <WireThese document={document} pins={pins} wanted={some.map((l) => ({ link: id, pin: l.id }))} onApply={onApply} /> : null)} />
        </Section>
      ) : runs.some((r) => r.unread) ? null : <Section><Button size="sm" onClick={() => onSheet(id)}>Map pins on Sheet</Button></Section>}
    </>
  );
}

function ConnectorPanel(props: RailProps & { id: string }) {
  const { document, view, model, pins, id, canEdit, onApply, onOpen } = props;
  const [occ, conn] = [id.slice(0, id.indexOf("/")), id.slice(id.indexOf("/") + 1)];
  const links = [...new Set(model.runs.filter((r) => [r.a, r.b].includes(`c:${id}`)).map((r) => r.link))];
  const ends = view.harnesses.flatMap((h) => h.ends.filter((e) => e.occ === occ && e.conn === conn).map((end) => ({ h, end })));
  const all = view.occurrences.find((o) => o.id === occ)?.connectors.find((c) => c.name === conn)?.pins ?? [];
  const used = new Set(ends.flatMap(({ end }) => end.pins.filter((p) => p.wires.length).map((p) => p.number)));
  return (
    <>
      <Head name={endName(document, { occ, conn })} kind="Connector" detail={all.length ? pinCount(all.length, all.filter((p) => !used.has(p.number)).length) : undefined} />
      <Section title="Links">{links.map((link) => <LinkItem key={link} {...props} link={link} />)}</Section>
      {ends.map(({ h, end }, i) => <EndParts key={h.id} document={document} view={view} harness={h} end={end} title={`${h.name} · ${end.designator}`} saver={i === 0} canEdit={canEdit} onApply={onApply} />)}
      {ends.map(({ h, end }) => (
        <EndWires key={h.id} document={document} pins={pins} harness={h.id} end={end.id} wires={h.wires} missing={missingIn(document, h, model.runs, pins)} canEdit={canEdit}
          title={ends.length > 1 ? `Wires · ${h.name}` : "Wires"} onPick={(wires) => onOpen(h.id, wires)} onApply={onApply} />
      ))}
      {ends.length ? null : (
        <Section title="Parts" action={canEdit && !document.savers?.[id] ? <AddMenu label="Add a part" choices={[{ key: "saver", name: "Connector saver" }]} onAdd={() => onApply([fitSaver(id)])} /> : null}>
          <Fact label="Mates with"><span className="font-mono">{boardPart(view, occ, conn) ?? "—"}</span></Fact>
          <SaverRow document={document} at={id} canEdit={canEdit} onApply={onApply} />
        </Section>
      )}
    </>
  );
}

/** Takes links out of their harnesses, one after the other. */
export function takeOutAll(document: SystemDocument, pins: LinkPins, links: string[]): Op[] | { error: string } {
  const ops: Op[] = [];
  let after = document;
  for (const link of links) {
    const made = takeOut(after, pins.get(link) ?? [], link);
    if ("error" in made) return made;
    ops.push(...made.ops);
    after = made.after;
  }
  return ops;
}

