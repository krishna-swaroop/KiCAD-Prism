/**
 * The system's 3D scene (P3-04) as the `prism.system_scene.a0` descriptor that
 * `<prism-semantic-viewer mode="system">` draws (D58). A board draws from its
 * design bundle, its parts through the board's component path; any other body
 * is a model occurrence: the viewer loads each model key's GLB once and draws
 * all its bodies as instances of it, at `matrix × toBody`.
 */
import type { PrismSystemHarnessClash } from "@/types/prism-semantic-viewer";

import type { ConnectionEnd, DocumentHarness, HarnessCovering, DocumentPathway, Matrix4, Point3, SceneBody, SystemScene, SystemView, ViewConnection, ViewFinding, ViewHarness } from "../api";
import { matrixToQuat, type QuatPose, relativeMatrix } from "./pose";
import { endPins, offNet, sectionStrands, type DescriptorStrand } from "./strands";
/** The viewer's colour for a bundle with no covering (harness-descriptor.js DEFAULT_HARNESS_COLOR). */
const BUNDLE_COLOR: [number, number, number, number] = [0.96, 0.62, 0.04, 1];
type Vec3 = [number, number, number];
type Rgba = [number, number, number, number];

export const SYSTEM_SCENE_SCHEMA = "prism.system_scene.a0";

export interface DescriptorOccurrence {
  path: string;
  label: string;
  kind: "body";
  assetId: null;
  /** The model the viewer instances: one renderer per `glbKey`, read from `url`. */
  model: { glbKey: string; url: string; matrixMm: Matrix4; boundsMm: null };
  /** Body → root frame, mm. */
  worldMatrix: Matrix4;
  boundsMm: null;
  restricted: false;
  /** A free or unplaced top-level body: the gizmo moves it. */
  movable: boolean;
  /** Where it sits, for the gizmo; only on movable bodies. */
  pose?: QuatPose & { source: "default" };
  explode: null;
  /** Inside a package: the package's path, and the body in the package's frame (V2's entry contents). */
  parent?: string;
  localMatrix?: Matrix4;
  /** A mated body: the anchor of its mated group, which Move takes and which it follows (V2's group root). */
  moveWith?: string;
  /** Optional model opacity (0..1), e.g. for ghosted reference mechanical structures. */
  opacity?: number;
  /** Optional visibility flag (false hides the body from rendering & picking). */
  visible?: boolean;
}

/** A user-attached mechanical reference structure (chassis / spacecraft CAD GLB) shown in the 3D tab. */
export interface ReferenceStructure {
  id: string;
  name: string;
  url: string;
  opacity: number;
  visible: boolean;
  /** Scale factor from GLB units to mm (1000 for glTF standard metres, 1 for mm-authored GLBs). */
  scaleToMm: number;
  offsetMm: [number, number, number];
}

/** A package: V2's group entry. It draws nothing itself; its contents follow it as its children. */
export interface DescriptorEntry {
  path: string;
  label: string;
  kind: "entry";
  group: true;
  assetId: null;
  worldMatrix: Matrix4;
  boundsMm: null;
  restricted: false;
  movable: boolean;
  pose?: QuatPose & { source: "default" };
  explode: null;
  parent?: string;
  localMatrix?: Matrix4;
  /** A mated body: the anchor of its mated group, which Move takes and which it follows (V2's group root). */
  moveWith?: string;
  /** Optional model opacity (0..1), e.g. for ghosted reference mechanical structures. */
  opacity?: number;
  /** Optional visibility flag (false hides the body from rendering & picking). */
  visible?: boolean;
}

/** A user-attached mechanical reference structure (chassis / spacecraft CAD GLB) shown in the 3D tab. */
export interface ReferenceStructure {
  id: string;
  name: string;
  url: string;
  opacity: number;
  visible: boolean;
  /** Scale factor from GLB units to mm (1000 for glTF standard metres, 1 for mm-authored GLBs). */
  scaleToMm: number;
  offsetMm: [number, number, number];
}

