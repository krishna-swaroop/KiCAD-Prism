/**
 * Shaping the harness: runs drawn, moved, merged and split. A draft holds the bundles as they will be, and gives
 * the ops that make them so. The bundles stay a tree, so a run drawn to somewhere already joined moves there.
 */
import type { Bundle, CadShaped, Measured, Op, SystemDocument, ViewHarness } from "../api";
import { numberer } from "./edits";
import { degrees, tidy, type Turns } from "./formboard";
import type { Point } from "./geometry";
import { joined, places, unrouted, type Place } from "./layout-model";
import { girth } from "./loom";
import { designator, items, setItems } from "./model";
import { allParts, guessed, halves, part, sum, together } from "./runs";

/** Where a run starts or ends: a place, a point along a bundle, or the empty board. */
export type Spot = { place: string } | { bundle: string; at: Point } | { board: Point };
export type Plan = { ops: Op[]; id: string } | { error: string };

const far = (b: Pick<Bundle, "a" | "b">, id: string) => (b.a === id ? b.b : b.a);
const between = (p: Point, q: Point, t: number): Point => ({ x: Math.round(p.x + (q.x - p.x) * t), y: Math.round(p.y + (q.y - p.y) * t) });
const distance = (p: Point, q: Point) => Math.hypot(p.x - q.x, p.y - q.y);

/** How far along `p`–`q` the point nearest to `at` lies, 0 to 1. */
export function along(p: Point, q: Point, at: Point): number {
  const size = (q.x - p.x) ** 2 + (q.y - p.y) ** 2;
  return size ? Math.min(1, Math.max(0, ((at.x - p.x) * (q.x - p.x) + (at.y - p.y) * (q.y - p.y)) / size)) : 0;
}

/** What lies under `at`, within `slack` of it. */
export function landing(all: Place[], h: ViewHarness, at: Point, slack: number): Spot {
  const place = all.map((p) => ({ id: p.id, d: distance(p, at) - (p.end ? 34 : 14) })).filter((p) => p.d <= slack).sort((p, q) => p.d - q.d)[0];
  if (place) return { place: place.id };
  const where = new Map(all.map((p) => [p.id, p]));
  const run = h.bundles.flatMap((b) => {
    const [p, q] = [where.get(b.a), where.get(b.b)];
    if (!p || !q) return [];
    const on = between(p, q, along(p, q, at));
    return [{ id: b.id, on, d: distance(on, at) - girth(b) / 2 }];
  }).filter((r) => r.d <= slack).sort((p, q) => p.d - q.d)[0];
  return run ? { bundle: run.id, at: run.on } : { board: at };
}

/** The drawing an edit was made on, when that is not the layout itself but the layout to scale. */
export interface Scaled { places: Place[]; turns: Turns }

