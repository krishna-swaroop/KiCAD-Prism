/**
 * Patch connectors: where harnesses plug into each other. Putting one into a harness cuts it in two: what is beyond
 * becomes a harness of its own, every wire goes on through one pin, shields go shell to shell, and cables and twists
 * go on past it as their own. Taking it out joins the two again.
 */
import { freeName, nextId, usedIds, type DocumentHarness, type DocumentPatch, type HarnessEnd, type HarnessList, type Op, type SystemDocument, type Through, type ViewBundle, type ViewHarness, type ViewWire, type Wire, type WireEnd, type OtherPart } from "../api";
import { preview } from "../working-copy";
import { HARNESS_LISTS, numberer } from "./edits";
import { tidy } from "./formboard";
import type { Point } from "./geometry";
import { places } from "./layout-model";
import { designator, items, pointName, removeItems, setItems } from "./model";
import { allParts, guessed, halves, sum, together } from "./runs";
import { endsOf, linkOf, sameStretch, stretch } from "./stretches";

/** The least room in the layout from a half to what is next to it, so its bundle can be seen. */
const ROOM = 170;

const bare = <T extends object>(item: T): T => JSON.parse(JSON.stringify(item)) as T;
const placeOf = (e: WireEnd) => `${e.at}/${e.cavity ?? e.land ?? ""}`;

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

/** Groups of places: what `pairs` join is one. */
function groups(pairs: [string, string][]) {
  const up = new Map<string, string>();
  const find = (x: string): string => { const p = up.get(x); return p === undefined || p === x ? x : find(p); };
  for (const [a, b] of pairs) up.set(find(a), find(b));
  return find;
}

/** The next free name of a patch connector: PC1, PC2… */
export const patchName = (document: SystemDocument, id: string) => freeName(designator(id), (document.patches ?? []).map((p) => p.name));

/** `Loom` goes on as `Loom 2`, `Harness 1` as `Harness 2`. */
function nextName(document: SystemDocument, name: string): string {
  const taken = new Set((document.harnesses ?? []).map((h) => h.name));
  const [, stem, number] = /^(.*\S) (\d{1,4})$/.exec(name) ?? [null, name, "1"];
  for (let n = Number(number) + 1; ; n += 1) if (!taken.has(`${stem} ${n}`)) return `${stem} ${n}`;
}

/** The items `ids` name, off `h` and into another harness as they are, with where they are drawn. */
const layoutOf = (document: SystemDocument, from: string, to: string, ids: string[], names: (id: string) => string = (id) => id) => Object.fromEntries(
  ids.flatMap((id) => { const own = document.layout?.[`${from}/${id}`]; return own ? [[`${to}/${names(id)}`, own]] : []; }));

/**
 * Cuts the harness with a patch connector: at `t`, 0 to 1, of `bundle` with every wire in it, or only `wires` where no
 * bundle is given. The bundle's `a` side stays, on half `a`; the rest becomes a new harness on half `b`.
 */
