import type { ReactNode } from "react";

import type { Op, SystemDocument, SystemView, ViewEnd, ViewHarness } from "../api";
import { AddMenu, Fact, Row, Section } from "../rail-parts";
import { ChoiceField, FittingRows, Offered, PartField, PartList, Removable, fittingChoices, useAdded } from "./fields";
import { PinFinish } from "./finish";
import { FINISHES, finishAt, gripOf, pinText, setItems } from "./model";

const SEATS = { catalog: "From the catalog", marked: "Marked", body: "From its footprint", pads: "From its pads" };
const ACCESSORIES = ["backshell", "boot", "strain relief", "label"];

export const boardPart = (view: SystemView, occ: string | undefined, conn: string | undefined): string | null => (
  view.occurrences.find((o) => o.id === occ)?.connectors.find((c) => c.name === conn)?.mpn ?? null);

/** A connector saver, which sits on a connector whatever harness goes there. */
export function SaverRow({ document, at, canEdit, onApply }: { document: SystemDocument; at: string; canEdit: boolean; onApply: (ops: Op[]) => void }) {
  const saver = document.savers?.[at];
  if (!saver) return null;
  return (
    <Removable what="connector saver" disabled={!canEdit} onRemove={() => onApply([{ op: "set-savers", items: { [at]: null } }])}>
      <PartField label="Connector saver" inherited="Part" value={saver.part} disabled={!canEdit} onSave={(part) => onApply([{ op: "set-savers", items: { [at]: part ? { part } : {} } }])} />
    </Removable>
  );
}
export const fitSaver = (at: string): Op => ({ op: "set-savers", items: { [at]: {} } });

/** All the parts that finish a harness on a connector; what is rare is added from the title. */
export function EndParts({ document, view, harness, end, title = "Parts", saver = true, shapes, canEdit, onApply }: {
  document: SystemDocument; view: SystemView; harness: ViewHarness; end: ViewEnd; title?: ReactNode; /** False where the saver is said elsewhere. */ saver?: boolean; /** The 3D models in view, by end. */ shapes?: ReadonlyMap<string, string>; canEdit: boolean; onApply: (ops: Op[]) => void;
}) {
  const [added, add] = useAdded();
  const set = (patch: object) => onApply([setItems(harness, "ends", [end.id], patch)]);
  const cavities = end.kind === "connector" || end.kind === "patch";
  const at = end.patch ?? `${end.occ}/${end.conn}`;
  const board = boardPart(view, end.occ, end.conn);
  const [, grips] = gripOf(end.finish);
  const sealed = cavities && !end.finish;
  const seals = added("seals") || !!end.seals?.length;
  const plug = added("plug") || end.plug !== undefined;
  const choices = [
    ...(sealed && !seals ? [{ key: "seals", name: "Seals" }] : []), ...(sealed && !plug ? [{ key: "plug", name: "Cavity plugs" }] : []),
    ...fittingChoices(ACCESSORIES), ...(cavities && saver && !document.savers?.[at] ? [{ key: "saver", name: "Connector saver" }] : []),
  ];
  return (
    <Section title={title} action={canEdit ? (
      <AddMenu label="Add a part" choices={choices} onAdd={(key) => {
        if (key === "seals" || key === "plug") add(key);
        else if (key === "saver") onApply([fitSaver(at)]);
        else set({ accessories: [...(end.accessories ?? []), { kind: key }] });
      }} />
    ) : null}>
      <div data-fields>
        {end.kind === "connector" ? <Fact label="Mates with"><span className="font-mono" title={board ?? undefined}>{board ?? "—"}</span></Fact> : null}
        {cavities && (shapes || !end.at) ? <Fact label="In 3D">{end.at ? SEATS[end.at.source] : "Not placed"}</Fact> : null}
        {cavities && shapes && end.at ? <Fact label="Shape">{shapes.get(end.id) ?? "Approximate"}</Fact> : null}
        {end.kind === "connector" ? (
          <ChoiceField label="Finish" value={end.finish ?? "housing"} choices={{ housing: "Housing", ...FINISHES }} disabled={!canEdit}
            // The parts of one finish are none of another's.
            onSave={(finish) => set({ finish: finish === "housing" ? null : finish, part: null, contacts: null, seals: null, plug: null, cavities: null })} />
        ) : null}
        {/* Pins finished unlike the rest. */}
        {Object.entries(end.cavities ?? {}).filter(([, c]) => c.finish && c.finish !== end.finish).map(([number]) => <PinFinish key={number} label={`Pin ${pinText(number)}`} harness={harness} end={end} number={number} canEdit={canEdit} onApply={onApply} />)}
        {end.kind === "lead" || end.finish ? null : <PartField label={cavities ? "Housing" : "Terminal"} missing={cavities ? "No housing" : "No terminal"} value={end.part} offered={end.proposedParts} disabled={!canEdit} onSave={(part) => set({ part })} />}
        {cavities && end.finish !== "solder" ? <PartList label={grips} missing={end.pins.some((p) => p.wires.length && !p.contact && finishAt(end, p.number) === end.finish) ? `No ${grips.toLowerCase()}` : undefined} offered={end.proposedContacts} values={end.contacts ?? []} disabled={!canEdit} onSave={(contacts) => set({ contacts: contacts.length ? contacts : null })} /> : null}
        {sealed && seals ? <PartList label="Seals" values={end.seals ?? []} disabled={!canEdit} onSave={(all) => set({ seals: all.length ? all : null })} /> : null}
        {sealed && plug ? <PartField label="Cavity plugs" value={end.plug} disabled={!canEdit} onSave={(mpn) => set({ plug: mpn })} /> : null}
        {canEdit && end.proposedBackshell ? (
          <Row label="Backshell"><Offered parts={[end.proposedBackshell]} onPick={(part) => set({ accessories: [...(end.accessories ?? []), { kind: "backshell", part }] })} /></Row>
        ) : null}
        <FittingRows values={end.accessories ?? []} disabled={!canEdit} onSave={(accessories) => set({ accessories })} />
        {cavities && saver ? <SaverRow document={document} at={at} canEdit={canEdit} onApply={onApply} /> : null}
      </div>
    </Section>
  );
}
