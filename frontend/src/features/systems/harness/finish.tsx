/** How one pin's wire finishes, where no housing holds it. */
import type { Finish, Op, OwnLengths, ViewEnd, ViewHarness } from "../api";
import { ChoiceField } from "./fields";
import { FINISHES, finishAt, setItems } from "./model";

/** One pin is never pre-wired on its own. */
const { prewired: _, ...OF_PIN } = FINISHES;

/** Changes what one cavity takes instead of the connector's. */
export function cavityOp(harness: ViewHarness, end: ViewEnd, number: string, patch: object): Op {
  const own = Object.fromEntries(Object.entries({ ...end.cavities?.[number], ...patch }).filter(([, v]) => v !== null));
  const all = Object.fromEntries(Object.entries({ ...end.cavities, [number]: own }).filter(([, v]) => Object.keys(v).length));
  return setItems(harness, "ends", [end.id], { cavities: Object.keys(all).length ? all : null });
}

const OF_CONTACT = ["stripMm", "insertionMm"];
/** `own` without the lengths that were of the contact before. */
const kept = (own: OwnLengths | undefined): OwnLengths | null => { const rest = Object.entries(own ?? {}).filter(([k]) => !OF_CONTACT.includes(k)); return rest.length ? Object.fromEntries(rest) : null; };
/** The ops that take such lengths off the wires at an end, or on one of its pins. */
function looseOps(harness: ViewHarness, end: ViewEnd, number?: string): Op[] {
  return harness.wires.flatMap((w) => (["a", "b"] as const).flatMap((side) => {
    const { lengths, ...point } = w[side];
    if (point.at !== end.id || (number !== undefined && point.cavity !== number) || !Object.keys(lengths ?? {}).some((k) => OF_CONTACT.includes(k))) return [];
    const left = kept(lengths);
    return [setItems(harness, "wires", [w.id], { [side]: { ...point, ...(left ? { lengths: left } : {}) } })];
  }));
}

/** The ops that finish all of a connector's wires another way. The parts and lengths of one finish are none of another's. */
export const finishOps = (harness: ViewHarness, end: ViewEnd, finish: Finish | null): Op[] => [
  setItems(harness, "ends", [end.id], { finish, part: null, contacts: null, seals: null, plug: null, cavities: null, ...(end.lengths ? { lengths: kept(end.lengths) } : {}) }), ...looseOps(harness, end)];

/** Absent in a housing. Leaves the connector as it is, and lets go of the parts of the finish before. */
export function PinFinish({ label, harness, end, number, canEdit, onApply }: { label: string; harness: ViewHarness; end: ViewEnd; number: string; canEdit: boolean; onApply: (ops: Op[]) => void }) {
  const finish = finishAt(end, number);
  if (!finish || finish === "prewired" || end.comesWith) return null;
  return (
    <ChoiceField label={label} value={finish} choices={{ ...(end.finish ? {} : { housing: "Housing" }), ...OF_PIN } as Record<Finish | "housing", string>} disabled={!canEdit}
      onSave={(next) => onApply([cavityOp(harness, end, number, { finish: next === (end.finish ?? "housing") ? null : next, contact: null, seal: null }), ...looseOps(harness, end, number)])} />
  );
}