export function patchOps(document: SystemDocument, h: ViewHarness, bundle: ViewBundle | null, t = 0.5, wires?: ViewWire[]): { ops: Op[]; id: string; harness: string } | { error: string } {
  const cut = wires ?? h.wires.filter((w) => bundle?.wires.includes(w.id));
  if (!cut.length) return { error: bundle ? `${designator(bundle.id)} has no wires` : "Select wires" };
  const made = h.cables.find((c) => c.bought && cut.some((w) => w.cable === c.id));
  if (made) return { error: `${designator(made.id)} is bought finished` };
  const own = document.harnesses!.find((x) => x.id === h.id)!;

  // Which side of the cut everything is on. A wire crosses it, and so does a bundle that only cut wires run in.
  const whole = groups([
    ...h.wires.filter((w) => !cut.includes(w)).map((w): [string, string] => [w.a.at, w.b.at]),
    ...h.bundles.filter((b) => b.id !== bundle?.id).map((b): [string, string] => [b.a, b.b]),
  ]);
  const beyond = new Map<string, boolean>(bundle ? [[whole(bundle.a), false], [whole(bundle.b), true]] : [[whole(cut[0].a.at), false]]);
  const forward = new Map<string, boolean>(cut.map((w) => [w.id, bundle ? along(h, w, bundle) : true]));
  for (let waiting = [...cut], size = -1; waiting.length && waiting.length !== size;) {
    size = waiting.length;
    waiting = waiting.filter((w) => {
      const [a, b] = [whole(w.a.at), whole(w.b.at)];
      if (bundle) { if (!beyond.has(a)) beyond.set(a, !forward.get(w.id)); if (!beyond.has(b)) beyond.set(b, forward.get(w.id)!); return false; }
      if (beyond.has(a) && !beyond.has(b)) beyond.set(b, !beyond.get(a));
      else if (beyond.has(b) && !beyond.has(a)) beyond.set(a, !beyond.get(b));
      else if (!beyond.has(a)) { if (size === 1 || waiting[0] === w) { beyond.set(a, false); beyond.set(b, a !== b); } else return true; }
      return false;
    });
  }
  const isFar = (at: string) => beyond.get(whole(at)) ?? false;
  const both = cut.find((w) => isFar(w.a.at) === isFar(w.b.at));
  if (both || (bundle && whole(bundle.a) === whole(bundle.b))) return { error: "Something else joins the two sides" };

  const used = usedIds(document);
  const patch = nextId("pc", used);
  const far = nextId("h", used);
  const next = numberer(document, h.id);
  const nearLinks = own.links.flatMap((s) => {
    const [a, b] = endsOf(document, h, s).map((e) => (e ? isFar(e.id) : false));
    return a && b ? [] : a === b ? [s] : [a ? stretch(s.link, patch, s.to) : stretch(s.link, s.from, patch)];
  });
  const farLinks = own.links.flatMap((s) => {
    const [a, b] = endsOf(document, h, s).map((e) => (e ? isFar(e.id) : false));
    return !a && !b ? [] : a === b ? [s] : [a ? stretch(s.link, s.from, patch) : stretch(s.link, patch, s.to)];
  });
  const crossing = own.links.filter((s) => { const [a, b] = endsOf(document, h, s); return a && b && isFar(a.id) !== isFar(b.id); });
  if (!crossing.length) return { error: "No link joins the two sides" };

  const ends = { near: next("ends", "patch"), far: numberer(document, h.id)("ends", "patch") };
  let cavity = 0;
  const pinOf = new Map(cut.filter((w) => w.core !== "S").map((w) => [w.id, String((cavity += 1))]));
  const at = (wire: ViewWire, side: "near" | "far"): WireEnd => ({ at: ends[side], ...(wire.core === "S" ? { land: "backshell" as const } : { cavity: pinOf.get(wire.id)! }) });
  const parted = cut.map((view) => {
    // A length typed for the whole is true of neither part.
    const { lengthMm: _, ...wire } = bare(own.wires!.find((w) => w.id === view.id)!);
    const [inner, outer] = isFar(view.a.at) ? (["b", "a"] as const) : (["a", "b"] as const);
    return { near: { ...wire, [outer]: at(view, "near") } as Wire, far: { ...wire, [inner]: at(view, "far") } as Wire };
  });

  // A fuse joins its sides, as a splice does.
  const fuses = h.nodes.filter((n) => n.kind === "fuse").map((n): [string, string] => [placeOf({ at: n.id, cavity: "1" }), placeOf({ at: n.id, cavity: "2" })]);
  // Each link's pins take the patch pin their wire has; those with no wire yet take the next.
  const meets = (wires: ViewWire[]) => groups([...wires.filter((w) => w.a.land !== "open" && w.b.land !== "open").map((w): [string, string] => [placeOf(w.a), placeOf(w.b)]), ...fuses]);
  const joined = meets(h.wires.filter((w) => !cut.includes(w)));
  const pins: NonNullable<DocumentPatch["pins"]> = {};
  // A link nobody mapped joins what its wires do. They are about to be cut, so it takes that as its mapping.
  const mappings: Op[] = [];
  const met = meets(h.wires);
  for (const s of crossing) {
    const [a, b] = endsOf(document, h, s) as [ViewHarness["ends"][number], ViewHarness["ends"][number]];
    const link = linkOf(document, s.link)!;
    const wired = () => {
      const on = new Map<string, string>();
      for (const x of b.pins) { const at = met(`${b.id}/${x.number}`); if (!on.has(at)) on.set(at, x.number); }
      // A mapping joins a pin to one other: of several wired together, the first has it.
      return a.pins.flatMap((p) => { const at = met(`${a.id}/${p.number}`), q = on.get(at); return q === undefined || !on.delete(at) ? [] : [[p.number, q]]; });
    };
    const mapped = link.mapping?.kind === "pin-map" ? Object.entries(link.mapping.pinMap)
      : link.mapping ? a.pins.filter((p) => b.pins.some((q) => q.number === p.number)).map((p) => [p.number, p.number]) : wired();
    if (!link.mapping && mapped.length) mappings.push({ op: "set-mapping", id: s.link, mapping: { kind: "pin-map", pinMap: Object.fromEntries(mapped) } });
    // On a patch connector it already passes, a link's pin has that one's number.
    const cavityAt = (end: HarnessEnd, pin: string, mine: string) => (end.patch
      ? Object.entries(document.patches?.find((p) => p.id === end.patch)?.pins ?? {}).find(([, on]) => on.some((x) => x.link === s.link && x.pin === pin))?.[0] : mine);
    for (const [p, q] of mapped) {
      const [x, y] = [cavityAt(a, p, p), cavityAt(b, p, q)];
      const wire = cut.find((w) => pinOf.has(w.id) && [w.a, w.b].some((e) => x !== undefined && joined(placeOf(e)) === joined(`${a.id}/${x}`)))
        ?? cut.find((w) => pinOf.has(w.id) && [w.a, w.b].some((e) => y !== undefined && joined(placeOf(e)) === joined(`${b.id}/${y}`)));
      const pin = wire ? pinOf.get(wire.id)! : String((cavity += 1));
      (pins[pin] ??= []).push({ link: s.link, pin: p });
    }
  }

  const gone = (list: HarnessList) => ((own[list] ?? []) as { id: string; a?: unknown; kind?: string }[]).filter((x) => {
    if (list === "wires") return cut.some((w) => w.id === x.id) || isFar((x as Wire).a.at);
    if (list === "bundles") return x.id === bundle?.id || isFar(x.a as string);
    return isFar(x.id) && x.kind !== "connector" && x.kind !== "patch";
  });
  const farWires = [...(own.wires ?? []).filter((w) => !cut.some((c) => c.id === w.id) && isFar(w.a.at)).map(bare), ...parted.map((p) => p.far)];
  const uses = (list: Wire[]) => new Set(list.flatMap((w) => [w.cable, w.twist]));
  const nearWires = [...(own.wires ?? []).filter((w) => !gone("wires").includes(w)), ...parted.map((p) => p.near)];
  const [first, second] = bundle ? halves(bundle, t) : [];
  const guess = guessed(bundle?.lengthMm !== undefined);
  const run = bundle && own.bundles!.find((b) => b.id === bundle.id)!;
  const farBundles = new Set((own.bundles ?? []).filter((b) => b.id === bundle?.id || isFar(b.a)).map((b) => b.id));
  const content: Partial<DocumentHarness> = {
    defaults: own.defaults ?? {},
    ...noted(own, (at) => at.some((id) => isFar(id) || farBundles.has(id))),
    ends: [...(own.ends ?? []).filter((e) => isFar(e.id)).map(bare), { id: ends.far, kind: "patch", patch, half: "b" }],
    nodes: (own.nodes ?? []).filter((n) => isFar(n.id)).map(bare),
    cables: (own.cables ?? []).filter((c) => uses(farWires).has(c.id)).map(bare),
    bundles: [...(own.bundles ?? []).filter((b) => b.id !== bundle?.id && isFar(b.a)).map(bare), ...(run ? [bare({ ...run, measured: undefined, path: undefined, points: undefined, replaces: undefined, parts: undefined, a: ends.far, b: run.b, ...second, ...guess })] : [])],
    wires: farWires.sort((p, q) => Number(p.id.slice(1)) - Number(q.id.slice(1))),
  };
  const moved = (["ends", "nodes", "bundles"] as const).flatMap((list) => (content[list] ?? []).map((x) => x.id));
  const layout: Record<string, object> = layoutOf(document, h.id, far, moved.filter((id) => id !== bundle?.id));
  if (bundle) {
    const spots = new Map(places(document, h).map((p) => [p.id, p]));
    const [p, q] = [spots.get(bundle.a)!, spots.get(bundle.b)!];
    const size = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    // Each half where the cut is, or further out: what was beyond it is on another drawing now.
    const spot = (from: Point, to: Point, length: number): Point => ({ x: Math.round(from.x + ((to.x - from.x) * Math.max(length, ROOM)) / size), y: Math.round(from.y + ((to.y - from.y) * Math.max(length, ROOM)) / size) });
    const [here, there] = [spot(p, q, size * t), spot(q, p, size * (1 - t))];
    layout[`${h.id}/${ends.near}`] = { lx: here.x, ly: here.y };
    layout[`${far}/${ends.far}`] = { lx: there.x, ly: there.y };
    // To scale, both halves keep the angle the bundle was turned to.
    const turn = document.layout?.[`${h.id}/${bundle.id}`]?.turn;
    if (turn !== undefined) for (const id of [h.id, far]) layout[`${id}/${bundle.id}`] = { turn };
    // Things that were where they fell stay there: what is left would otherwise close up.
    for (const x of spots.values()) layout[`${isFar(x.id) ? far : h.id}/${x.id}`] ??= { ...document.layout?.[`${h.id}/${x.id}`], lx: x.x, ly: x.y };
  }
  // For when the patch connector is taken out again.
  const lengths = Object.fromEntries([...(run && !run.estimated ? [run] : []), ...own.wires!.filter((w) => cut.some((c) => c.id === w.id))]
    .flatMap((x) => (x.lengthMm === undefined ? [] : [[x.id, x.lengthMm]])));
  const left = (own.cables ?? []).filter((c) => uses([...(own.wires ?? [])]).has(c.id) && !uses(nearWires).has(c.id));
  const stays = new Set([bundle?.id, ...cut.map((w) => w.id)]);
  const went = [...(["ends", "nodes", "bundles", "wires"] as const).flatMap((list) => ((own[list] ?? []) as { id: string; a?: unknown }[])
    .filter((x) => !stays.has(x.id) && isFar(list === "wires" ? (x as Wire).a.at : list === "bundles" ? x.a as string : x.id))), ...left].map((x) => x.id);
  const facing = (id: string): Through => { const [a] = endsOf(document, h, crossing.find((s) => s.link === id)!); return { patch, half: isFar(a!.id) ? "b" : "a" }; };
  const ops: Op[] = [
    ...mappings,
    { op: "add-patch", id: patch, name: patchName(document, patch), pinCount: Math.max(1, cavity), cut: { harness: h.id, other: far, items: went, lengths } },
    ...crossing.map((s): Op => {
      const through = [...(linkOf(document, s.link)!.through ?? [])];
      through.splice(s.from === undefined ? 0 : through.findIndex((x) => x.patch === s.from) + 1, 0, facing(s.link));
      return { op: "set-through", id: s.link, through };
    }),
    ...(Object.keys(pins).length ? [{ op: "set-patch-pins", id: patch, pins }] : []),
    ...(["wires", "bundles"] as const).flatMap((list) => (gone(list).length ? [removeItems(h, list, gone(list).map((x) => x.id))] : [])),
    ...(["nodes", "ends"] as const).flatMap((list) => (gone(list).length ? [removeItems(h, list, gone(list).map((x) => x.id))] : [])),
    // What is said of the other half alone goes there.
    { op: "set-harness", id: h.id, links: nearLinks, ...(content.notes || content.pictures ? { notes: [], pictures: [], ...noted(own, (at) => !at.length || at.some((id) => !isFar(id) && (!farBundles.has(id) || id === bundle?.id))) } : {}) },
    ...(run ? [{ ...items(h, "bundles", [bare({ ...run, measured: undefined, path: undefined, points: undefined, replaces: undefined, b: ends.near, ...first, ...guess })]), restore: true }] : []),
    { ...items(h, "wires", parted.map((p) => p.near)), restore: true },
    ...(left.length ? [removeItems(h, "cables", left.map((c) => c.id))] : []),
    { op: "add-harness", id: far, name: nextName(document, h.name), links: farLinks, content },
    ...(Object.keys(layout).length ? [{ op: "set-layout", items: layout }] : []),
  ];
  return { ops, id: ends.near, harness: far };
}

