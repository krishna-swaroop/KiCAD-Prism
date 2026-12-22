import { useState } from "react";
import { ChevronDown, CircleDashed, Maximize2, Plus, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";

import { connectionName, type DocumentPatch, type Op, type SystemDocument, type SystemView, type TraceStart } from "../api";
import { Fact, Head, Item, Row, Section, Title } from "../rail-parts";
import { endName } from "../sheet/rules";
import { ChoiceField } from "./fields";
import { PatchFields, SaverSection } from "./harness-rail";
import { PickList } from "./pick-list";
import { legsOf, reroute, takeOut, waysOnto, wireOps, type LinkPins, type Routed } from "./route";
import { linkOf } from "./stretches";
import { linkTitle } from "./system-wiring";
import type { Run, WiringModel } from "./system-wiring-geometry";
import { WireSwatch } from "./wire-table";

interface RailProps {
  document: SystemDocument;
  view: SystemView;
  model: WiringModel;
  pins: LinkPins;
  selected: string[];
  canEdit: boolean;
  onSelect: (ids: string[]) => void;
  onApply: (ops: Op[]) => void;
  onDelete: () => void;
  onTrace: (start: TraceStart) => void;
  onOpen: (harness: string) => void;
  /** Shows the link on the Sheet, where its pins are mapped. */
  onSheet: (link: string) => void;
}

/** What is selected in the wiring of all harnesses; what has no harness when nothing is. */
export function SystemWiringRail(props: RailProps) {
  const { document, selected, pins } = props;
  const [id] = selected;
  if (selected.length > 1) return <LinksPanel {...props} />;
  if (id && pins.has(id) && linkOf(document, id)) return <LinkPanel key={id} {...props} id={id} />;
  const patch = document.patches?.find((p) => p.id === id);
  if (patch) return <PatchPanel key={id} {...props} patch={patch} />;
  if (document.harnesses?.some((h) => h.id === id)) return <HarnessPanel key={id} {...props} id={id} />;
  if (id?.includes("/")) return <ConnectorPanel key={id} {...props} id={id} />;
  return <FreePanel {...props} />;
}

function WireMissing({ document, model, pins, links, harness, onApply }: Pick<RailProps, "document" | "model" | "pins" | "onApply"> & { links: string[]; harness?: string }) {
  const { ops, refused } = wireOps(document, pins, links, { harness });
  const open = links.map((link) => {
    const runs = model.runs.filter((r) => r.link === link && (!harness || r.harness === harness));
    return (runs[0]?.strands ?? []).filter((_, i) => runs.some((r) => r.harness && !r.strands[i].done)).length;
  });
  const count = open.reduce((a, b) => a + b, 0);
  if (!count || (!ops.length && !refused.length)) return null;
  return (
    <Button size="sm" onClick={() => {
      if (ops.length) onApply(ops);
      if (refused.length) toast.warning(refused.slice(0, 3).join(", "));
    }}>{`Wire ${count}`}</Button>
  );
}

function LinkItem({ document, model, link, onSelect }: Pick<RailProps, "document" | "model" | "onSelect"> & { link: string }) {
  const runs = model.runs.filter((r) => r.link === link);
  const all = runs[0]?.strands.length ?? 0;
  return <Item code={connectionName(link)} onClick={() => onSelect([link])} detail={all ? `${wholeOf(runs)}/${all}` : "Not mapped"}>{linkTitle(document, link)}</Item>;
}
/** Wires made from end to end. */
const wholeOf = (runs: Run[]) => runs[0]?.strands.filter((_, i) => runs.every((r) => r.strands[i].done)).length ?? 0;

function FreePanel(props: RailProps) {
  const free = [...new Set(props.model.runs.filter((r) => !r.harness && !r.testOnly).map((r) => r.link))];
  if (!free.length) return null;
  return <Section title="Without a harness">{free.map((link) => <LinkItem key={link} {...props} link={link} />)}</Section>;
}

function LinksPanel(props: RailProps) {
  const { document, model, pins, selected, canEdit, onDelete, onApply } = props;
  return (
    <>
      <Head name={`${selected.length} links`} onDelete={canEdit ? onDelete : undefined} deleteLabel="Take out of harness" />
      <Section>
        {selected.map((link) => <LinkItem key={link} {...props} link={link} />)}
        {canEdit ? <div className="pt-1"><WireMissing document={document} model={model} pins={pins} links={selected} onApply={onApply} /></div> : null}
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
  const choices = { none: "None", ...Object.fromEntries((document.harnesses ?? []).map((h) => [h.id, h.name])), new: "New harness" };
  const others = (document.patches ?? []).filter((p) => !through.some((t) => t.patch === p.id));
  return (
    <>
      <Head name={linkTitle(document, id)} kind={connectionName(id)} onDelete={canEdit && carriers.some(Boolean) ? onDelete : undefined} deleteLabel="Take out of harness" />
      <Section>
        {legs.map((leg, i) => (
          <div key={i}>
            {i ? (
              <Row label="Through">
                <button type="button" className="min-w-0 flex-1 truncate pl-2.5 text-left font-medium hover:underline" onClick={() => onSelect([through[i - 1].patch])}>{patchOf(through[i - 1].patch)}</button>
                {canEdit ? (
                  <Button size="icon-xs" variant="ghost" title="Take out" aria-label={`Take out ${patchOf(through[i - 1].patch)}`}
                    onClick={() => go(reroute(document, own, id, through.filter((_, k) => k !== i - 1), carriers.filter((_, k) => k !== i)))}><X /></Button>
                ) : null}
              </Row>
            ) : null}
            <div className="flex items-center gap-1">
              <div className="min-w-0 flex-1">
                <ChoiceField label={i ? "Then" : "Harness"} value={leg.harness ?? "none"} choices={choices} disabled={!canEdit}
                  onSave={(to) => go(reroute(document, own, id, through, carriers.map((c, k) => (k === i ? (to === "none" ? null : to) : c))))} />
              </div>
              {leg.harness ? <Button size="icon-xs" variant="ghost" title="Open wiring" aria-label={`Open ${choices[leg.harness as keyof typeof choices]}`} onClick={() => onOpen(leg.harness!)}><Maximize2 /></Button> : null}
            </div>
          </div>
        ))}
        {canEdit && others.length ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button size="xs" variant="outline" disabled={!own.length}><Plus /> Through <ChevronDown /></Button></DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              {others.map((p) => <DropdownMenuItem key={p.id} onSelect={() => go(waysOnto(document, own, id, legs.length - 1, { patch: p.id })[0])}>{p.name}</DropdownMenuItem>)}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
        <Row label="Test only"><Switch aria-label="Test only" checked={!!link.testOnly} disabled={!canEdit} onCheckedChange={(testOnly) => onApply([{ op: "set-link", id, testOnly }])} /></Row>
      </Section>
      {own.length ? (
        <Section title={<>Nets<span className="ml-1.5 font-normal text-muted-foreground">{`${wholeOf(runs)}/${own.length}`}</span></>}
          action={canEdit && carriers.every(Boolean) ? <WireMissing document={document} model={model} pins={pins} links={[id]} onApply={onApply} /> : null}>
          {own.map((p, i) => {
            const made = runs.every((r) => r.strands[i].done);
            const stops = runs.findIndex((r) => !r.strands[i].done);
            const wire = runs.map((r) => r.strands[i].wire).find(Boolean);
            return (
              <div key={p.a} className="flex min-h-7 items-center gap-1">
                <button type="button" className="-ml-1 flex min-w-0 flex-1 items-center gap-2 rounded px-1 py-1 text-left text-xs hover:bg-accent" onClick={() => onTrace({ at: link.a.occ, conn: link.a.conn, pin: p.a })}>
                  {made ? <WireSwatch wire={wire?.color ? wire : { color: "transparent" }} /> : <CircleDashed aria-label="Missing" className="size-3.5 w-4 shrink-0 text-muted-foreground" />}
                  <span className="min-w-0 flex-1 break-words">{p.net || "—"}</span>
                  <span className="shrink-0 font-mono text-muted-foreground">{stops > 0 ? `to ${patchOf(through[stops - 1].patch)}` : `${p.a} → ${p.b}`}</span>
                </button>
                {canEdit && !made && carriers.every(Boolean) ? (
                  <Button size="xs" variant="ghost" onClick={() => { const { ops, refused } = wireOps(document, pins, [id], { pin: p.a }); if (ops.length) onApply(ops); else toast.warning(refused[0]); }}>Wire</Button>
                ) : null}
              </div>
            );
          })}
        </Section>
      ) : <Section><Button size="sm" onClick={() => onSheet(id)}>Map pins on Sheet</Button></Section>}
    </>
  );
}

function HarnessPanel(props: RailProps & { id: string }) {
  const { document, view, model, pins, id, canEdit, onApply, onDelete, onOpen } = props;
  const harness = document.harnesses!.find((h) => h.id === id)!;
  const links = [...new Set(model.runs.filter((r) => r.harness === id).map((r) => r.link))];
  const shown = view.harnesses.find((h) => h.id === id);
  const bare = shown?.ends.filter((e) => (e.kind === "connector" || e.kind === "patch") && !e.part).map((e) => e.conn ?? document.patches?.find((p) => p.id === e.patch)?.name ?? e.designator) ?? [];
  const unknown = shown?.bundles.filter((b) => b.lengthMm === undefined).map((b) => b.designator) ?? [];
  return (
    <>
      <Head name={<Title label="Name" name={harness.name} canEdit={canEdit} onRename={(name) => onApply([{ op: "set-harness", id, name }])} />} onDelete={canEdit ? onDelete : undefined}
        action={<Button size="sm" variant="outline" onClick={() => onOpen(id)}><Maximize2 /> Open</Button>} />
      {bare.length || unknown.length ? (
        <Section>
          {bare.length ? <Fact label="No housing">{bare.join(", ")}</Fact> : null}
          {unknown.length ? <Fact label="No length">{unknown.join(", ")}</Fact> : null}
        </Section>
      ) : null}
      {links.length ? (
        <Section title="Links" action={canEdit ? <WireMissing document={document} model={model} pins={pins} links={links} harness={id} onApply={onApply} /> : null}>
          {links.map((link) => <LinkItem key={link} {...props} link={link} />)}
        </Section>
      ) : null}
    </>
  );
}

function ConnectorPanel(props: RailProps & { id: string }) {
  const { document, model, id, canEdit, onApply } = props;
  const [occ, conn] = [id.slice(0, id.indexOf("/")), id.slice(id.indexOf("/") + 1)];
  const links = [...new Set(model.runs.filter((r) => [r.a, r.b].includes(`c:${id}`)).map((r) => r.link))];
  return (
    <>
      <Head name={endName(document, { occ, conn })} kind="Connector" />
      <Section title="Links">{links.map((link) => <LinkItem key={link} {...props} link={link} />)}</Section>
      <SaverSection document={document} at={id} canEdit={canEdit} onApply={onApply} />
    </>
  );
}

function PatchPanel(props: RailProps & { patch: DocumentPatch }) {
  const { document, view, patch, canEdit, onApply, onDelete, onSelect } = props;
  const [moving, setMoving] = useState<string | null>(null);
  const shown = view.patches.find((p) => p.id === patch.id);
  const rows = shown?.pins ?? [];
  const used = rows.filter((r) => r.on.length || r.a.length || r.b.length);
  const [near, far] = shown?.harnesses ?? [[], []];
  const names = (ids: string[]) => ids.map((h) => (
    <button key={h} type="button" className="mr-2 hover:underline" onClick={() => onSelect([h])}>{document.harnesses?.find((x) => x.id === h)?.name}</button>
  ));
  const signal = (row: (typeof rows)[number]) => row.net?.split("/").pop() ?? row.on.map((x) => props.pins.get(x.link)?.find((p) => p.a === x.pin)?.net).find(Boolean) ?? "";
  // Which end of its link is on half `a`.
  const ends = (row: (typeof rows)[number]) => row.on.map(({ link, pin }) => {
    const own = linkOf(document, link)!;
    const other = props.pins.get(link)?.find((p) => p.a === pin)?.b ?? "";
    const pair = [`${own.a.conn}-${pin}`, `${own.b.conn}-${other}`];
    return own.through?.find((t) => t.patch === patch.id)?.half === "b" ? pair.reverse() : pair;
  });
  const end = (text: string[], wired: boolean) => <span className={wired ? undefined : "opacity-60"} title={wired ? undefined : "Not wired"}>{wired ? "" : "◌ "}{text.join(", ")}</span>;
  return (
    <>
      <Head name={patch.name} kind="Patch connector" onDelete={canEdit ? onDelete : undefined} deleteLabel="Take out and join" />
      <Section>
        <PatchFields document={document} patch={patch} canEdit={canEdit} onApply={onApply} />
        {near.length ? <Fact label="From">{names(near)}</Fact> : null}
        {far.length ? <Fact label="To">{names(far)}</Fact> : null}
      </Section>
      {used.length ? (
        <Section title={<>Pins<span className="ml-1.5 font-normal text-muted-foreground">{`${used.length} of ${patch.pinCount}`}</span></>}>
              {used.map((row) => {
                const button = (
                  <Button size="xs" variant="outline" className="w-12 justify-between font-mono" aria-label={`Pin ${row.number}`} aria-haspopup="listbox" disabled={!canEdit} onClick={() => setMoving(row.number)}>{row.number}<ChevronDown /></Button>
                );
                return (
                  <div key={row.number} className="flex items-center gap-2 py-0.5 text-xs">
                      {moving === row.number ? (
                        <PickList label={`Move pin ${row.number} to`} value={row.number} onClose={() => setMoving(null)}
                          options={rows.map((r) => ({ value: r.number, code: r.number, label: signal(r), ...(r.on.length || r.a.length || r.b.length ? r.number === row.number ? {} : { detail: "Swap" } : { detail: "Spare" }) }))}
                          onPick={(to) => {
                            setMoving(null);
                            if (to === row.number) return;
                            onApply([{ op: "move-patch-pins", id: patch.id, moves: { [row.number]: to, ...(used.some((r) => r.number === to) ? { [to]: row.number } : {}) } }]);
                          }}>{button}</PickList>
                      ) : button}
                    <div className="min-w-0 flex-1">
                      <div className="break-words font-medium">{signal(row) || "—"}</div>
                      <div className="text-muted-foreground">{end(ends(row).map(([a]) => a), row.a.length > 0)} → {end(ends(row).map(([, b]) => b), row.b.length > 0)}</div>
                    </div>
                  </div>
                );
              })}
        </Section>
      ) : null}
      <SaverSection document={document} at={patch.id} canEdit={canEdit} onApply={onApply} />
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

