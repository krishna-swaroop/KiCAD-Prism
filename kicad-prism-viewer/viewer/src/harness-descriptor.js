// The harness part of a `prism.system_scene.a0` descriptor (System Builder 4c,
// CONTRACTS §16.6): the host sends ready polylines, handles and flags in world
// mm, and the viewer only shapes them for the GPU (tube-mesh.js) and the SVG
// overlay. No route maths lives here.

/** A harness segment's default colour: amber. */
export const DEFAULT_HARNESS_COLOR = [0.96, 0.62, 0.04, 1];
/** A selected segment's tint/halo: sky blue. */
export const SELECTED_HARNESS_COLOR = [0.22, 0.74, 0.97, 1];
/** A drag preview draws translucent. */
export const PREVIEW_ALPHA = 0.45;

/** `end` marks a connector the bundle stays on, and cannot be dragged. */
export const HANDLE_KINDS = new Set(["waypoint", "branch-point", "auto", "end"]);
const FLAG_KINDS = new Set(["bend", "clearance"]);

const list = (value) => (Array.isArray(value) ? value : []);
const finite = (value) => Number.isFinite(value);
const point3 = (value) => Boolean(value && value.length >= 3 && finite(value[0]) && finite(value[1]) && finite(value[2]));
const rgba = (value) => (Array.isArray(value) && value.length >= 3
  ? [Number(value[0]) || 0, Number(value[1]) || 0, Number(value[2]) || 0, value.length > 3 ? Math.max(0, Math.min(1, Number(value[3]))) : 1]
  : [...DEFAULT_HARNESS_COLOR]);

/** What a segment is drawn as (harness-strands.js): its wires, and what covers them. Each needs a radius. */
function strandsOf(value) {
  const num = (v) => (finite(v) ? v : 0);
  return list(value).filter((s) => s?.radiusMm > 0 && finite(s.radiusMm)).map((s) => ({
    id: String(s.id ?? ""), xMm: num(s.xMm), yMm: num(s.yMm), radiusMm: s.radiusMm, color: rgba(s.color),
    ringMm: num(s.ringMm), layMm: num(s.layMm), phase: num(s.phase), cover: Boolean(s.cover),
    ...(typeof s.pattern === "string" ? { pattern: s.pattern } : {}),
    ...(Array.isArray(s.wires) ? { wires: s.wires } : {}),
    ...(Array.isArray(s.trimMm) ? { trimMm: s.trimMm.map(num) } : {}),
    ...(Array.isArray(s.reachMm) ? { reachMm: s.reachMm.map(num) } : {}),
    ...(Array.isArray(s.endsMm) ? { endsMm: s.endsMm.map((p) => (point3(p) ? p : null)) } : {}),
  }));
}

/** What fades out of the way of a traced net, and what covers a wire on it. */
const UNLIT_ALPHA = 0.18;
const OVER_LIT_ALPHA = 0.12;

/**
 * A tube's colour: its own; sky blue when it, or its bundle, is in `selected`; while a net is traced (`lit`
 * is a set), out of the way unless it is on it. Both hold `harness/id` keys.
 */
export function tubeColor(tube, emphasis) {
  const { selected, lit } = emphasis ?? {};
  const own = `${tube.harness}/${tube.strand ?? tube.id}`;
  const chosen = tube.selected || Boolean(selected?.has(own) || selected?.has(`${tube.harness}/${tube.id}`));
  const base = chosen ? SELECTED_HARNESS_COLOR : tube.color || DEFAULT_HARNESS_COLOR;
  let alpha = tube.preview ? PREVIEW_ALPHA : (finite(base[3]) ? base[3] : 1);
  if (chosen) return [base[0], base[1], base[2], alpha];
  const holds = (ids) => list(tube.wires).some((wire) => ids.has(`${tube.harness}/${wire}`));
  if (tube.cover && selected?.size && holds(selected)) alpha = OVER_LIT_ALPHA;
  // One drawn whole stands for every wire in it.
  else if (lit && !(tube.strand ? lit.has(own) : !tube.cover && holds(lit))) alpha = tube.cover ? OVER_LIT_ALPHA : UNLIT_ALPHA;
  return [base[0], base[1], base[2], alpha];
}

/**
 * Every drawable segment of `harnesses` as a tube: `{harness, id, samplesMm,
 * radiusMm, color, selected, preview}`; a connector's body is a `box`, `radiusMm` towards `acrossMm` and `halfMm` the other way. With its `strands`, the `nodes` it joins and its `wires`. A segment needs at least two samples
 * and a positive radius; malformed ones are left out.
 */
export function harnessTubes(harnesses) {
  const tubes = [];
  for (const entry of list(harnesses)) {
    const harness = entry?.harness;
    if (typeof harness !== "string") continue;
    for (const segment of list(entry.segments)) {
      const samplesMm = segment?.samplesMm;
      if (!Array.isArray(samplesMm) || samplesMm.length < 6 || samplesMm.length % 3 !== 0) continue;
      if (!samplesMm.every(finite)) continue;
      const radiusMm = Number(segment.radiusMm);
      if (!(radiusMm > 0)) continue;
      tubes.push({
        harness,
        id: String(segment.id ?? tubes.length),
        samplesMm: [...samplesMm],
        radiusMm,
        color: rgba(segment.color),
        selected: Boolean(segment.selected),
        preview: Boolean(segment.preview),
        strands: strandsOf(segment.strands),
        nodes: list(segment.nodes),
        ...(Array.isArray(segment.leadMm) ? { leadMm: segment.leadMm.map((v) => (finite(v) && v > 0 ? v : 0)) } : {}),
        ...(segment.box?.halfMm > 0 && point3(segment.box.acrossMm) ? { box: { halfMm: Number(segment.box.halfMm), acrossMm: segment.box.acrossMm } } : {}),
        wires: list(segment.wires),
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

const entrySignatureCache = new WeakMap();

/** Per-harness content signature, cached by object identity so unchanged references cost O(1). */
export function harnessEntrySignature(entry) {
  if (!entry || typeof entry !== "object") return JSON.stringify(entry);
  let sig = entrySignatureCache.get(entry);
  if (sig === undefined) {
    // What lies over the drawing draws no tube anew.
    sig = JSON.stringify({ ...entry, handles: undefined, flags: undefined });
    entrySignatureCache.set(entry, sig);
  }
  return sig;
}

/** A stable signature of what the harness rendering needs; upload only when it changes. */
export function harnessSignature(showHarnesses, harnesses) {
  return JSON.stringify([Boolean(showHarnesses), list(harnesses)]);
}
