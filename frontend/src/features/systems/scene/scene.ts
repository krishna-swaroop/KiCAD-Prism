/** What the 3D view draws: the system's scene, with what the page and the linked CAD design have moved since. */
import { harnessBodies, harnessGhosts, harnessSegments, type Drawn } from "./harness";
import type { Handle } from "./shaping";
import type { Bounds, CadPlace, Op, Point3, Pose, SceneItem, SceneMate, Spot, SystemCad, SystemDocument, SystemModel, SystemScene } from "../api";

type Matrix = number[];

const IDENTITY: Matrix = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
/** glTF has Y up; the scene has Z up. */
const Y_UP: Matrix = [1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1];
/** The engine's size for something whose own is not known, mm. */
const UNKNOWN = { minMm: [0, 0, 0], maxMm: [50, 50, 1.6] };
const NEAR_MM = 0.01;
/** As `1 - |q·r|`: two hundredths of a degree. The link compares the same way. */
const NEAR_TURN = 1e-8;

/** Column-major. */
export function matrixOf({ translationMm: t, rotation: [x, y, z, w] }: Pose): Matrix {
  return [
    1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 0,
    2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 0,
    2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y), 0,
    t[0], t[1], t[2], 1,
  ];
}

export function samePose(a: Pose, b: Pose): boolean {
  const turn = Math.abs(a.rotation.reduce((sum, v, i) => sum + v * b.rotation[i], 0));
  return a.translationMm.every((v, i) => Math.abs(v - b.translationMm[i]) <= NEAR_MM) && 1 - turn <= NEAR_TURN;
}

const times = ([ax, ay, az, aw]: Pose["rotation"], [bx, by, bz, bw]: Pose["rotation"]): Pose["rotation"] => [
  aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz,
];

/** Where `pose` has a point of its own frame. */
export function pointAt({ translationMm: t, rotation: q }: Pose, [x, y, z]: Pose["translationMm"]): Pose["translationMm"] {
  const [px, py, pz] = times(times(q, [x, y, z, 0]), [-q[0], -q[1], -q[2], q[3]]);
  return [px + t[0], py + t[1], pz + t[2]];
}

/** Where something at `pose` goes when the part it goes with moves from `was` to `now`. */
export function carried(pose: Pose, was: Pose, now: Pose): Pose {
  const [x, y, z, w] = was.rotation;
  const back: Pose["rotation"] = [-x, -y, -z, w];
  const local = pointAt({ translationMm: [0, 0, 0], rotation: back }, pose.translationMm.map((v, i) => v - was.translationMm[i]) as Pose["translationMm"]);
  return { translationMm: pointAt(now, local), rotation: times(now.rotation, times(back, pose.rotation)) };
}

/** A world point and direction, as the thing at `pose` has them. */
export function spotIn({ translationMm: t, rotation: [x, y, z, w] }: Pose, pointMm: Spot["pointMm"], normal: Spot["normal"]): Spot {
  const back: Pose = { translationMm: [0, 0, 0], rotation: [-x, -y, -z, w] };
  const tidy = (v: Spot["pointMm"], to: number) => v.map((n) => Math.round(n * to) / to + 0) as Spot["pointMm"];
  return { pointMm: tidy(pointAt(back, pointMm.map((v, i) => v - t[i]) as Spot["pointMm"]), 1e3), normal: tidy(pointAt(back, normal), 1e6) };
}

/** A point of a thing's own frame, as the viewer names the points of its model: metres, with Y up. */
export function viewerPoint([x, y, z]: Spot["pointMm"], up: SystemModel["up"]): [number, number, number] {
  return up === "y" ? [x / 1000, y / 1000, z / 1000] : [x / 1000, -z / 1000, y / 1000];
}

/** `pose` turned a quarter about one of the system's axes, where it stands. */
export function quarterTurn(pose: Pose, axis: 0 | 1 | 2): Pose {
  const [ax, ay, az, aw] = [0, 1, 2].map((i) => (i === axis ? Math.SQRT1_2 : 0)).concat(Math.SQRT1_2);
  const [x, y, z, w] = pose.rotation;
  return { translationMm: pose.translationMm, rotation: [
    aw * x + ax * w + ay * z - az * y, aw * y - ax * z + ay * w + az * x, aw * z + ax * y - ay * x + az * w, aw * w - ax * x - ay * y - az * z,
  ] };
}

