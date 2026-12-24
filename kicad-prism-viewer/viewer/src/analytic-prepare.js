// What the analytic renderer uploads, prepared from lowered slices without a
// GPU (V2a): pure functions of the lowered arrays, so the lowering workers run
// them and the lowered-slice cache keeps their output. The main thread then
// only creates buffers; a board opened again prepares nothing.

import { BATCH_WORDS, COVER_WORDS, EDGE_SKIRT, EDGE_SUBTRACT, EDGE_WORDS, SHAPE_WORDS } from "./analytic-shaders.js";

const SPATIAL_GRID = 8;
const SPATIAL_CELLS = SPATIAL_GRID * SPATIAL_GRID;
export const EDGE_TILE_MIN_COUNT = 512;
export const FAN_TILE_MIN_VERTICES = 1536;
export const SHAPE_TILE_MIN_COUNT = 512;
const EDGE_TILE_PAD_M = 0.00015;
const FAN_TILE_PAD_M = 1e-5;
const SHAPE_TILE_PAD_M = 0.0001;

/**
 * Counting-sort `count` packed 7-word edge records starting at `baseEdge` into an
 * 8x8 spatial grid over board-mm extents. Returns non-empty tiles with tight
 * world-metre XY bounds `[wx0, wy0, wx1, wy1]` and contiguous instance ranges.
 */
export function bucketEdgeRange(srcWords, dstWords, baseEdge, count) {
  if (count < EDGE_TILE_MIN_COUNT) return null;
  const f32 = new Float32Array(srcWords.buffer, srcWords.byteOffset, srcWords.byteLength / 4);
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (let i = 0; i < count; i += 1) {
    const off = (baseEdge + i) * EDGE_WORDS;
    const x0 = f32[off], y0 = f32[off + 1], x1 = f32[off + 2], y1 = f32[off + 3];
    if (x0 < minX) minX = x0;
    if (x1 < minX) minX = x1;
    if (x0 > maxX) maxX = x0;
    if (x1 > maxX) maxX = x1;
    if (y0 < minY) minY = y0;
    if (y1 < minY) minY = y1;
    if (y0 > maxY) maxY = y0;
    if (y1 > maxY) maxY = y1;
  }
  const spanX = maxX - minX;
  const spanY = maxY - minY;
  if (!(spanX > 1e-6) || !(spanY > 1e-6)) return null;
  const invX = SPATIAL_GRID / spanX;
  const invY = SPATIAL_GRID / spanY;
  const counts = new Uint32Array(SPATIAL_CELLS);
  const cells = new Uint8Array(count);
  for (let i = 0; i < count; i += 1) {
    const off = (baseEdge + i) * EDGE_WORDS;
    const mx = 0.5 * (f32[off] + f32[off + 2]);
    const my = 0.5 * (f32[off + 1] + f32[off + 3]);
    const tx = Math.min(SPATIAL_GRID - 1, Math.max(0, ((mx - minX) * invX) | 0));
    const ty = Math.min(SPATIAL_GRID - 1, Math.max(0, ((my - minY) * invY) | 0));
    const cell = ty * SPATIAL_GRID + tx;
    cells[i] = cell;
    counts[cell] += 1;
  }
  const starts = new Uint32Array(SPATIAL_CELLS);
  let cursor = baseEdge;
  for (let c = 0; c < SPATIAL_CELLS; c += 1) {
    starts[c] = cursor;
    cursor += counts[c];
  }
  const writePos = new Uint32Array(starts);
  const tMinX = new Float32Array(SPATIAL_CELLS).fill(Infinity);
  const tMinY = new Float32Array(SPATIAL_CELLS).fill(Infinity);
  const tMaxX = new Float32Array(SPATIAL_CELLS).fill(-Infinity);
  const tMaxY = new Float32Array(SPATIAL_CELLS).fill(-Infinity);
  for (let i = 0; i < count; i += 1) {
    const cell = cells[i];
    const srcOff = (baseEdge + i) * EDGE_WORDS;
    const dstOff = writePos[cell] * EDGE_WORDS;
    writePos[cell] += 1;
    for (let w = 0; w < EDGE_WORDS; w += 1) dstWords[dstOff + w] = srcWords[srcOff + w];
    const x0 = f32[srcOff], y0 = f32[srcOff + 1], x1 = f32[srcOff + 2], y1 = f32[srcOff + 3];
    if (x0 < tMinX[cell]) tMinX[cell] = x0;
    if (x1 < tMinX[cell]) tMinX[cell] = x1;
    if (x0 > tMaxX[cell]) tMaxX[cell] = x0;
    if (x1 > tMaxX[cell]) tMaxX[cell] = x1;
    if (y0 < tMinY[cell]) tMinY[cell] = y0;
    if (y1 < tMinY[cell]) tMinY[cell] = y1;
    if (y0 > tMaxY[cell]) tMaxY[cell] = y0;
    if (y1 > tMaxY[cell]) tMaxY[cell] = y1;
  }
  const tiles = [];
  for (let c = 0; c < SPATIAL_CELLS; c += 1) {
    if (!counts[c]) continue;
    tiles.push({
      first: starts[c],
      count: counts[c],
      x0: tMinX[c] * 0.001 - EDGE_TILE_PAD_M,
      y0: -tMaxY[c] * 0.001 - EDGE_TILE_PAD_M,
      x1: tMaxX[c] * 0.001 + EDGE_TILE_PAD_M,
      y1: -tMinY[c] * 0.001 + EDGE_TILE_PAD_M,
    });
  }
  return tiles;
}

