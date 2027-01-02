// The copper layers each net uses, read from an analytic board's lowered
// slices: its manifest has no per-net layers (analytic-scene.js).

import { BATCH_WORDS, COVER_WORDS, SHAPE_WORDS } from "./analytic-shaders.js";

/** A board point (millimetres) to the micrometre, as a key. */
const pointKey = (x, y) => `${Math.round(x * 1000)},${Math.round(y * 1000)}`;

/** The drilled holes' centres, from the pack's barrel floats (`stride` each, x and y first). */
export function holeCentres(floats, stride) {
  const centres = new Set();
  for (let at = 0; at + stride <= floats.length; at += stride) centres.add(pointKey(floats[at], floats[at + 1]));
  return centres;
}

/**
 * Per net id, the ids of the copper layers it uses. A through via or plated
 * hole has a land on every layer it crosses, which says nothing about where
 * the net runs: a land (a shape centred on a hole) counts only for a net with
 * no other copper. `operationNets` maps operation index to net id.
 */
export function netLayerIndex(slices, operationNets, centres) {
  const routed = new Map();
  const lands = new Map();
  const add = (index, net, layerId) => {
    let layers = index.get(net);
    if (!layers) index.set(net, (layers = new Set()));
    layers.add(Number(layerId));
  };
  const seen = new Set();
  for (const slice of slices) {
    if (!(slice.role === undefined || slice.role === "copper")) continue;
    const idKey = slice.geoKey || slice.lowered || slice;
    if (seen.has(idKey)) continue;
    seen.add(idKey);
    if (!slice.lowered) {
      if (slice._netSummary) {
        for (const net of slice._netSummary.routed) add(routed, net, slice.layerId);
        for (const net of slice._netSummary.lands) add(lands, net, slice.layerId);
      }
      continue;
    }
    const { shapes, covers, batches, subtractShapes = 0 } = slice.lowered;
    const words = new Uint32Array(shapes.buffer, shapes.byteOffset, shapes.byteLength / 4);
    const floats = new Float32Array(shapes.buffer, shapes.byteOffset, shapes.byteLength / 4);
    // The subtracting shapes (drills) come first; they are not copper.
    for (let at = subtractShapes * SHAPE_WORDS; at + SHAPE_WORDS <= words.length; at += SHAPE_WORDS) {
      const net = operationNets[words[at + 1]];
      if (net) add(centres.has(pointKey(floats[at + 8], floats[at + 9])) ? lands : routed, net, slice.layerId);
    }
    for (let batch = 0; batches && batch + BATCH_WORDS <= batches.length; batch += BATCH_WORDS) {
      const [subtract, , , first, count] = batches.subarray(batch, batch + BATCH_WORDS);
      if (subtract) continue;
      for (let cover = first; cover < first + count; cover += 1) {
        const net = operationNets[covers[cover * COVER_WORDS]];
        if (net) add(routed, net, slice.layerId);
      }
    }
  }
  for (const [net, layers] of lands) if (!routed.has(net)) routed.set(net, layers);
  return routed;
}

/** Compact per-slice net summary (extents + routed/land net sets) so lowered arrays can be freed. */
export function summarizeCopperSlice(slice, operationNets, centres) {
  const extents = new Map();
  const routed = new Set();
  const lands = new Set();
  if (!slice?.lowered || !operationNets?.length) return { extents, routed, lands };
  const { shapes, covers, batches, subtractShapes = 0 } = slice.lowered;
  const sw = new Uint32Array(shapes.buffer, shapes.byteOffset, shapes.byteLength / 4);
  const sf = new Float32Array(shapes.buffer, shapes.byteOffset, shapes.byteLength / 4);
  const grow = (net, x0, y0, x1, y1) => {
    const e = extents.get(net);
    if (!e) extents.set(net, [Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1)]);
    else {
      e[0] = Math.min(e[0], x0, x1); e[1] = Math.min(e[1], y0, y1);
      e[2] = Math.max(e[2], x0, x1); e[3] = Math.max(e[3], y0, y1);
    }
  };
  const subOffset = subtractShapes * SHAPE_WORDS;
  for (let r = 0; r + SHAPE_WORDS <= sw.length; r += SHAPE_WORDS) {
    const net = operationNets[sw[r + 1]] || 0;
    if (!net) continue;
    const [m4, m5, m6, m7, tx, ty, lx, ly, hx, hy] = [sf[r + 4], sf[r + 5], sf[r + 6], sf[r + 7], sf[r + 8], sf[r + 9], sf[r + 10], sf[r + 11], sf[r + 12], sf[r + 13]];
    const xs = [m4 * lx + m5 * ly, m4 * hx + m5 * ly, m4 * lx + m5 * hy, m4 * hx + m5 * hy];
    const ys = [m6 * lx + m7 * ly, m6 * hx + m7 * ly, m6 * lx + m7 * hy, m6 * hx + m7 * hy];
    grow(net, Math.min(...xs) + tx, Math.min(...ys) + ty, Math.max(...xs) + tx, Math.max(...ys) + ty);
    if (r >= subOffset) {
      if (centres?.has(pointKey(tx, ty))) lands.add(net);
      else routed.add(net);
    }
  }
  const cw = new Uint32Array(covers.buffer, covers.byteOffset, covers.byteLength / 4);
  const cf = new Float32Array(covers.buffer, covers.byteOffset, covers.byteLength / 4);
  for (let r = 0; r + COVER_WORDS <= cw.length; r += COVER_WORDS) {
    const net = operationNets[cw[r]] || 0;
    if (net) grow(net, cf[r + 2], cf[r + 3], cf[r + 4], cf[r + 5]);
  }
  for (let batch = 0; batches && batch + BATCH_WORDS <= batches.length; batch += BATCH_WORDS) {
    const [subtract, , , first, count] = batches.subarray(batch, batch + BATCH_WORDS);
    if (subtract) continue;
    for (let cover = first; cover < first + count; cover += 1) {
      const net = operationNets[covers[cover * COVER_WORDS]];
      if (net) routed.add(net);
    }
  }
  return { extents, routed, lands };
}