const poseOf = ({ translationMm, rotation }: Pose): Pose => ({ translationMm, rotation });

/** Where Prism has each of the system's own things: a pose just set stands in for the scene until it is read again. */
export function ownPoses(scene: SystemScene, document: SystemDocument): Map<string, Pose> {
  const present = new Set([...(document.occurrences ?? []), ...(document.bodies ?? []), ...(document.patches ?? [])].map((o) => o.id));
  return new Map(scene.items.filter((i) => !i.parent && present.has(i.path)).map((i) => [i.path, poseOf(document.poses?.[i.path] ?? i)]));
}

/** What the linked design has and Prism does not: places and shapes by id, and `added`, the design's own parts. */
export interface CadChanges { moved: Map<string, Pose>; reshaped: Map<string, SystemModel>; added: CadPlace[] }
export const NO_CHANGES: CadChanges = { moved: new Map(), reshaped: new Map(), added: [] };

/** What Prism had when the design last caught up with it. */
export interface Settled { etag: string; poses: ReadonlyMap<string, Pose> }

/**
 * A move made in Prism takes a moment to reach the design, which reports the old place until then. So a place
 * counts as the design's only where Prism's has stayed what it was when the design last caught up.
 */
export function cadChanges(own: ReadonlyMap<string, Pose>, cad: SystemCad | null | undefined, settled: Settled | null, document: SystemDocument): CadChanges {
  if (!cad?.link?.live || !settled) return NO_CHANGES;
  const models = new Map(document.bodies?.map((b) => [b.id, b.model]));
  const moved = new Map<string, Pose>();
  const reshaped = new Map<string, SystemModel>();
  const added: CadPlace[] = [];
  for (const item of cad.items) {
    const here = own.get(item.id);
    const then = settled.poses.get(item.id);
    if (here && then && samePose(here, then) && !samePose(here, item)) moved.set(item.id, poseOf(item));
    const model = models.get(item.id);
    if (here && item.model && model && model !== item.model.key) reshaped.set(item.id, item.model);
    if (!here && item.model && !document.retiredIds?.includes(item.id)) added.push(item);
  }
  return { moved, reshaped, added };
}

/** How many things the design has changed. */
export const changeCount = ({ moved, reshaped, added }: CadChanges) => new Set([...moved.keys(), ...reshaped.keys()]).size + added.length;

/** Each thing the design has otherwise, by name. A part only the design has cannot be gone to yet. */
export function waitingChanges({ moved, reshaped, added }: CadChanges, names: ReadonlyMap<string, string>): { key: string; id: string | null; name: string; what: string }[] {
  return [
    ...[...new Set([...moved.keys(), ...reshaped.keys()])].map((id) => ({
      key: id, id, name: names.get(id) ?? id, what: moved.has(id) && reshaped.has(id) ? "Moved, new shape" : moved.has(id) ? "Moved" : "New shape",
    })),
    ...added.map((p) => ({ key: p.id, id: null, name: p.name || "Part", what: "New" })),
  ];
}

/** The ops that take everything from the design. */
export function takeChanges(changes: CadChanges, cad: SystemCad): Op[] {
  const measured = { tool: cad.link!.tool, design: cad.link!.design };
  const items = [...changes.moved, ...changes.added.map((p) => [p.id, poseOf(p)] as const)];
  return [
    ...[...changes.reshaped].map(([id, model]) => ({ op: "set-body", id, model: model.key })),
    ...changes.added.map((p) => ({ op: "add-body", id: p.id, name: p.name || "Part", model: p.model!.key })),
    ...(items.length ? [{ op: "set-poses", items: Object.fromEntries(items.map(([id, pose]) => [id, { ...pose, measured }])) }] : []),
  ];
}

/** What a harness connector's model is called in the scene: `mate:h1/c2`. */
export const MATE = "mate:";

const cross = ([a, b, c]: Point3, [x, y, z]: Point3): Point3 => [b * z - c * y, c * x - a * z, a * y - b * x];
const multiply = (a: Matrix, b: Matrix): Matrix => b.map((_, i) => [0, 1, 2, 3].reduce((sum, k) => sum + a[k * 4 + (i % 4)] * b[i - (i % 4) + k], 0));

