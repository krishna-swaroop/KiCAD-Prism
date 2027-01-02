/** Harnesses in 3D: each bundle as its wires, twists and cables, in its cross section, and what covers them. */
import type { Cable, Fitting, HarnessCad, Housing, NodeKind, Point3, Pose, SceneHarness, SceneItem, SystemScene, ViewBundle, ViewHarness } from "../api";
import { WIRE_COLOURS } from "../harness/model";
import { carried, pointAt } from "./scene";
import { clashing } from "./shaping";

type Rgba = [number, number, number, number];

/** What draws a harness, of the system or of a package in it. Points are in the system's frame. */
export interface Drawn {
  /** `h1`, or `package/h1`. */
  key: string;
  /** Paths the linked design has otherwise than someone shaped them here. */
  theirs?: { id: string; points: Point3[]; radiusMm: number }[];
  bundles: (Pick<ViewBundle, "id" | "a" | "b"> & { lengthMm?: number | null; coverings?: Fitting[] | null; run: ViewBundle["run"] })[];
  cables: { id: string; kind: Cable["kind"]; shielded?: boolean | null }[];
  wires: { id: string; color?: string | null; cable?: string | null; core?: string | null; twist?: string | null; /** The ends it joins. */ at?: string[] }[];
  /** Coverings and the kind of what is not a connector. */
  nodes: { id: string; kind: NodeKind; coverings?: Fitting[] | null }[];
  /** What each connector is on, by its id: it takes its bundles along. */
  holders: ReadonlyMap<string, string>;
  /** What the whole harness is inside of. */
  inside: string | null;
  /** Where a wire's contact is, by `end wire`. */
  contacts: ReadonlyMap<string, Point3>;
  /** The connectors, by end, and which way each is out of what it mates. */
  housings: ReadonlyMap<string, Housing & { normal: Point3 }>;
}

export interface Strand {
  id: string; xMm: number; yMm: number; radiusMm: number; color: Rgba;
  ringMm?: number; layMm?: number; phase?: number;
  endsMm?: (Point3 | null)[];
  cover?: boolean; pattern?: string; trimMm?: [number, number]; reachMm?: [number, number]; wires?: string[];
}

const SHIELD = "S";
const UNSET: Rgba = [0.62, 0.64, 0.67, 1];
const JACKET: Rgba = [0.15, 0.15, 0.16, 1];
const LOOKS: Record<string, { color: Rgba; pattern: string }> = {
  braid: { color: [0.72, 0.73, 0.76, 1], pattern: "braid" },
  sleeve: { color: [0.2, 0.2, 0.22, 1], pattern: "sleeve" },
  "heat-shrink": { color: [0.12, 0.12, 0.13, 1], pattern: "heat-shrink" },
  boot: { color: [0.1, 0.1, 0.11, 1], pattern: "heat-shrink" },
  tape: { color: [0.16, 0.16, 0.17, 1], pattern: "tape" },
};
/** Drawn turns, one for this many diameters: nobody gives a lay. */
const LAY_DIAMETERS = 9;
/** How much of the wires shows between a covering and a connector, or a branch, mm. */
const BARE_MM = { connector: 14, branch: 6 };
/** How far a cable's cores, and its shield, come out of the jacket. */
const STRIPPED_MM = 22;
const SHIELD_OUT_MM = 5;
/** How far what covers a branch or a splice reaches along each bundle. */
const COLLAR_MM = 14;
/** A covering's own thickness. */
const THICK_MM = 0.35;
/** How far a connector's body goes into what it mates, at most. */
const INSERT_MM = 4;
/** The room a drawn path has to turn into once it is out of a connector, mm. */
const TURN_MM = 15;
/** What a bundle's path in the linked design is called, beside its own. */
export const GHOST = "~";
/** A path from the linked design, beside the one from here. */
const THEIRS: Rgba = [0.58, 0.2, 0.92, 1];
const HOUSING: Rgba = [0.24, 0.26, 0.29, 1];

function rgba(color: string | null | undefined): Rgba {
  const hex = color ? WIRE_COLOURS[color] ?? color : null;
  const found = hex && /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  return found ? [...found.slice(1).map((v) => parseInt(v, 16) / 255), 1] as Rgba : UNSET;
}

