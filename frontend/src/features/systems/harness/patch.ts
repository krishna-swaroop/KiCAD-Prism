/**
 * Patch connectors: a mated pair put into a harness so that it is built in pieces and joined on assembly. Every wire
 * goes straight through on one pin, shields go shell to shell, and cables and twists go on past it as their own.
 */
import type { Op, SystemDocument, ViewBundle, ViewHarness, ViewWire, WireEnd } from "../api";
import { numberer } from "./edits";
import type { Point } from "./geometry";
import { places } from "./layout-model";
import { designator, items, pointName, setItems } from "./model";
import { halves } from "./runs";

/** Back of a housing to where the pair meets, in the layout. */
const REACH = 52;

/** Whether a wire, read from its `a`, meets the bundle at the bundle's `a`. */
function along(h: ViewHarness, wire: ViewWire, bundle: ViewBundle): boolean {
  let at = wire.a.at;
  for (const id of wire.route) {
    if (id === bundle.id) break;
    const leg = h.bundles.find((b) => b.id === id)!;
    at = leg.a === at ? leg.b : leg.a;
  }
  return at === bundle.a;
}

const bare = (item: object) => JSON.parse(JSON.stringify(item)) as Record<string, unknown>;

/** Cuts `bundle` at `t`, 0 to 1, with every wire in it; or only `wires`, where no bundle is given. */
export function patchOps(document: SystemDocument, h: ViewHarness, bundle: ViewBundle | null, t = 0.5, wires?: ViewWire[]): { ops: Op[]; id: string } | { error: string } {
  const cut = wires ?? h.wires.filter((w) => bundle?.wires.includes(w.id));
  if (bundle && !cut.length) return { error: `${designator(bundle.id)} has no wires` };
  const own = document.harnesses?.find((x) => x.id === h.id);
  const next = numberer(document, h.id);
  const [near, far] = [next("ends", "inline"), next("ends", "inline")];
  const ways = Math.max(1, cut.filter((w) => w.core !== "S").length);
  const groups = new Map((own?.cables ?? []).filter((c) => cut.some((w) => w.cable === c.id || w.twist === c.id))
    .map((c) => [c.id, { ...bare(c), id: next("cables", c.kind) }]));

  let cavity = 0;
  const sets: Op[] = [];
  const added = cut.map((view) => {
    const wire = own!.wires!.find((w) => w.id === view.id)!;
    const at: Omit<WireEnd, "at"> = wire.core === "S" ? { land: "backshell" } : { cavity: String((cavity += 1)) };
    // The first half's side keeps the wire, so that a cable's cores stay together.
    const [inner, outer] = !bundle || along(h, view, bundle) ? (["b", "a"] as const) : (["a", "b"] as const);
    // A length typed for the whole is true of neither part.
    sets.push(setItems(h, "wires", [wire.id], { [inner]: { ...at, at: near }, ...(wire.lengthMm === undefined ? {} : { lengthMm: null }) }));
    const { lengthMm: _, ...rest } = bare(wire);
    return {
      ...rest, id: next("wires"), [outer]: { ...at, at: far },
      ...(wire.cable ? { cable: groups.get(wire.cable)!.id } : {}), ...(wire.twist ? { twist: groups.get(wire.twist)!.id } : {}),
    };
  });

  const ops: Op[] = [
    items(h, "ends", [{ id: near, kind: "inline", mate: far, ways }, { id: far, kind: "inline", mate: near, ways }]),
    ...(groups.size ? [items(h, "cables", [...groups.values()])] : []),
    ...sets, ...(added.length ? [items(h, "wires", added)] : []),
  ];
  if (bundle) {
    const [first, second] = halves(bundle, t);
    ops.push(
      setItems(h, "bundles", [bundle.id], { b: near, lengthMm: first.lengthMm ?? null, coverings: first.coverings ?? null }),
      items(h, "bundles", [bare({ id: next("bundles"), a: far, b: bundle.b, ...second })]),
    );
    const at = new Map(places(document, h).map((p) => [p.id, p]));
    const [p, q] = [at.get(bundle.a)!, at.get(bundle.b)!];
    const size = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    const spot = (by: number): Point => ({ x: Math.round(p.x + (q.x - p.x) * (t + by / size)), y: Math.round(p.y + (q.y - p.y) * (t + by / size)) });
    const [here, there] = [spot(-REACH), spot(REACH)];
    ops.push({ op: "set-layout", items: { [`${h.id}/${near}`]: { lx: here.x, ly: here.y }, [`${h.id}/${far}`]: { lx: there.x, ly: there.y } } });
  }
  return { ops, id: near };
}

/** A patch connector for `wires`: in the bundle that has just those, else in the wires alone. */
export function patchWires(document: SystemDocument, h: ViewHarness, wires: ViewWire[]) {
  // A cable all of whose cores are cut is cut with its shield.
  const shields = h.wires.filter((w) => w.core === "S" && w.cable && !wires.includes(w) && h.wires.every((x) => x === w || x.cable !== w.cable || wires.includes(x)));
  const all = h.wires.filter((w) => wires.includes(w) || shields.includes(w));
  const whole = h.bundles.filter((b) => b.wires.length === all.length && all.length > 0 && all.every((w) => b.wires.includes(w.id)))
    .sort((p, q) => (q.lengthMm ?? 0) - (p.lengthMm ?? 0))[0];
  return patchOps(document, h, whole ?? null, 0.5, all);
}

/** Every patch pair of the harness, once each. */
export const patches = (h: Pick<ViewHarness, "ends">) => h.ends.flatMap((a) => {
  const b = a.mate ? h.ends.find((e) => e.id === a.mate) : undefined;
  return b && a.id.localeCompare(b.id, undefined, { numeric: true }) < 0 ? [{ a, b }] : [];
});

/** Gives both halves of a pair `ways` pins; refused while a wire is on one that would go. */
export function resizeOps(h: ViewHarness, id: string, ways: number): { ops: Op[] } | { error: string } {
  const pair = [id, h.ends.find((e) => e.id === id)!.mate!];
  const lost = h.wires.flatMap((w) => [w.a, w.b]).find((e) => pair.includes(e.at) && Number(e.cavity) > ways);
  return lost ? { error: `${pointName(lost)} has a wire` } : { ops: [setItems(h, "ends", pair, { ways })] };
}

/** Links whose wires reach the far connector only through a patch connector. */
export function patchedLinks(document: SystemDocument, harnesses: Pick<ViewHarness, "links" | "ends">[]): Set<string> {
  return new Set(harnesses.flatMap((h) => {
    const pairs = patches(h);
    // The pieces reached from one, going on through mated pairs.
    const reach = (from: number) => {
      const seen = new Set([from]);
      for (let size = 0; size !== seen.size;) {
        size = seen.size;
        for (const { a, b } of pairs) if (seen.has(a.assembly) || seen.has(b.assembly)) seen.add(a.assembly).add(b.assembly);
      }
      return seen;
    };
    return h.links.filter((id) => {
      const link = document.connections?.find((c) => c.id === id);
      const [p, q] = [link?.a, link?.b].map((e) => h.ends.find((x) => x.occ === e?.occ && x.conn === e?.conn)?.assembly);
      return p !== undefined && q !== undefined && p !== q && reach(p).has(q);
    });
  }));
}
