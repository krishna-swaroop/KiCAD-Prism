// The harness part of a `prism.system_scene.a0` descriptor (System Builder 4c,
// CONTRACTS §16.6): the host sends ready polylines, handles and flags in world
// mm, and the viewer only shapes them for the GPU (tube-mesh.js) and the SVG
// overlay. No route maths lives here.

import { EXIT_MM, tubePathMetrics, tubeSamples } from "./tube-path.js";

/** A harness segment's default colour: amber. */
export const DEFAULT_HARNESS_COLOR = [0.96, 0.62, 0.04, 1];
/** A selected segment's tint/halo: sky blue. */
export const SELECTED_HARNESS_COLOR = [0.22, 0.74, 0.97, 1];
/** Minimum bend radius violation highlight arc: crimson red. */
export const MBR_VIOLATION_COLOR = [0.94, 0.15, 0.18, 0.96];
/** A drag preview draws translucent. */
export const PREVIEW_ALPHA = 0.45;

const HANDLE_KINDS = new Set(["waypoint", "branch-point", "auto"]);
const FLAG_KINDS = new Set(["bend", "clearance"]);

const list = (value) => (Array.isArray(value) ? value : []);
const finite = (value) => Number.isFinite(value);
const point3 = (value) => Boolean(value && value.length >= 3 && finite(value[0]) && finite(value[1]) && finite(value[2]));
const rgba = (value) => (Array.isArray(value) && value.length >= 3
  ? [Number(value[0]) || 0, Number(value[1]) || 0, Number(value[2]) || 0, value.length > 3 ? Math.max(0, Math.min(1, Number(value[3]))) : 1]
  : [...DEFAULT_HARNESS_COLOR]);

function exitOf(segment) {
  const raw = segment?.exitMm;
  if (Array.isArray(raw) && raw.length >= 2) {
    return [
      Number.isFinite(Number(raw[0])) && Number(raw[0]) >= 0 ? Number(raw[0]) : EXIT_MM,
      Number.isFinite(Number(raw[1])) && Number(raw[1]) >= 0 ? Number(raw[1]) : EXIT_MM,
    ];
  }
  if (raw != null && Number.isFinite(Number(raw)) && Number(raw) >= 0) {
    const v = Number(raw);
    return [v, v];
  }
  return [EXIT_MM, EXIT_MM];
}

/** The control path a segment was drawn from and its end normals (tube-path.js), for the Route preview. */
function routeOf(segment) {
  const path = list(segment.pathMm);
  if (path.length < 2 || !path.every(point3)) return {};
  const normal = (n) => (point3(n) ? n.slice(0, 3).map(Number) : null);
  const normals = Array.isArray(segment.normals) ? [normal(segment.normals[0]), normal(segment.normals[1])] : [null, null];
  const exitMm = exitOf(segment);
  const minBendRadiusMm = Number(segment.minBendRadiusMm) > 0 ? Number(segment.minBendRadiusMm) : 0;
  return {
    pathMm: path.map((p) => p.slice(0, 3).map(Number)),
    normals,
    exitMm,
    ...(minBendRadiusMm > 0 ? { minBendRadiusMm } : {}),
  };
}

/** A segment's wires (harness-strands.js): each needs a positive radius; others are left out. */
function strandsOf(value) {
  const strands = [];
  for (const s of list(value)) {
    const radiusMm = Number(s?.radiusMm);
    if (!(radiusMm > 0)) continue;
    const num = (v) => (finite(Number(v)) ? Number(v) : 0);
    const pin = (p) => (point3(p) ? p.slice(0, 3).map(Number) : null);
    const ends = Array.isArray(s.endsMm) ? [pin(s.endsMm[0]), pin(s.endsMm[1])] : null;
    strands.push({ xMm: num(s.xMm), yMm: num(s.yMm), radiusMm, color: rgba(s.color),
      ringMm: num(s.ringMm), layMm: num(s.layMm), phase: num(s.phase),
      ...(ends && (ends[0] || ends[1]) ? { endsMm: ends } : {}) });
  }
  return strands.length ? { strands } : {};
}

/** Flat world-mm samples for `segment`: its explicit `samplesMm`, or derived from `pathMm` + `normals`. */
export function segmentSamples(segment) {
  const explicit = segment?.samplesMm;
  if (Array.isArray(explicit) && explicit.length >= 6 && explicit.length % 3 === 0 && explicit.every(finite)) {
    return [...explicit];
  }
  const route = routeOf(segment);
  if (!route.pathMm) return null;
  const [exitA, exitB] = route.exitMm ?? [EXIT_MM, EXIT_MM];
  const derived = tubeSamples(route.pathMm, route.normals[0], route.normals[1], exitA, exitB).flat();
  return derived.length >= 6 && derived.every(finite) ? derived : null;
}

/**
 * Every drawable segment of `harnesses` as a tube: `{harness, id, samplesMm,
 * radiusMm, color, selected, preview}`. A segment needs at least two samples
 * (explicit `samplesMm` or derived from `pathMm`) and a positive radius; malformed ones are left out.
 * When `minBendRadiusMm` is violated along a routed path, crimson arc overlays are appended.
 */