const length = (points: Point3[]) => points.slice(1).reduce((sum, p, i) => sum + Math.hypot(...p.map((v, k) => v - points[i][k])), 0);

/** How each wire of a twist or cable turns inside the circle it has. */
function turning(ids: string[], d: number): { ringMm: number; radiusMm: number; phase: (i: number) => number } {
  // `n` equal circles round an axis inside a circle of diameter `d`.
  const radiusMm = ids.length > 1 ? d / 2 / (1 + 1 / Math.sin(Math.PI / ids.length)) : d / 2;
  return { radiusMm, ringMm: ids.length > 1 ? d / 2 - radiusMm : 0, phase: (i) => (2 * Math.PI * i) / ids.length };
}

const along = (p: Point3, way: Point3, by: number) => p.map((v, k) => v + way[k] * by) as Point3;

const cross = ([a, b, c]: Point3, [x, y, z]: Point3): Point3 => [b * z - c * y, c * x - a * z, a * y - b * x];
const gap = (p: Point3, q: Point3) => Math.hypot(...p.map((v, k) => v - q[k]));

/** `points` from a connector at their start: straight out of its back until its wires are together, then round to where they
 *  were drawn, unless they leave that way already. */
function outOf(points: Point3[], body: (Housing & { normal: Point3 }) | undefined): Point3[] {
  if (!body) return points;
  const [from, ...rest] = points;
  const ahead = rest[0].reduce((sum, v, k) => sum + (v - from[k]) * body.normal[k], 0);
  if (ahead > 0.97 * gap(rest[0], from)) return points;
  const out = Math.min(body.sizeMm[2] + TURN_MM, length(points) / 3);
  const beyond = rest.findIndex((p) => gap(p, from) > out + TURN_MM);
  const left = rest.slice(beyond < 0 ? -1 : beyond);
  const start = along(from, body.normal, out);
  const corner = along(from, body.normal, out + TURN_MM / 2);
  const bend = [1, 2, 3, 4, 5].map((i) => start.map((v, k) => {
    const s = i / 6;
    return (1 - s) ** 2 * v + 2 * s * (1 - s) * corner[k] + s ** 2 * left[0][k];
  }) as Point3);
  return [from, start, ...bend, ...left];
}

/** Where wires go into a connector nobody has said the contacts of: two rows across it. */
function rowsIn({ atMm, key, sizeMm: [w, tall], normal }: Housing & { normal: Point3 }, wires: string[]): Map<string, Point3> {
  const rows = wires.length > 4 ? 2 : 1;
  const columns = Math.ceil(wires.length / rows);
  const step = (w - 2) / columns;
  const across = cross(normal, key);
  return new Map(wires.map((id, i) => {
    const column = Math.floor(i / rows);
    return [id, along(along(atMm, key, ((columns - 1) / 2 - column) * step), across, rows === 2 ? (i % 2 ? -tall : tall) / 5 : 0)];
  }));
}

/** The connectors of a harness as boxes, but for the `modelled` ones. */
export function harnessBodies(h: Drawn, modelled: ReadonlySet<string> = new Set()) {
  const wiresByEnd = new Map<string, string[]>();
  for (const w of h.wires) {
    for (const endId of w.at ?? []) {
      let list = wiresByEnd.get(endId);
      if (!list) wiresByEnd.set(endId, (list = []));
      list.push(w.id);
    }
  }
  return [...h.housings].flatMap(([id, { atMm, key, sizeMm: [w, tall, out], normal }]) => {
    if (modelled.has(id)) return [];
    const front = along(atMm, normal, -Math.min(INSERT_MM, out * 0.4));
    const on = h.inside ?? h.holders.get(id) ?? null;
    return [{
      id, samplesMm: [...front, ...along(atMm, normal, out)], radiusMm: w / 2, box: { halfMm: tall / 2, acrossMm: along(front, key, 1) }, color: HOUSING,
      nodes: [], ends: [on, on], wires: wiresByEnd.get(id) ?? [], strands: [],
    }];
  });
}