/** A rigid matrix's inverse. */
function inverse(m: Matrix): Matrix {
  const back = (i: number) => -(m[12] * m[i * 4] + m[13] * m[i * 4 + 1] + m[14] * m[i * 4 + 2]);
  return [m[0], m[4], m[8], 0, m[1], m[5], m[9], 0, m[2], m[6], m[10], 0, back(0), back(1), back(2), 1];
}

/** The harness connectors whose part has a 3D model, each on what it mates. */
export function matePlaces(mates: readonly SceneMate[], harnesses: readonly Drawn[], homes: ReadonlyMap<string, Pose>) {
  return mates.flatMap((mate) => {
    const h = harnesses.find((d) => d.key === mate.harness);
    const body = h?.housings.get(mate.end);
    const on = h?.inside ?? h?.holders.get(mate.end);
    const home = on ? homes.get(on) : undefined;
    if (!body || !on || !home) return [];
    // Its Z goes into what it mates; its pin 1 is at -X.
    const x = body.key.map((v) => -v) as Point3;
    const z = body.normal.map((v) => -v) as Point3;
    const world = [...x, 0, ...cross(z, x), 0, ...z, 0, ...body.atMm, 1];
    return [{ ...mate, on, localMatrix: multiply(inverse(matrixOf(home)), world) }];
  });
}

/** A model's box in its file's own frame: drawn while the file loads, so the part can be picked at once. */
const fileBounds = ({ up, boundsMm: { minMm: a, maxMm: b } }: SystemModel): Bounds =>
  up === "y" ? { minMm: [a[0], a[2], -b[1]], maxMm: [b[0], b[2], -a[1]] } : { minMm: a, maxMm: b };

/** What the viewer leaves out for now: whole things by id, and parts on a board by the board's path. */
export interface Hidden { things: ReadonlySet<string>; parts: ReadonlyMap<string, readonly string[]> }
export const NOTHING_HIDDEN: Hidden = { things: new Set(), parts: new Map() };

export function hiddenCount({ things, parts }: Hidden): number {
  return things.size + [...parts].reduce((n, [path, refs]) => n + (things.has(path.split("/")[0]) ? 0 : refs.length), 0);
}
export const hidePart = (hidden: Hidden, path: string, part: string): Hidden => ({ ...hidden, parts: new Map(hidden.parts).set(path, [...new Set([...(hidden.parts.get(path) ?? []), part])]) });
export const hideThings = (hidden: Hidden, ids: Iterable<string>): Hidden => ({ ...hidden, things: new Set([...hidden.things, ...ids]) });

/** The harnesses that still join something on show, without the connectors of what is hidden. */
export function harnessesShown(harnesses: readonly Drawn[], { things }: Hidden): readonly Drawn[] {
  if (!things.size) return harnesses;
  return harnesses.flatMap((h) => {
    if (h.inside) return things.has(h.inside) ? [] : [h];
    const on = [...new Set(h.holders.values())];
    const left = on.filter((id) => !things.has(id));
    if (left.length === on.length) return [h];
    return left.length < 2 ? [] : [{ ...h, housings: new Map([...h.housings].filter(([end]) => !things.has(h.holders.get(end) ?? ""))) }];
  });
}

type HarnessSegment = ReturnType<typeof harnessBodies>[number] | ReturnType<typeof harnessSegments>[number] | ReturnType<typeof harnessGhosts>[number];
// Per-harness descriptor entry cache keyed on the immutable Drawn object + modelled connector end keys.
// Stale whenever a harness's Drawn object is replaced (view/CAD/hide change) or its modelled mate ends change.
const harnessEntryCache = new WeakMap<Drawn, { modelledKey: string; entry: { harness: string; segments: HarnessSegment[] } }>();