export function harnessTubes(harnesses) {
  const tubes = [];
  for (const entry of list(harnesses)) {
    const harness = entry?.harness;
    if (typeof harness !== "string") continue;
    for (const segment of list(entry.segments)) {
      const route = routeOf(segment);
      const radiusMm = Number(segment.radiusMm);
      if (!(radiusMm > 0)) continue;
      let samplesMm = null;
      let violations = [];
      if (Array.isArray(segment?.samplesMm) && segment.samplesMm.length >= 6 && segment.samplesMm.length % 3 === 0 && segment.samplesMm.every(finite)) {
        samplesMm = [...segment.samplesMm];
        if (route.pathMm && route.minBendRadiusMm > 0) {
          const [exitA, exitB] = route.exitMm ?? [EXIT_MM, EXIT_MM];
          violations = tubePathMetrics(route.pathMm, {
            normalA: route.normals[0],
            normalB: route.normals[1],
            exitA,
            exitB,
            minBendRadiusMm: route.minBendRadiusMm,
          }).violations;
        }
      } else if (route.pathMm) {
        const [exitA, exitB] = route.exitMm ?? [EXIT_MM, EXIT_MM];
        const metrics = tubePathMetrics(route.pathMm, {
          normalA: route.normals[0],
          normalB: route.normals[1],
          exitA,
          exitB,
          minBendRadiusMm: route.minBendRadiusMm ?? 0,
        });
        const flat = metrics.samples.flat();
        if (flat.length >= 6 && flat.every(finite)) {
          samplesMm = flat;
          violations = metrics.violations;
        }
      }
      if (!samplesMm) continue;
      const segId = String(segment.id ?? tubes.length);
      tubes.push({
        harness,
        id: segId,
        samplesMm,
        radiusMm,
        color: rgba(segment.color),
        selected: Boolean(segment.selected),
        preview: Boolean(segment.preview),
        ...(typeof segment.pattern === "string" ? { pattern: segment.pattern } : {}),
        ...strandsOf(segment.strands),
        ...route,
      });
      violations.forEach((v, idx) => {
        if (v.arcSamplesMm.length >= 6) {
          tubes.push({
            harness,
            id: `${segId}:mbr:${idx}`,
            samplesMm: v.arcSamplesMm,
            radiusMm: radiusMm * 1.18,
            color: [...MBR_VIOLATION_COLOR],
            selected: false,
            preview: Boolean(segment.preview),
            violation: true,
          });
        }
      });
    }
  }
  return tubes;
}

/**
 * The overlay's handles and flags, in world mm: `{handles: [...], flags: [...]}`.
 * Unknown handle kinds fall back to a waypoint; unknown flags are dropped.
 */
export function harnessOverlayItems(harnesses) {
  const handles = [];
  const flags = [];
  for (const entry of list(harnesses)) {
    const harness = entry?.harness;
    if (typeof harness !== "string") continue;
    for (const handle of list(entry.handles)) {
      if (!point3(handle?.positionMm)) continue;
      handles.push({
        harness,
        id: String(handle.id ?? `${harness}:handle:${handles.length}`),
        kind: HANDLE_KINDS.has(handle.kind) ? handle.kind : "waypoint",
        positionMm: handle.positionMm.slice(0, 3).map(Number),
        selected: Boolean(handle.selected),
      });
    }
    for (const flag of list(entry.flags)) {
      if (!point3(flag?.atMm) || !FLAG_KINDS.has(flag.kind)) continue;
      flags.push({
        harness,
        id: String(flag.id ?? `${harness}:flag:${flags.length}`),
        kind: flag.kind,
        atMm: flag.atMm.slice(0, 3).map(Number),
        label: String(flag.label ?? ""),
      });
    }
  }
  return { handles, flags };
}

/** A stable signature of what the harness rendering needs; upload only when it changes. */
export function harnessSignature(showHarnesses, harnesses) {
  return JSON.stringify([Boolean(showHarnesses), list(harnesses)]);
}

/** Signature of tube geometry only (omitting colours/selection/preview/pattern & overlay handles). */
export function harnessGeometrySignature(showHarnesses, harnesses) {
  if (!showHarnesses) return "off";
  return JSON.stringify(list(harnesses).map((entry) => ({
    harness: entry?.harness,
    segments: list(entry?.segments).map((seg) => ({
      id: seg?.id,
      samplesMm: seg?.samplesMm,
      pathMm: seg?.pathMm,
      normals: seg?.normals,
      exitMm: seg?.exitMm,
      minBendRadiusMm: seg?.minBendRadiusMm,
      radiusMm: seg?.radiusMm,
      strands: list(seg?.strands).map((s) => ({
        xMm: s?.xMm, yMm: s?.yMm, radiusMm: s?.radiusMm,
        ringMm: s?.ringMm, layMm: s?.layMm, phase: s?.phase, endsMm: s?.endsMm,
      })),
    })),
  })));
}