/**
 * Counting-sort `vertexCount` packed fan triangle vertices into an 8x8 spatial
 * grid so high-zoom views frustum-cull off-screen fan tiles.
 */
export function bucketFanBatch(srcFloats, dstFloats, firstVertex, vertexCount) {
  if (vertexCount < FAN_TILE_MIN_VERTICES || vertexCount % 3 !== 0) return null;
  const triCount = vertexCount / 3;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const startF = firstVertex * 2;
  const endF = startF + vertexCount * 2;
  for (let i = startF; i < endF; i += 2) {
    const x = srcFloats[i], y = srcFloats[i + 1];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const spanX = maxX - minX;
  const spanY = maxY - minY;
  if (!(spanX > 1e-6) || !(spanY > 1e-6)) return null;
  const invX = SPATIAL_GRID / spanX;
  const invY = SPATIAL_GRID / spanY;
  const counts = new Uint32Array(SPATIAL_CELLS);
  const cells = new Uint8Array(triCount);
  const inv3 = 1 / 3;
  for (let t = 0; t < triCount; t += 1) {
    const off = startF + t * 6;
    const cx = (srcFloats[off] + srcFloats[off + 2] + srcFloats[off + 4]) * inv3;
    const cy = (srcFloats[off + 1] + srcFloats[off + 3] + srcFloats[off + 5]) * inv3;
    const tx = Math.min(SPATIAL_GRID - 1, Math.max(0, ((cx - minX) * invX) | 0));
    const ty = Math.min(SPATIAL_GRID - 1, Math.max(0, ((cy - minY) * invY) | 0));
    const cell = ty * SPATIAL_GRID + tx;
    cells[t] = cell;
    counts[cell] += 1;
  }
  const starts = new Uint32Array(SPATIAL_CELLS);
  let cursor = firstVertex;
  for (let c = 0; c < SPATIAL_CELLS; c += 1) {
    starts[c] = cursor;
    cursor += counts[c] * 3;
  }
  const writePos = new Uint32Array(starts);
  const tMinX = new Float32Array(SPATIAL_CELLS).fill(Infinity);
  const tMinY = new Float32Array(SPATIAL_CELLS).fill(Infinity);
  const tMaxX = new Float32Array(SPATIAL_CELLS).fill(-Infinity);
  const tMaxY = new Float32Array(SPATIAL_CELLS).fill(-Infinity);
  for (let t = 0; t < triCount; t += 1) {
    const cell = cells[t];
    const srcOff = startF + t * 6;
    const dstOff = writePos[cell] * 2;
    writePos[cell] += 3;
    const x0 = srcFloats[srcOff], y0 = srcFloats[srcOff + 1];
    const x1 = srcFloats[srcOff + 2], y1 = srcFloats[srcOff + 3];
    const x2 = srcFloats[srcOff + 4], y2 = srcFloats[srcOff + 5];
    dstFloats[dstOff] = x0;
    dstFloats[dstOff + 1] = y0;
    dstFloats[dstOff + 2] = x1;
    dstFloats[dstOff + 3] = y1;
    dstFloats[dstOff + 4] = x2;
    dstFloats[dstOff + 5] = y2;
    let loX = x0 < x1 ? x0 : x1;
    if (x2 < loX) loX = x2;
    let hiX = x0 > x1 ? x0 : x1;
    if (x2 > hiX) hiX = x2;
    let loY = y0 < y1 ? y0 : y1;
    if (y2 < loY) loY = y2;
    let hiY = y0 > y1 ? y0 : y1;
    if (y2 > hiY) hiY = y2;
    if (loX < tMinX[cell]) tMinX[cell] = loX;
    if (hiX > tMaxX[cell]) tMaxX[cell] = hiX;
    if (loY < tMinY[cell]) tMinY[cell] = loY;
    if (hiY > tMaxY[cell]) tMaxY[cell] = hiY;
  }
  const tiles = [];
  for (let c = 0; c < SPATIAL_CELLS; c += 1) {
    if (!counts[c]) continue;
    tiles.push({
      firstVertex: starts[c],
      vertexCount: counts[c] * 3,
      x0: tMinX[c] * 0.001 - FAN_TILE_PAD_M,
      y0: -tMaxY[c] * 0.001 - FAN_TILE_PAD_M,
      x1: tMaxX[c] * 0.001 + FAN_TILE_PAD_M,
      y1: -tMinY[c] * 0.001 + FAN_TILE_PAD_M,
    });
  }
  return tiles;
}

/**
 * Counting-sort `count` packed SHAPE_WORDS shape records into an 8x8 spatial grid.
 * When `oldToNew` is provided, writes `oldToNew[i] = newLocalIndex`.
 */
export function bucketShapeRange(srcWords, dstWords, firstShape, count, oldToNew = null) {
  if (count < SHAPE_TILE_MIN_COUNT) return null;
  const f32 = new Float32Array(srcWords.buffer, srcWords.byteOffset, srcWords.byteLength / 4);
  const bX0 = new Float32Array(count);
  const bY0 = new Float32Array(count);
  const bX1 = new Float32Array(count);
  const bY1 = new Float32Array(count);
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (let i = 0; i < count; i += 1) {
    const off = (firstShape + i) * SHAPE_WORDS;
    const m11 = f32[off + 4], m12 = f32[off + 5], m21 = f32[off + 6], m22 = f32[off + 7];
    const tx = f32[off + 8], ty = f32[off + 9];
    const lx0 = f32[off + 10], ly0 = f32[off + 11], lx1 = f32[off + 12], ly1 = f32[off + 13];
    const x00 = m11 * lx0 + m12 * ly0 + tx, y00 = m21 * lx0 + m22 * ly0 + ty;
    const x10 = m11 * lx1 + m12 * ly0 + tx, y10 = m21 * lx1 + m22 * ly0 + ty;
    const x01 = m11 * lx0 + m12 * ly1 + tx, y01 = m21 * lx0 + m22 * ly1 + ty;
    const x11 = m11 * lx1 + m12 * ly1 + tx, y11 = m21 * lx1 + m22 * ly1 + ty;
    let loX = x00 < x10 ? x00 : x10;
    if (x01 < loX) loX = x01;
    if (x11 < loX) loX = x11;
    let hiX = x00 > x10 ? x00 : x10;
    if (x01 > hiX) hiX = x01;
    if (x11 > hiX) hiX = x11;
    let loY = y00 < y10 ? y00 : y10;
    if (y01 < loY) loY = y01;
    if (y11 < loY) loY = y11;
    let hiY = y00 > y10 ? y00 : y10;
    if (y01 > hiY) hiY = y01;
    if (y11 > hiY) hiY = y11;
    bX0[i] = loX;
    bY0[i] = loY;
    bX1[i] = hiX;
    bY1[i] = hiY;
    if (loX < minX) minX = loX;
    if (hiX > maxX) maxX = hiX;
    if (loY < minY) minY = loY;
    if (hiY > maxY) maxY = hiY;
  }
  const spanX = maxX - minX;
  const spanY = maxY - minY;
  if (!(spanX > 1e-6) || !(spanY > 1e-6)) return null;
  const invX = SPATIAL_GRID / spanX;
  const invY = SPATIAL_GRID / spanY;
  const counts = new Uint32Array(SPATIAL_CELLS);
  const cells = new Uint8Array(count);
  for (let i = 0; i < count; i += 1) {
    const mx = 0.5 * (bX0[i] + bX1[i]);
    const my = 0.5 * (bY0[i] + bY1[i]);
    const tx = Math.min(SPATIAL_GRID - 1, Math.max(0, ((mx - minX) * invX) | 0));
    const ty = Math.min(SPATIAL_GRID - 1, Math.max(0, ((my - minY) * invY) | 0));
    const cell = ty * SPATIAL_GRID + tx;
    cells[i] = cell;
    counts[cell] += 1;
  }
  const starts = new Uint32Array(SPATIAL_CELLS);
  let cursor = firstShape;
  for (let c = 0; c < SPATIAL_CELLS; c += 1) {
    starts[c] = cursor;
    cursor += counts[c];
  }
  const writePos = new Uint32Array(starts);
  const tMinX = new Float32Array(SPATIAL_CELLS).fill(Infinity);
  const tMinY = new Float32Array(SPATIAL_CELLS).fill(Infinity);
  const tMaxX = new Float32Array(SPATIAL_CELLS).fill(-Infinity);
  const tMaxY = new Float32Array(SPATIAL_CELLS).fill(-Infinity);
  for (let i = 0; i < count; i += 1) {
    const cell = cells[i];
    const dstShape = writePos[cell];
    writePos[cell] += 1;
    if (oldToNew) oldToNew[i] = dstShape - firstShape;
    const srcOff = (firstShape + i) * SHAPE_WORDS;
    const dstOff = dstShape * SHAPE_WORDS;
    for (let w = 0; w < SHAPE_WORDS; w += 1) dstWords[dstOff + w] = srcWords[srcOff + w];
    if (bX0[i] < tMinX[cell]) tMinX[cell] = bX0[i];
    if (bX1[i] > tMaxX[cell]) tMaxX[cell] = bX1[i];
    if (bY0[i] < tMinY[cell]) tMinY[cell] = bY0[i];
    if (bY1[i] > tMaxY[cell]) tMaxY[cell] = bY1[i];
  }
  const tiles = [];
  for (let c = 0; c < SPATIAL_CELLS; c += 1) {
    if (!counts[c]) continue;
    tiles.push({
      first: starts[c],
      count: counts[c],
      x0: tMinX[c] * 0.001 - SHAPE_TILE_PAD_M,
      y0: -tMaxY[c] * 0.001 - SHAPE_TILE_PAD_M,
      x1: tMaxX[c] * 0.001 + SHAPE_TILE_PAD_M,
      y1: -tMinY[c] * 0.001 + SHAPE_TILE_PAD_M,
    });
  }
  return tiles;
}

/**
 * A board clip mask grown by one texel in every direction (8-neighbourhood)
 * and padded by one texel each side: texel (i, j) is set when any texel of
 * the original within one step of (i - 1, j - 1) is.
 */
export function dilateClip({ data, width, height }) {
  const w = width + 2;
  const h = height + 2;
  const out = new Uint8Array(w * h);
  for (let y = 0; y < height; y += 1) {
    const from = y * width;
    const to = y * w;
    for (let x = 0; x < width; x += 1) if (data[from + x]) out[to + x] = out[to + x + 1] = out[to + x + 2] = 1;
  }
  for (let i = out.length - 1; i >= w; i -= 1) out[i] |= out[i - w] | (i >= 2 * w ? out[i - 2 * w] : 0);
  return { data: out, width: w, height: h };
}

/**
 * Remap and spatially bucket a lowered slice off the main thread so GPU upload
 * only calls `writeBuffer`. Preserves all geometry words and exact indices.
 */
export function bucketLoweredSlice(slice, wantEdges = false) {
  const out = { ...slice, prebucketed: true };
  // 1. Bucket fan batches.
  const batches = slice.batches || new Uint32Array(0);
  let fanData = slice.fanVertices || new Float32Array(0);
  let copiedFans = false;
  const batchTiles = [];
  for (let offset = 0; offset < batches.length; offset += BATCH_WORDS) {
    const [, firstVertex, vertexCount] = batches.subarray(offset, offset + BATCH_WORDS);
    let tiles = null;
    if (fanData.length && vertexCount >= FAN_TILE_MIN_VERTICES && vertexCount % 3 === 0) {
      if (!copiedFans) {
        fanData = new Float32Array(slice.fanVertices);
        copiedFans = true;
      }
      tiles = bucketFanBatch(slice.fanVertices, fanData, firstVertex, vertexCount);
    }
    batchTiles.push(tiles);
  }
  out.fanVertices = fanData;
  out.batchTiles = batchTiles;
  // 2. Bucket subtract/add shapes.
  const rawShapes = slice.shapes || new Uint32Array(0);
  const totalShapes = rawShapes.length / SHAPE_WORDS;
  const subCount = slice.subtractShapes || 0;
  const addCount = totalShapes - subCount;
  let shapeWords = rawShapes;
  let subtractShapeTiles = null;
  let addShapeTiles = null;
  let subMap = null;
  let addMap = null;
  if (subCount >= SHAPE_TILE_MIN_COUNT || addCount >= SHAPE_TILE_MIN_COUNT) {
    shapeWords = new Uint32Array(rawShapes);
    if (subCount >= SHAPE_TILE_MIN_COUNT) {
      subMap = new Uint32Array(subCount);
      subtractShapeTiles = bucketShapeRange(rawShapes, shapeWords, 0, subCount, subMap);
      if (!subtractShapeTiles) subMap = null;
    }
    if (addCount >= SHAPE_TILE_MIN_COUNT) {
      addMap = new Uint32Array(addCount);
      addShapeTiles = bucketShapeRange(rawShapes, shapeWords, subCount, addCount, addMap);
      if (!addShapeTiles) addMap = null;
    }
  }
  out.shapes = shapeWords;
  out.subtractShapeTiles = subtractShapeTiles;
  out.addShapeTiles = addShapeTiles;
  // 3. Pack, remap, and bucket copper wall edges + cuts (non-copper slices skip completely).
  if (wantEdges) {
    const packed = slice.edgeWords ? slice : packEdges(slice);
    const { edgeWords, cutWords, regionEdges, skirtEdges } = packed;
    let uploadedWords = edgeWords;
    let regionTiles = null;
    let skirtTiles = null;
    const needsEdgeCopy = regionEdges >= EDGE_TILE_MIN_COUNT || skirtEdges >= EDGE_TILE_MIN_COUNT || Boolean(addMap && skirtEdges > 0);
    if (needsEdgeCopy) {
      uploadedWords = new Uint32Array(edgeWords);
      if (regionEdges >= EDGE_TILE_MIN_COUNT) regionTiles = bucketEdgeRange(edgeWords, uploadedWords, 0, regionEdges);
      if (skirtEdges >= EDGE_TILE_MIN_COUNT) skirtTiles = bucketEdgeRange(edgeWords, uploadedWords, regionEdges, skirtEdges);
      if (addMap && skirtEdges > 0) {
        for (let e = regionEdges; e < regionEdges + skirtEdges; e += 1) {
          const word4 = uploadedWords[e * EDGE_WORDS + 4];
          if (word4 & EDGE_SKIRT) {
            const oldAdd = word4 & ~EDGE_SKIRT;
            if (oldAdd < addMap.length) uploadedWords[e * EDGE_WORDS + 4] = (EDGE_SKIRT | addMap[oldAdd]) >>> 0;
          }
        }
      }
    }
    let uploadedCuts = cutWords;
    if ((subMap || addMap) && cutWords.length > 0) {
      const headerLen = slice.shapeCuts
        ? slice.shapeCuts.length
        : (addCount > 0 && cutWords.length >= addCount * 2 && cutWords[0] >= addCount * 2 ? addCount * 2 : 0);
      if ((addMap && headerLen === addCount * 2) || (subMap && cutWords.length > headerLen)) {
        uploadedCuts = new Uint32Array(cutWords);
        if (addMap && headerLen === addCount * 2) {
          for (let oldAdd = 0; oldAdd < addCount; oldAdd += 1) {
            const newAdd = addMap[oldAdd];
            uploadedCuts[newAdd * 2] = cutWords[oldAdd * 2];
            uploadedCuts[newAdd * 2 + 1] = cutWords[oldAdd * 2 + 1];
          }
        }
        if (subMap) {
          for (let i = headerLen; i < uploadedCuts.length; i += 1) {
            const hole = cutWords[i];
            if (hole < subMap.length) uploadedCuts[i] = subMap[hole];
          }
        }
      }
    }
    out.edgeWords = uploadedWords;
    out.cutWords = uploadedCuts;
    out.regionEdges = regionEdges;
    out.skirtEdges = skirtEdges;
    out.regionTiles = regionTiles;
    out.skirtTiles = skirtTiles;
    out.edgesRemapped = true;
  }
  return out;
}

/** A shape record's bounds on the board (millimetres): its local bounds through its affine. */
export function recordBounds(words, index) {
  const f = new Float32Array(words.buffer, words.byteOffset + index * SHAPE_WORDS * 4, SHAPE_WORDS);
  const [m11, m12, m21, m22, tx, ty] = [f[4], f[5], f[6], f[7], f[8], f[9]];
  const box = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of [[f[10], f[11]], [f[12], f[11]], [f[10], f[13]], [f[12], f[13]]]) {
    const bx = m11 * x + m12 * y + tx;
    const by = m21 * x + m22 * y + ty;
    box[0] = Math.min(box[0], bx);
    box[1] = Math.min(box[1], by);
    box[2] = Math.max(box[2], bx);
    box[3] = Math.max(box[3], by);
  }
  return box;
}

