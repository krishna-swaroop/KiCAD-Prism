/** Sections, and the connectors of devices without a catalog part, in the side panel. */
import { useState } from "react";
import { Crosshair, ListOrdered, Plus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import { cn } from "@/lib/utils";

import { freeName, nextId, usedIds, type Op, type SystemDocument, type TypedConnector } from "./api";
import { ChoiceField, NumberField, PartField, Removable, TextField } from "./harness/fields";
import { usedPins } from "./pin-list";
import { PinListDialog } from "./pin-list-dialog";
import { Fact, Head, Item, Row, Section, Title } from "./rail-parts";
import { thingNames } from "./scene/assembly";

type Edit = { document: SystemDocument; canEdit: boolean; onApply: (ops: Op[]) => void };

/** Which section something is in. Absent while there are none. */
export function SectionField({ id, document, canEdit, onApply }: Edit & { id: string }) {
  if (!document.sections?.length) return null;
  const choices = Object.fromEntries([["none", "None"], ...document.sections.map((s) => [s.id, s.name])]) as Record<string, string>;
  return <ChoiceField label="Section" value={document.inSection?.[id] ?? "none"} choices={choices} disabled={!canEdit} onSave={(to) => onApply([{ op: "put-in-section", items: { [id]: to === "none" ? null : to } }])} />;
}

/** The part of the CAD assembly it is. */
export function AssemblyFact({ id, document }: { id: string; document: SystemDocument }) {
  const part = document.assemblyParts?.[id];
  return part ? <Fact label="CAD part"><span title={part.path}>{part.path.split("/").pop()}</span></Fact> : null;
}

export function SectionList({ document, canEdit, onApply, onSelect }: Edit & { onSelect: (id: string) => void }) {
  if (!document.sections?.length && !canEdit) return null;
  const count = (id: string) => Object.values(document.inSection ?? {}).filter((s) => s === id).length;
  const add = () => {
    const id = nextId("s", usedIds(document));
    onApply([{ op: "add-section", id, name: freeName("Section", (document.sections ?? []).map((s) => s.name)) }]);
    onSelect(id);
  };
  return (
    <Section title="Sections" action={canEdit ? <Button size="icon-xs" variant="ghost" title="New section" aria-label="New section" onClick={add}><Plus /></Button> : null}>
      {document.sections?.map((s) => <Item key={s.id} onClick={() => onSelect(s.id)} detail={count(s.id)}>{s.name}</Item>)}
    </Section>
  );
}

export function SectionPanel({ id, document, canEdit, onApply, onSelect }: Edit & { id: string; onSelect: (id: string | null) => void }) {
  const section = document.sections!.find((s) => s.id === id)!;
  const names = thingNames(document);
  const inside = Object.entries(document.inSection ?? {}).filter(([, s]) => s === id).map(([thing]) => thing);
  return (
    <>
      <Head type="section" name={<Title label="Name" name={section.name} canEdit={canEdit} onRename={(name) => onApply([{ op: "rename-section", id, name }])} />}
        onDelete={canEdit ? () => { onApply([{ op: "remove-section", id }]); onSelect(null); } : undefined} />
      {document.assemblyParts?.[id] ? <Section><AssemblyFact id={id} document={document} /></Section> : null}
      {inside.length ? <Section title="Contains" count={inside.length}>{inside.map((thing) => <Item key={thing} onClick={() => onSelect(thing)}>{names.get(thing)}</Item>)}</Section> : null}
    </>
  );
}

/** The next free J1, J2… */
export function newConnector(names: ReadonlySet<string>): string {
  let n = 1;
  while (names.has(`J${n}`)) n += 1;
  return `J${n}`;
}

/** Whether a connector has been put on its shape; pressing it makes the next click in 3D do so. */
export function PlaceRow({ label = "Place", placed, pointing, onPoint }: { label?: string; placed: boolean; pointing: boolean; onPoint: (on: boolean) => void }) {
  return (
    <Row label={label}>
      <Button size="xs" variant={pointing ? "secondary" : "outline"} aria-pressed={pointing} className={cn("h-7 font-normal", !placed && "text-warning-text")} onClick={() => onPoint(!pointing)}>
        <Crosshair /> {pointing ? "Placing" : placed ? "Placed" : "Not placed"}
      </Button>
    </Row>
  );
}

/** The connectors of a device that has no catalog part, as someone types them. */
export function TypedConnectors({ id, document, connectors, canEdit, pointing, onPoint, onApply }: {
  id: string; document: SystemDocument; connectors: TypedConnector[]; canEdit: boolean; onApply: (ops: Op[]) => void;
  /** The connector the next click in 3D places. */
  pointing?: string | null;
  /** Absent where there is no shape to point at. */
  onPoint?: (name: string | null) => void;
}) {
  /** The connector the pin list is open on; an empty name when there is none yet. */
  const [listing, setListing] = useState<string | null>(null);
  const save = (next: TypedConnector[]) => onApply([{ op: "set-connectors", id, connectors: next }]);
  const put = (i: number, patch: Partial<TypedConnector>) => save(connectors.map((c, j) => {
    if (j !== i) return c;
    const next: TypedConnector = { ...c, ...patch };
    for (const k of Object.keys(next) as (keyof TypedConnector)[]) if (next[k] === undefined) delete next[k];
    return next;
  }));
  const add = () => {
    const names = new Set(connectors.map((c) => c.name));
    save([...connectors, { name: newConnector(names), pinCount: 1 }]);
  };
  const held = (name: string) => {
    const inUse = usedPins(document, id).has(name);
    if (inUse) toast.warning(`${name} is in use`);
    return inUse;
  };
  const rename = (i: number, name: string | null) => {
    if (!name || name === connectors[i].name || held(connectors[i].name)) return;
    if (name.includes("/") || connectors.some((c, j) => j !== i && c.name === name)) { toast.warning(name.includes("/") ? "A connector's name has no /" : `${name} is taken`); return; }
    put(i, { name });
  };
  return (
    <Section title="Connectors" action={canEdit ? (
      <span className="flex items-center gap-1">
        <Button size="xs" variant="outline" onClick={() => setListing("")}><ListOrdered /> Pin list</Button>
        <Button size="icon-xs" variant="ghost" title="Add connector" aria-label="Add connector" onClick={add}><Plus /></Button>
      </span>
    ) : null}>
      {listing !== null ? <PinListDialog canEdit={canEdit} id={id} document={document} start={listing || undefined} onOpenChange={() => setListing(null)} onApply={onApply} /> : null}
      <div data-fields className="space-y-2">
        {connectors.map((c, i) => (
          <Removable key={`${i}/${c.name}`} what={c.name} disabled={!canEdit} onRemove={() => { if (!held(c.name)) save(connectors.filter((_, j) => j !== i)); }}>
            <TextField label={`Name of ${c.name}`} name="Name" mono value={c.name} disabled={!canEdit} onSave={(name) => rename(i, name)} />
            {c.pins ? (
              <Row label="Pins">
                <button type="button" className="pl-2.5 text-left hover:underline" aria-label={`Pins of ${c.name}`} onClick={() => setListing(c.name)}>
                  {`${c.pinCount} · ${c.pins.filter((p) => p.name).length} named`}
                </button>
              </Row>
            ) : <NumberField label={`Pins of ${c.name}`} name="Pins" whole min={1} max={2000} value={c.pinCount} disabled={!canEdit} onSave={(n) => { if (n) put(i, { pinCount: n }); }} />}
            <PartField label={`Part of ${c.name}`} name="Part" missing="No part" value={c.part || undefined} disabled={!canEdit} onSave={(part) => put(i, { part: part ?? undefined })} />
            {onPoint && canEdit ? (
              <PlaceRow placed={!!c.at} pointing={pointing === c.name} onPoint={(on) => onPoint(on ? c.name : null)} />
            ) : null}
          </Removable>
        ))}
      </div>
    </Section>
  );
}

