/** The harness as it is laid out: its ends, branches and inner parts as places, and the bundles between them. */
import type { Op, SystemDocument, ViewBundle, ViewEnd, ViewHarness, ViewNode } from "../api";
import { numberer } from "./edits";
import { items } from "./model";
import type { Point } from "./geometry";

export interface Place extends Point { id: string; end?: ViewEnd; node?: ViewNode; assembly: number }

export function places(document: SystemDocument, h: ViewHarness): Place[] {
  const rows = [0, 0, 0];
  const all = [
    ...h.ends.map((end) => ({ id: end.id, end, assembly: end.assembly })), ...h.nodes.map((node) => ({ id: node.id, node, assembly: node.assembly })),
  ];
  return all.map((p) => {
    const own = document.layout?.[`${h.id}/${p.id}`];
    const column = "node" in p || ("end" in p && p.end.kind === "patch") ? 1 : rows[0] <= rows[2] ? 0 : 2;
    const row = rows[column];
    rows[column] += 1;
    return { ...p, x: own?.lx ?? column * 360, y: own?.ly ?? row * 150 + (column === 1 ? 70 : 0) };
  });
}

/** All that Layout shows. */
export const everything = (h: ViewHarness) => [...h.ends, ...h.nodes, ...h.bundles].map((x) => x.id);

/** Which way the harness leaves each place: along its bundles, or towards the middle while it has none. */
export function facings(all: Place[], bundles: Pick<ViewBundle, "a" | "b">[]): Map<string, Point> {
  const at = new Map(all.map((p) => [p.id, p]));
  const middle = { x: all.reduce((n, p) => n + p.x, 0) / (all.length || 1), y: all.reduce((n, p) => n + p.y, 0) / (all.length || 1) };
  const unit = (dx: number, dy: number): Point | null => { const n = Math.hypot(dx, dy); return n < 1 ? null : { x: dx / n, y: dy / n }; };
  return new Map(all.map((p) => {
    const ways = bundles.flatMap((b) => {
      const far = at.get(b.a === p.id ? b.b : b.b === p.id ? b.a : "");
      const way = far && unit(far.x - p.x, far.y - p.y);
      return way ? [way] : [];
    });
    const along = p.node ? ways[0] : unit(ways.reduce((n, w) => n + w.x, 0) * 10, ways.reduce((n, w) => n + w.y, 0) * 10);
    return [p.id, along ?? unit(middle.x - p.x, middle.y - p.y) ?? { x: 1, y: 0 }];
  }));
}

/** Wires no bundle carries yet, counted between the places they join. */
export function unrouted(h: ViewHarness): { a: string; b: string; wires: string[] }[] {
  const runs = new Map<string, { a: string; b: string; wires: string[] }>();
  for (const w of h.wires) {
    if (w.route.length || w.a.at === w.b.at) continue;
    const [a, b] = [w.a.at, w.b.at].sort();
    const run = runs.get(`${a} ${b}`) ?? { a, b, wires: [] };
    run.wires.push(w.id);
    runs.set(`${a} ${b}`, run);
  }
  return [...runs.values()];
}

/** The bundles from one place to another, in order. They are a tree, so there is one way at most. */
export function routes(bundles: Pick<ViewBundle, "id" | "a" | "b">[]): (a: string, b: string) => string[] {
  const from = new Map<string, { to: string; id: string }[]>();
  for (const { id, a, b } of bundles) {
    from.set(a, [...(from.get(a) ?? []), { to: b, id }]);
    from.set(b, [...(from.get(b) ?? []), { to: a, id }]);
  }
  const trees = new Map<string, Map<string, { back: string; id: string }>>();
  return (a, b) => {
    let tree = trees.get(a);
    if (!tree) {
      tree = new Map([[a, { back: a, id: "" }]]);
      for (const [here] of tree) for (const { to, id } of from.get(here) ?? []) if (!tree.has(to)) tree.set(to, { back: here, id });
      trees.set(a, tree);
    }
    const out: string[] = [];
    for (let at = b; at !== a;) {
      const step = tree.get(at);
      if (!step) return [];
      out.unshift(step.id);
      at = step.back;
    }
    return out;
  };
}

/** Whether bundles already lead from `a` to `b`. */
export function joined(bundles: Pick<ViewBundle, "a" | "b">[], a: string, b: string): boolean {
  const seen = new Set([a]);
  const queue = [a];
  while (queue.length) {
    const at = queue.pop()!;
    if (at === b) return true;
    for (const x of bundles) {
      const next = x.a === at ? x.b : x.b === at ? x.a : null;
      if (next && !seen.has(next)) { seen.add(next); queue.push(next); }
    }
  }
  return false;
}

/** Bundles for a harness without any: one run between two ends, else all to one branch. */
export function startOps(document: SystemDocument, h: ViewHarness): Op[] {
  const next = numberer(document, h.id);
  const all = places(document, h);
  const [branches, bundles]: [object[], object[]] = [[], []];
  // Places keep where they are now, whatever is added or put back later.
  const layout: Record<string, object> = Object.fromEntries(all.map((p) => [`${h.id}/${p.id}`, { ...document.layout?.[`${h.id}/${p.id}`], lx: p.x, ly: p.y }]));
  for (const assembly of new Set(all.map((p) => p.assembly))) {
    const mine = all.filter((p) => p.assembly === assembly);
    if (mine.length < 2) continue;
    const ends = mine.filter((p) => p.end);
    if (mine.length === 2 || ends.length === 2) {
      // Two ends make one run, through whatever sits between them.
      const run = ends.length === 2 ? [ends[0], ...mine.filter((p) => p.node).sort((p, q) => p.x - q.x), ends[1]] : mine;
      if (ends.length === 2 && ends[0].x > ends[1].x) run.splice(1, run.length - 2, ...run.slice(1, -1).reverse());
      run.slice(1).forEach((p, i) => bundles.push({ a: run[i].id, b: p.id }));
      continue;
    }
    const id = next("nodes", "branch");
    branches.push({ id, kind: "branch" });
    const mean = (k: "x" | "y") => Math.round(mine.reduce((sum, p) => sum + p[k], 0) / mine.length);
    layout[`${h.id}/${id}`] = { lx: mean("x"), ly: mean("y") + 30 };
    bundles.push(...mine.map((p) => ({ a: p.id, b: id })));
  }
  return [
    ...(branches.length ? [items(h, "nodes", branches)] : []), ...(bundles.length ? [items(h, "bundles", bundles)] : []),
    ...(Object.keys(layout).length ? [{ op: "set-layout", items: layout }] : []),
  ];
}