export function harnessSegments(h: Drawn) {
  const wires = new Map(h.wires.map((w) => [w.id, w]));
  const cables = new Map(h.cables.map((c) => [c.id, c]));
  const nodes = new Map(h.nodes.map((n) => [n.id, n]));
  const wiresByEnd = new Map<string, string[]>();
  const wiresByGroup = new Map<string, string[]>();
  const allWiresByGroup = new Map<string, string[]>();
  for (const w of h.wires) {
    const groupId = w.cable ?? w.twist;
    if (groupId) {
      let allList = allWiresByGroup.get(groupId);
      if (!allList) allWiresByGroup.set(groupId, (allList = []));
      allList.push(w.id);
      if (w.core !== SHIELD) {
        let gList = wiresByGroup.get(groupId);
        if (!gList) wiresByGroup.set(groupId, (gList = []));
        gList.push(w.id);
      }
    }
    if (w.core !== SHIELD) {
      for (const endId of w.at ?? []) {
        let eList = wiresByEnd.get(endId);
        if (!eList) wiresByEnd.set(endId, (eList = []));
        eList.push(w.id);
      }
    }
  }
  const rows = new Map([...h.housings].map(([id, body]) => {
    const wired = wiresByEnd.get(id) ?? [];
    return [id, wired.some((w) => h.contacts.has(`${id} ${w}`)) ? new Map<string, Point3>() : rowsIn(body, wired)];
  }));
  return h.bundles.flatMap((bundle) => {
    const { run } = bundle;
    if (!run || run.points.length < 2) return [];
    const ends = [bundle.a, bundle.b];
    const [a, b] = ends.map((id) => h.housings.get(id));
    const points = outOf([...outOf(run.points, a)].reverse(), b).reverse();
    const long = length(points);
    const inset = (connector: number, branch: number) => ends.map((id) => (nodes.has(id) ? branch : connector)) as [number, number];
    const strands: Strand[] = [];
    const cover = (kind: string, at: { x: number; y: number }, radiusMm: number, trimMm: [number, number], more: Partial<Strand> = {}) => {
      const look = LOOKS[kind] ?? LOOKS.sleeve;
      strands.push({ id: "", cover: true, xMm: at.x, yMm: at.y, radiusMm, ...look, trimMm, ...more });
    };
    const wire = (id: string, more: Partial<Strand> & Pick<Strand, "xMm" | "yMm" | "radiusMm">) => {
      const endsMm = ends.map((end) => h.contacts.get(`${end} ${id}`) ?? rows.get(end)?.get(id) ?? null);
      strands.push({ id, color: rgba(wires.get(id)?.color), ...more, ...(endsMm.some(Boolean) ? { endsMm } : {}) });
    };
    for (const member of run.section) {
      const group = cables.get(member.id);
      if (!group) {
        wire(member.id, { xMm: member.x, yMm: member.y, radiusMm: member.d / 2 });
        continue;
      }
      const ids = wiresByGroup.get(group.id) ?? [];
      const jacketed = group.kind === "cable";
      const inner = member.d - (jacketed || group.shielded ? 0.8 : 0);
      const { radiusMm, ringMm, phase } = turning(ids, Math.max(inner, member.d * 0.6));
      ids.forEach((id, i) => wire(id, { xMm: member.x, yMm: member.y, radiusMm, ringMm, layMm: LAY_DIAMETERS * member.d, phase: phase(i) }));
      const back = inset(STRIPPED_MM, 0);
      if (group.shielded) cover("braid", member, member.d / 2 - (jacketed ? 0.12 : 0), back.map((v) => Math.max(0, v - (jacketed ? SHIELD_OUT_MM : 0))) as [number, number], { wires: ids });
      if (jacketed) strands.push({ id: "", cover: true, xMm: member.x, yMm: member.y, radiusMm: member.d / 2, color: JACKET, trimMm: back, wires: ids });
    }
    let radius = run.diameterMm / 2;
    for (const fitting of bundle.coverings ?? []) {
      radius += THICK_MM;
      const room = inset(BARE_MM.connector, BARE_MM.branch);
      const over = fitting.lengthMm && fitting.lengthMm < long - room[0] - room[1] ? (long - fitting.lengthMm) / 2 : null;
      cover(fitting.kind, { x: 0, y: 0 }, radius, over === null ? room : [over, over]);
    }
    ends.forEach((id, end) => {
      const node = nodes.get(id);
      const over = node?.coverings?.map((c) => c.kind) ?? (node && node.kind !== "branch" ? ["heat-shrink"] : []);
      over.forEach((kind, i) => cover(kind, { x: 0, y: 0 }, radius + THICK_MM * (i + 1), [0, 0], { reachMm: end ? [0, COLLAR_MM] : [COLLAR_MM, 0] }));
    });
    const bundleWires: string[] = [];
    for (const m of run.section) {
      if (wires.has(m.id)) bundleWires.push(m.id);
      else if (cables.has(m.id)) {
        const groupWires = allWiresByGroup.get(m.id);
        if (groupWires) bundleWires.push(...groupWires);
      }
    }
    return [{
      id: bundle.id, samplesMm: points.flat(), radiusMm: Math.max(0.3, run.diameterMm / 2), color: UNSET,
      nodes: ends, wires: bundleWires,
      leadMm: ends.map((id) => h.housings.get(id)?.sizeMm[2] ?? 0),
      ends: ends.map((id) => h.inside ?? h.holders.get(id) ?? null), strands,
    }];
  });
}

