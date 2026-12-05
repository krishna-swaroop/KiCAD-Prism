import { nextId, usedIds, type DocumentHarness, type HarnessWireEnd, type SystemDocument, type WireTermination } from "../api";

type Op = Record<string, unknown>;

/** An id unused inside a harness (its live and retired ids): e1, e2, … */
export function innerId(harness: DocumentHarness, prefix: string): string {
  const used = new Set([
    ...harness.ends.map((e) => e.id), ...harness.nodes.map((n) => n.id), ...harness.bundles.map((b) => b.id),
    ...harness.wires.map((w) => w.id), ...(harness.cables ?? []).map((c) => c.id), ...(harness.retiredIds ?? []),
  ]);
  return nextId(prefix, used);
}

/** A new harness block at `at` (D-H1): one unbound port each side and a bundle between them. */
export function newBlockOps(document: SystemDocument, at: { x: number; y: number }): { id: string; ops: Op[] } {
  const id = nextId("h", usedIds(document));
  const names = new Set((document.harnesses ?? []).map((h) => h.name));
  let n = (document.harnesses ?? []).length + 1;
  while (names.has(`H${n}`)) n += 1;
  return {
    id,
    ops: [
      { op: "add-harness", id, name: `H${n}` },
      { op: "add-harness-end", harness: id, id: "e1", side: "left" },
      { op: "add-harness-end", harness: id, id: "e2", side: "right" },
      { op: "add-bundle", harness: id, id: "b1", a: "e1", b: "e2" },
      { op: "set-layout", items: { [id]: { x: at.x, y: at.y } } },
    ],
  };
}

/** A new unbound port on one side, bundled to the first port on the other side when there is one. */
export function addPortOps(harness: DocumentHarness, side: "left" | "right"): Op[] {
  const id = innerId(harness, "e");
  const ops: Op[] = [{ op: "add-harness-end", harness: harness.id, id, side }];
  const other = harness.ends.find((e, i) => (e.side ?? (i === 0 ? "left" : "right")) !== side);
  if (other) {
    const withEnd = { ...harness, ends: [...harness.ends, { id }] };
    ops.push({ op: "add-bundle", harness: harness.id, id: innerId(withEnd, "b"), a: other.id, b: id });
  }
  return ops;
}

/** Bind a port to a connector, sub-port or export end; a bound port is unbound first. */
export function bindOps(harness: DocumentHarness, end: string, to: { occ: string; conn: string; subport?: string | null }): Op[] {
  const bound = harness.ends.find((e) => e.id === end)?.occ;
  const bind: Op = { op: "bind-harness-end", harness: harness.id, end, occ: to.occ, conn: to.conn };
  if (to.subport) bind.subport = to.subport;
  return bound ? [{ op: "unbind-harness-end", harness: harness.id, end }, bind] : [bind];
}

/** A schematic row's cavity key for a termination row: `@backshell`, `@open`. */
export function termKey(termination: WireTermination): string {
  return `@${termination}`;
}

/** The wire end a schematic row stands for: a cavity, or a termination row's `{end, termination}`. */
export function endRef(at: { end: string; cavity?: string }): HarnessWireEnd {
  return at.cavity?.startsWith("@") ? { end: at.end, termination: at.cavity.slice(1) as WireTermination } : at;
}

/** A wire from one end cavity (or termination row) to another. */
export function addWireOp(harness: DocumentHarness, a: { end: string; cavity?: string }, b: { end: string; cavity?: string }): Op {
  return { op: "add-wire", harness: harness.id, id: innerId(harness, "w"), a: endRef(a), b: endRef(b) };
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
    .sort((x, y) => x.a.end.localeCompare(y.a.end) || cavityOrder(x.a.cavity ?? "", y.a.cavity ?? ""))
    .map((wire, i) => ({ wire, cavity: String(i + 1) }));
  return reseat(harness, node, seats);
}

/** The cores a wire may take in `cable`: its own, the free numbers up to one past the last, and `S` when shielded. */
export function coreOptions(harness: DocumentHarness, cable: string, wire: string): string[] {
  const shielded = harness.cables?.find((c) => c.id === cable)?.shield ?? false;
  const taken = new Set(harness.wires.flatMap((w) => (w.id !== wire && w.cable?.cable === cable ? [w.cable.core] : [])));
  const count = harness.wires.filter((w) => w.cable?.cable === cable).length + 1;
  const numbers = Array.from({ length: count }, (_, i) => String(i + 1)).filter((n) => !taken.has(n));
  return shielded && !taken.has("S") ? [...numbers, "S"] : numbers;
}

/**
 * Cut a wire at a new splice (F8): the splice goes in `bundle` (the first of the wire's route)
 * when it has one, the wire runs to it, and a new wire of the same gauge, colour and type runs on.
 */
export function spliceOps(harness: DocumentHarness, wireId: string, bundle: string | null): Op[] {
  const wire = harness.wires.find((w) => w.id === wireId);
  if (!wire) return [];
  const id = innerId(harness, "sp");
  const node = { id, kind: "splice" as const, name: `SP${harness.nodes.filter((n) => n.kind === "splice").length + 1}` };
  const withNode = { ...harness, nodes: [...harness.nodes, node] };
  const ops: Op[] = [];
  if (bundle) {
    const first = innerId(withNode, "b");
    const second = innerId({ ...withNode, bundles: [...withNode.bundles, { id: first, a: "", b: "" }] }, "b");
    ops.push({ op: "split-bundle", harness: harness.id, bundle, node, ids: [first, second] });
  } else {
    ops.push({ op: "add-harness-node", harness: harness.id, ...node });
  }
  ops.push({ op: "set-wire", harness: harness.id, id: wire.id, b: { end: id } });
  ops.push({
    op: "add-wire", harness: harness.id, id: innerId(withNode, "w"), a: { end: id }, b: wire.b,
    ...(wire.awg ? { awg: wire.awg } : {}), ...(wire.colour ? { colour: wire.colour } : {}), ...(wire.type ? { type: wire.type } : {}),
  });
  return ops;
}