/**
 * What a slab's walls need. The region edges they rise from, `EDGE_WORDS`
 * words each: the adding regions' contour edges (a subtracting region's
 * edges bound nothing drawn), each with its holes' range; then each add
 * shape's outline skirt, tagged with the shape. And the cuts: each add
 * shape's holes' range, then the hole records the ranges name. Returns
 * `{ edgeWords, cutWords, regionEdges, skirtEdges }`.
 */
export function packEdges(lowered) {
  const edges = lowered.contourEdges || new Float32Array(0);
  const operations = lowered.contourEdgeOperations || new Uint32Array(0);
  const shapeCuts = lowered.shapeCuts || new Uint32Array(0);
  const edgeCuts = lowered.edgeCuts || new Uint32Array(0);
  const indices = lowered.cutIndices || new Uint32Array(0);
  // Ranges point past the shapes' ranges, into the records that follow them.
  const base = shapeCuts.length;
  const cutWords = new Uint32Array(Math.max(1, base + indices.length));
  for (let i = 0; i < base; i += 2) {
    cutWords[i] = shapeCuts[i] + base;
    cutWords[i + 1] = shapeCuts[i + 1];
  }
  cutWords.set(indices, base);
  const outlines = lowered.outlineEdges || new Float32Array(0);
  const shapes = lowered.outlineShapes || new Uint32Array(0);
  const count = Math.min(edges.length / 4, operations.length);
  const edgeWords = new Uint32Array(Math.max(1, count + shapes.length) * EDGE_WORDS);
  const bits = new Uint32Array(edges.buffer, edges.byteOffset, edges.length);
  let kept = 0;
  for (let edge = 0; edge < count; edge += 1) {
    if (operations[edge] & EDGE_SUBTRACT) continue;
    const at = kept * EDGE_WORDS;
    edgeWords[at] = bits[edge * 4];
    edgeWords[at + 1] = bits[edge * 4 + 1];
    edgeWords[at + 2] = bits[edge * 4 + 2];
    edgeWords[at + 3] = bits[edge * 4 + 3];
    edgeWords[at + 4] = operations[edge];
    edgeWords[at + 5] = (edgeCuts[edge * 2] ?? 0) + base;
    edgeWords[at + 6] = edgeCuts[edge * 2 + 1] ?? 0;
    kept += 1;
  }
  const regionEdges = kept;
  const outlineBits = new Uint32Array(outlines.buffer, outlines.byteOffset, outlines.length);
  for (let edge = 0; edge < shapes.length; edge += 1) {
    const at = kept * EDGE_WORDS;
    edgeWords[at] = outlineBits[edge * 4];
    edgeWords[at + 1] = outlineBits[edge * 4 + 1];
    edgeWords[at + 2] = outlineBits[edge * 4 + 2];
    edgeWords[at + 3] = outlineBits[edge * 4 + 3];
    edgeWords[at + 4] = (EDGE_SKIRT | shapes[edge]) >>> 0;
    kept += 1;
  }
  return { edgeWords, cutWords, regionEdges, skirtEdges: kept - regionEdges };
}

