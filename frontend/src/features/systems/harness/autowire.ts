import type { DocumentHarness, SystemRecord, ViewHarness } from "../api";

/** A wire autowire would add: its two cavities, their signals, and how they were paired. */
export interface ProposedWire { id: string; a: string; b: string; aLabel: string; bLabel: string; by: "name" | "number" }

/** A cavity's signal as autowire reads it: its net's last segment, else its pin name. */
function label(shown: ViewHarness, end: string, cavity: string): string {
  const pin = shown.ends.find((e) => e.id === end)?.cavities.find((c) => c.number === cavity);
  return pin?.net?.split("/").pop() || pin?.name || "";
}

function added(before: DocumentHarness, after: SystemRecord): DocumentHarness["wires"] {
  const old = new Set(before.wires.map((w) => w.id));
  return (after.document.harnesses ?? []).find((h) => h.id === before.id)?.wires.filter((w) => !old.has(w.id)) ?? [];
}

/** The wires of a full dry run, each marked `number` unless the names-only dry run made it too. */
export function proposedWires(harness: DocumentHarness, shown: ViewHarness, full: SystemRecord, byName: SystemRecord | null): ProposedWire[] {
  const key = (w: DocumentHarness["wires"][number]) => `${w.a.cavity ?? ""}>${w.b.cavity ?? ""}`;
  const named = new Set((byName ? added(harness, byName) : []).map(key));
  return added(harness, full).map((w) => {
    const [a, b] = [w.a.cavity ?? "", w.b.cavity ?? ""];
    return { id: w.id, a, b, aLabel: label(shown, w.a.end, a), bLabel: label(shown, w.b.end, b), by: named.has(key(w)) ? "name" : "number" };
  });
}
