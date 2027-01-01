import { RotateCw } from "lucide-react";

import { Button } from "@/components/ui/button";

import type { DocumentPatch, Op, Pose, SceneItem, SystemDocument } from "../api";
import { NumberField } from "../harness/fields";
import { Fact, Head, Item, Row, Section, Title } from "../rail-parts";
import { AssemblyFact, PlaceRow, SectionField } from "../section-rail";
import { quarterTurn } from "./scene";

const AXES = ["X", "Y", "Z"] as const;
const LIMIT = 100_000;

/** Where the selected thing sits. A place the linked design has is shown until it is taken. */
export function PlaceSection({ id, document, item, pose, live, canEdit, onApply }: {
  id: string; document: SystemDocument; item: SceneItem | undefined; pose: Pose; /** The linked design it is in like this, and not in the system yet. */ live: { tool: string; design: string } | null; canEdit: boolean; onApply: (ops: Op[]) => void;
}) {
  const own = document.poses?.[id];
  const put = (next: Pose | null) => onApply([{ op: "set-poses", items: { [id]: next } }]);
  const via = own?.measured?.design ?? (own ? "Set by hand" : item?.source === "mate" ? "Mate" : "Not placed");
  return (
    <Section title="Position" action={!canEdit ? null : live ? <Button size="xs" variant="outline" onClick={() => put({ ...pose, measured: live } as Pose)}>Accept</Button> : own ? <Button size="xs" variant="ghost" onClick={() => put(null)}>Reset</Button> : item?.source === "unplaced" ? <Button size="xs" variant="outline" onClick={() => put(pose)}>Place here</Button> : null}>
      <Fact label="From">{live ? `${live.design}, not accepted` : via}</Fact>
      {AXES.map((axis, i) => (
        <NumberField key={axis} label={axis} unit="mm" min={-LIMIT} max={LIMIT} disabled={!canEdit} value={Math.round(pose.translationMm[i] * 1000) / 1000}
          onSave={(value) => { if (value !== null) put({ ...pose, translationMm: pose.translationMm.map((v, k) => (k === i ? value : v)) as Pose["translationMm"] }); }} />
      ))}
      {canEdit ? (
        <Row label="Turn 90°">
          {AXES.map((axis, i) => <Button key={axis} size="xs" variant="outline" aria-label={`Turn 90° about ${axis}`} onClick={() => put(quarterTurn(pose, i as 0 | 1 | 2))}><RotateCw /> {axis}</Button>)}
        </Row>
      ) : null}
    </Section>
  );
}

/** A part that is only a model. */
export function BodyPanel({ body, document, item, canEdit, onApply, onDelete }: { body: { id: string; name: string }; document: SystemDocument; item: SceneItem | undefined; canEdit: boolean; onApply: (ops: Op[]) => void; onDelete: () => void }) {
  const box = item?.boundsMm;
  return (
    <>
      <Head type="model" name={<Title label="Name" name={body.name} canEdit={canEdit} onRename={(name) => onApply([{ op: "set-body", id: body.id, name }])} />} onDelete={canEdit ? onDelete : undefined} />
      <Section title="Model">
        {item?.model ? <Fact label="File">{item.model.name}</Fact> : null}
        {box ? <Fact label="Size (mm)">{box.maxMm.map((v, i) => Number((v - box.minMm[i]).toFixed(1))).join(" × ")}</Fact> : null}
        <SectionField id={body.id} document={document} canEdit={canEdit} onApply={onApply} />
        <AssemblyFact id={body.id} document={document} />
      </Section>
    </>
  );
}

/** A patch connector as the 3D tab has it: its pins and parts are set in Wiring. */
export function PlacedPatch({ patch, document, canEdit, pointing, onPoint, onApply, onOpen }: { patch: DocumentPatch; document: SystemDocument; canEdit: boolean; pointing: boolean; /** Absent without a shape to point at. */ onPoint?: (on: boolean) => void; onApply: (ops: Op[]) => void; onOpen: () => void }) {
  return (
    <>
      <Head type="patch" name={<Title label="Name" name={patch.name} canEdit={canEdit} onRename={(name) => onApply([{ op: "set-patch", id: patch.id, set: { name } }])} />}
        action={<Button size="sm" variant="ghost" onClick={onOpen}>Wiring</Button>} />
      <Section>
        <Fact label="Pins">{patch.pinCount}</Fact>
        {onPoint && canEdit ? <PlaceRow label="Connector" placed={!!patch.at} pointing={pointing} onPoint={onPoint} /> : null}
        <SectionField id={patch.id} document={document} canEdit={canEdit} onApply={onApply} />
        <AssemblyFact id={patch.id} document={document} />
      </Section>
    </>
  );
}

/** The parts that are only on the 3D tab, which the sheet does not list. */
export function BodyList({ document, onSelect }: { document: SystemDocument; onSelect: (id: string) => void }) {
  if (!document.bodies?.length) return null;
  return <Section title="Models" count={document.bodies.length}>{document.bodies.map((b) => <Item key={b.id} type="model" onClick={() => onSelect(b.id)}>{b.name}</Item>)}</Section>;
}
