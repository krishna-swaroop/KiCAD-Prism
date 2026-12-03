import { nextId, usedIds, type DocumentHarness, type SystemDocument } from "../api";

type Op = Record<string, unknown>;

/** An id unused inside a harness (its live and retired ids): e1, e2, … */
export function innerId(harness: DocumentHarness, prefix: string): string {
  const used = new Set([
    ...harness.ends.map((e) => e.id), ...harness.nodes.map((n) => n.id), ...harness.bundles.map((b) => b.id),
    ...harness.wires.map((w) => w.id), ...(harness.retiredIds ?? []),
  ]);
  return nextId(prefix, used);
}

/** A new harness between two connectors: two ends and one bundle. */
export function newHarnessOps(document: SystemDocument, a: { occ: string; conn: string }, b: { occ: string; conn: string },
  name: string): { id: string; ops: Op[] } {
  const id = nextId("h", usedIds(document));
  return {
    id,
    ops: [
      { op: "add-harness", id, name },
      { op: "add-harness-end", harness: id, id: "e1", occ: a.occ, conn: a.conn },
      { op: "add-harness-end", harness: id, id: "e2", occ: b.occ, conn: b.conn },
      { op: "add-bundle", harness: id, id: "b1", a: "e1", b: "e2" },
    ],
  };
}

/** A new end on a connector, bundled to `attach` (an end or node of the harness). */
export function addEndOps(harness: DocumentHarness, occ: string, conn: string, attach: string | null): { id: string; ops: Op[] } {
  const id = innerId(harness, "e");
  const ops: Op[] = [{ op: "add-harness-end", harness: harness.id, id, occ, conn }];
  if (attach) {
    const withEnd = { ...harness, ends: [...harness.ends, { id, occ, conn }] };
    ops.push({ op: "add-bundle", harness: harness.id, id: innerId(withEnd, "b"), a: attach, b: id });
  }
  return { id, ops };
}

/** A wire from one end cavity to another. */
export function addWireOp(harness: DocumentHarness, a: { end: string; cavity: string }, b: { end: string; cavity: string }): Op {
  return { op: "add-wire", harness: harness.id, id: innerId(harness, "w"), a, b };
}

/** Split a bundle with a new breakout or patch connector. */
export function splitOps(harness: DocumentHarness, bundle: string, kind: "breakout" | "patch"): { id: string; ops: Op[] } {
  const id = innerId(harness, kind === "patch" ? "pc" : "n");
  const withNode = { ...harness, nodes: [...harness.nodes, { id, kind, name: "" }] };
  const first = innerId(withNode, "b");
  const second = innerId({ ...withNode, bundles: [...withNode.bundles, { id: first, a: "", b: "" }] }, "b");
  const count = harness.nodes.filter((n) => n.kind === kind).length + 1;
  return {
    id,
    ops: [{
      op: "split-bundle", harness: harness.id, bundle,
      node: { id, kind, name: kind === "patch" ? `PC${count}` : `B${count}` }, ids: [first, second],
    }],
  };
}

/** Remove one item of a harness by its kind. */
export function removeOps(harness: DocumentHarness, item: string): Op[] {
  if (harness.wires.some((w) => w.id === item)) return [{ op: "remove-wire", harness: harness.id, id: item }];
  if (harness.bundles.some((b) => b.id === item)) return [{ op: "remove-bundle", harness: harness.id, bundle: item }];
  if (harness.nodes.some((n) => n.id === item)) return [{ op: "remove-harness-node", harness: harness.id, node: item }];
  if (harness.ends.some((e) => e.id === item)) return [{ op: "remove-harness-end", harness: harness.id, end: item }];
  return [];
}

type Wire = DocumentHarness["wires"][number];

function cavityOrder(a: string, b: string): number {
  return a.localeCompare(b, undefined, { numeric: true });
}

/** The wires through a patch, in cavity order. */
export function patchWires(harness: DocumentHarness, node: string): { wire: Wire; cavity: string }[] {
  return harness.wires.flatMap((wire) => {
    const via = wire.via?.find((v) => v.node === node);
    return via ? [{ wire, cavity: via.cavity }] : [];
  }).sort((x, y) => cavityOrder(x.cavity, y.cavity));
}

function withCavity(wire: Wire, node: string, cavity: string): Op {
  const via = (wire.via ?? []).map((v) => (v.node === node ? { node, cavity } : v));
  return { op: "set-wire", harness: "", id: wire.id, via };
}

/**
 * Re-seat wires on a patch's cavities in one batch: every wire first moves to a placeholder cavity, so no
 * two wires share one on the way (a cavity takes one wire).
 */
function reseat(harness: DocumentHarness, node: string, seats: { wire: Wire; cavity: string }[]): Op[] {
  const moving = seats.filter((s) => s.wire.via?.find((v) => v.node === node)?.cavity !== s.cavity);
  const park = moving.map((s, i) => withCavity(s.wire, node, `~${i + 1}`));
  const place = moving.map((s) => withCavity(s.wire, node, s.cavity));
  return [...park, ...place].map((op) => ({ ...op, harness: harness.id }));
}

/** Swap a wire's patch cavity with the next wire up (-1) or down (+1); nothing at either end. */
export function shiftViaOps(harness: DocumentHarness, node: string, wire: string, step: -1 | 1): Op[] {
  const seats = patchWires(harness, node);
  const at = seats.findIndex((s) => s.wire.id === wire);
  const other = seats[at + step];
  if (at < 0 || !other) return [];
  return reseat(harness, node, [{ wire: seats[at].wire, cavity: other.cavity }, { wire: other.wire, cavity: seats[at].cavity }]);
}

/**
 * Number a patch's cavities 1… in the order of the wires' first end (end id, then cavity), so the patch
 * pin-out follows the connector it comes from [P].
 */
export function arrangeViaOps(harness: DocumentHarness, node: string): Op[] {
  const seats = patchWires(harness, node).map((s) => s.wire)
    .sort((x, y) => x.a.end.localeCompare(y.a.end) || cavityOrder(x.a.cavity, y.a.cavity))
    .map((wire, i) => ({ wire, cavity: String(i + 1) }));
  return reseat(harness, node, seats);
}