export function layoutDraft(document: SystemDocument, h: ViewHarness, scaled: Scaled | null = null) {
  const next = numberer(document, h.id);
  const own = document.harnesses?.find((x) => x.id === h.id);
  const before = own?.bundles ?? [];
  // Where things are in the layout, and where they are on the drawing at hand.
  const plain = new Map<string, Point>(places(document, h).map((p) => [p.id, { x: p.x, y: p.y }]));
  const where = scaled ? new Map<string, Point>(scaled.places.map((p) => [p.id, { x: p.x, y: p.y }])) : plain;
  // The angle each run has to scale; one that goes elsewhere takes a new one.
  const turns = new Map<string, number>(Object.entries(scaled?.turns ?? Object.fromEntries(before.flatMap((b) => {
    const turn = document.layout?.[`${h.id}/${b.id}`]?.turn;
    return turn === undefined ? [] : [[b.id, turn]];
  }))));
  const [added, gone, moved, dirty] = [new Set<string>(), new Set<string>(), new Set<string>(), new Set<string>()];
  let legs: Bundle[] = before.map((b) => ({ ...b }));
  const endIds = new Set(h.ends.map((e) => e.id));

  const isEnd = (id: string) => endIds.has(id);
  const at = (id: string) => legs.filter((b) => b.a === id || b.b === id);
  // Between other points, or of another length, it no longer runs where it was shaped to.
  const change = (id: string, patch: Partial<Bundle>) => {
    dirty.add(id);
    legs = legs.map((b) => (b.id === id ? { ...b, ...("a" in patch || "b" in patch || "lengthMm" in patch ? { path: undefined } : {}), ...("a" in patch || "b" in patch ? { points: undefined, replaces: undefined } : {}), ...("lengthMm" in patch ? { measured: undefined, estimated: undefined } : {}), ...patch } : b));
  };
  const turned = (id: string, patch: Partial<Bundle>) => { turns.delete(id); change(id, patch); };
  const branch = (p: Point) => {
    const id = next("nodes", "branch");
    added.add(id); moved.add(id);
    if (scaled) {
      const near = [...where].sort(([, a], [, b]) => distance(a, p) - distance(b, p))[0];
      const [on, own] = near ? [near[1], plain.get(near[0])!] : [p, p];
      plain.set(id, { x: Math.round(own.x + p.x - on.x), y: Math.round(own.y + p.y - on.y) });
    }
    where.set(id, { x: Math.round(p.x), y: Math.round(p.y) });
    return id;
  };
  const add = (a: string, b: string, extra: Partial<Bundle> = {}) => { const id = next("bundles"); legs.push({ id, a, b, ...extra }); return id; };

  /** Cuts a run in two at `p`. */
  const cut = (bundle: string, p: Point, id = branch(p)) => {
    const leg = legs.find((b) => b.id === bundle)!;
    const [from, to] = [where.get(leg.a)!, where.get(leg.b)!];
    const t = Math.min(0.95, Math.max(0.05, along(from, to, p)));
    where.set(id, between(from, to, t));
    if (scaled) plain.set(id, between(plain.get(leg.a)!, plain.get(leg.b)!, t));
    moved.add(id);
    const [first, second] = halves(leg, t);
    // Not to scale, where it was cut says nothing of how long each half is.
    const guess = guessed(leg.lengthMm !== undefined && (!scaled || !!leg.estimated));
    const on = add(id, leg.b, { ...second, ...guess });
    if (turns.has(leg.id)) turns.set(on, turns.get(leg.id)!);
    change(leg.id, { b: id, ...first, ...guess });
    return id;
  };
  const resolve = (spot: Spot) => ("place" in spot ? spot.place : "bundle" in spot ? cut(legs.find((b) => b.id === spot.bundle)!.id, spot.at) : branch(spot.board));

  const path = (a: string, b: string): Bundle[] | null => {
    const from = new Map<string, Bundle | null>([[a, null]]);
    const queue = [a];
    while (queue.length) {
      const here = queue.shift()!;
      if (here === b) {
        const out: Bundle[] = [];
        for (let id = b, leg = from.get(id); leg; id = far(leg, id), leg = from.get(id)) out.unshift(leg);
        return out;
      }
      for (const leg of at(here)) if (!from.has(far(leg, here))) { from.set(far(leg, here), leg); queue.push(far(leg, here)); }
    }
    return null;
  };

  /** Takes out a bare branch that no longer branches. */
  const heal = (id: string) => {
    const node = h.nodes.find((n) => n.id === id);
    if (isEnd(id) || (node ? node.kind !== "branch" || node.coverings?.length || node.label : !added.has(id))) return;
    const on = at(id);
    if (on.length > 2) return;
    gone.add(id);
    if (on.length === 2) {
      const [p, q] = on;
      legs = legs.filter((b) => b !== q);
      change(p.id, { [p.a === id ? "a" : "b"]: far(q, id), lengthMm: sum(p.lengthMm, q.lengthMm), coverings: together(p, q), parts: allParts(p, q), ...guessed(p.estimated || q.estimated) });
    } else if (on.length === 1) {
      legs = legs.filter((b) => b !== on[0]);
      heal(far(on[0], id));
    }
  };

  /** Runs that do not meet are gathered into one trunk, each parting from it at both ends. */
  const gather = (runs: Bundle[], middle?: Point): { id: string } => {
    const [first, ...rest] = runs;
    // Every run is read the way round that lies along the first.
    const ways = [{ run: first, from: first.a, to: first.b }, ...rest.map((run) => {
      const [p, q, a, b] = [first.a, first.b, run.a, run.b].map((id) => where.get(id)!);
      return distance(p, a) + distance(q, b) <= distance(p, b) + distance(q, a) ? { run, from: run.a, to: run.b } : { run, from: run.b, to: run.a };
    })];
    const mean = (ids: string[]) => ({ x: ids.reduce((n, id) => n + where.get(id)!.x, 0) / ids.length, y: ids.reduce((n, id) => n + where.get(id)!.y, 0) / ids.length });
    const [start, end] = [mean(ways.map((w) => w.from)), mean(ways.map((w) => w.to))];
    const shift = middle ? { x: middle.x - (start.x + end.x) / 2, y: middle.y - (start.y + end.y) / 2 } : { x: 0, y: 0 };
    const spot = (t: number) => { const p = between(start, end, t); return { x: p.x + shift.x, y: p.y + shift.y }; };
    const [near, away] = [branch(spot(0.3)), branch(spot(0.7))];
    const allKnown = runs.every((b) => b.lengthMm !== undefined);
    const known = allKnown ? Math.floor(Math.min(...runs.map((b) => b.lengthMm!)) * 0.4) : 0;
    const trunk = add(near, away, allKnown ? { lengthMm: known, estimated: true } : {});
    for (const { run, from, to } of ways) {
      const left = allKnown ? run.lengthMm! - known : undefined;
      const half = left === undefined ? undefined : left < 2 ? left / 2 : Math.round(left / 2);
      turned(run.id, { a: from, b: near, lengthMm: half, ...guessed(allKnown) });
      add(away, to, { lengthMm: left === undefined ? undefined : left - half!, ...guessed(allKnown), ...(run.coverings ? { coverings: run.coverings.map((f) => ({ ...f, lengthMm: undefined })) } : {}) });
    }
    return { id: trunk };
  };
  const apart = (runs: Bundle[]) => runs.every((b, i) => runs.slice(0, i).every((o) => !path(o.a, b.a)));

  const draft = {
    /** Draws a run. An end that is joined already leaves where it was; its wires follow. */
    connect(from: Spot, to: Spot, via: Point[] = []): { error: string } | { id: string } {
      if ("place" in from && "board" in to && isEnd(from.place) && at(from.place).length) return { error: "Drop on a bundle or a connector" };
      if ("bundle" in from && "bundle" in to && !via.length) {
        const runs = [to, from].map((s) => legs.find((b) => b.id === s.bundle)!);
        if (runs[0] !== runs[1] && apart(runs)) return gather(runs, to.at);
      }
      const a = resolve(from);
      const b = resolve(to);
      if (a === b) return { error: "Same place" };
      const way = path(a, b);
      if (way && way.length === 1 && !via.length) return { error: "Already joined" };
      if (way && isEnd(a) && isEnd(b)) return { error: `${designator(a)} already runs to ${designator(b)}` };
      const mover = way && !isEnd(a) && isEnd(b) ? b : a;
      const stops = [a, ...via.map(branch), b];
      if (mover === b) stops.reverse();
      const old = way && (mover === a ? way[0] : way[way.length - 1]);
      let id = "";
      stops.slice(1).forEach((stop, i) => {
        if (old && i === 0) { turned(old.id, { a: mover, b: stop, lengthMm: undefined }); id = old.id; }
        else { const made = add(stops[i], stop); id ||= made; }
      });
      if (old && !stops.includes(far(old, mover))) heal(far(old, mover));
      return { id };
    },
    /** A branch in a run, or on the empty board. */
    branch(spot: Spot): { error: string } | { id: string } {
      return "place" in spot ? { error: `${designator(spot.place)} is here` } : { id: resolve(spot) };
    },
    /** Puts an inner part that is on no bundle into one. */
    seat: (id: string, bundle: string, p: Point) => ({ id: cut(bundle, p, id) }),
    /** Runs that leave the same place share its first stretch. */
    merge(ids: string[]): { error: string } | { id: string } {
      const picked = [...new Set(ids.flatMap((id) => { const on = at(id); return isEnd(id) && on.length === 1 ? [on[0].id] : [id]; }))]
        .flatMap((id) => legs.filter((b) => b.id === id));
      if (picked.length < 2) return { error: "Select two bundles or connectors" };
      if (apart(picked)) return gather(picked);
      const shared = [picked[0].a, picked[0].b].find((p) => picked.every((b) => b.a === p || b.b === p));
      if (!shared) return { error: "These bundles do not meet" };
      if (at(shared).length === picked.length && !isEnd(shared)) return { error: "Nothing else leaves here" };
      const start = where.get(shared)!;
      const others = picked.map((b) => where.get(far(b, shared))!);
      const middle = { x: others.reduce((n, p) => n + p.x, 0) / others.length, y: others.reduce((n, p) => n + p.y, 0) / others.length };
      const id = branch(between(start, middle, 0.45));
      const lengths = picked.map((b) => b.lengthMm);
      const allKnown = lengths.every((mm) => mm !== undefined);
      const known = allKnown ? Math.floor(Math.min(...(lengths as number[])) * 0.45) : 0;
      for (const b of picked) turned(b.id, { [b.a === shared ? "a" : "b"]: id, lengthMm: allKnown ? b.lengthMm! - known : undefined, ...guessed(allKnown) });
      add(shared, id, allKnown ? { lengthMm: known, estimated: true } : {});
      // With every run gone from it, the old branch is only a join in the longer stretch.
      heal(shared);
      return { id: at(id).find((b) => !picked.some((p) => p.id === b.id))!.id };
    },
    /** The runs that share a stretch each go their own way from its start. */
    split(bundle: string): { error: string } | { id: string } {
      const leg = legs.find((b) => b.id === bundle);
      const open = leg ? [leg.b, leg.a].filter((id) => (h.nodes.find((n) => n.id === id)?.kind ?? "") === "branch") : [];
      const node = open.sort((p, q) => at(p).length - at(q).length)[0];
      if (!leg || !node || at(node).length < 3) return { error: "Nothing branches off this bundle" };
      const keep = far(leg, node);
      at(node).filter((b) => b.id !== leg.id).forEach((b, i) => turned(b.id, { ...(i ? {} : { parts: allParts(b, leg) }), [b.a === node ? "a" : "b"]: keep, lengthMm: sum(b.lengthMm, leg.lengthMm), ...guessed(b.estimated || leg.estimated) }));
      legs = legs.filter((b) => b.id !== leg.id);
      gone.add(node);
      return { id: keep };
    },
    /** Takes the bundles as they are drawn in CAD. */
    adopt(shaped: CadShaped[], measured: Measured): { error: string } | { id: string } {
      const old = new Map(legs.map((b) => [b.id, b]));
      const fresh = [...new Set(shaped.flatMap((s) => [s.a, s.b]))].filter((id) => !where.has(id));
      // A new branch lies where it cuts a bundle, else among what it joins.
      const next = new Map<string, Point>();
      const cutting = new Set<string>();
      for (const s of shaped) for (const [id, end] of [[s.a, s.b], [s.b, s.a]]) for (const { bundle, share } of s.from) {
        const b = old.get(bundle);
        if (!b || cutting.has(id) || !fresh.includes(id) || share > 0.999 || (b.a !== end && b.b !== end)) continue;
        next.set(id, between(where.get(end)!, where.get(far(b, end))!, Math.min(0.8, Math.max(0.2, share))));
        cutting.add(id);
      }
      const spot = (id: string) => where.get(id) ?? next.get(id);
      for (let pass = 0; pass < 12; pass++) {
        for (const id of fresh.filter((f) => !cutting.has(f))) {
          const around = shaped.flatMap((s) => (s.a === id ? spot(s.b) ?? [] : s.b === id ? spot(s.a) ?? [] : []));
          if (around.length) next.set(id, { x: around.reduce((n, p) => n + p.x, 0) / around.length, y: around.reduce((n, p) => n + p.y, 0) / around.length });
        }
      }
      const named = new Map(fresh.map((id) => [id, branch(next.get(id) ?? { x: 0, y: 0 })]));
      const name = (id: string) => named.get(id) ?? id;
      const used = new Set(shaped.flatMap((s) => [s.a, s.b]));
      for (const b of legs) for (const id of [b.a, b.b]) if (!used.has(id) && !isEnd(id)) gone.add(id);
      legs = [];
      // The other parts of a bundle stay with it, or go to the first one drawn from it.
      const taken = new Map(shaped.map((s) => [s, [] as Bundle[]]));
      for (const b of old.values()) {
        const to = shaped.find((s) => s.id === b.id) ?? shaped.find((s) => s.from.some((f) => f.bundle === b.id));
        if (to) taken.get(to)!.push(b);
      }
      for (const s of shaped) {
        const was = s.id === null ? undefined : old.get(s.id);
        const parts = s.from.flatMap(({ bundle, share }) => { const b = old.get(bundle); return b ? [part(b, share)] : []; });
        // One drawn whole keeps what it had. So does one drawn anew, which still joins the same connectors.
        const whole = s.kept && was && (!parts.length || (s.from.length === 1 && s.from[0].bundle === was.id && s.from[0].share > 0.999));
        const made: Partial<Bundle> = whole ? was : parts.length ? parts.slice(1).reduce((p, q) => ({ lengthMm: sum(p.lengthMm, q.lengthMm), coverings: together(p, q) }), parts[0]) : {};
        const carried = { lengthMm: made.lengthMm, coverings: made.coverings, measured: whole ? was.measured : undefined, estimated: whole ? was.estimated : guessed(made.lengthMm !== undefined && s.from.some((f) => f.share <= 0.999 || old.get(f.bundle)?.estimated)).estimated, path: whole ? was.path : undefined };
        const bundle = { a: name(s.a), b: name(s.b), ...carried, parts: allParts(...taken.get(s)!), ...(s.lengthMm === null ? {} : { lengthMm: s.lengthMm, measured, estimated: undefined, path: s.path ?? undefined, points: undefined, replaces: undefined }) };
        if (was) {
          if (was.a !== bundle.a || was.b !== bundle.b) turns.delete(was.id);
          dirty.add(was.id);
          legs.push({ ...was, ...bundle });
        } else add(bundle.a, bundle.b, { lengthMm: bundle.lengthMm, coverings: bundle.coverings, parts: bundle.parts, measured: bundle.measured, estimated: bundle.estimated, path: bundle.path });
      }
      return { id: [...named.values()][0] ?? shaped.find((s) => !s.kept)?.id ?? "" };
    },
    /** Joins up whatever wires still run between places no bundle links. */
    route() {
      for (const { a, b } of unrouted(h).sort((p, q) => q.wires.length - p.wires.length)) {
        if (joined(legs, a, b)) continue;
        const [loose, to] = at(a).length ? [b, a] : [a, b];
        const tree = new Set([to]);
        for (const id of tree) for (const leg of at(id)) tree.add(far(leg, id));
        const p = where.get(loose)!;
        const spots = legs.filter((leg) => tree.has(leg.a)).map((leg) => {
          const [from, end] = [where.get(leg.a)!, where.get(leg.b)!];
          const on = between(from, end, Math.min(0.75, Math.max(0.25, along(from, end, p))));
          return { leg, on, d: distance(on, p) };
        });
        const branches = [...tree].filter((id) => added.has(id) || h.nodes.some((n) => n.id === id && n.kind === "branch"));
        const near = branches.map((id) => ({ id, d: distance(where.get(id)!, p) })).sort((x, y) => x.d - y.d)[0];
        const run = spots.sort((x, y) => x.d - y.d)[0];
        if (near && (!run || near.d < run.d * 1.6)) add(loose, near.id);
        else if (run) add(loose, cut(run.leg.id, run.on));
        else add(loose, to);
      }
    },
    /** The changes, in an order the engine takes one at a time: a run that moves is lifted before it is put back. */
    ops(): Op[] {
      const bare = (b: Bundle) => JSON.parse(JSON.stringify(b)) as Bundle;
      const was = new Map(before.map((b) => [b.id, b]));
      const now = new Map<string, Bundle>();
      for (const b of legs) now.set(b.id, dirty.has(b.id) || !was.has(b.id) ? bare(b) : b);
      const lifted = before.filter((b) => { const to = now.get(b.id); return !to || to.a !== b.a || to.b !== b.b; });
      const liftedIds = new Set(lifted.map((b) => b.id));
      const nodes = [...added].filter((id) => !gone.has(id));
      const dropped = [...gone].filter((id) => !added.has(id));
      const back = lifted.flatMap((b) => now.get(b.id) ?? []);
      const fresh = [...now.values()].filter((b) => !was.has(b.id));
      const edited = before.filter((b) => dirty.has(b.id) && !liftedIds.has(b.id) && JSON.stringify(bare(b)) !== JSON.stringify(now.get(b.id)));
      const layout = Object.fromEntries([...moved].filter((id) => !gone.has(id)).map((id) => {
        const p = plain.get(id)!;
        return [`${h.id}/${id}`, { ...document.layout?.[`${h.id}/${id}`], lx: p.x, ly: p.y }];
      })) as Record<string, object | null>;
      for (const b of [...back, ...fresh]) {
        const key = `${h.id}/${b.id}`;
        const { turn: was, ...own } = document.layout?.[key] ?? {};
        const [p, q] = [where.get(b.a)!, where.get(b.b)!];
        const turn = turns.get(b.id) ?? (scaled ? degrees(q.x - p.x, q.y - p.y) : undefined);
        if (turn !== undefined) layout[key] = { ...own, turn: tidy(turn) };
        else if (was !== undefined) layout[key] = Object.keys(own).length ? own : null;
      }
      return [
        ...(nodes.length ? [items(h, "nodes", nodes.map((id) => ({ id, kind: "branch" })))] : []),
        ...(lifted.length ? [{ op: "remove-harness-items", harness: h.id, list: "bundles", ids: lifted.map((b) => b.id) }] : []),
        ...edited.map((b) => { const { lengthMm = null, coverings = null, parts = null, measured, estimated, path } = now.get(b.id)!; return setItems(h, "bundles", [b.id], { lengthMm, coverings, ...(parts || b.parts ? { parts } : {}), ...(measured ? { measured } : {}), ...(estimated ? { estimated } : {}), ...(path ? { path } : {}) }); }),
        ...(back.length ? [{ ...items(h, "bundles", back), restore: true }] : []),
        ...(fresh.length ? [items(h, "bundles", fresh)] : []),
        ...(dropped.length ? [{ op: "remove-harness-items", harness: h.id, list: "nodes", ids: dropped }] : []),
        ...(Object.keys(layout).length ? [{ op: "set-layout", items: layout }] : []),
      ];
    },
  };
  return draft;
}

/** One edit of the layout, ready to preview or store. */
export function planned(document: SystemDocument, h: ViewHarness, edit: (draft: ReturnType<typeof layoutDraft>) => { error: string } | { id: string }, scaled: Scaled | null = null): Plan {
  const draft = layoutDraft(document, h, scaled);
  const result = edit(draft);
  return "error" in result ? result : { id: result.id, ops: draft.ops() };
}