/**
 * A board body, drawn from its design bundle at the body's matrix (the viewer seats its top surface at z 0).
 * Its parts come with the bundle, instanced and loaded on approach within the GPU budget (SB2-86/87), as in V2.
 */
export interface DescriptorBoard {
  path: string;
  label: string;
  kind: "board";
  assetId: string;
  worldMatrix: Matrix4;
  boundsMm: null;
  restricted: false;
  movable: boolean;
  pose?: QuatPose & { source: "default" };
  explode: null;
  parent?: string;
  localMatrix?: Matrix4;
  /** A mated body: the anchor of its mated group, which Move takes and which it follows (V2's group root). */
  moveWith?: string;
  /** Optional model opacity (0..1), e.g. for ghosted reference mechanical structures. */
  opacity?: number;
  /** Optional visibility flag (false hides the body from rendering & picking). */
  visible?: boolean;
}

/** A user-attached mechanical reference structure (chassis / spacecraft CAD GLB) shown in the 3D tab. */
export interface ReferenceStructure {
  id: string;
  name: string;
  url: string;
  opacity: number;
  visible: boolean;
  /** Scale factor from GLB units to mm (1000 for glTF standard metres, 1 for mm-authored GLBs). */
  scaleToMm: number;
  offsetMm: [number, number, number];
}

/** One board occurrence's design bundle (V2: an analytic board draws one placement of its asset). */
export interface DescriptorAsset {
  assetId: string;
  status: "ready";
  bundleUrl: string;
  bundleToBoard: null;
}

/** One harness's tubes and handles (viewer CONTRACTS §16.6), world mm. */
export interface DescriptorHarness {
  harness: string;
  segments: { id: string; samplesMm?: number[]; radiusMm: number; selected: boolean; preview?: boolean;
    color?: Rgba; pattern?: HarnessCovering["kind"];
    /** The bodies its two ends hang on (null at a node): the viewer carries those ends while a body moves. */
    ends?: [string | null, string | null];
    /** Its wires, drawn one tube each in place of the bundle tube (F21). */
    strands?: DescriptorStrand[];
    /** The anchors and waypoints the viewer derives rounded tube samples from (tube-path.js). */
    pathMm?: Vec3[]; normals?: [Vec3 | null, Vec3 | null];
    /** Straight connector exit stub length, mm. */
    exitMm?: number;
    /** Minimum allowable bend radius (mm) for live crimson MBR violation arc overlays. */
    minBendRadiusMm?: number }[];
  handles: { id: string; kind: "waypoint" | "branch-point"; positionMm: [number, number, number]; selected: boolean }[];
  flags?: { id: string; kind: "bend" | "clearance"; atMm: Vec3; label: string }[];
}

export interface SystemSceneDescriptor {
  schema: typeof SYSTEM_SCENE_SCHEMA;
  occurrences: (DescriptorOccurrence | DescriptorBoard | DescriptorEntry)[];
  assets: DescriptorAsset[];
  harnesses: DescriptorHarness[];
  showHarnesses: boolean;
}

/** A tube's drawn radius, mm: a display size, not a bundle OD. */
export const TUBE_RADIUS_MM = 1.5;

/** The descriptor id the pathways draw under. */
export const PATHWAYS = "@pathways";
/** The descriptor id unrouted 3D logical airwires draw under. */
export const AIRWIRES = "@airwires";

/** A covered bundle draws thicker, in its covering's colour and pattern (the viewer shades the weave, wrap or ribs). */
const COVERINGS: Record<HarnessCovering["kind"], { scale: number; color: [number, number, number, number] }> = {
  sleeve: { scale: 1.3, color: [0.2, 0.2, 0.22, 1] },
  "heat-shrink": { scale: 1.2, color: [0.12, 0.12, 0.13, 1] },
  tape: { scale: 1.15, color: [0.16, 0.16, 0.17, 1] },
  conduit: { scale: 1.7, color: [0.26, 0.27, 0.29, 1] },
  braid: { scale: 1.3, color: [0.72, 0.73, 0.76, 1] },
};

