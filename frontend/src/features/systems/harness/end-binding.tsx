import type { DocumentHarness, SystemDocument, ViewOccurrence } from "../api";
import { bindOps } from "./ops";
import { Choice } from "./rail-fields";

type Op = Record<string, unknown>;
type Target = { occ: string; conn: string; subport?: string };

/** Every connector and sub-port a harness port can bind to, by label. */
export function bindTargets(occurrences: ViewOccurrence[], document: SystemDocument): Map<string, Target> {
  const names = new Map(occurrences.map((o) => [o.id, o.name]));
  const targets = new Map<string, Target>();
  for (const o of occurrences) {
    for (const c of o.connectors) targets.set(`${o.name} / ${c.name}`, { occ: o.id, conn: c.name });
  }
  for (const s of document.subports ?? []) {
    targets.set(`${names.get(s.occ) ?? s.occ} / ${s.conn} / ${s.name}`, { occ: s.occ, conn: s.conn, subport: s.id });
  }
  return targets;
}

/** The connector a harness port is bound to, as a picker: choose to bind or rebind, clear to unbind. */
export function EndBinding({ harness, end, targets, canEdit, onApply }: {
  harness: DocumentHarness; end: string; targets: Map<string, Target>; canEdit: boolean;
  onApply: (ops: Op[]) => Promise<boolean>;
}) {
  const bound = harness.ends.find((e) => e.id === end);
  const value = bound?.occ
    ? [...targets].find(([, t]) => t.occ === bound.occ && t.conn === bound.conn && (t.subport ?? null) === (bound.subport ?? null))?.[0]
    : null;
  return (
    <Choice label="Connector" value={value} options={[...targets.keys()]} disabled={!canEdit}
      onChange={(label) => {
        const to = label ? targets.get(label) : null;
        if (to) void onApply(bindOps(harness, end, to));
        else if (bound?.occ) void onApply([{ op: "unbind-harness-end", harness: harness.id, end }]);
      }} />
  );
}
