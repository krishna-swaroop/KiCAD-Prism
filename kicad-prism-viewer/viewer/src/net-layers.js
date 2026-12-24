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
    if (!(slice.role === undefined || slice.role === "copper") || !slice.lowered || seen.has(slice.lowered)) continue;
    // A slab's two faces share one lowering.
    seen.add(slice.lowered);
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