/** A tube's radius and colour for its covering; the plain tube without one. */
export function coveringLook(covering: HarnessCovering | null | undefined, packedMm?: number | null):
  { radiusMm: number; color?: [number, number, number, number]; pattern?: HarnessCovering["kind"] } {
  const look = covering ? COVERINGS[covering.kind] : undefined;
  // A known section gives the bundle its true size; the display size stands in without one.
  const radiusMm = packedMm && packedMm > 0 ? packedMm / 2 : TUBE_RADIUS_MM;
  return look && covering
    ? { radiusMm: radiusMm * look.scale, color: look.color, pattern: covering.kind }
    : { radiusMm };
}

/** The pathways (R4) as thin grey/indigo tubes through their points, with draggable handles in Pathway mode and live sketch preview. */
export function pathwayDescriptor(
  pathways: DocumentPathway[],
  options: { selected?: string | null; editableHandles?: boolean; sketchPoints?: readonly Point3[] } = {},
): DescriptorHarness[] {
  const segments: DescriptorHarness["segments"] = [];
  const handles: DescriptorHarness["handles"] = [];
  for (const p of pathways) {
    if (p.points.length < 2) continue;
    const isSel = options.selected === `${PATHWAYS}/${p.id}`;
    segments.push({
      id: p.id,
      samplesMm: p.points.flatMap((q) => [q.x, q.y, q.z]),
      radiusMm: TUBE_RADIUS_MM / 2,
      selected: isSel,
      color: [0.46, 0.54, 0.72, 0.85],
    });
    if (options.editableHandles) {
      p.points.forEach((q, idx) => {
        const hid = waypointId(p.id, idx);
        handles.push({
          id: hid,
          kind: "waypoint",
          positionMm: [q.x, q.y, q.z],
          selected: options.selected === `${PATHWAYS}/${hid}`,
        });
      });
    }
  }
  const sketch = options.sketchPoints ?? [];
  if (sketch.length >= 2) {
    segments.push({
      id: "@sketch",
      samplesMm: sketch.flatMap((q) => [q.x, q.y, q.z]),
      radiusMm: TUBE_RADIUS_MM * 0.55,
      selected: false,
      preview: true,
      color: [0.38, 0.45, 0.96, 0.95],
    });
  }
  if (options.editableHandles && sketch.length > 0) {
    sketch.forEach((q, idx) => {
      handles.push({
        id: `@sketch:${idx}`,
        kind: "waypoint",
        positionMm: [q.x, q.y, q.z],
        selected: idx === sketch.length - 1,
      });
    });
  }
  return segments.length || handles.length ? [{ harness: PATHWAYS, segments, handles }] : [];
}

/** Unrouted and partially routed logical connections as translucent 3D connector-to-connector airwires. */
export function airwireDescriptors(connections: ViewConnection[], selected: string | null = null): DescriptorHarness[] {
  const segments: DescriptorHarness["segments"] = [];
  for (const c of connections) {
    if (c.kind !== "logical") continue;
    const alloc = c.allocation;
    if (!alloc || alloc.status === "routed" || !alloc.pointAMm || !alloc.pointBMm) continue;
    const color: Rgba = alloc.status === "partial" ? [0.95, 0.65, 0.12, 0.55] : [0.16, 0.72, 0.98, 0.52];
    segments.push({
      id: c.id,
      samplesMm: [...alloc.pointAMm, ...alloc.pointBMm],
      radiusMm: 0.55,
      selected: selected === c.id,
      color,
    });
  }
  return segments.length ? [{ harness: AIRWIRES, segments, handles: [] }] : [];
}

/** A waypoint handle's id: its bundle and its index in the route. */
export function waypointId(bundle: string, index: number): string {
  return `${bundle}:${index}`;
}

/** The bundle and route index a waypoint handle names; null for another handle. */
export function parseWaypoint(id: string): { bundle: string; index: number } | null {
  const at = id.lastIndexOf(":");
  const index = Number(id.slice(at + 1));
  return at > 0 && Number.isInteger(index) ? { bundle: id.slice(0, at), index } : null;
}

/** Whether the gizmo moves this body: a top-level one that no mate places (the root moves to a stored pose too). */
export function isMovable(body: SceneBody): boolean {
  return body.path.length <= 1 && body.source !== "mate";
}