/** Where the linked design has bundles that were shaped here too: seen through. */
export const harnessGhosts = (h: Drawn) => (h.theirs ?? []).map(({ id, points, radiusMm }) => ({
  id: `${id}${GHOST}`, samplesMm: points.flat(), radiusMm: Math.max(0.3, radiusMm), color: THEIRS, preview: true, nodes: [], wires: [], ends: [null, null], strands: [],
}));

function samePoint3(a: Point3 | null | undefined, b: Point3 | null | undefined): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
}

function sameFittings(a: readonly Fitting[] | null | undefined, b: readonly Fitting[] | null | undefined): boolean {
  if (a === b) return true;
  const la = a?.length ?? 0;
  const lb = b?.length ?? 0;
  if (la !== lb) return false;
  for (let i = 0; i < la; i += 1) {
    if (a![i].kind !== b![i].kind || a![i].lengthMm !== b![i].lengthMm) return false;
  }
  return true;
}

function sameRun(a: ViewBundle["run"], b: ViewBundle["run"]): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  if (a.diameterMm !== b.diameterMm || a.source !== b.source) return false;
  if (a.points.length !== b.points.length || a.section.length !== b.section.length) return false;
  for (let i = 0; i < a.points.length; i += 1) if (!samePoint3(a.points[i], b.points[i])) return false;
  for (let i = 0; i < a.section.length; i += 1) {
    const sa = a.section[i];
    const sb = b.section[i];
    if (sa.id !== sb.id || sa.x !== sb.x || sa.y !== sb.y || sa.d !== sb.d) return false;
  }
  return true;
}

function samePins(a: Record<string, Point3> | undefined, b: Record<string, Point3> | undefined): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  let countA = 0;
  for (const k in a) {
    countA += 1;
    if (!samePoint3(a[k], b[k])) return false;
  }
  let countB = 0;
  for (const _ in b) countB += 1;
  return countA === countB;
}