/** A lowered slice with its packed edges (see `packEdges`), packing them if it has none. */
export function withPackedEdges(lowered) {
  return lowered.edgeWords ? lowered : Object.assign(lowered, packEdges(lowered));
}


/**
 * For a mask's step around its side's outer `copper` (both lowered): the
 * copper's shapes with the mask's opening shapes after them, and the edges
 * and cuts (`packEdges`) that list, per copper shape and region edge, the
 * openings that reach it, by bounds grown by `growMm`. Returns
 * `{ shapes, edgeWords, cutWords, regionEdges, skirtEdges }`.
 */
export function planOpenings(copper, mask, growMm = 0.05) {
  const openings = mask.shapes.subarray(0, mask.subtractShapes * SHAPE_WORDS);
  const base = copper.shapes.length / SHAPE_WORDS;
  const shapes = new Uint32Array(copper.shapes.length + openings.length);
  shapes.set(copper.shapes);
  shapes.set(openings, copper.shapes.length);
  const count = openings.length / SHAPE_WORDS;
  const boxes = new Float64Array(count * 4);
  let [gx0, gy0, gx1, gy1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (let i = 0; i < count; i += 1) {
    const box = recordBounds(openings, i);
    boxes.set(box, i * 4);
    gx0 = Math.min(gx0, box[0]);
    gy0 = Math.min(gy0, box[1]);
    gx1 = Math.max(gx1, box[2]);
    gy1 = Math.max(gy1, box[3]);
  }
  // Openings by 1 mm cell of the board, as a counting sort: `starts` per
  // cell into `members`. Cells are walked x outer, y inner, so each shape's
  // openings come in the order a cell-by-cell search finds them.
  const [ox, oy] = [Math.floor(gx0), Math.floor(gy0)];
  const columns = count ? Math.floor(gx1) - ox + 1 : 0;
  const rows = count ? Math.floor(gy1) - oy + 1 : 0;
  const cellOf = (value, origin, size) => Math.min(size - 1, Math.max(0, Math.floor(value) - origin));
  const starts = new Uint32Array(columns * rows + 1);
  const visit = (i, each) => {
    const [x0, x1] = [cellOf(boxes[i * 4], ox, columns), cellOf(boxes[i * 4 + 2], ox, columns)];
    const [y0, y1] = [cellOf(boxes[i * 4 + 1], oy, rows), cellOf(boxes[i * 4 + 3], oy, rows)];
    for (let x = x0; x <= x1; x += 1) for (let y = y0; y <= y1; y += 1) each(x * rows + y);
  };
  for (let i = 0; i < count; i += 1) visit(i, (cell) => { starts[cell + 1] += 1; });
  for (let cell = 0; cell < columns * rows; cell += 1) starts[cell + 1] += starts[cell];
  const members = new Uint32Array(starts[columns * rows]);
  const fill = starts.slice(0, columns * rows);
  for (let i = 0; i < count; i += 1) visit(i, (cell) => { members[fill[cell]++] = i; });
  const indices = [];
  const ranges = [];
  const seen = new Uint32Array(count);
  let stamp = 0;
  const reach = (bx0, by0, bx1, by1) => {
    const first = indices.length;
    stamp += 1;
    if (count && Math.floor(bx1) >= ox && Math.floor(bx0) <= ox + columns - 1 && Math.floor(by1) >= oy && Math.floor(by0) <= oy + rows - 1) {
      const [x0, x1] = [cellOf(bx0, ox, columns), cellOf(bx1, ox, columns)];
      const [y0, y1] = [cellOf(by0, oy, rows), cellOf(by1, oy, rows)];
      for (let x = x0; x <= x1; x += 1) {
        for (let y = y0; y <= y1; y += 1) {
          const cell = x * rows + y;
          for (let m = starts[cell]; m < starts[cell + 1]; m += 1) {
            const i = members[m];
            if (seen[i] === stamp) continue;
            seen[i] = stamp;
            if (boxes[i * 4] <= bx1 && bx0 <= boxes[i * 4 + 2] && boxes[i * 4 + 1] <= by1 && by0 <= boxes[i * 4 + 3]) indices.push(base + i);
          }
        }
      }
    }
    ranges.push(first, indices.length - first);
  };
  for (let i = copper.subtractShapes; i < base; i += 1) {
    const box = recordBounds(copper.shapes, i);
    reach(box[0] - growMm, box[1] - growMm, box[2] + growMm, box[3] + growMm);
  }
  const shapeCount = base - copper.subtractShapes;
  const edges = copper.contourEdges || new Float32Array(0);
  for (let e = 0; e + 3 < edges.length; e += 4) {
    reach(Math.min(edges[e], edges[e + 2]) - growMm, Math.min(edges[e + 1], edges[e + 3]) - growMm,
      Math.max(edges[e], edges[e + 2]) + growMm, Math.max(edges[e + 1], edges[e + 3]) + growMm);
  }
  const packed = packEdges({
    ...copper,
    shapeCuts: new Uint32Array(ranges.slice(0, shapeCount * 2)),
    edgeCuts: new Uint32Array(ranges.slice(shapeCount * 2)),
    cutIndices: new Uint32Array(indices),
  });
  return { shapes, ...packed };
}

/**
 * Plan conformal mask step openings and pre-bucket region/skirt edges into
 * 8x8 spatial tiles so uploading on the main thread is a pure buffer write.
 */
export function prepareStepOpenings(copper, mask, growMm = 0.05) {
  const planned = planOpenings(copper, mask, growMm);
  const { edgeWords, cutWords, regionEdges, skirtEdges } = planned;
  let uploadedWords = edgeWords;
  let regionTiles = null;
  let skirtTiles = null;
  if (regionEdges >= EDGE_TILE_MIN_COUNT || skirtEdges >= EDGE_TILE_MIN_COUNT) {
    uploadedWords = new Uint32Array(edgeWords);
    if (regionEdges >= EDGE_TILE_MIN_COUNT) regionTiles = bucketEdgeRange(edgeWords, uploadedWords, 0, regionEdges);
    if (skirtEdges >= EDGE_TILE_MIN_COUNT) skirtTiles = bucketEdgeRange(edgeWords, uploadedWords, regionEdges, skirtEdges);
  }
  return {
    shapes: planned.shapes,
    edgeWords: uploadedWords,
    cutWords,
    regionEdges,
    skirtEdges,
    regionTiles,
    skirtTiles,
    edgesRemapped: true,
  };
}

/**
 * The conformal mask steps a board draws: each mask with a lower face
 * (`zLow`) and its side's outer copper (the copper slice that marks the
 * stencil, on the same face side), as `[mask, copper]` pairs of slices.
 */
export function maskSteps(slices) {
  const pairs = [];
  for (const mask of slices) {
    if (mask.role !== "mask" || mask.zLow === undefined) continue;
    const copper = slices.find((other) => other.role === "copper" && other.mark && other.faceDown === mask.faceDown);
    if (copper) pairs.push([mask, copper]);
  }
  return pairs;
}

/** The cache name of a mask step's openings (see `planOpenings`). */
export function stepKey(mask, copper) {
  return `step:${mask.key}:${copper.key}`;
}

/**
 * A dielectric slice as a plain slab: its regions' contours (the board
 * outline and cutouts) with no drill holes, as one stencil fan from the
 * first contour point and one cover over the contours' bounds. A separated
 * stack draws its laminate so (V2a, maintainer 2026-10-19): the vias there
 * are ghost tubes, and the holes' tiled fill cost most of an exploded frame.
 * Null for a slice with no contour.
 */
export function plainSlab(lowered) {
  const edges = lowered.contourEdges || new Float32Array(0);
  const operations = lowered.contourEdgeOperations || new Uint32Array(0);
  const kept = [];
  for (let e = 0; e < operations.length && e * 4 + 3 < edges.length; e += 1) {
    if (!(operations[e] & EDGE_SUBTRACT)) kept.push(e);
  }
  if (!kept.length) return null;
  const [px, py] = [edges[kept[0] * 4], edges[kept[0] * 4 + 1]];
  const fanVertices = new Float32Array(kept.length * 6);
  const bounds = [Infinity, Infinity, -Infinity, -Infinity];
  const contourEdges = new Float32Array(kept.length * 4);
  const contourEdgeOperations = new Uint32Array(kept.length);
  kept.forEach((e, i) => {
    const [x0, y0, x1, y1] = edges.subarray(e * 4, e * 4 + 4);
    fanVertices.set([px, py, x0, y0, x1, y1], i * 6);
    contourEdges.set([x0, y0, x1, y1], i * 4);
    contourEdgeOperations[i] = operations[e];
    bounds[0] = Math.min(bounds[0], x0, x1);
    bounds[1] = Math.min(bounds[1], y0, y1);
    bounds[2] = Math.max(bounds[2], x0, x1);
    bounds[3] = Math.max(bounds[3], y0, y1);
  });
  // The cover: the region's operation, no flags, then its bounds as float bits.
  const covers = new Uint32Array(COVER_WORDS);
  covers[0] = operations[kept[0]];
  covers.set(new Uint32Array(Float32Array.from(bounds).buffer), 2);
  // Plain dielectric slabs never draw walls, so skip packing edge/cut arrays.
  return {
    shapes: new Uint32Array(0),
    subtractShapes: 0,
    fanVertices,
    covers,
    batches: new Uint32Array([0, 0, kept.length * 3, 0, 1]),
    contourEdges,
    contourEdgeOperations,
  };
}