export interface HarnessDescriptorOptions {
  /** Override connector exit stub length (mm) for tube preview. */
  exitMm?: number;
  /** Open system findings used to render 3D collision & bend-radius warning flags. */
  findings?: ViewFinding[];
  /** Live BVH tube-vs-structure triangle clashes reported by the 3D viewer. */
  meshClashes?: readonly PrismSystemHarnessClash[];
}

function midpointOf(path: Vec3[]): Vec3 {
  if (path.length === 0) return [0, 0, 0];
  if (path.length === 1) return path[0];
  const mid = Math.floor(path.length / 2);
  if (path.length % 2 === 1) return path[mid];
  const [a, b] = [path[mid - 1], path[mid]];
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
}

/**
 * Each harness's bundles with a known polyline as tubes, their waypoints and placed breakouts as handles.
 * `bodyOf` names the drawn body of an occurrence, so a tube end knows what it hangs on.
 */
export function harnessDescriptors(view: ViewHarness[], document: DocumentHarness[], selected: string | null,
  bodyOf: (occurrence: string) => string | null = () => null,
  lit: { bundles: ReadonlyMap<string, Rgba>; wires?: ReadonlyMap<string, Rgba> } | null = null,
  options: HarnessDescriptorOptions = {}): DescriptorHarness[] {
  const out: DescriptorHarness[] = [];
  const docs = new Map(document.map((d) => [d.id, d]));
  const { exitMm } = options;
  const collidingItems = new Set<string>();
  const bendErrorItems = new Set<string>();
  const clashesByBundle = new Map<string, PrismSystemHarnessClash[]>();
  for (const f of options.findings ?? []) {
    if (f.accepted || f.severity === "info") continue;
    if (f.code === "harness.route-collides") for (const item of f.items) collidingItems.add(item);
    else if (f.code === "harness.bend-radius") for (const item of f.items) bendErrorItems.add(item);
  }
  for (const clash of options.meshClashes ?? []) {
    const key = `${clash.harness}/${clash.bundle}`;
    collidingItems.add(key);
    const list = clashesByBundle.get(key);
    if (list) list.push(clash);
    else clashesByBundle.set(key, [clash]);
  }
  for (const h of view) {
    const doc = docs.get(h.id);
    const segments: DescriptorHarness["segments"] = [];
    const handles: DescriptorHarness["handles"] = [];
    const flags: NonNullable<DescriptorHarness["flags"]> = [];
    const normals = new Map(h.ends.map((e) => [e.id, e.pose?.normal ?? null]));
    const bodies = new Map(h.ends.map((e) => [e.id, bodyOf(e.occ)]));
    const wires = new Map(h.wires.map((w) => [w.id, w]));
    const pins = endPins(h.ends);
    const bendRatio = doc?.defaults?.bendRatio ?? 6;
    const litWires = lit ? new Map<string, Rgba>() : null;
    if (litWires && lit?.wires) {
      for (const w of h.wires) {
        const c = lit.wires.get(`${h.id}/${w.id}`);
        if (c) litWires.set(w.id, c);
      }
    }
    for (const bundle of h.bundles) {
      const points = bundle.pointsMm;
      if (!points || points.length < 2) continue;
      // An unrouted bundle draws along its suggested route (R3), not straight through the bodies.
      const suggested = bundle.suggestedMm;
      const path = suggested ? [points[0], ...suggested, points[points.length - 1]] : points;
      const ends: [Vec3 | null, Vec3 | null] = [normals.get(bundle.a) ?? null, normals.get(bundle.b) ?? null];
      const covering = bundle.covering ?? doc?.bundles.find((b) => b.id === bundle.id)?.covering;
      // A bundle carrying a tracked net takes its colour, keeping its covering's pattern.
      const section = bundle.section;
      const packedMm = section?.packedMm;
      const look = coveringLook(covering, packedMm);
      const bundleKey = `${h.id}/${bundle.id}`;
      const hasCollision = collidingItems.has(bundleKey);
      const hasBendError = bendErrorItems.has(bundleKey);
      if (lit) look.color = lit.bundles.get(bundleKey) ?? offNet(look.color ?? BUNDLE_COLOR);
      else if (hasCollision) look.color = [0.88, 0.2, 0.22, 1];
      // Uncovered with a known section: each wire draws, the tracked net's wires lit.
      const strands = !covering && section ? sectionStrands(section, wires, litWires,
        [pins.get(bundle.a) ?? null, pins.get(bundle.b) ?? null]) : undefined;
      const odMm = packedMm && packedMm > 0 ? packedMm : look.radiusMm * 2;
      const minBendRadiusMm = Math.round(odMm * bendRatio * 10) / 10;
      segments.push({
        id: bundle.id,
        ...look,
        ...(strands ? { strands } : {}),
        pathMm: path,
        normals: ends,
        ...(exitMm != null ? { exitMm } : {}),
        minBendRadiusMm,
        selected: selected === bundleKey,
        ends: [bodies.get(bundle.a) ?? null, bodies.get(bundle.b) ?? null],
      });
      const meshHits = clashesByBundle.get(bundleKey);
      if (meshHits?.length) {
        meshHits.forEach((clash, idx) => {
          const shortOcc = clash.occurrence.replace(/^@structure\//, "");
          flags.push({
            id: `${bundle.id}:mesh-clash:${idx}`,
            kind: "clearance",
            atMm: clash.atMm,
            label: `Clash · ${shortOcc}`,
          });
        });
      } else if (hasCollision) {
        flags.push({ id: `${bundle.id}:clash`, kind: "clearance", atMm: midpointOf(path), label: "Clash" });
      } else if (hasBendError) {
        flags.push({ id: `${bundle.id}:bend`, kind: "bend", atMm: midpointOf(path), label: "MBR" });
      }
      points.slice(1, -1).forEach((at, index) => {
        const id = waypointId(bundle.id, index);
        handles.push({ id, kind: "waypoint", positionMm: at, selected: selected === `${h.id}/${id}` });
      });
    }
    for (const node of doc?.nodes ?? []) {
      // A node the author hasn't placed sits where the engine put it: the shared end of its bundles.
      const at = node.pose ? [node.pose.x, node.pose.y, node.pose.z] as [number, number, number] : derivedAt(h.bundles, node.id);
      if (!at) continue;
      const isSelected = selected === `${h.id}/${node.id}`;
      handles.push({ id: node.id, kind: "branch-point", positionMm: at, selected: isSelected });
      if (node.kind === "patch") {
        const tangent = nodeTangent(h.bundles, node.id, node.pose);
        const radiusMm = Math.max(incidentRadius(h.bundles, node.id) * 1.65, 3.6);
        const halfLen = 9;
        const pMid = at;
        const pPlug: Vec3 = [at[0] - tangent[0] * halfLen, at[1] - tangent[1] * halfLen, at[2] - tangent[2] * halfLen];
        const pRec: Vec3 = [at[0] + tangent[0] * halfLen, at[1] + tangent[1] * halfLen, at[2] + tangent[2] * halfLen];
        segments.push(
          {
            id: `${node.id}:plug`,
            samplesMm: [...pPlug, ...pMid],
            radiusMm,
            selected: isSelected,
            color: [0.18, 0.38, 0.58, 1],
          },
          {
            id: `${node.id}:receptacle`,
            samplesMm: [...pMid, ...pRec],
            radiusMm: radiusMm * 1.08,
            selected: isSelected,
            color: [0.22, 0.25, 0.3, 1],
          },
        );
      }
    }
    if (segments.length > 0 || handles.length > 0) {
      out.push({ harness: h.id, segments, handles, ...(flags.length ? { flags } : {}) });
    }
  }
  return out;
}

/** Unit 3D tangent vector through an inline node, inferred from incident bundles or stored Euler pose. */
function nodeTangent(
  bundles: { a: string; b: string; pointsMm?: [number, number, number][] | null }[],
  nodeId: string,
  pose?: { rx: number; ry: number; rz: number } | null,
): Vec3 {
  let vx = 0;
  let vy = 0;
  let vz = 0;
  for (const bundle of bundles) {
    const pts = bundle.pointsMm;
    if (!pts || pts.length < 2) continue;
    if (bundle.b === nodeId) {
      const a = pts[pts.length - 2];
      const b = pts[pts.length - 1];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      if (len > 1e-6) { vx += (b[0] - a[0]) / len; vy += (b[1] - a[1]) / len; vz += (b[2] - a[2]) / len; }
    } else if (bundle.a === nodeId) {
      const a = pts[0];
      const b = pts[1];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      if (len > 1e-6) { vx += (b[0] - a[0]) / len; vy += (b[1] - a[1]) / len; vz += (b[2] - a[2]) / len; }
    }
  }
  const mag = Math.hypot(vx, vy, vz);
  if (mag > 1e-6) return [vx / mag, vy / mag, vz / mag];
  if (pose) {
    const ry = (pose.ry * Math.PI) / 180;
    const rz = (pose.rz * Math.PI) / 180;
    return [Math.cos(ry) * Math.cos(rz), Math.cos(ry) * Math.sin(rz), -Math.sin(ry)];
  }
  return [1, 0, 0];
}

/** Max outer radius (mm) of bundles incident on `nodeId`. */
function incidentRadius(bundles: { a: string; b: string; section?: { packedMm?: number | null } | null }[], nodeId: string): number {
  let maxR = TUBE_RADIUS_MM;
  for (const bundle of bundles) {
    if (bundle.a !== nodeId && bundle.b !== nodeId) continue;
    const od = bundle.section?.packedMm;
    if (od && od > 0) maxR = Math.max(maxR, od / 2);
  }
  return maxR;
}

/** Where the engine anchored node `id`: the end its bundles share, else null. */
function derivedAt(bundles: { a: string; b: string; pointsMm?: [number, number, number][] | null }[], id: string): [number, number, number] | null {
  for (const bundle of bundles) {
    const points = bundle.pointsMm;
    if (!points?.length) continue;
    if (bundle.a === id) return points[0];
    if (bundle.b === id) return points[points.length - 1];
  }
  return null;
}

/** The bodies drawn with each model, by model key; bodies without a model (or a known one) draw nothing. */
export function modelInstances(scene: SystemScene): Map<string, SceneBody[]> {
  const out = new Map<string, SceneBody[]>();
  for (const body of scene.bodies) {
    if (body.model == null || !scene.models[body.model]) continue;
    const list = out.get(body.model);
    if (list) list.push(body);
    else out.set(body.model, [body]);
  }
  return out;
}

/**
 * Each mated top-level occurrence's group anchor (V2's group root): up the mates that placed it (`via`) to the
 * one placed by its own pose, the system root included.
 */
export function mateAnchors(view: SystemView | undefined,
  connections: readonly { id: string; a: ConnectionEnd; b: ConnectionEnd }[] = []): Map<string, string> {
  const placed = new Map((view?.placement?.occurrences ?? []).map((item) => [item.occ, item]));
  const byId = new Map(connections.map((connection) => [connection.id, connection]));
  const out = new Map<string, string>();
  for (const [occ, item] of placed) {
    if (item.source !== "mate") continue;
    let at: typeof item | undefined = item;
    const seen = new Set<string>();
    while (at?.source === "mate" && !seen.has(at.occ)) {
      seen.add(at.occ);
      const mate: { a: ConnectionEnd; b: ConnectionEnd } | undefined = at.via ? byId.get(at.via) : undefined;
      const up: string | undefined = mate ? (mate.a.occ === at.occ ? mate.b.occ : mate.a.occ) : undefined;
      at = up ? placed.get(up) : undefined;
    }
    if (at && at.source !== "mate") out.set(occ, at.occ);
  }
  return out;
}

export function buildSceneDescriptor(
  scene: SystemScene,
  harnesses: DescriptorHarness[] = [],
  anchors: ReadonlyMap<string, string> = new Map(),
  options: { structures?: readonly ReferenceStructure[]; mechanicalOpacity?: number } = {},
): SystemSceneDescriptor {
  const occurrences: (DescriptorOccurrence | DescriptorBoard | DescriptorEntry)[] = [];
  const assets: DescriptorAsset[] = [];
  const byId = new Map(scene.bodies.map((body) => [body.id, body]));
  const mechOpacity = typeof options.mechanicalOpacity === "number" ? options.mechanicalOpacity : 1;
  const common = (body: SceneBody) => {
    const movable = isMovable(body);
    const parent = body.parent ? byId.get(body.parent) : undefined;
    const moveWith = body.path.length === 1 ? anchors.get(body.id) : undefined;
    return {
      path: body.id, label: body.name, worldMatrix: body.matrix, boundsMm: null, restricted: false as const, movable,
      ...(movable ? { pose: { ...matrixToQuat(body.matrix), source: "default" as const } } : {}), explode: null,
      ...(parent ? { parent: parent.id, localMatrix: relativeMatrix(parent.matrix, body.matrix) } : {}),
      ...(moveWith ? { moveWith } : {}),
    };
  };
  for (const body of scene.bodies) {
    if (body.kind === "package") occurrences.push({ ...common(body), kind: "entry", group: true, assetId: null });
  }
  for (const [key, bodies] of modelInstances(scene)) {
    const model = scene.models[key];
    for (const body of bodies) {
      // One asset per board occurrence, as V2: an analytic board draws one placement of its asset.
      const assetId = `occurrence:${body.id}`;
      if (model.bundleUrl) assets.push({ assetId, status: "ready", bundleUrl: model.bundleUrl, bundleToBoard: null });
      occurrences.push(model.bundleUrl
        ? { ...common(body), kind: "board", assetId }
        : {
          ...common(body),
          kind: "body",
          assetId: null,
          opacity: mechOpacity,
          visible: mechOpacity > 0,
          model: { glbKey: key, url: model.url, matrixMm: model.toBody, boundsMm: null },
        });
    }
  }
  for (const s of options.structures ?? []) {
    const [ox, oy, oz] = s.offsetMm;
    const k = s.scaleToMm;
    const matrixMm: Matrix4 = [k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, 0, 0, 0, 1];
    const worldMatrix: Matrix4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, ox, oy, oz, 1];
    occurrences.push({
      path: `@structure/${s.id}`,
      label: s.name,
      kind: "body",
      assetId: null,
      worldMatrix,
      boundsMm: null,
      restricted: false,
      movable: false,
      explode: null,
      opacity: s.opacity,
      visible: s.visible && s.opacity > 0,
      model: { glbKey: `structure:${s.id}`, url: s.url, matrixMm, boundsMm: null },
    });
  }
  return { schema: SYSTEM_SCENE_SCHEMA, occurrences, assets, harnesses, showHarnesses: harnesses.length > 0 };
}

/** The sheet's occurrence a body belongs to: the top of its path. */
export function sheetOccurrence(body: SceneBody): string {
  return body.path[0] ?? body.id;
}

/**
 * The body to show selected for the sheet's selection: the body itself, else
 * the first body of that occurrence; null when none is drawn.
 */
export function bodyForSelection(scene: SystemScene, selected: string | null): string | null {
  if (!selected) return null;
  // A package selects as one: the viewer moves its contents with it.
  if (scene.bodies.some((body) => body.id === selected && body.kind === "package")) return selected;
  const drawn = scene.bodies.filter((body) => body.model != null && scene.models[body.model]);
  return (drawn.find((body) => body.id === selected) ?? drawn.find((body) => sheetOccurrence(body) === selected))?.id ?? null;
}

/**
 * Every drawn board body belonging to occurrence `occ` (itself if it is a board,
 * or every nested board inside a package). Used for cross-board net emphasis.
 */
export function boardBodiesOf(scene: SystemScene, occ: string): string[] {
  const out: string[] = [];
  for (const body of scene.bodies) {
    if (body.model == null || !scene.models[body.model]?.bundleUrl) continue;
    if (body.id === occ || sheetOccurrence(body) === occ) out.push(body.id);
  }
  return out;
}