function sameViewHarness3d(a: ViewHarness, b: ViewHarness): boolean {
  if (a === b) return true;
  if (a.id !== b.id || a.bundles.length !== b.bundles.length || a.wires.length !== b.wires.length
    || a.cables.length !== b.cables.length || a.nodes.length !== b.nodes.length || a.ends.length !== b.ends.length) return false;
  for (let i = 0; i < a.bundles.length; i += 1) {
    const ba = a.bundles[i];
    const bb = b.bundles[i];
    if (ba.id !== bb.id || ba.a !== bb.a || ba.b !== bb.b || ba.lengthMm !== bb.lengthMm || !ba.points !== !bb.points
      || !sameFittings(ba.coverings, bb.coverings) || !sameRun(ba.run, bb.run)) return false;
  }
  for (let i = 0; i < a.cables.length; i += 1) {
    const ca = a.cables[i];
    const cb = b.cables[i];
    if (ca.id !== cb.id || ca.kind !== cb.kind || ca.shielded !== cb.shielded) return false;
  }
  for (let i = 0; i < a.nodes.length; i += 1) {
    const na = a.nodes[i];
    const nb = b.nodes[i];
    if (na.id !== nb.id || na.kind !== nb.kind || !sameFittings(na.coverings, nb.coverings)) return false;
  }
  for (let i = 0; i < a.wires.length; i += 1) {
    const wa = a.wires[i];
    const wb = b.wires[i];
    if (wa.id !== wb.id || wa.color !== wb.color || wa.cable !== wb.cable || wa.core !== wb.core || wa.twist !== wb.twist
      || wa.a.at !== wb.a.at || wa.a.cavity !== wb.a.cavity || wa.b.at !== wb.b.at || wa.b.cavity !== wb.b.cavity) return false;
  }
  for (let i = 0; i < a.ends.length; i += 1) {
    const ea = a.ends[i];
    const eb = b.ends[i];
    if (ea.id !== eb.id || ea.occ !== eb.occ || ea.patch !== eb.patch) return false;
    const aa = ea.at;
    const ab = eb.at;
    if (aa === ab) continue;
    if (!aa || !ab || !samePoint3(aa.normal, ab.normal)) return false;
    const ha = aa.housing;
    const hb = ab.housing;
    if (ha !== hb) {
      if (!ha || !hb || !samePoint3(ha.atMm, hb.atMm) || !samePoint3(ha.key, hb.key) || !samePoint3(ha.sizeMm, hb.sizeMm)) return false;
    }
    if (!samePins(aa.pins, ab.pins)) return false;
  }
  return true;
}

function sameCadShape(a: HarnessCad | undefined, b: HarnessCad | undefined): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  if (a.link?.live !== b.link?.live || a.bundles.length !== b.bundles.length || a.keep?.join() !== b.keep?.join() || a.clashes?.join() !== b.clashes?.join() || a.bundles.some((c, i) => c.state !== b.bundles[i]?.state || (c.state === "changed" && c.path.join() !== b.bundles[i].path.join()))) return false;
  const ba = a.shape?.bundles;
  const bb = b.shape?.bundles;
  if (ba === bb) return true;
  if (!ba || !bb || ba.length !== bb.length) return false;
  for (let i = 0; i < ba.length; i += 1) {
    if (ba[i].id !== bb[i].id || ba[i].kept !== bb[i].kept) return false;
    const pa = ba[i].path;
    const pb = bb[i].path;
    if (pa === pb) continue;
    if (!pa || !pb || pa.length !== pb.length) return false;
    for (let k = 0; k < pa.length; k += 1) if (!samePoint3(pa[k], pb[k])) return false;
  }
  return true;
}

// Single-generation caches: stale whenever a harness's 3D inputs, CAD shaping, or package world pose change.
let prevOwn = new Map<string, { source: ViewHarness; cad: HarnessCad | undefined; drawn: Drawn }>();
let prevPackaged = new Map<string, { sig: string; drawn: Drawn }>();

/** The system's own harnesses. `cad` has those being shaped now, whose paths go before what is saved. */
export function ownHarnesses(harnesses: readonly ViewHarness[], cad: ReadonlyMap<string, HarnessCad> = new Map()): Drawn[] {
  const nextCache = new Map<string, { source: ViewHarness; cad: HarnessCad | undefined; drawn: Drawn }>();
  const out = harnesses.map((h) => {
    const cadH = cad.get(h.id);
    const cached = prevOwn.get(h.id);
    if (cached && sameViewHarness3d(cached.source, h) && sameCadShape(cached.cad, cadH)) {
      nextCache.set(h.id, cached);
      return cached.drawn;
    }
    // What was shaped here since is shown as it is here.
    const mine = new Set([...(cadH?.clashes ?? []), ...(cadH?.keep ?? [])]);
    const differs = new Set(cadH?.bundles.flatMap((c) => (c.state === "changed" ? [c.bundle] : [])));
    const live = new Map(cadH?.shape?.bundles.flatMap((b) => (b.id && b.kept && b.path ? [[b.id, b.path] as const] : [])));
    const endsById = new Map(h.ends.map((e) => [e.id, e]));
    const drawn: Drawn = {
      key: h.id, cables: h.cables, wires: h.wires.map((w) => ({ ...w, at: [w.a.at, w.b.at] })), nodes: h.nodes, inside: null,
      housings: new Map(h.ends.flatMap((e) => (e.at?.housing ? [[e.id, { ...e.at.housing, normal: e.at.normal }] as const] : []))),
      bundles: h.bundles.map((b) => (b.run && live.has(b.id) && !mine.has(b.id) && (!b.points || differs.has(b.id)) ? { ...b, run: { ...b.run, points: live.get(b.id)!, source: "cad" as const } } : b)),
      theirs: h.bundles.flatMap((b) => { const c = clashing(cadH, b.id); return c && c.path.length > 1 ? [{ id: b.id, points: c.path, radiusMm: (b.run?.diameterMm ?? 2) / 2 }] : []; }),
      holders: new Map(h.ends.flatMap((e) => (e.occ ?? e.patch ? [[e.id, (e.occ ?? e.patch)!] as const] : []))),
      contacts: new Map(h.wires.flatMap((w) => [w.a, w.b].flatMap((end) => {
        const at = end.cavity === undefined ? undefined : endsById.get(end.at)?.at?.pins?.[end.cavity];
        return at ? [[`${end.at} ${w.id}`, at] as const] : [];
      }))),
    };
    nextCache.set(h.id, { source: h, cad: cadH, drawn });
    return drawn;
  });
  prevOwn = nextCache;
  return out;
}