/** The harness's notes and pictures whose items `takes` lets through; nothing where there are none. */
function noted(h: DocumentHarness, takes: (at: string[]) => boolean): Pick<DocumentHarness, "notes" | "pictures"> {
  const [notes, pictures] = [h.notes?.filter((x) => takes(x.at ?? [])), h.pictures?.filter((x) => takes(x.at ?? []))];
  return { ...(notes?.length ? { notes } : {}), ...(pictures?.length ? { pictures } : {}) };
}

/** Notes or pictures of a harness whose items have other ids now. */
const renamed = <T extends { at?: string[] }>(list: T[] | undefined, names: ReadonlyMap<string, string>): T[] =>
  (list ?? []).map((x) => (x.at ? { ...x, at: x.at.flatMap((id) => names.get(id) ?? []) } : x));

/** What both halves say, once, about the items of both. What one says of the whole harness stays apart. `live` are the near half's items. */
function both<T extends { at?: string[] }>(mine: T[] | undefined, theirs: T[], live: ReadonlySet<string>, what: (x: T) => string): T[] {
  const out = [...(mine ?? [])];
  for (const x of theirs) {
    const at = out.findIndex((y) => what(y) === what(x) && !y.at?.length === !x.at?.length);
    if (at < 0) out.push(x);
    else if (x.at?.length) out[at] = { ...out[at], at: [...new Set([...out[at].at!.filter((id) => live.has(id)), ...x.at])] };
  }
  return out;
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

/** Takes a patch connector out: the harnesses on its two halves become one. `lost` wires had nothing to go on to. */
export function joinOps(document: SystemDocument, patch: string): { ops: Op[]; harness: string | null; lost: string[] } | { error: string } {
  const on = (half: "a" | "b") => (document.harnesses ?? []).flatMap((h) => (h.ends ?? []).filter((e) => e.patch === patch && e.half === half).map((end) => ({ h, end })));
  const name = document.patches?.find((p) => p.id === patch)?.name ?? designator(patch);
  const [p, q] = [on("a"), on("b")];
  if (p.length > 1 || q.length > 1) return { error: `${name} joins ${[...p, ...q].map(({ h }) => h.name).join(", ")}` };
  const through = (document.connections ?? []).filter((c) => c.through?.some((t) => t.patch === patch));
  const free: Op[] = [
    ...through.map((c): Op => ({ op: "set-through", id: c.id, through: c.through!.filter((t) => t.patch !== patch) })),
    { op: "remove-patch", id: patch },
  ];
  const [near, far] = p[0] ? [p[0], q[0]] : [q[0], p[0]];
  if (!near) return { ops: free, harness: null, lost: [] };
  if (far?.h.id === near.h.id) return { error: `${near.h.name} is on both halves` };
  const own = near.h;
  const ref = { id: own.id } as ViewHarness;
  const onPatch = (side: typeof near, w: { a: WireEnd; b: WireEnd }) => (["a", "b"] as const).find((s) => w[s].at === side.end.id);
  const mine = (own.wires ?? []).filter((w) => onPatch(near, w));
  const theirs = (far?.h.wires ?? []).filter((w) => onPatch(far, w));
  const cavityOf = (side: typeof near, w: Wire) => w[onPatch(side, w)!].cavity;
  const byCavity = (side: typeof near, wires: Wire[]) => {
    const on = new Map<string | undefined, Wire[]>();
    for (const w of wires) { const cavity = cavityOf(side, w); on.set(cavity, [...(on.get(cavity) ?? []), w]); }
    return on;
  };
  const [myPins, theirPins] = [byCavity(near, mine), byCavity(far!, theirs)];
  for (const cavity of new Set([...myPins.keys(), ...theirPins.keys()])) {
    if (cavity === undefined) continue;
    const [x, y] = [myPins, theirPins].map((side) => side.get(cavity)?.length ?? 0);
    if (x > 1 || y > 1) return { error: `${name} pin ${cavity} has ${x + y} wires` };
  }

  // The links take their way without it.
  const merged = [...own.links, ...(far?.h.links ?? [])].reduce<DocumentHarness["links"]>((out, s) => {
    const way = s.from === patch || s.to === patch;
    if (!way) return [...out, s];
    const [before, after] = [own, far?.h].flatMap((h) => h?.links ?? []).filter((x) => x.link === s.link)
      .reduce<[string | undefined, string | undefined]>(([a, b], x) => [x.to === patch ? x.from : a, x.from === patch ? x.to : b], [undefined, undefined]);
    const one = stretch(s.link, before, after);
    return out.some((x) => sameStretch(x, one)) ? out : [...out, one];
  }, []);
  const runs = [(own.bundles ?? []).filter((b) => [b.a, b.b].includes(near.end.id)), (far?.h.bundles ?? []).filter((b) => [b.a, b.b].includes(far!.end.id))];
  // What was cut off this harness takes the numbers it had here again. Anything else gets a new one: its own may have
  // been another item's here.
  const before = document.patches?.find((x) => x.id === patch)?.cut;
  const was = before?.harness === own.id && before.other === far?.h.id ? before : undefined;
  const used = new Set(HARNESS_LISTS.flatMap((list) => (own[list] ?? []).map((x) => x.id)));
  const ours = (id: string) => !!was?.items?.includes(id) && !used.has(id);
  const stop = (e: HarnessEnd) => (e.patch ? `${e.patch} ${e.half}` : e.occ ? `${e.occ}/${e.conn}` : null);
  const stops = new Set((own.ends ?? []).map(stop));
  const theirEnds = (far?.h.ends ?? []).filter((e) => e.id !== far!.end.id && stop(e) && !stops.has(stop(e)) && ours(e.id)).map(bare);
  const ops: Op[] = [
    ...(mine.length ? [removeItems(ref, "wires", mine.map((w) => w.id))] : []),
    ...(runs[0].length ? [removeItems(ref, "bundles", runs[0].map((b) => b.id))] : []),
    ...(far ? [{ op: "remove-harness", id: far.h.id }] : []),
    { op: "set-harness", id: own.id, links: merged, ...(theirEnds.length ? { ends: theirEnds } : {}) },
  ];
  // The ends the links bring have the numbers this gives them.
  const after = preview(document, ops).harnesses!.find((h) => h.id === own.id)!;
  const fresh = numberer(preview(document, ops), own.id);
  const again = new Set<string>();
  const next = (list: HarnessList, kind: unknown, id: string) => {
    if (!ours(id) || again.has(id)) return fresh(list, kind);
    again.add(id);
    return id;
  };
  const names = new Map<string, string>();
  const kept = new Set((own.ends ?? []).map((e) => e.id));
  const sets: Op[] = [];
  /** Other parts that ends of this harness take over. */
  const more = new Map<string, OtherPart[]>();
  const add = Object.fromEntries(HARNESS_LISTS.map((list) => [list, [] as object[]])) as Record<HarnessList, object[]>;
  for (const e of far?.h.ends ?? []) {
    if (e.id === far!.end.id) continue;
    const { id, kind, occ, conn, patch: other, half, ...rest } = e;
    const same = after.ends?.find((x) => (occ ? x.occ === occ && x.conn === conn : other && x.patch === other && x.half === half));
    names.set(id, same?.id ?? next("ends", kind, id));
    if (!same) add.ends.push({ ...bare(rest), id: names.get(id), kind });
    else if (kept.has(same.id)) { if (rest.parts) more.set(same.id, allParts(same, rest)!); }
    else if (Object.keys(rest).length && !theirEnds.some((x) => x.id === id)) sets.push(setItems(ref, "ends", [same.id], bare(rest)));
  }
  for (const n of far?.h.nodes ?? []) { names.set(n.id, next("nodes", n.kind, n.id)); add.nodes.push({ ...bare(n), id: names.get(n.id) }); }

  const lost: string[] = [];
  const pairs = theirs.filter((w) => cavityOf(far!, w)).flatMap((w) => { const twin = myPins.get(cavityOf(far!, w))?.[0]; return twin ? [[twin, w] as const] : []; });
  // A cable or twist goes on as the one its wires go on in.
  for (const [x, y] of pairs) for (const key of ["cable", "twist"] as const) if (x[key] && y[key] && !names.has(y[key])) names.set(y[key], x[key]);
  for (const w of theirs.filter((x) => !cavityOf(far!, x))) {
    const twin = mine.find((x) => !cavityOf(near, x) && x.cable !== undefined && x.cable === names.get(w.cable ?? "") && !pairs.some(([p1]) => p1 === x));
    if (twin) pairs.push([twin, w]);
  }
  const inner = (far?.h.wires ?? []).filter((w) => !theirs.includes(w));
  for (const c of far?.h.cables ?? []) {
    if (names.has(c.id) || !inner.some((w) => w.cable === c.id || w.twist === c.id)) continue;
    names.set(c.id, next("cables", c.kind, c.id));
    add.cables.push({ ...bare(c), id: names.get(c.id) });
  }
  const over = (e: WireEnd): WireEnd => ({ ...e, at: names.get(e.at) ?? e.at });
  const grouped = (w: Wire) => ({ ...(w.cable ? { cable: names.get(w.cable) } : {}), ...(w.twist ? { twist: names.get(w.twist) } : {}) });
  // Neither part has been given a length of its own since the cut, so what was known of the whole still is.
  const untouched = runs.flat().every((b) => b.lengthMm === undefined || b.estimated);
  const back: Wire[] = [];
  const twins = new Map(pairs);
  for (const w of mine) {
    const twin = twins.get(w);
    if (!twin) { if (w.core !== "S") lost.push(designator(w.id)); continue; }
    // Where it stops at a patch connector put in since, this is only part of the wire.
    const end = far!.h.ends?.find((e) => e.id === twin[onPatch(far!, twin) === "a" ? "b" : "a"].at);
    const entire = twin.id === w.id && !(end?.patch && !was?.items?.includes(end.id));
    const mm = w.lengthMm === undefined && twin.lengthMm === undefined && entire && untouched ? was?.lengths?.[w.id] : sum(w.lengthMm, twin.lengthMm);
    const { lengthMm: _, ...rest } = bare(w);
    back.push({ ...rest, [onPatch(near, w)!]: over(twin[onPatch(far!, twin) === "a" ? "b" : "a"]), ...(mm === undefined ? {} : { lengthMm: mm }) });
  }
  const met = new Set(pairs.map(([, y]) => y));
  for (const w of theirs) if (w.core !== "S" && !met.has(w)) lost.push(designator(w.id));
  for (const w of inner) add.wires.push({ ...bare(w), id: next("wires", undefined, w.id), a: over(w.a), b: over(w.b), ...grouped(w) });

  // One bundle on each side is one bundle again; otherwise they stop where they did, with no wires to carry.
  const [here, there] = runs;
  const outward = (b: { a: string; b: string }, end: string) => (b.a === end ? b.b : b.a);
  const whole = sum(here[0]?.lengthMm, there[0]?.lengthMm);
  const known = untouched && whole !== undefined && whole === was?.lengths?.[here[0].id];
  const one = here.length === 1 && there.length === 1 ? bare({
    ...here[0], measured: undefined, estimated: guessed(!known && (here[0].estimated || there[0].estimated)).estimated, path: undefined, points: undefined, replaces: undefined, a: outward(here[0], near.end.id), b: names.get(outward(there[0], far!.end.id))!,
    lengthMm: whole, coverings: together(here[0], there[0]), parts: allParts(here[0], there[0]),
  }) : null;
  // What was bought with a bundle that goes on nowhere stays with a connector.
  const stray = one ? undefined : allParts(...here, ...there);
  const others = (own.ends ?? []).filter((e) => e.id !== near.end.id);
  const takes = stray && (others.find((e) => here.some((b) => outward(b, near.end.id) === e.id)) ?? others[0]);
  if (takes) more.set(takes.id, allParts({ parts: more.get(takes.id) ?? takes.parts }, { parts: stray })!);
  for (const b of far?.h.bundles ?? []) {
    if (there.includes(b)) continue;
    names.set(b.id, next("bundles", undefined, b.id));
    add.bundles.push({ ...bare(b), id: names.get(b.id), a: names.get(b.a)!, b: names.get(b.b)! });
  }
  const orphaned = (own.cables ?? []).filter((c) => mine.some((w) => w.cable === c.id || w.twist === c.id)
    && ![...(own.wires ?? []).filter((w) => !mine.includes(w)), ...back].some((w) => w.cable === c.id || w.twist === c.id));
  const layout = far ? layoutOf(document, far.h.id, own.id, [...names.keys()].filter((id) => !kept.has(names.get(id)!)), (id) => names.get(id)!) : {};
  const turn = one ? document.layout?.[`${own.id}/${one.id}`]?.turn : undefined;
  if (one && turn !== undefined) layout[`${own.id}/${one.id}`] = { turn: here[0].b === near.end.id ? turn : tidy(turn + 180) };
  // The bundle that was cut is the near half's again.
  const noteNames = new Map([...names, ...(one ? [[there[0].id, one.id!] as const] : [])]);
  const live = new Set([...names.values(), ...HARNESS_LISTS.flatMap((list) => (own[list] ?? []).map((x) => x.id))]);
  const papers = <T extends { at?: string[] }>(near: T[] | undefined, other: T[] | undefined, what: (x: T) => string) => both(near, renamed(other, noteNames), live, what);
  const added = (list: HarnessList): Op[] => {
    const [old, rest] = [add[list].filter((x) => again.has((x as { id: string }).id)), add[list].filter((x) => !again.has((x as { id: string }).id))];
    return [...(old.length ? [{ ...items(ref, list, old), restore: true }] : []), ...(rest.length ? [items(ref, list, rest)] : [])];
  };
  ops.push(
    ...sets,
    ...[...more].map(([id, parts]) => setItems(ref, "ends", [id], { parts })),
    ...(["ends", "nodes", "cables", "bundles"] as const).flatMap((list) => added(list)),
    ...(one ? [{ ...items(ref, "bundles", [one]), restore: true }] : []),
    ...(back.length ? [{ ...items(ref, "wires", back), restore: true }] : []),
    ...added("wires"),
    ...(orphaned.length ? [removeItems(ref, "cables", orphaned.map((c) => c.id))] : []),
    ...free,
    ...(far?.h.notes || far?.h.pictures ? [{ op: "set-harness", id: own.id, notes: papers(own.notes, far.h.notes, (n) => n.text), pictures: papers(own.pictures, far.h.pictures, (p1) => `${p1.file} ${p1.caption ?? ""}`) }] : []),
    ...(Object.keys(layout).length ? [{ op: "set-layout", items: layout }] : []),
  );
  return { ops, harness: own.id, lost };
}

/** Gives a patch connector `pinCount` pins; refused while something is on one that would go. */
export function resizeOps(document: SystemDocument, id: string, pinCount: number): { ops: Op[] } | { error: string } {
  const patch = document.patches!.find((p) => p.id === id)!;
  for (const h of document.harnesses ?? []) {
    const ends = (h.ends ?? []).filter((e) => e.patch === id).map((e) => e.id);
    const lost = (h.wires ?? []).flatMap((w) => [w.a, w.b]).find((e) => ends.includes(e.at) && Number(e.cavity) > pinCount);
    if (lost) return { error: `${pointName(lost)} has a wire` };
  }
  const beyond = Object.keys(patch.pins ?? {}).filter((pin) => Number(pin) > pinCount);
  // Only meant for it: with no wire there, the pin is free again.
  return { ops: [...(beyond.length ? [{ op: "set-patch-pins", id, pins: Object.fromEntries(beyond.map((pin) => [pin, null])) }] : []), { op: "set-patch", id, set: { pinCount } }] };
}

/** Links that go through a patch connector. */
export const patchedLinks = (document: SystemDocument): Set<string> => new Set((document.connections ?? []).filter((c) => c.through?.length).map((c) => c.id));
