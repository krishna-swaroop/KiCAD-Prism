/** How one pin's wire finishes, where no housing holds it. */
import type { Finish, Op, ViewEnd, ViewHarness } from "../api";
import { ChoiceField } from "./fields";
import { FINISHES, finishAt, setItems } from "./model";

/** Changes what one cavity takes instead of the connector's. */
export function cavityOp(harness: ViewHarness, end: ViewEnd, number: string, patch: object): Op {
  const own = Object.fromEntries(Object.entries({ ...end.cavities?.[number], ...patch }).filter(([, v]) => v !== null));
  const all = Object.fromEntries(Object.entries({ ...end.cavities, [number]: own }).filter(([, v]) => Object.keys(v).length));
  return setItems(harness, "ends", [end.id], { cavities: Object.keys(all).length ? all : null });
}

/** Absent in a housing. Leaves the connector as it is, and lets go of the parts of the finish before. */
export function PinFinish({ label, harness, end, number, canEdit, onApply }: { label: string; harness: ViewHarness; end: ViewEnd; number: string; canEdit: boolean; onApply: (ops: Op[]) => void }) {
  const finish = finishAt(end, number);
  if (!finish) return null;
  return (
    <ChoiceField label={label} value={finish} choices={{ ...(end.finish ? {} : { housing: "Housing" }), ...FINISHES } as Record<Finish | "housing", string>} disabled={!canEdit}
      onSave={(next) => onApply([cavityOp(harness, end, number, { finish: next === (end.finish ?? "housing") ? null : next, contact: null, seal: null })])} />
  );
}