const IDENTITY_POSE: Pose = { translationMm: [0, 0, 0], rotation: [0, 0, 0, 1] };

/** The harnesses inside packages, each package where `homes` has it. */
export function packagedHarnesses({ items, harnesses }: Pick<SystemScene, "items" | "harnesses">, homes: ReadonlyMap<string, Pose>): Drawn[] {
  if (!harnesses.length) {
    prevPackaged = new Map();
    return [];
  }
  const at = new Map<string, SceneItem>(items.map((i) => [i.path, i]));
  // Compose each package's parent chain once instead of walking parents per point.
  const worldPoses = new Map<string, Pose>();
  const worldPoseOf = (path: string, seen = new Set<string>()): Pose => {
    const cached = worldPoses.get(path);
    if (cached) return cached;
    const item = at.get(path);
    if (!item) return IDENTITY_POSE;
    const local: Pose = homes.get(path) ?? { translationMm: item.translationMm, rotation: item.rotation };
    const pose = item.parent && !seen.has(item.parent)
      ? carried(local, IDENTITY_POSE, worldPoseOf(item.parent, new Set(seen).add(path)))
      : local;
    worldPoses.set(path, pose);
    return pose;
  };
  const nextCache = new Map<string, { sig: string; drawn: Drawn }>();
  const out = harnesses.map((h: SceneHarness) => {
    const key = `${h.at}/${h.id}`;
    const pose = worldPoseOf(h.at);
    const sig = `${JSON.stringify(h)}\0${JSON.stringify(pose)}`;
    const cached = prevPackaged.get(key);
    if (cached && cached.sig === sig) {
      nextCache.set(key, cached);
      return cached.drawn;
    }
    const zero = pointAt(pose, [0, 0, 0]);
    const turned = (way: Point3): Point3 => {
      const b = pointAt(pose, way);
      return [b[0] - zero[0], b[1] - zero[1], b[2] - zero[2]];
    };
    const drawn: Drawn = {
      key, cables: h.cables, wires: h.wires.map((w) => ({ ...w, at: w.ends.map((e) => e.at) })), nodes: h.nodes, holders: new Map(), inside: h.at.split("/")[0],
      bundles: h.bundles.map((b) => ({ ...b, run: b.run && { ...b.run, points: b.run.points.map((p) => pointAt(pose, p)) } })),
      housings: new Map(h.ends.flatMap((e) => (e.at?.housing ? [[e.id, {
        ...e.at.housing, atMm: pointAt(pose, e.at.housing.atMm), key: turned(e.at.housing.key), normal: turned(e.at.normal),
      }] as const] : []))),
      contacts: new Map(h.wires.flatMap((w) => w.ends.flatMap((end) => (end.pointMm ? [[`${end.at} ${w.id}`, pointAt(pose, end.pointMm)] as const] : [])))),
    };
    nextCache.set(key, { sig, drawn });
    return drawn;
  });
  prevPackaged = nextCache;
  return out;
}