/** The scene as `<prism-semantic-viewer mode="system">` takes it. */
export function sceneDescriptor(scene: SystemScene, own: ReadonlyMap<string, Pose>, changes: CadChanges, names: ReadonlyMap<string, string>, canMove: boolean, all: readonly Drawn[] = [], homes: ReadonlyMap<string, Pose> = new Map(), hidden: Hidden = NOTHING_HIDDEN, shaping: { harness: string; handles: Handle[] } | null = null) {
  const harnesses = harnessesShown(all, hidden);
  const draw = (item: Pick<SceneItem, "path" | "parent" | "kind" | "name" | "boundsMm" | "restricted" | "asset" | "model" | "opened">, pose: Pose) => {
    const matrix = matrixOf(pose);
    const group = item.kind === "package" && item.opened;
    const label = names.get(item.path) ?? item.name;
    return {
      pickSurface: Boolean(item.model),
      // Where the harnesses have it, while it is on its way elsewhere.
      ...(!item.parent && homes.has(item.path) ? { harnessMatrix: matrixOf(homes.get(item.path)!) } : {}),
      path: item.path, label, displayPath: label, worldMatrix: matrix, restricted: item.restricted, explode: null,
      // The viewer draws the model of a body only.
      kind: item.kind === "body" || item.model ? "body" : item.kind === "board" ? "board" : "entry",
      assetId: item.asset && `at:${item.path}`, boundsMm: item.boundsMm ?? (item.kind === "body" ? null : UNKNOWN),
      ...(group ? { group: true } : item.kind !== "board" && item.kind !== "body" && !item.model ? { standIn: "missing" as const } : {}),
      ...(hidden.parts.has(item.path) ? { hiddenParts: hidden.parts.get(item.path) } : {}),
      ...(item.parent ? { parent: item.parent, localMatrix: matrix } : canMove ? { movable: true, pose: { ...pose, source: "manual" } } : {}),
      ...(item.model ? { model: { glbKey: item.model.key, url: item.model.url, matrixMm: item.model.up === "y" ? Y_UP : IDENTITY, boundsMm: fileBounds(item.model) } } : {}),
    };
  };
  const shown = scene.items.filter((i) => own.has(i.path.split("/")[0]));
  const seen = (path: string) => !hidden.things.has(path.split("/")[0]);
  const assets = new Map(scene.assets.map((a) => [a.id, a]));
  const mates = matePlaces(scene.mates, harnesses, homes).filter((m) => own.has(m.on));
  const modelledByHarness = new Map<string, string[]>();
  for (const m of mates) {
    let list = modelledByHarness.get(m.harness);
    if (!list) modelledByHarness.set(m.harness, (list = []));
    list.push(m.end);
  }
  return {
    schema: "prism.system_scene.a0",
    occurrences: [
      ...shown.filter((item) => seen(item.path)).map((item) => draw({ ...item, model: changes.reshaped.get(item.path) ?? item.model }, item.parent ? item : changes.moved.get(item.path) ?? own.get(item.path)!)),
      ...changes.added.map((p) => draw({ path: p.id, parent: null, kind: "body", name: p.name, boundsMm: null, restricted: false, asset: null, model: p.model, opened: false }, p)),
      ...mates.map(({ harness, end, model, matrixMm, on, localMatrix }) => ({
        path: `${MATE}${harness}/${end}`, label: model.name, displayPath: model.name, worldMatrix: localMatrix, localMatrix, parent: on, restricted: false, explode: null,
        kind: "body", assetId: null, pickSurface: false, boundsMm: null, model: { glbKey: model.key, url: model.url, matrixMm, boundsMm: model.boundsMm },
      })),
    ],
    // The viewer draws a board asset in one place, so two copies of a board are two assets of one bundle.
    // A hidden board stays loaded.
    assets: shown.flatMap((item) => {
      const asset = item.asset ? assets.get(item.asset) : null;
      return asset ? [{ assetId: `at:${item.path}`, status: asset.status, bundleUrl: asset.bundleUrl, bundleToBoard: null }] : [];
    }),
    harnesses: harnesses.map((h) => {
      const drawn = (entry: { harness: string; segments: HarnessSegment[] }) => (shaping?.harness === h.key ? { ...entry, handles: shaping.handles } : entry);
      const modelledEnds = modelledByHarness.get(h.key);
      const modelledKey = modelledEnds ? modelledEnds.join("\0") : "";
      const cached = harnessEntryCache.get(h);
      if (cached && cached.modelledKey === modelledKey) return drawn(cached.entry);
      const entry = {
        harness: h.key,
        segments: [...harnessBodies(h, modelledEnds ? new Set(modelledEnds) : undefined), ...harnessSegments(h), ...harnessGhosts(h)],
      };
      harnessEntryCache.set(h, { modelledKey, entry });
      return drawn(entry);
    }),
  };
}
