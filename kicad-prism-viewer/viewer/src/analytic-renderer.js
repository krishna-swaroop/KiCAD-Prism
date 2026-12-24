import { SharedGeometry } from "./shared-geometry.js";
import {
  ABSENT_VALUE,
  ANALYTIC_ARROW_SHADER,
  ANALYTIC_BARREL_SHADER,
  ANALYTIC_SHADER,
  ANALYTIC_WALL_SHADER,
  BARREL_INSTANCE_BYTES,
  BARREL_VIEW_BYTES,
  EDGE_SKIRT,
  EDGE_WORDS,
  GHOST_VERTICES,
  WALL_INSTANCE_BYTES,
  BATCH_WORDS,
  COVER_WORDS,
  OVERLAY_FIELD,
  OVERLAY_NONE,
  OVERLAY_VALUES,
  PALETTE_BYTES,
  SHAPE_WORDS,
  SLICE_UNIFORM_BYTES,
  STENCIL_STEPS,
} from "./analytic-shaders.js";
import { DEFAULT_ANALYTIC_STYLE, RAMP_SIZE, resolveStyle, sampleColormap } from "./analytic-colormaps.js";
import { plainSlab, planOpenings, withPackedEdges } from "./analytic-prepare.js";
import { frustumPlanes } from "./occurrences.js";

const BLEND = {
  color: { srcFactor: "src-alpha", dstFactor: "one-minus-src-alpha" },
  alpha: { srcFactor: "one", dstFactor: "one-minus-src-alpha" },
};

/** `values` with every non-finite entry replaced by the absent sentinel. */
export function withSentinels(values) {
  const out = Float32Array.from(values);
  for (let index = 0; index < out.length; index += 1) if (!Number.isFinite(out[index])) out[index] = ABSENT_VALUE;
  return out;
}

/**
 * The analytic pipeline family: draws stack slices of a kicad_monkey
 * materialization pack, lowered by `analytic-pack.js`, into the renderer's
 * pass after its opaque geometry, and colours them from simulation results.
 *
 * A slice is `{ key, layerId, z, color, outer, bottom, lowered, bounds }`: `z` in
 * world metres before the layer's exploded offset, `color` linear RGBA, and
 * `bounds` the slice's board-millimetre extent. Without the stencil feature
 * only add shapes draw (no subtracts, no regions); `stats().degraded` says so.
 */
/** Pixels a slice's scissor reaches past its projected extent (MSAA, dilated shapes, wall shading). */
const SCISSOR_MARGIN_PX = 2;
// X-ray (a lit net): the copper around it, neutral grey, all its faces together this opaque.
const XRAY_COPPER_RGB = [0.5, 0.55, 0.64];
const XRAY_STACK_ALPHA = 0.5;
// A board of a system that holds none of the lit nets: its nearest layer only, fainter still.
const XRAY_QUIET_ALPHA = 0.08;

/** How far (mm) a conformal mask's step stands off its copper, clearing the copper's wall. */
export const STEP_CLEARANCE_MM = 0.0005;

/** The viewer's board-layer role of an analytic slice role. */
const BOARD_ROLE = { mask: "soldermask", silk: "silkscreen", paste: "paste" };

/**
 * Whether `hidden` (a set of "role:side" keys, as `boardLayerKey` makes)
 * hides `slice`: a side's solder mask, silkscreen or paste.
 */
export function hiddenBoardLayer(hidden, slice) {
  const role = BOARD_ROLE[slice.role];
  return Boolean(hidden?.size && role) && hidden.has(boardLayerKey(role, slice.faceDown ? "back" : "front"));
}

/**
 * `looks` with the solder mask and paste the stackup states (`semantic_geometry.board_looks`)
 * filled in where no mesh layer gave one; the materials match the mesh mask's.
 */
export function withStackupLooks(looks, stackup) {
  const mask = stackup?.soldermask?.front;
  if (!looks.soldermask && mask?.length >= 3) looks.soldermask = { color: mask, metallic: 0, roughness: 0.6 };
  if (!looks.paste && stackup?.paste?.length >= 3) looks.paste = { color: stackup.paste, metallic: 0, roughness: 0.45 };
  if (!looks.silkscreen && stackup?.silkscreen?.length >= 3) looks.silkscreen = { color: stackup.silkscreen, metallic: 0, roughness: 0.8 };
  return looks;
}

/** The key a side's board layer is hidden by: "soldermask:front", "paste:back", ... */
export function boardLayerKey(role, side) {
  return `${role}:${side}`;
}

/**
 * GPU bytes of field textures kept for overlays shown lately, so switching
 * back is free (the overlay shown always stays, whatever its size).
 */
export const FIELD_CACHE_BYTES = 128 * 1048576;

/**
 * Field textures by raster (its values array), least recently used first
 * out once over `budget` bytes; the rasters of the overlay in force are
 * never dropped (`trim` runs after they are all touched).
 */
export class FieldTextureCache {
  constructor(budget) {
    this.budget = budget;
    this.entries = new Map();
    this.generation = 0;
  }

  texture(raster, make) {
    const key = raster.values;
    let entry = this.entries.get(key);
    if (entry) this.entries.delete(key);
    else entry = { texture: make(), bytes: raster.width * raster.height * 4 };
    entry.used = this.generation;
    this.entries.set(key, entry);
    return entry.texture;
  }

  bytes() {
    let bytes = 0;
    for (const entry of this.entries.values()) bytes += entry.bytes;
    return bytes;
  }

  trim() {
    let bytes = this.bytes();
    for (const [key, entry] of this.entries) {
      if (bytes <= this.budget) break;
      if (entry.used === this.generation) continue;
      entry.texture.destroy();
      bytes -= entry.bytes;
      this.entries.delete(key);
    }
    this.generation += 1;
  }

  clear() {
    for (const entry of this.entries.values()) entry.texture.destroy();
    this.entries.clear();
  }
}

/** Below this many pixels tall, a slab's shape walls are not drawn. */
export const WALL_MIN_PIXELS = 0.3;
/** CSS-pixel barrel radius below which distant vias use the Early-Z cylinder strip LOD. */
export const BARREL_LOD_RADIUS_CSS_PX = 2.5;
/** Slightly expanded barrel LOD radius (CSS px) during active camera orbit/pan/zoom. */
export const BARREL_LOD_INTERACTIVE_CSS_PX = 3.5;

const SPATIAL_GRID = 8;
const SPATIAL_CELLS = SPATIAL_GRID * SPATIAL_GRID;
const EDGE_TILE_MIN_COUNT = 512;
const BARREL_TILE_MIN_COUNT = 256;
const FAN_TILE_MIN_VERTICES = 1536;
const SHAPE_TILE_MIN_COUNT = 512;
// Safety margin (metres) around edge/fan/shape tiles covering RING_MM, step dilation, and MSAA.
const EDGE_TILE_PAD_M = 0.00015;
const FAN_TILE_PAD_M = 1e-5;
const SHAPE_TILE_PAD_M = 0.0001;

/** True when the world AABB [x0,y0,z0,x1,y1,z1] lies completely outside any frustum plane. */
function boxOutsidePlanes(planes, x0, y0, z0, x1, y1, z1) {
  for (let i = 0; i < 6; i += 1) {
    const p = planes[i];
    const a = p[0], b = p[1], c = p[2], d = p[3];
    const x = a >= 0 ? x1 : x0;
    const y = b >= 0 ? y1 : y0;
    const z = c >= 0 ? z1 : z0;
    if (a * x + b * y + c * z + d < 0) return true;
  }
  return false;
}

/** Max screen-space pixel span of a vertical `height`-metre wall anywhere in `[x0,y0,z0,x1,y1,z1]`. */
function boxWallPixels(matrix, canvas, eye, x0, y0, z0, x1, y1, z1, height) {
  if (!matrix || !canvas) return Infinity;
  const m0 = matrix[0], m1 = matrix[1], m3 = matrix[3];
  const m4 = matrix[4], m5 = matrix[5], m7 = matrix[7];
  const m8 = matrix[8], m9 = matrix[9], m11 = matrix[11];
  const m12 = matrix[12], m13 = matrix[13], m15 = matrix[15];
  const halfW = canvas.width * 0.5;
  const halfH = canvas.height * 0.5;
  let most = 0;
  // Test the 4 XY corners at z0 (and z1 only when slab height spans more than a single layer)
  // without closure allocation in the per-tile hot loop.
  const zLayers = (z1 - z0) > height * 2 ? 2 : 1;
  for (let zi = 0; zi < zLayers; zi += 1) {
    const z = zi === 0 ? z0 : z1;
    const zb = z + height;
    const m8z = m8 * z + m12, m9z = m9 * z + m13, m11z = m11 * z + m15;
    const m8zb = m8 * zb + m12, m9zb = m9 * zb + m13, m11zb = m11 * zb + m15;
    for (let c = 0; c < 4; c += 1) {
      const x = (c & 1) ? x1 : x0;
      const y = (c & 2) ? y1 : y0;
      const xyW = m3 * x + m7 * y;
      const wa = xyW + m11z;
      const wb = xyW + m11zb;
      if (!(wa > 1e-9) || !(wb > 1e-9)) return Infinity;
      const xyX = m0 * x + m4 * y;
      const xyY = m1 * x + m5 * y;
      const dx = ((xyX + m8zb) / wb - (xyX + m8z) / wa) * halfW;
      const dy = ((xyY + m9zb) / wb - (xyY + m9z) / wa) * halfH;
      const px = Math.hypot(dx, dy);
      if (px > most) most = px;
    }
  }
  if (eye?.[3]) {
    const invW = 1 / eye[3];
    const ex = Math.min(x1, Math.max(x0, eye[0] * invW));
    const ey = Math.min(y1, Math.max(y0, eye[1] * invW));
    const ez = Math.min(z1, Math.max(z0, eye[2] * invW));
    const ezb = ez + height;
    const xyW = m3 * ex + m7 * ey;
    const wa = xyW + m11 * ez + m15;
    const wb = xyW + m11 * ezb + m15;
    if (!(wa > 1e-9) || !(wb > 1e-9)) return Infinity;
    const xyX = m0 * ex + m4 * ey;
    const xyY = m1 * ex + m5 * ey;
    const dx = ((xyX + m8 * ezb + m12) / wb - (xyX + m8 * ez + m12) / wa) * halfW;
    const dy = ((xyY + m9 * ezb + m13) / wb - (xyY + m9 * ez + m13) / wa) * halfH;
    const px = Math.hypot(dx, dy);
    if (px > most) most = px;
  }
  return most;
}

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
      // Board mm (Y down) -> world metres (Y up), padded slightly for skirt ring/step.
      x0: tMinX[c] * 0.001 - EDGE_TILE_PAD_M,
      y0: -tMaxY[c] * 0.001 - EDGE_TILE_PAD_M,
      x1: tMaxX[c] * 0.001 + EDGE_TILE_PAD_M,
      y1: -tMinY[c] * 0.001 + EDGE_TILE_PAD_M,
    });
  }
  return tiles;
}

/**
 * Counting-sort `count` packed 64-byte barrel records into an 8x8 world-XY spatial
 * grid so high-zoom views only submit visible barrel tiles to the GPU.
 */
export function bucketBarrels(data, count) {
  if (count < BARREL_TILE_MIN_COUNT) return { data, tiles: null };
  const wordsPerBarrel = BARREL_INSTANCE_BYTES / 4;
  const srcU32 = new Uint32Array(data.buffer || data, data.byteOffset || 0, count * wordsPerBarrel);
  const srcF32 = new Float32Array(data.buffer || data, data.byteOffset || 0, count * wordsPerBarrel);
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (let i = 0; i < count; i += 1) {
    const off = i * wordsPerBarrel;
    const cx = srcF32[off], cy = srcF32[off + 1];
    if (cx < minX) minX = cx;
    if (cx > maxX) maxX = cx;
    if (cy < minY) minY = cy;
    if (cy > maxY) maxY = cy;
  }
  const spanX = maxX - minX;
  const spanY = maxY - minY;
  if (!(spanX > 1e-6) || !(spanY > 1e-6)) return { data, tiles: null };
  const invX = SPATIAL_GRID / spanX;
  const invY = SPATIAL_GRID / spanY;
  const counts = new Uint32Array(SPATIAL_CELLS);
  const cells = new Uint8Array(count);
  for (let i = 0; i < count; i += 1) {
    const off = i * wordsPerBarrel;
    const tx = Math.min(SPATIAL_GRID - 1, Math.max(0, ((srcF32[off] - minX) * invX) | 0));
    const ty = Math.min(SPATIAL_GRID - 1, Math.max(0, ((srcF32[off + 1] - minY) * invY) | 0));
    const cell = ty * SPATIAL_GRID + tx;
    cells[i] = cell;
    counts[cell] += 1;
  }
  const starts = new Uint32Array(SPATIAL_CELLS);
  let cursor = 0;
  for (let c = 0; c < SPATIAL_CELLS; c += 1) {
    starts[c] = cursor;
    cursor += counts[c];
  }
  const writePos = new Uint32Array(starts);
  const dstBuf = new ArrayBuffer(count * BARREL_INSTANCE_BYTES);
  const dstU32 = new Uint32Array(dstBuf);
  const tX0 = new Float32Array(SPATIAL_CELLS).fill(Infinity);
  const tY0 = new Float32Array(SPATIAL_CELLS).fill(Infinity);
  const tZ0 = new Float32Array(SPATIAL_CELLS).fill(Infinity);
  const tX1 = new Float32Array(SPATIAL_CELLS).fill(-Infinity);
  const tY1 = new Float32Array(SPATIAL_CELLS).fill(-Infinity);
  const tZ1 = new Float32Array(SPATIAL_CELLS).fill(-Infinity);
  for (let i = 0; i < count; i += 1) {
    const cell = cells[i];
    const srcOff = i * wordsPerBarrel;
    const dstOff = writePos[cell] * wordsPerBarrel;
    writePos[cell] += 1;
    for (let w = 0; w < wordsPerBarrel; w += 1) dstU32[dstOff + w] = srcU32[srcOff + w];
    const cx = srcF32[srcOff], cy = srcF32[srcOff + 1], half = srcF32[srcOff + 2];
    const r = (srcF32[srcOff + 4] + half) * 1.02 + 1e-5;
    const zTop = srcF32[srcOff + 6], zBot = srcF32[srcOff + 7];
    const zlo = zTop < zBot ? zTop : zBot;
    const zhi = zTop > zBot ? zTop : zBot;
    if (cx - r < tX0[cell]) tX0[cell] = cx - r;
    if (cx + r > tX1[cell]) tX1[cell] = cx + r;
    if (cy - r < tY0[cell]) tY0[cell] = cy - r;
    if (cy + r > tY1[cell]) tY1[cell] = cy + r;
    if (zlo < tZ0[cell]) tZ0[cell] = zlo;
    if (zhi > tZ1[cell]) tZ1[cell] = zhi;
  }
  const tiles = [];
  for (let c = 0; c < SPATIAL_CELLS; c += 1) {
    if (!counts[c]) continue;
    tiles.push({
      first: starts[c],
      count: counts[c],
      x0: tX0[c],
      y0: tY0[c],
      z0: tZ0[c],
      x1: tX1[c],
      y1: tY1[c],
      z1: tZ1[c],
    });
  }
  return { data: dstBuf, tiles };
}


/**
 * Counting-sort `vertexCount` fan vertices (2D board-mm triangles) starting at
 * `firstVertex` into an 8x8 spatial grid. Stencil XOR (`invert`) is commutative
 * and associative, so reordering triangles within a batch is bit-exact while
 * letting high-zoom views frustum-cull off-screen fan tiles.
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
      // Board mm (Y down) -> world metres (Y up).
      x0: tMinX[c] * 0.001 - FAN_TILE_PAD_M,
      y0: -tMaxY[c] * 0.001 - FAN_TILE_PAD_M,
      x1: tMaxX[c] * 0.001 + FAN_TILE_PAD_M,
      y1: -tMinY[c] * 0.001 + FAN_TILE_PAD_M,
    });
  }
  return tiles;
}

/**
 * Counting-sort `count` packed SHAPE_WORDS shape records starting at
 * `firstShape` into an 8x8 spatial grid over transformed board-mm bounds.
 * When `oldToNew` is provided, writes `oldToNew[i] = newLocalIndex` so callers
 * can remap `cuts` and `EDGE_SKIRT` references cleanly.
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
      // Board mm (Y down) -> world metres (Y up).
      x0: tMinX[c] * 0.001 - SHAPE_TILE_PAD_M,
      y0: -tMaxY[c] * 0.001 - SHAPE_TILE_PAD_M,
      x1: tMaxX[c] * 0.001 + SHAPE_TILE_PAD_M,
      y1: -tMinY[c] * 0.001 + SHAPE_TILE_PAD_M,
    });
  }
  return tiles;
}

// The bind group layout and shader module, one per device: every analytic
// renderer of the device shares them, so cached pipelines fit any of them.
const SHARED = new WeakMap();
// Compiled pipeline sets per device, by format, samples and stencil.
const PIPELINES = new WeakMap();
// Each dielectric's plain slab (see `makePlainSlabs`), made once for a design's copies.
const PLAIN_SLABS = new WeakMap();
// Shared deferred edge-buffer keys per `lowered` slice so board copies share GPU buffers.
const EDGE_TAGS = new WeakMap();

function sharedFor(device) {
  let shared = SHARED.get(device);
  if (!shared) {
    shared = {
      geometry: new SharedGeometry(),
      layout: device.createBindGroupLayout({
        label: "analytic",
        entries: [
          { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: "uniform" } },
          { binding: 1, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: "uniform" } },
          { binding: 2, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: "read-only-storage" } },
          { binding: 3, visibility: GPUShaderStage.VERTEX, buffer: { type: "read-only-storage" } },
          { binding: 4, visibility: GPUShaderStage.FRAGMENT, buffer: { type: "read-only-storage" } },
          { binding: 5, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: "unfilterable-float" } },
          { binding: 6, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: "read-only-storage" } },
          { binding: 7, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: "read-only-storage" } },
          { binding: 8, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: "read-only-storage" } },
          { binding: 9, visibility: GPUShaderStage.FRAGMENT, buffer: { type: "read-only-storage" } },
          { binding: 10, visibility: GPUShaderStage.FRAGMENT, buffer: { type: "uniform" } },
          { binding: 11, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: "uint" } },
        ],
      }),
      module: device.createShaderModule({ label: "analytic", code: ANALYTIC_SHADER }),
      barrelLayout: null,
      barrelPipelineLayout: null,
      barrelModule: null,
      wallModule: null,
    };
    SHARED.set(device, shared);
  }
  return shared;
}

function barrelSharedFor(device) {
  const shared = sharedFor(device);
  if (!shared.barrelLayout) {
    const all = GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT;
    shared.barrelLayout = device.createBindGroupLayout({
      label: "analytic-barrels",
      entries: [
        { binding: 0, visibility: all, buffer: { type: "uniform" } },
        { binding: 1, visibility: all, buffer: { type: "uniform" } },
        { binding: 2, visibility: all, buffer: { type: "read-only-storage" } },
        { binding: 3, visibility: GPUShaderStage.FRAGMENT, buffer: { type: "read-only-storage" } },
        { binding: 4, visibility: all, buffer: { type: "read-only-storage" } },
        { binding: 5, visibility: all, buffer: { type: "read-only-storage" } },
        { binding: 6, visibility: all, buffer: { type: "read-only-storage" } },
        { binding: 7, visibility: GPUShaderStage.FRAGMENT, buffer: { type: "uniform" } },
      ],
    });
    shared.barrelPipelineLayout = device.createPipelineLayout({ bindGroupLayouts: [shared.barrelLayout] });
    shared.barrelModule = device.createShaderModule({ label: "analytic-barrels", code: ANALYTIC_BARREL_SHADER });
    shared.wallModule = device.createShaderModule({ label: "analytic-walls", code: ANALYTIC_WALL_SHADER });
  }
  return shared;
}

function auxiliaryPipelineSet(renderer, create, samples = renderer.sampleCount || 1) {
  const { barrelPipelineLayout: layout, barrelModule: module, wallModule } = barrelSharedFor(renderer.device);
  const depthFormat = renderer.depthFormat;
  const makeBarrel = (format, pick) => create({
    label: `analytic-barrel${pick ? "-pick" : ""}`,
    layout,
    vertex: { module, entryPoint: "vs_barrel", constants: { PICK_PASS: pick ? 1 : 0 } },
    fragment: {
      module,
      entryPoint: pick ? "fs_barrel_pick" : "fs_barrel",
      targets: [{ format }],
    },
    primitive: { topology: "triangle-list", cullMode: "back" },
    depthStencil: { format: depthFormat, depthWriteEnabled: true, depthCompare: "greater" },
    multisample: { count: pick ? 1 : samples },
  });
  const makeWall = (blended) => create({
    label: `analytic-wall${blended ? "-blend" : ""}`,
    layout,
    vertex: { module: wallModule, entryPoint: "vs_wall" },
    fragment: { module: wallModule, entryPoint: "fs_wall", targets: [{ format: renderer.format, ...(blended ? { blend: BLEND } : {}) }] },
    primitive: { topology: "triangle-list", cullMode: "none" },
    depthStencil: { format: depthFormat, depthWriteEnabled: true, depthCompare: "greater" },
    multisample: { count: samples },
  });
  return {
    barrelColor: makeBarrel(renderer.format, false),
    barrelLod: create({
      label: "analytic-barrel-lod",
      layout,
      vertex: { module, entryPoint: "vs_barrel_lod" },
      fragment: { module, entryPoint: "fs_barrel_lod", targets: [{ format: renderer.format }] },
      primitive: { topology: "triangle-list", cullMode: "none" },
      depthStencil: { format: depthFormat, depthWriteEnabled: true, depthCompare: "greater" },
      multisample: { count: samples },
    }),
    barrelPick: makeBarrel("rg32uint", true),
    ghost: create({
      label: "analytic-ghost-barrel",
      layout,
      vertex: { module, entryPoint: "vs_ghost" },
      fragment: { module, entryPoint: "fs_ghost", targets: [{ format: renderer.format, blend: BLEND }] },
      primitive: { topology: "triangle-list", cullMode: "none" },
      depthStencil: { format: depthFormat, depthWriteEnabled: false, depthCompare: "greater" },
      multisample: { count: samples },
    }),
    wallOpaque: makeWall(false),
    wallBlend: makeWall(true),
  };
}

function pipelineContext(renderer, samples = renderer.sampleCount || 1) {
  const shared = sharedFor(renderer.device);
  return {
    device: renderer.device,
    depthFormat: renderer.depthFormat,
    stencil: renderer.stencil,
    samples,
    layout: shared.layout,
    module: shared.module,
  };
}

function pipelineKey(renderer, samples = renderer.sampleCount || 1) {
  return `${renderer.format}|${samples}|${renderer.depthFormat}|${renderer.stencil ? 1 : 0}`;
}

function pipelineCache(device) {
  let byKey = PIPELINES.get(device);
  if (!byKey) {
    byKey = new Map();
    PIPELINES.set(device, byKey);
  }
  return byKey;
}

function cachedPipelines(renderer, samples = renderer.sampleCount || 1) {
  return pipelineCache(renderer.device).get(pipelineKey(renderer, samples))?.ready || null;
}

function storePipelines(renderer, pipelines, samples = renderer.sampleCount || 1) {
  const byKey = pipelineCache(renderer.device);
  const key = pipelineKey(renderer, samples);
  if (!byKey.get(key)?.ready) byKey.set(key, { ready: pipelines, promise: Promise.resolve(pipelines) });
  return pipelines;
}

/**
 * Every analytic pipeline for `format` (`pick`: the 1-sample id variants),
 * each made by `create` from its descriptor: createRenderPipeline, or
 * createRenderPipelineAsync for a prewarm (then the values are promises).
 */
function pipelineSet(context, format, pick, create) {
    const layout = context.device.createPipelineLayout({ bindGroupLayouts: [context.layout] });
    const make = (name, vertex, fragment, step, buffers = [], blended = false, cullMode = "none") => {
      const plan = STENCIL_STEPS[step];
      const depthStencil = {
        format: context.depthFormat,
        depthWriteEnabled: plan.depth,
        depthCompare: plan.depth || plan.depthTest ? "greater" : "always",
      };
      if (context.stencil) {
        Object.assign(depthStencil, {
          stencilFront: plan.face,
          stencilBack: plan.face,
          stencilReadMask: plan.read,
          stencilWriteMask: plan.write,
        });
      }
      return create({
        label: `analytic-${name}${pick ? "-pick" : ""}`,
        layout,
        vertex: { module: context.module, entryPoint: vertex, buffers },
        fragment: {
          module: context.module,
          entryPoint: pick ? `${fragment}_pick` : fragment,
          ...(pick ? {} : { constants: { SAMPLES: context.samples } }),
          targets: [{ format, writeMask: plan.color ? GPUColorWrite.ALL : 0, ...(blended && !pick ? { blend: BLEND } : {}) }],
        },
        primitive: { topology: "triangle-list", cullMode },
        depthStencil,
        multisample: { count: pick ? 1 : context.samples },
      });
    };
    const fanBuffers = [{ arrayStride: 8, attributes: [{ shaderLocation: 0, offset: 0, format: "float32x2" }] }];
    return {
      shapeMask: make("shape-mask", "vs_shape", "fs_shape_mask", "shapeMask"),
      shapeAdd: make("shape", "vs_shape", "fs_shape", "shapeAdd"),
      fan: make("fan", "vs_fan", "fs_plain_mask", "fan", fanBuffers),
      coverSubtract: make("cover-subtract", "vs_cover", "fs_plain_mask", "coverSubtract"),
      coverMark: make("cover-mark", "vs_cover", "fs_plain_mask", "coverMark"),
      coverAdd: make("cover", "vs_cover", "fs_cover", "coverAdd"),
      coverClear: make("cover-clear", "vs_cover", "fs_plain_mask", "coverClear"),
      clear: make("clear", "vs_clear", "fs_plain_mask", "clear"),
      // A slab's side walls: its regions' edges, and its shapes' outline skirts.
      regionWall: make("region-wall", "vs_region_wall", "fs_region_wall", "solid"),
      skirt: make("skirt", "vs_skirt", "fs_skirt", "solid"),
      // Board layers other than copper are never picked.
      ...(pick ? {} : {
        shapeLay: make("shape-lay", "vs_shape", "fs_shape_mask", "shapeLay"),
        coverLay: make("cover-lay", "vs_cover", "fs_cover_mask", "coverLay"),
        shapeBlend: make("shape-blend", "vs_shape", "fs_shape", "shapeBlend", [], true),
        coverBlend: make("cover-blend", "vs_cover", "fs_cover", "coverBlend", [], true),
        tintCovered: make("tint-covered", "vs_clear", "fs_tint_covered", "tintCovered", [], true),
        tintPlain: make("tint-plain", "vs_clear", "fs_tint_plain", "tintPlain", [], true),
        // The conformal mask (see `encodeConformal`).
        footShape: make("foot-shape", "vs_shape", "fs_shape_mask", "footShape"),
        footCover: make("foot-cover", "vs_cover", "fs_cover_mask", "footCover"),
        tintHigh: make("tint-high", "vs_clear", "fs_tint_covered", "tintHigh", [], true),
        tintHighCopper: make("tint-high-copper", "vs_clear", "fs_tint_covered", "tintHighCopper", [], true),
        tintLow: make("tint-low", "vs_clear", "fs_tint_plain", "tintLow", [], true),
        regionStep: make("region-step", "vs_region_step", "fs_region_step", "coat"),
        step: make("step", "vs_step", "fs_step", "coat"),
        clearLay: make("clear-lay", "vs_clear", "fs_plain_mask", "clearLay"),
        clearFoot: make("clear-foot", "vs_clear", "fs_plain_mask", "clearFoot"),
        shapeOnFoot: make("shape-on-foot", "vs_shape", "fs_shape", "shapeOnFoot", [], true),
        shapeOffFoot: make("shape-off-foot", "vs_shape", "fs_shape", "shapeOffFoot", [], true),
        coverOnFoot: make("cover-on-foot", "vs_cover", "fs_cover", "coverOnFoot", [], true),
        coverOffFoot: make("cover-off-foot", "vs_cover", "fs_cover", "coverOffFoot", [], true),
      }),
    };
}

export class AnalyticRenderer {
  constructor(renderer) {
    this.renderer = renderer;
    this.device = renderer.device;
    this.stencil = renderer.stencil;
    // The host's colour samples; picking draws one.
    this.samples = renderer.sampleCount || 1;
    this.slices = [];
    // The board's outside faces' heights, and the last view's eye (see `behindBoard`).
    this.skin = null;
    this.eye = null;
    this.viewMatrix = null;
    this.extent = null;
    this.overlay = { mode: OVERLAY_NONE, range: [0, 1] };
    const shared = sharedFor(this.device);
    this.layout = shared.layout;
    this.module = shared.module;
    // Artwork this board draws, shared with the other copies of its design.
    this.geometry = shared.geometry;
    this.held = new Set();
    // The board clip (setBoardClipMask); a 1×1 stand-in until there is one.
    this.boardClip = null;
    this.emptyClip = this.device.createTexture({ label: "analytic-clip-none", size: [1, 1], format: "r8uint", usage: GPUTextureUsage.TEXTURE_BINDING });
    // The overlay's colours (see analytic-colormaps.js), before any pipeline binds them.
    this.palette = this.device.createBuffer({ label: "analytic-palette", size: PALETTE_BYTES, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    this.style = resolveStyle(DEFAULT_ANALYTIC_STYLE);
    this.writePalette();
    // Compiled once per device and format (see `AnalyticRenderer.prewarm`).
    const cached = cachedPipelines(renderer);
    this.pipelines = cached || storePipelines(renderer, {
      color: this.makePipelines(renderer.format, false),
      pick: this.makePipelines("rg32uint", true),
      aux: auxiliaryPipelineSet(renderer, (d) => this.device.createRenderPipeline(d)),
    });
    this.emptyValues = this.buffer(new Float32Array([ABSENT_VALUE]), GPUBufferUsage.STORAGE, "analytic-values-empty");
    this.valuesBuffer = this.emptyValues;
    this.emptyEdges = this.buffer(new Uint32Array(EDGE_WORDS), GPUBufferUsage.STORAGE, "analytic-edges-empty");
    this.emptyCuts = this.buffer(new Uint32Array(1), GPUBufferUsage.STORAGE, "analytic-cuts-empty");
    this.emptyField = this.fieldTexture(1, 1, new Float32Array([ABSENT_VALUE]));
    this.detailWalls = new Map();
    this.detailSteps = new Map();
    this.lastWallUseAt = 0;
    this.hasInnerSlices = false;
    this.innerLoaded = true;
    this.innerPending = false;
    this.lastInnerUseAt = 0;
    this.outerLayerIds = new Set();
    this.onRequestInnerSlices = null;
    this.deferBindGroups = false;
    this.uniformScratch = new ArrayBuffer(SLICE_UNIFORM_BYTES);
    this.uniformF32 = new Float32Array(this.uniformScratch);
    this.uniformU32 = new Uint32Array(this.uniformScratch);
    this.layerOffsetsScratch = new Float32Array(256);
    this.lastLayerOffsets = new Float32Array(256);
    this.layerOffsetsUploaded = false;
    this._lastViewMatrix = null;
    this._lastViewLayerOffsets = null;
    this._lastViewContext = null;
    this._frameCopperLooks = null;
    this._frameBoardLooks = null;
    this._wallPixelsMatrix = null;
    this._wallPixelsCache = new Map();
    this._frustumPlanes = null;
    this._liftMin = 0;
    this._liftMax = 0;
    this._lodRadiusPx = 0;
    this.faintBySamples = new Map();
    // Each operation's viewer net id (0 for none), for net glow and isolation.
    this.netsBuffer = this.buffer(new Uint32Array(1), GPUBufferUsage.STORAGE, "analytic-nets");
    this.fieldCache = new FieldTextureCache(FIELD_CACHE_BYTES);
    this.makeBarrelPipelines();
    // Arrow pipeline is only used by simulation vector overlays; compile lazily on first setArrows().
    this.drawnLayers = new Uint32Array(256);
    this.drawnLayersBuffer = null;
    this.arrowLayout = null;
    this.arrowPipeline = null;
    this.arrows = null;
  }

  /** The globals the shaders read: a system scene asset's own (its view times its model), else the renderer's. */
  globals() {
    return this.renderer.analyticGlobalBuffer || this.renderer.globalBuffer;
  }

  ensureArrowPipeline() {
    if (this.arrowPipeline) return;
    this.arrowLayout = this.device.createBindGroupLayout({
      label: "analytic-arrows",
      entries: [
        { binding: 0, visibility: GPUShaderStage.VERTEX, buffer: { type: "uniform" } },
        { binding: 1, visibility: GPUShaderStage.VERTEX, buffer: { type: "read-only-storage" } },
        { binding: 2, visibility: GPUShaderStage.VERTEX, buffer: { type: "read-only-storage" } },
        { binding: 3, visibility: GPUShaderStage.FRAGMENT, buffer: { type: "uniform" } },
        { binding: 4, visibility: GPUShaderStage.VERTEX, buffer: { type: "read-only-storage" } },
      ],
    });
    // Per layer, 1 while this frame drew its copper (see encodeInto).
    this.drawnLayersBuffer = this.buffer(this.drawnLayers, GPUBufferUsage.STORAGE, "analytic-drawn-layers");
    const module = this.device.createShaderModule({ label: "analytic-arrows", code: ANALYTIC_ARROW_SHADER });
    this.arrowPipeline = this.device.createRenderPipeline({
      label: "analytic-arrow",
      layout: this.device.createPipelineLayout({ bindGroupLayouts: [this.arrowLayout] }),
      vertex: { module, entryPoint: "vs_arrow" },
      fragment: { module, entryPoint: "fs_arrow", targets: [{ format: this.renderer.format, blend: BLEND }] },
      primitive: { topology: "triangle-list", cullMode: "none" },
      // Over the copper they lie on, never hiding each other: drawn in order.
      depthStencil: { format: this.renderer.depthFormat, depthWriteEnabled: false, depthCompare: "greater-equal" },
      multisample: { count: this.samples },
    });
  }

  /** The palette's ramps and outline from `this.style`. */
  writePalette() {
    const data = new Float32Array(PALETTE_BYTES / 4);
    data.set(sampleColormap(this.style.fieldColormap, RAMP_SIZE), 0);
    data.set(sampleColormap(this.style.arrowColormap, RAMP_SIZE), RAMP_SIZE * 4);
    data.set(this.style.arrowOutline, 2 * RAMP_SIZE * 4);
    this.device.queue.writeBuffer(this.palette, 0, data);
    this.renderer.invalidate?.();
  }

  /** Change how overlays look (see DEFAULT_ANALYTIC_STYLE); returns the style in force. */
  setStyle(style) {
    this.style = resolveStyle(style, this.style);
    this.writePalette();
    return this.style;
  }

  /** Current arrows `{ data, count }` (see `planArrows`), or null to clear. */
  setArrows(arrows) {
    this.arrows?.buffer.destroy();
    this.arrows = arrows?.count
      ? { buffer: this.buffer(new Uint8Array(arrows.data), GPUBufferUsage.STORAGE, "analytic-arrows"), count: arrows.count }
      : null;
    if (this.arrows) {
      this.ensureArrowPipeline();
      this.arrows.bindGroup = this.device.createBindGroup({
        layout: this.arrowLayout,
        entries: [
          { binding: 0, resource: { buffer: this.globals() } },
          { binding: 1, resource: { buffer: this.arrows.buffer } },
          { binding: 2, resource: { buffer: this.layerOffsets } },
          { binding: 3, resource: { buffer: this.palette } },
          { binding: 4, resource: { buffer: this.drawnLayersBuffer } },
        ],
      });
    }
    this.renderer.invalidate?.();
  }

  /** The arrows into an open colour pass: outlines, then the arrows. */
  encodeArrows(pass) {
    if (!this.arrows) return 0;
    // Only on copper this frame drew: none float over hidden layers.
    this.device.queue.writeBuffer(this.drawnLayersBuffer, 0, this.drawnLayers);
    pass.setPipeline(this.arrowPipeline);
    pass.setBindGroup(0, this.arrows.bindGroup);
    pass.draw(9, 2 * this.arrows.count);
    return 1;
  }

  makeBarrelPipelines() {
    this.barrelLayout = barrelSharedFor(this.device).barrelLayout;
    const aux = this.pipelines.aux || auxiliaryPipelineSet(this.renderer, (d) => this.device.createRenderPipeline(d), this.samples);
    this.pipelines.aux = aux;
    this.barrelPipelines = { color: aux.barrelColor, lod: aux.barrelLod, pick: aux.barrelPick };
    this.ghostPipeline = aux.ghost;
    this.barrelView = this.device.createBuffer({ label: "analytic-barrel-view", size: BARREL_VIEW_BYTES, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    this.layerOffsets = this.device.createBuffer({ label: "analytic-layer-offsets", size: 256 * 4, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
    this.viewScratch = new ArrayBuffer(BARREL_VIEW_BYTES);
    this.viewF32 = new Float32Array(this.viewScratch);
    this.viewU32 = new Uint32Array(this.viewScratch);
    this.barrels = null;
    this.wallPipelines = { opaque: aux.wallOpaque, blend: aux.wallBlend };
    this.walls = null;
  }

  /** Pipeline set matching the active pass sample count (supports 1x interactive <-> 4x settled MSAA). */
  activeSet(samples = this.renderer?.activeSampleCount || this.samples) {
    if (!this.renderer || samples === this.samples) return this.pipelines;
    const cached = cachedPipelines(this.renderer, samples);
    if (cached) return cached;
    return storePipelines(this.renderer, {
      color: this.makePipelines(this.renderer.format, false, samples),
      pick: this.pipelines.pick,
      aux: auxiliaryPipelineSet(this.renderer, (d) => this.device.createRenderPipeline(d), samples),
    }, samples);
  }

  /** Side walls of the dielectric slabs, `{ data, count }` (see `planWalls`). */
  setWalls({ data, count }) {
    this.walls?.buffer.destroy();
    this.walls = count ? { buffer: this.buffer(new Uint8Array(data), GPUBufferUsage.STORAGE, "analytic-walls"), count, bindGroup: null } : null;
    if (this.walls && !this.deferBindGroups) this.walls.bindGroup = this.wallBindGroup();
    this.renderer.invalidate?.();
  }

  wallBindGroup() {
    return this.device.createBindGroup({
      layout: this.barrelLayout,
      entries: [
        { binding: 0, resource: { buffer: this.globals() } },
        { binding: 1, resource: { buffer: this.barrelView } },
        { binding: 2, resource: { buffer: this.walls.buffer } },
        { binding: 3, resource: { buffer: this.valuesBuffer } },
        { binding: 4, resource: { buffer: this.layerOffsets } },
        { binding: 5, resource: { buffer: this.netsBuffer } },
        { binding: 6, resource: { buffer: this.renderer.netMaskBuffer } },
        { binding: 7, resource: { buffer: this.palette } },
      ],
    });
  }

  encodeWalls(pass, blended) {
    if (!this.walls) return 0;
    const aux = this.activeSet().aux;
    pass.setPipeline(blended ? aux.wallBlend : aux.wallOpaque);
    pass.setBindGroup(0, this.walls.bindGroup);
    pass.draw(6, this.walls.count);
    return 1;
  }

  /**
   * The frame's shared view: camera, barrel and wall colours, and the
   * layers' exploded offsets, for the barrel and wall pipelines.
   */
  writeView(matrix, layerOffsets, context = {}) {
    // encodeInto() and encodeBarrels() share the exact same frame view; skip the duplicate upload.
    if (
      matrix
      && matrix === this._lastViewMatrix
      && layerOffsets === this._lastViewLayerOffsets
      && context === this._lastViewContext
    ) {
      return;
    }
    this._lastViewMatrix = matrix;
    this._lastViewLayerOffsets = layerOffsets;
    this._lastViewContext = context;
    const offsets = this.layerOffsetsScratch || (this.layerOffsetsScratch = new Float32Array(256));
    offsets.fill(0);
    if (layerOffsets) {
      const len = Math.min(256, layerOffsets.length || 0);
      for (let i = 0; i < len; i += 1) offsets[i] = layerOffsets[i] || 0;
    }
    let offsetsChanged = !this.layerOffsetsUploaded;
    if (!offsetsChanged) {
      for (let i = 0; i < 256; i += 1) {
        if (offsets[i] !== this.lastLayerOffsets[i]) {
          offsetsChanged = true;
          break;
        }
      }
    }
    if (offsetsChanged) {
      this.lastLayerOffsets.set(offsets);
      this.layerOffsetsUploaded = true;
      this.device.queue.writeBuffer(this.layerOffsets, 0, offsets);
    }
    const floats = this.viewF32 || (this.viewF32 = new Float32Array(this.viewScratch));
    const words = this.viewU32 || (this.viewU32 = new Uint32Array(this.viewScratch));
    floats.fill(0);
    this.eye = viewEye(matrix);
    this.viewMatrix = matrix;
    this._frustumPlanes = frustumPlanes(matrix);
    this._wallPixelsMatrix = null;
    this._wallPixelsCache?.clear();
    let liftMin = 0, liftMax = 0;
    if (layerOffsets) {
      const len = Math.min(256, layerOffsets.length || 0);
      for (let i = 0; i < len; i += 1) {
        const v = layerOffsets[i] || 0;
        if (v < liftMin) liftMin = v;
        if (v > liftMax) liftMax = v;
      }
    }
    this._liftMin = liftMin;
    this._liftMax = liftMax;
    floats.set(this.eye, 0);
    const barrelColor = this.renderer.barrelColor || [0.55, 0.35, 0.16, 1];
    floats.set(barrelColor, 4);
    const boardLooks = this._frameBoardLooks || this.boardLooks();
    // The board's edge in its laminate's stackup colour.
    const laminate = this.laminateColor() || boardLooks.substrate?.color || [0.3, 0.32, 0.25, 1];
    const wallOpacity = (context.boardOpacity ?? 1) * (0.15 + 0.85 * (context.assemblyOpacity ?? 1));
    floats[8] = laminate[0];
    floats[9] = laminate[1];
    floats[10] = laminate[2];
    floats[11] = wallOpacity;
    const barrelValues = this.overlay.mode === OVERLAY_VALUES
      || (this.overlay.mode === OVERLAY_FIELD && this.valuesBuffer !== this.emptyValues);
    words[12] = barrelValues ? 1 : 0;
    // X-ray draws only the lit nets' barrels, as isolation does: the faint copper shows the rest.
    words[13] = context.isolateNet || context.xray ? 1 : 0;
    words[14] = this.boardShown(context) ? 1 : 0;
    // Solid: shown, opaque, and not separated (the viewer then hides inner copper).
    words[15] = this.boardShown(context) && (context.boardOpacity ?? 1) >= 0.999 && this.renderer.innerCopperMode !== "all" ? 1 : 0;
    floats[16] = this.overlay.range[0];
    floats[17] = this.overlay.range[1];
    // Separated: any layer lifted off its place (see `ghosted` in the barrel shader).
    let separated = false;
    if (layerOffsets) {
      const len = layerOffsets.length || 0;
      for (let i = 0; i < len; i += 1) {
        if (Math.abs(layerOffsets[i]) > 1e-12) { separated = true; break; }
      }
    }
    this.separated = separated;
    words[18] = this.separated ? 1 : 0;
    // A plated edge (the stackup's edge_plating) is copper, as the barrels are.
    const edgeRgb = this.edgePlated ? barrelColor : laminate;
    floats[20] = edgeRgb[0];
    floats[21] = edgeRgb[1];
    floats[22] = edgeRgb[2];
    floats[23] = wallOpacity;
    const maskRgb = boardLooks.soldermask?.color || [0.06, 0.16, 0.11];
    floats[24] = maskRgb[0];
    floats[25] = maskRgb[1];
    floats[26] = maskRgb[2];
    floats[27] = 1;
    const canvas = this.renderer.canvas;
    const halfH = canvas?.height ? canvas.height * 0.5 : 0;
    const dpr = canvas?.clientHeight > 0 ? Math.max(1, canvas.height / canvas.clientHeight) : 1;
    const lodRadiusPx = halfH > 0 && !context.flat
      ? (context.interactive ? BARREL_LOD_INTERACTIVE_CSS_PX : BARREL_LOD_RADIUS_CSS_PX) * dpr
      : 0;
    this._lodRadiusPx = lodRadiusPx;
    floats[28] = halfH;
    floats[29] = lodRadiusPx;
    floats[30] = 0;
    floats[31] = 0;
    this.device.queue.writeBuffer(this.barrelView, 0, this.viewScratch);
  }

  /**
   * Draw barrels from `{ data, count }` (see `planBarrels`): while set, they
   * replace the renderer's mesh barrels.
   */
  setBarrels({ data, count, skipped = 0 }) {
    this.barrels?.buffer.destroy();
    if (!count) {
      this.barrels = null;
      this.renderer.invalidate?.();
      return;
    }
    const bucketed = bucketBarrels(data, count);
    this.barrels = {
      buffer: this.buffer(new Uint8Array(bucketed.data), GPUBufferUsage.STORAGE, "analytic-barrels"),
      count,
      skipped,
      tiles: bucketed.tiles,
      bindGroup: null,
    };
    if (!this.deferBindGroups) this.barrels.bindGroup = this.barrelBindGroup();
    this.renderer.invalidate?.();
  }

  hasBarrels() {
    return Boolean(this.barrels);
  }

  barrelBindGroup() {
    return this.device.createBindGroup({
      layout: this.barrelLayout,
      entries: [
        { binding: 0, resource: { buffer: this.globals() } },
        { binding: 1, resource: { buffer: this.barrelView } },
        { binding: 2, resource: { buffer: this.barrels.buffer } },
        { binding: 3, resource: { buffer: this.valuesBuffer } },
        { binding: 4, resource: { buffer: this.layerOffsets } },
        { binding: 5, resource: { buffer: this.netsBuffer } },
        { binding: 6, resource: { buffer: this.renderer.netMaskBuffer } },
        { binding: 7, resource: { buffer: this.palette } },
      ],
    });
  }

  /**
   * Draw the barrels into an open pass, for the view `matrix` (the frame's
   * view-projection) and the layers' exploded `layerOffsets`.
   */
  /** Draw tiled instance ranges whose world AABB intersects the view frustum, coalescing adjacent spans. */
  drawBarrelTiles(pass, verticesPerInstance, pick = false) {
    const tiles = this.barrels.tiles;
    const planes = !pick ? this._frustumPlanes : null;
    if (!tiles || !planes) {
      pass.draw(verticesPerInstance, this.barrels.count);
      return;
    }
    const liftMin = this._liftMin || 0;
    const liftMax = this._liftMax || 0;
    let runFirst = -1;
    let runCount = 0;
    for (let i = 0; i < tiles.length; i += 1) {
      const tile = tiles[i];
      if (boxOutsidePlanes(planes, tile.x0, tile.y0, tile.z0 + liftMin, tile.x1, tile.y1, tile.z1 + liftMax)) {
        continue;
      }
      if (runFirst >= 0 && runFirst + runCount === tile.first) {
        runCount += tile.count;
      } else {
        if (runCount > 0) pass.draw(verticesPerInstance, runCount, 0, runFirst);
        runFirst = tile.first;
        runCount = tile.count;
      }
    }
    if (runCount > 0) pass.draw(verticesPerInstance, runCount, 0, runFirst);
  }

  encodeBarrels(pass, layerOffsets, matrix, pick = false) {
    if (!this.barrels) return 0;
    if (matrix) this.writeView(matrix, layerOffsets, this.context);
    const aux = this.activeSet().aux;
    pass.setBindGroup(0, this.barrels.bindGroup);
    if (!pick && this._lodRadiusPx > 0 && aux.barrelLod) {
      pass.setPipeline(aux.barrelLod);
      this.drawBarrelTiles(pass, GHOST_VERTICES, false);
    }
    pass.setPipeline(pick ? aux.barrelPick : aux.barrelColor);
    this.drawBarrelTiles(pass, 36, pick);
    return 1;
  }

  /**
   * Draw the barrels a separated stack shows as ghosts (low translucent
   * tubes; see `vs_ghost`), after the opaque geometry. Nothing while the
   * stack is together: every barrel is then exact.
   */
  encodeGhostBarrels(pass) {
    if (!this.barrels || !this.separated) return 0;
    pass.setPipeline(this.activeSet().aux.ghost);
    pass.setBindGroup(0, this.barrels.bindGroup);
    this.drawBarrelTiles(pass, GHOST_VERTICES, false);
    return 1;
  }

  buffer(data, usage, label) {
    const size = Math.max(16, Math.ceil(data.byteLength / 4) * 4);
    const buffer = this.device.createBuffer({ label, size, usage: usage | GPUBufferUsage.COPY_DST });
    if (data.byteLength) this.device.queue.writeBuffer(buffer, 0, data);
    return buffer;
  }

  fieldTexture(width, height, values) {
    const texture = this.device.createTexture({
      label: "analytic-field",
      size: [width, height],
      format: "r32float",
      usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
    });
    this.device.queue.writeTexture({ texture }, values, { bytesPerRow: width * 4 }, [width, height]);
    return texture;
  }

  makePipelines(format, pick, samples = this.samples) {
    return pipelineSet(pipelineContext(this.renderer, samples), format, pick, (descriptor) => this.device.createRenderPipeline(descriptor));
  }

  static hasCachedPipelines(renderer, samples = renderer.sampleCount || 1) {
    return Boolean(cachedPipelines(renderer, samples));
  }

  /**
   * Compile the analytic pipelines off the frame, once per device and format
   * (V2a): started at boot, they compile while the pack is fetched, opened and
   * lowered, instead of at the first frame. Resolves when they are ready;
   * later renderers take them from the cache.
   */
  static prewarm(renderer, samples = renderer.sampleCount || 1) {
    const key = pipelineKey(renderer, samples);
    const byKey = pipelineCache(renderer.device);
    const held = byKey.get(key);
    if (held) return held.promise;
    const context = pipelineContext(renderer, samples);
    const create = (descriptor) => renderer.device.createRenderPipelineAsync(descriptor);
    const settle = async (set) => Object.fromEntries(await Promise.all(Object.entries(set).map(async ([name, pipeline]) => [name, await pipeline])));
    const entry = { ready: null, promise: null };
    entry.promise = Promise.all([
      settle(pipelineSet(context, renderer.format, false, create)),
      samples === (renderer.sampleCount || 1) ? settle(pipelineSet(context, "rg32uint", true, create)) : Promise.resolve(null),
      settle(auxiliaryPipelineSet(renderer, create, samples)),
    ]).then(([color, pick, aux]) => {
      entry.ready = { color, pick, aux };
      return entry.ready;
    }).catch(() => {
      byKey.delete(key);
      return null;
    });
    byKey.set(key, entry);
    // Warm 1x interactive MSAA pipelines in the background without delaying initial boot.
    if (samples > 1) void AnalyticRenderer.prewarm(renderer, 1);
    return entry.promise;
  }

  /** Update `pairedSlab` across all resident copper slices (initial set and after Tier 1 attach/evict). */
  refreshPairedSlabs() {
    const copperFaces = new Map();
    for (const slice of this.slices) {
      if ((slice.role === undefined || slice.role === "copper") && slice.zTop !== undefined && slice.zBottom !== undefined) {
        let mask = copperFaces.get(slice.layerId) || 0;
        mask |= slice.faceDown ? 2 : 1;
        copperFaces.set(slice.layerId, mask);
      }
    }
    for (const slice of this.slices) {
      if (slice.role === undefined || slice.role === "copper") {
        slice.pairedSlab = copperFaces.get(slice.layerId) === 3;
      }
    }
  }

  /** Replace the drawn slices. */
  setSlices(slices) {
    this.releaseSlices();
    this.slices = slices.map((slice) => this.uploadSlice(slice));
    // Identify 2-sided opaque copper slabs so encodeInto can skip the back-facing
    // face (always occluded by the solid front face 35 um away) while still
    // encoding the slab's side walls once on whichever face is drawn.
    this.refreshPairedSlabs();
    this.makePlainSlabs();
    this.makeTwins();
    // The board's extent in the world (before exploded offsets), for how big
    // a slab's walls can look (see `wallPixels`).
    const zs = slices.map((slice) => slice.z);
    const xs = slices.flatMap((slice) => [slice.bounds[0], slice.bounds[2]]);
    const ys = slices.flatMap((slice) => [slice.bounds[1], slice.bounds[3]]);
    this.extent = slices.length
      ? [[Math.min(...xs) / 1000, -Math.max(...ys) / 1000, Math.min(...zs)], [Math.max(...xs) / 1000, -Math.min(...ys) / 1000, Math.max(...zs)]]
      : null;
    const skins = slices.filter((slice) => slice.skin);
    this.skin = skins.length === 2
      ? { top: Math.max(...skins.map((slice) => slice.z)), bottom: Math.min(...skins.map((slice) => slice.z)) }
      : null;
    this.renderer.invalidate?.();
  }

  /**
   * The conformal mask's extra drawings of uploaded slices, each sharing
   * its slice's buffers with a uniform of its own: per mask, its face over
   * laminate (`low`) and its side's outer copper at the mask's face, grown
   * by the coat (`foot`, the footprint the mask rises over); per silkscreen,
   * its face over laminate. Step openings and edges upload lazily when walls
   * become visible on screen (saving >100 MB on zoomed-out multi-board views).
   */
  makeTwins() {
    const twin = (slice, changes) => {
      const gpu = {
        ...slice,
        ...changes,
        uniform: this.device.createBuffer({ label: `analytic-twin-${slice.key}`, size: SLICE_UNIFORM_BYTES, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST }),
        field: null,
      };
      gpu.bindGroup = this.deferBindGroups ? null : this.bindGroup(gpu);
      return gpu;
    };
    this.twins = new Map();
    for (const slice of this.slices) {
      if (slice.zLow === undefined || (slice.role !== "mask" && slice.role !== "silk")) continue;
      const entry = { low: twin(slice, { z: slice.zLow }) };
      const copper = slice.role === "mask" && this.slices.find((other) => other.role === "copper" && other.mark && other.faceDown === slice.faceDown);
      if (copper) {
        // Defer uploading step shapes/edges/cuts until walls are large enough to draw.
        const laminate = slice.faceDown ? copper.zTop : copper.zBottom;
        entry.copper = copper;
        entry.stepLoaded = false;
        entry.stepPending = false;
        entry.foot = twin(copper, {
          role: "footprint", z: slice.z, dilate: STEP_CLEARANCE_MM, mark: false, walls: false,
          zTop: Math.max(slice.z, laminate), zBottom: Math.min(slice.z, laminate),
          edges: this.emptyEdges, cuts: this.emptyCuts, regionEdges: 0, skirtEdges: 0,
          regionTiles: null, skirtTiles: null,
        });
        // If the step was already supplied inline and we are NOT deferring walls, upload immediately.
        if (slice.step && !this.deferWalls) {
          this.applyMaskStep(slice, entry, slice.step);
        }
      }
      this.twins.set(slice, entry);
    }
  }

  /**
   * Ensure a copper slice's wall edge/cut buffers are uploaded on the GPU.
   * Returns true if ready to draw, false if still absent/loading.
   */
  ensureSliceWalls(slice) {
    if (!slice || (slice.role !== undefined && slice.role !== "copper")) return false;
    this.lastWallUseAt = performance.now();
    if (slice.wallsLoaded) return true;
    const lowered = slice.lowered;
    const target = this.detailWalls.get(lowered);
    if (target) {
      Object.assign(slice, target.uploaded);
      slice.wallsLoaded = true;
      slice.bindGroup = this.deferBindGroups ? null : this.bindGroup(slice);
      return true;
    }
    if (!lowered) return false;
    const uploaded = this.hold(lowered, () => this.uploadEdges(lowered, slice.key, {
      subMap: slice.subMap, addMap: slice.addMap, addCount: slice.addCount,
    }), "edges");
    this.detailWalls.set(lowered, { uploaded });
    Object.assign(slice, uploaded);
    slice.wallsLoaded = true;
    slice.bindGroup = this.deferBindGroups ? null : this.bindGroup(slice);
    return true;
  }

  /**
   * Attach prepared step openings/edges/cuts onto a conformal mask's `foot` twin.
   */
  applyMaskStep(mask, entry, step) {
    if (!entry?.foot || entry.stepLoaded || !step) return false;
    const copper = entry.copper;
    const openings = this.uploadOpenings(copper, mask, step);
    Object.assign(entry.foot, openings);
    entry.foot.bindGroup = this.deferBindGroups ? null : this.bindGroup(entry.foot);
    entry.stepLoaded = true;
    entry.stepPending = false;
    this.detailSteps.set(mask, step);
    this.lastWallUseAt = performance.now();
    this.renderer.invalidate?.();
    return true;
  }

  /**
   * Ensure conformal mask step buffers are uploaded (from pre-planned `mask.step`
   * or synchronous fallback `planOpenings`). Returns true when ready.
   */
  ensureMaskStep(mask, entry) {
    if (!entry?.foot) return false;
    this.lastWallUseAt = performance.now();
    if (entry.stepLoaded) return true;
    const copper = entry.copper;
    if (!copper) return false;
    const existing = mask.step || this.detailSteps.get(mask);
    if (existing) return this.applyMaskStep(mask, entry, existing);
    if (entry.stepPending) return false;
    if (typeof this.onRequestStep === "function") {
      entry.stepPending = true;
      void this.onRequestStep(mask, copper).then((step) => {
        if (step && this.twins?.get(mask) === entry) this.applyMaskStep(mask, entry, step);
        else entry.stepPending = false;
      }, () => { entry.stepPending = false; });
      return false;
    }
    if (!copper.lowered || !mask.lowered) return false;
    return this.applyMaskStep(mask, entry, planOpenings(copper.lowered, mask.lowered));
  }

  /**
   * Drop idle copper wall edge/cut buffers and conformal mask step buffers
   * (restoring lightweight empty placeholders so they reload seamlessly on zoom).
   */
  evictDetailBuffers() {
    let freed = 0;
    for (const slice of this.slices) {
      if (slice.wallsLoaded && slice.lowered) {
        const tag = this._edgeTag(slice.lowered);
        if (this.held.has(tag)) {
          this.geometry.release(tag);
          this.held.delete(tag);
        }
        slice.edges = this.emptyEdges;
        slice.cuts = this.emptyCuts;
        slice.regionEdges = 0;
        slice.skirtEdges = 0;
        slice.regionTiles = null;
        slice.skirtTiles = null;
        slice.wallsLoaded = false;
        slice.bindGroup = this.bindGroup(slice);
        freed += 1;
      }
    }
    this.detailWalls.clear();
    for (const [mask, entry] of this.twins || []) {
      if (!entry.stepLoaded || !entry.copper) continue;
      const step = this.detailSteps.get(mask) || mask.step;
      if (step && this.held.has(step)) {
        this.geometry.release(step);
        this.held.delete(step);
      }
      entry.foot.shapes = entry.copper.shapes;
      entry.foot.edges = this.emptyEdges;
      entry.foot.cuts = this.emptyCuts;
      entry.foot.regionEdges = 0;
      entry.foot.skirtEdges = 0;
      entry.foot.regionTiles = null;
      entry.foot.skirtTiles = null;
      entry.foot.subtractShapeTiles = entry.copper.subtractShapeTiles;
      entry.foot.addShapeTiles = entry.copper.addShapeTiles;
      entry.foot.bindGroup = this.bindGroup(entry.foot);
      entry.stepLoaded = false;
      entry.stepPending = false;
      freed += 1;
    }
    this.detailSteps.clear();
    if (freed) this.renderer.invalidate?.();
    return freed;
  }

  /**
   * Upload a mask's step around `copper` (see `planOpenings`): `step` as the
   * workers prepared it, or planned here.
   */
  uploadOpenings(copper, mask, step = null) {
    const planned = step || planOpenings(copper.lowered, mask.lowered);
    // Step shapes are concatenated with mask openings; never reuse copper's remapped shape tiles.
    return this.hold(planned, () => ({
      ...this.uploadEdges(planned, `${copper.key}-step`),
      shapes: this.buffer(planned.shapes, GPUBufferUsage.STORAGE, `analytic-step-shapes-${copper.key}`),
      subtractShapeTiles: null,
      addShapeTiles: null,
    }));
  }

  /**
   * Release idle edge/cut buffers for a slice or the base fill buffers when
   * `part` is specified (matching `hold(source, upload, part)`).
   */
  /** What is on the graphics card for `source`, held until `releaseSlices`. */
  hold(source, upload, part = "fill") {
    const key = part === "fill" ? source : this._edgeTag(source);
    if (this.held.has(key)) return this.geometry.entries.get(key).uploaded;
    this.held.add(key);
    return this.geometry.take(key, upload);
  }

  _edgeTag(source) {
    let tag = EDGE_TAGS.get(source);
    if (!tag) {
      tag = { kind: "edges", source };
      EDGE_TAGS.set(source, tag);
    }
    return tag;
  }

  uploadSlice(slice) {
    const { lowered } = slice;
    const isCopper = slice.role === undefined || slice.role === "copper";
    const usage = GPUBufferUsage.STORAGE;
    // Slices lowered once (a dielectric's two faces, a design's copies) share their buffers.
    const uploaded = this.hold(lowered, () => {
      const batches = [];
      let fanData = lowered.fanVertices;
      let copiedFans = false;
      for (let offset = 0; offset < lowered.batches.length; offset += BATCH_WORDS) {
        const [subtract, firstVertex, vertexCount, firstCover, coverCount] = lowered.batches.subarray(offset, offset + BATCH_WORDS);
        let tiles = null;
        if (fanData.length && vertexCount >= FAN_TILE_MIN_VERTICES && vertexCount % 3 === 0) {
          if (!copiedFans) {
            fanData = new Float32Array(lowered.fanVertices);
            copiedFans = true;
          }
          tiles = bucketFanBatch(lowered.fanVertices, fanData, firstVertex, vertexCount);
        }
        batches.push({ subtract: subtract === 1, firstVertex, vertexCount, firstCover, coverCount, tiles });
      }
      const totalShapes = lowered.shapes.length / SHAPE_WORDS;
      const subCount = lowered.subtractShapes || 0;
      const addCount = totalShapes - subCount;
      let shapeWords = lowered.shapes;
      let subtractShapeTiles = null;
      let addShapeTiles = null;
      let subMap = null;
      let addMap = null;
      if (subCount >= SHAPE_TILE_MIN_COUNT || addCount >= SHAPE_TILE_MIN_COUNT) {
        shapeWords = new Uint32Array(lowered.shapes);
        if (subCount >= SHAPE_TILE_MIN_COUNT) {
          subMap = new Uint32Array(subCount);
          subtractShapeTiles = bucketShapeRange(lowered.shapes, shapeWords, 0, subCount, subMap);
          if (!subtractShapeTiles) subMap = null;
        }
        if (addCount >= SHAPE_TILE_MIN_COUNT) {
          addMap = new Uint32Array(addCount);
          addShapeTiles = bucketShapeRange(lowered.shapes, shapeWords, subCount, addCount, addMap);
          if (!addShapeTiles) addMap = null;
        }
      }
      return {
        shapes: this.buffer(shapeWords, usage, `analytic-shapes-${slice.key}`),
        subtractShapeTiles,
        addShapeTiles,
        covers: this.buffer(lowered.covers, usage, `analytic-covers-${slice.key}`),
        fans: fanData.length ? this.buffer(fanData, GPUBufferUsage.VERTEX, `analytic-fans-${slice.key}`) : null,
        batches,
        subMap,
        addMap,
        addCount,
      };
    });
    // Non-copper slices NEVER read edges/cuts in WGSL shaders — bind tiny empty stand-ins.
    let wallFields = {
      edges: this.emptyEdges, cuts: this.emptyCuts,
      regionEdges: 0, skirtEdges: 0, regionTiles: null, skirtTiles: null, wallsLoaded: false,
    };
    if (isCopper && !this.deferWalls) {
      const edgeRes = this.hold(lowered, () => this.uploadEdges(lowered, slice.key, {
        subMap: uploaded.subMap, addMap: uploaded.addMap, addCount: uploaded.addCount,
      }), "edges");
      wallFields = { ...edgeRes, wallsLoaded: true };
    }
    const gpu = {
      ...slice,
      ...uploaded,
      ...wallFields,
      uniform: this.device.createBuffer({ label: `analytic-slice-${slice.key}`, size: SLICE_UNIFORM_BYTES, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST }),
      shapeCount: lowered.shapes.length / SHAPE_WORDS,
      subtractShapes: lowered.subtractShapes,
      field: null,
    };
    gpu.bindGroup = this.deferBindGroups ? null : this.bindGroup(gpu);
    return gpu;
  }

  /** A slab's walls and cuts (see `packEdges`), spatially bucketed into 8x8 tiles with shape-index remapping. */
  uploadEdges(lowered, key, { subMap = null, addMap = null, addCount = 0 } = {}) {
    const { edgeWords, cutWords, regionEdges, skirtEdges } = withPackedEdges(lowered);
    let uploadedWords = edgeWords;
    let regionTiles = null;
    let skirtTiles = null;
    const needsEdgeCopy = regionEdges >= EDGE_TILE_MIN_COUNT || skirtEdges >= EDGE_TILE_MIN_COUNT || Boolean(addMap && skirtEdges > 0);
    if (needsEdgeCopy) {
      uploadedWords = new Uint32Array(edgeWords);
      if (regionEdges >= EDGE_TILE_MIN_COUNT) {
        regionTiles = bucketEdgeRange(edgeWords, uploadedWords, 0, regionEdges);
      }
      if (skirtEdges >= EDGE_TILE_MIN_COUNT) {
        skirtTiles = bucketEdgeRange(edgeWords, uploadedWords, regionEdges, skirtEdges);
      }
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
      const headerLen = lowered.shapeCuts
        ? lowered.shapeCuts.length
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
    return {
      edges: this.buffer(uploadedWords, GPUBufferUsage.STORAGE, `analytic-edges-${key}`),
      regionEdges,
      skirtEdges,
      regionTiles,
      skirtTiles,
      cuts: this.buffer(uploadedCuts, GPUBufferUsage.STORAGE, `analytic-cuts-${key}`),
    };
  }

  bindGroup(slice) {
    return this.device.createBindGroup({
      layout: this.layout,
      entries: [
        { binding: 0, resource: { buffer: this.globals() } },
        { binding: 1, resource: { buffer: slice.uniform } },
        { binding: 2, resource: { buffer: slice.shapes } },
        { binding: 3, resource: { buffer: slice.covers } },
        { binding: 4, resource: { buffer: this.valuesBuffer } },
        { binding: 5, resource: (slice.field?.texture || this.emptyField).createView() },
        { binding: 6, resource: { buffer: this.netsBuffer } },
        { binding: 7, resource: { buffer: this.renderer.netMaskBuffer } },
        { binding: 8, resource: { buffer: slice.edges } },
        { binding: 9, resource: { buffer: slice.cuts } },
        { binding: 10, resource: { buffer: this.palette } },
        { binding: 11, resource: (this.boardClip?.texture || this.emptyClip).createView() },
      ],
    });
  }

  /**
   * Clip copper, mask, paste and silkscreen to the board, as KiCad's 3D view
   * does (V2a): `mask` is rasterizeBoardClip's (analytic-clip.js), or null for
   * no clip. The shaders discard what lies over no board (`outsideBoard`).
   */
  setBoardClipMask(mask) {
    if (!mask) {
      this.setBoardClip(null);
      return null;
    }
    // A texel next to the board counts as board (outsideBoard): dilate once
    // here, padded by a texel, so the shader looks up one texel, not nine.
    const { data, width, height } = dilateClip(mask);
    const originMm = [mask.originMm[0] - mask.pitchMm, mask.originMm[1] - mask.pitchMm];
    // writeTexture wants rows of a multiple of 256 bytes.
    const stride = Math.ceil(width / 256) * 256;
    const rows = stride === width ? data : new Uint8Array(stride * height);
    if (rows !== data) for (let row = 0; row < height; row += 1) rows.set(data.subarray(row * width, (row + 1) * width), row * stride);
    const texture = this.device.createTexture({ label: "analytic-clip", size: [width, height], format: "r8uint", usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST });
    this.device.queue.writeTexture({ texture }, rows, { bytesPerRow: stride }, [width, height]);
    this.setBoardClip({ texture, originMm, pitchMm: mask.pitchMm, width, height });
    return this.boardClip;
  }

  /** Whether the current frame/view requires Tier 1 inner copper and inner dielectric slices. */
  innerNeeded(context, visibleLayers = null) {
    if (!this.hasInnerSlices) return false;
    if (context?.compareMode || context?.xray) return true;
    if (context && context.showBoard === false) return true;
    if (this.renderer?.innerCopperMode && this.renderer.innerCopperMode !== "none") return true;
    if (this.separated) return true;
    if (visibleLayers && visibleLayers.size && this.outerLayerIds?.size) {
      let hasOuter = false;
      let hasInner = false;
      for (const id of visibleLayers) {
        if (this.outerLayerIds.has(id)) hasOuter = true;
        else hasInner = true;
      }
      if (hasInner && !hasOuter) return true;
    }
    return false;
  }

  /** Lazily request and attach Tier 1 inner copper and inner dielectric slices. */
  ensureInnerSlices() {
    if (!this.hasInnerSlices) return false;
    this.lastInnerUseAt = performance.now();
    if (this.innerLoaded) return true;
    if (this.innerPending || typeof this.onRequestInnerSlices !== "function") return false;
    this.innerPending = true;
    void Promise.resolve(this.onRequestInnerSlices()).then(
      (result) => {
        if (this.destroyed) return;
        if (Array.isArray(result)) this.attachInnerSlices(result);
        else if (result?.slices) {
          this.attachInnerSlices(result.slices);
          if (result.walls) this.setWalls(result.walls);
        } else {
          this.innerPending = false;
        }
      },
      () => { this.innerPending = false; },
    );
    return false;
  }

  /** Attach loaded Tier 1 slices onto the resident slice list without touching Tier 0. */
  attachInnerSlices(tier1Slices) {
    if (this.innerLoaded) {
      this.innerPending = false;
      return 0;
    }
    const added = [];
    for (const raw of tier1Slices || []) {
      const gpu = this.uploadSlice({ ...raw, tier: 1 });
      if (gpu.role === "dielectric" && gpu.lowered) {
        if (!PLAIN_SLABS.has(gpu.lowered)) PLAIN_SLABS.set(gpu.lowered, plainSlab(gpu.lowered));
        const plain = PLAIN_SLABS.get(gpu.lowered);
        if (plain) gpu.plain = this.uploadSlice({ ...gpu, lowered: plain, plain: null, tier: 1 });
      }
      this.slices.push(gpu);
      added.push(gpu);
    }
    this.slices.sort((a, b) => (a.planIndex ?? 0) - (b.planIndex ?? 0));
    this.refreshPairedSlabs();
    for (const twin of this.onTopTwins?.values() || []) twin.uniform.destroy();
    this.onTopTwins = null;
    this.litIndex = null;
    this.innerLoaded = true;
    this.innerPending = false;
    this.lastInnerUseAt = performance.now();
    this.renderer.invalidate?.();
    return added.length;
  }

  /** Release Tier 1 inner copper and inner dielectric slices back to unloaded state. */
  evictInnerSlices() {
    if (!this.hasInnerSlices || !this.innerLoaded || this.innerPending) return 0;
    const keep = [];
    const drop = [];
    for (const slice of this.slices) {
      if (slice.tier === 1) drop.push(slice);
      else keep.push(slice);
    }
    if (!drop.length) return 0;
    const keptKeys = new Set();
    for (const slice of keep) {
      if (slice.lowered) {
        keptKeys.add(slice.lowered);
        const edgeTag = EDGE_TAGS.get(slice.lowered);
        if (edgeTag) keptKeys.add(edgeTag);
      }
      if (slice.plain?.lowered) keptKeys.add(slice.plain.lowered);
    }
    const dropKeys = new Set();
    for (const slice of drop) {
      slice.uniform.destroy();
      slice.plain?.uniform?.destroy();
      if (slice.lowered) {
        dropKeys.add(slice.lowered);
        this.detailWalls?.delete(slice.lowered);
        const edgeTag = EDGE_TAGS.get(slice.lowered);
        if (edgeTag) dropKeys.add(edgeTag);
      }
      if (slice.plain?.lowered) dropKeys.add(slice.plain.lowered);
    }
    for (const key of dropKeys) {
      if (!keptKeys.has(key) && this.held.has(key)) {
        this.geometry.release(key);
        this.held.delete(key);
      }
    }
    for (const twin of this.onTopTwins?.values() || []) twin.uniform.destroy();
    this.onTopTwins = null;
    this.slices = keep;
    this.refreshPairedSlabs();
    this.litIndex = null;
    this.innerLoaded = false;
    this.renderer.invalidate?.();
    return drop.length;
  }

  /** Use `clip` (or none) and rebind every slice to it. */
  setBoardClip(clip) {
    if (this.boardClip && this.boardClip !== clip) this.boardClip.texture.destroy();
    this.boardClip = clip;
    if (this.deferBindGroups) return;
    for (const slice of this.slices) {
      slice.bindGroup = this.bindGroup(slice);
      if (slice.plain) slice.plain.bindGroup = this.bindGroup(slice.plain);
    }
    this.renderer.invalidate?.();
  }

  /** Whether analytic copper replaces the mesh copper of `layerId`. */
  coversLayer(layerId) {
    return this.slices.some((slice) => slice.role !== undefined ? slice.role === "copper" && slice.layerId === Number(layerId) : slice.layerId === Number(layerId));
  }

  /** Whether analytic slices replace the mesh board layers of `boardRole`. */
  coversRole(boardRole) {
    const role = { substrate: "dielectric", soldermask: "mask", silkscreen: "silk", paste: "paste" }[boardRole];
    return Boolean(role) && this.slices.some((slice) => slice.role === role);
  }

  /**
   * Colour every drawn operation from `values` (one per operation index,
   * NaN where a value is absent) through the colormap over `range`.
   */
  setOperationValues(values, range) {
    this.clearOverlay();
    this.valuesBuffer = this.buffer(withSentinels(values), GPUBufferUsage.STORAGE, "analytic-values");
    this.overlay = { mode: OVERLAY_VALUES, range };
    this.rebind();
  }

  /**
   * Colour slices from field rasters: `rasters` maps a slice key to
   * `{ originMm: [x, y], pitchMm, width, height, values }` (row-major from
   * the origin; `pitchMm` is one pitch or `[x, y]` pitches,
   * and optional per-operation `values` colour the barrels,
   * the origin, +x then +y in KiCad's frame, NaN where absent).
   */
  setFieldRasters(rasters, range, values = null) {
    this.clearOverlay(false);
    // Per-operation values still colour what the rasters cannot: the barrels.
    if (values) this.valuesBuffer = this.buffer(withSentinels(values), GPUBufferUsage.STORAGE, "analytic-values");
    for (const slice of this.slices) {
      const raster = rasters.get(slice.key);
      if (!raster) continue;
      // A slab's two faces share one texture; a raster shown lately keeps its own.
      const texture = this.fieldCache.texture(raster, () => this.fieldTexture(raster.width, raster.height, withSentinels(raster.values)));
      slice.field = { ...raster, texture };
    }
    this.fieldCache.trim();
    this.overlay = { mode: OVERLAY_FIELD, range };
    this.rebind();
  }

  clearOverlay(rebind = true) {
    if (this.valuesBuffer !== this.emptyValues) this.valuesBuffer.destroy();
    this.valuesBuffer = this.emptyValues;
    // The field textures stay in the cache (they are its to drop).
    for (const slice of this.slices) slice.field = null;
    this.overlay = { mode: OVERLAY_NONE, range: [0, 1] };
    if (rebind) this.rebind();
  }

  /** Each operation's viewer net id (0 where it has none), for net glow and isolation. */
  setOperationNets(netIds) {
    this.operationNets = netIds;
    this.litIndex = null;
    this.netsBuffer.destroy();
    this.netsBuffer = this.buffer(netIds.length ? netIds : new Uint32Array(1), GPUBufferUsage.STORAGE, "analytic-nets");
    if (!this.deferBindGroups) this.rebind();
  }

  rebind() {
    // On-top twins bind the old emphasis mask too: they are rebuilt on use.
    for (const twin of this.onTopTwins?.values() || []) twin.uniform.destroy();
    this.onTopTwins = null;
    this.boundNetMask = this.renderer.netMaskBuffer;
    for (const slice of this.slices) {
      slice.bindGroup = this.bindGroup(slice);
      if (slice.plain) slice.plain.bindGroup = this.bindGroup(slice.plain);
    }
    for (const entry of this.twins?.values() || []) {
      if (entry.low) entry.low.bindGroup = this.bindGroup(entry.low);
      if (entry.foot) entry.foot.bindGroup = this.bindGroup(entry.foot);
    }
    if (this.barrels) this.barrels.bindGroup = this.barrelBindGroup();
    if (this.walls) this.walls.bindGroup = this.wallBindGroup();
    this.renderer.invalidate?.();
  }

  writeSlice(slice, layerOffsets, look = null) {
    const floats = this.uniformF32 || (this.uniformF32 = new Float32Array(this.uniformScratch));
    const words = this.uniformU32 || (this.uniformU32 = new Uint32Array(this.uniformScratch));
    floats.fill(0);
    const color = look?.color || slice.color;
    floats[0] = color[0];
    floats[1] = color[1];
    floats[2] = color[2];
    floats[3] = color.length > 3 ? color[3] : 1;
    const offsetLayers = slice.offsetLayers;
    const a = offsetLayers ? offsetLayers[0] : slice.layerId;
    const b = offsetLayers ? offsetLayers[1] : slice.layerId;
    floats[4] = slice.z + 0.5 * ((layerOffsets?.[a] || 0) + (layerOffsets?.[b] || 0));
    // The 2D view: the layer laid flat (z to 0) at its place in the grid.
    const flat = this.context?.flat?.get(slice.layerId);
    if (flat) {
      floats[4] = slice.z - flat.z;
      floats[44] = flat.offset[0] || 0;
      floats[45] = flat.offset[1] || 0;
    }
    const copper = slice.role === undefined || slice.role === "copper";
    words[5] = copper ? this.overlay.mode : 0;
    // Copper glows with its nets; it hides off the lit nets under net isolation,
    // or on inner layers the renderer shows only where lit.
    const context = this.context || {};
    const isolate = context.isolateNet || (!slice.outer && this.renderer.innerCopperMode === "lit");
    words[7] = copper ? 2 | (isolate ? 1 : 0) : 0;
    const field = copper ? slice.field : null;
    words[6] = field ? 1 : 0;
    if (field) {
      floats[8] = field.originMm[0];
      floats[9] = field.originMm[1];
      const pitch = field.pitchMm;
      const isArr = Array.isArray(pitch);
      floats[10] = isArr ? pitch[0] : pitch;
      floats[11] = isArr ? pitch[1] : pitch;
      words[12] = field.width;
      words[13] = field.height;
    }
    floats[16] = this.overlay.range[0];
    floats[17] = this.overlay.range[1];
    const bounds = slice.bounds;
    floats[20] = bounds[0];
    floats[21] = bounds[1];
    floats[22] = bounds[2];
    floats[23] = bounds[3];
    floats[24] = look?.metallic ?? 0;
    floats[25] = look?.roughness ?? 0.72;
    floats[26] = slice.faceDown ?? slice.bottom ? -1 : 1;
    floats[27] = copper ? 1 : 0;
    if (slice.zTop !== undefined) {
      const lift = floats[4] - slice.z;
      floats[28] = slice.zBottom + lift;
      floats[29] = slice.zTop + lift;
    }
    words[30] = slice.subtractShapes || 0;
    floats[31] = slice.dilate || 0;
    if (this.eye) {
      floats[32] = this.eye[0];
      floats[33] = this.eye[1];
      floats[34] = this.eye[2];
      floats[35] = this.eye[3];
    }
    const clip = slice.role !== "dielectric" ? this.boardClip : null;
    if (clip) {
      floats[36] = clip.originMm[0];
      floats[37] = clip.originMm[1];
      floats[38] = clip.pitchMm;
      floats[39] = clip.pitchMm;
      words[40] = clip.width;
      words[41] = clip.height;
      words[42] = 1;
    }
    this.device.queue.writeBuffer(slice.uniform, 0, this.uniformScratch);
  }

  /**
   * Each layer's current mesh copper colour and material, so the analytic
   * copper follows the viewer's copper colouring as the mesh would.
   */
  copperLooks() {
    const looks = new Map();
    for (const entry of this.renderer.entries || []) {
      const layerId = Number(entry.layerId);
      if (entry.kind !== "copper" || looks.has(layerId)) continue;
      const color = entry.color || entry.material?.baseColor;
      looks.set(layerId, {
        color: color && color.length < 4 ? [...color, 1] : color,
        metallic: entry.material?.metallic || 0,
        roughness: entry.material?.roughness ?? 0.72,
      });
    }
    // An analytic-only board's copper follows the viewer's colours (main.js `applyCopperColors`).
    for (const [layerId, color] of this.renderer.copperColors || []) {
      if (!looks.has(layerId)) looks.set(layerId, { color: color.length < 4 ? [...color, 1] : color, metallic: 0, roughness: 0.72 });
    }
    return looks;
  }

  /**
   * The mesh board layers' colour and material by role (substrate, solder
   * mask, silkscreen, paste), so analytic layers follow the viewer's colours.
   * Without a mesh mask (the Rust board body has none), the mask and paste
   * take the stackup's colours from the bundle (`renderer.stackupLooks`).
   */
  boardLooks() {
    const looks = {};
    for (const entry of this.renderer.entries || []) {
      if (entry.kind !== "board" || looks[entry.boardRole]) continue;
      const color = entry.color || entry.material?.baseColor;
      looks[entry.boardRole] = {
        color: color && color.length < 4 ? [...color, 1] : color,
        metallic: entry.material?.metallic || 0,
        roughness: entry.material?.roughness ?? 0.72,
      };
    }
    return withStackupLooks(looks, this.renderer.stackupLooks);
  }

  /** The laminate's colour from the stackup (its first dielectric's), if any. */
  laminateColor() {
    return this.slices.find((slice) => slice.role === "dielectric" && slice.color)?.color || null;
  }

  /** A slice's look for this frame: the copper's, or its board layer's with the opacity rules of the mesh. */
  lookFor(slice, copper, board, context) {
    if (slice.role === undefined || slice.role === "copper") {
      const look = copper.get(slice.layerId);
      // X-ray (a lit net): every copper layer stays, faint, around the net.
      if (!context.xray || !look) return look;
      // Neutral, so the lit net's colour carries; each face's opacity chosen so the whole stack adds up to XRAY_STACK_ALPHA.
      const faces = Math.max(1, this.xrayFaces || 1);
      return { ...look, metallic: 0, color: [...XRAY_COPPER_RGB, context.quiet ? XRAY_QUIET_ALPHA : 1 - (1 - (context.haze ?? XRAY_STACK_ALPHA)) ** (1 / faces)] };
    }
    const opacity = context.boardOpacity ?? 1;
    const of = (role, alpha) => {
      const look = board[role];
      if (!look) return null;
      const color = look.color || [1, 1, 1, 1];
      return { ...look, color: [color[0], color[1], color[2], alpha(Number.isFinite(color[3]) ? color[3] : 1)] };
    };
    // An opened stackup keeps its dielectrics as faint slabs, so the spread copper reads clearly.
    if (slice.role === "dielectric") {
      const alpha = opacity * (0.15 + 0.85 * (context.assemblyOpacity ?? 1));
      // In its stackup colour, lit as the mesh substrate.
      if (slice.color) return { ...(board.substrate || { metallic: 0, roughness: 0.72 }), color: [...slice.color.slice(0, 3), alpha] };
      return of("substrate", () => alpha);
    }
    // Mask and silkscreen belong to the assembled board: they fade out as the
    // stackup opens (`assemblyOpacity`), so they never cover the spread copper.
    const assembled = context.assemblyOpacity ?? 1;
    if (slice.role === "mask") return of("soldermask", (a) => Math.min(a, 0.72) * opacity * assembled);
    if (slice.role === "silk") return of("silkscreen", (a) => Math.min(a, 0.92) * opacity * assembled);
    return of("paste", (a) => a);
  }

  /** Draw every slice into an open pass; `pick` selects the pick variants. */
  /**
   * True when an opaque 2-sided copper slab face strictly faces away from the
   * camera (occluded by its own opposite face 35 um away).
   */
  slabBackFace(slice, layerOffsets) {
    if (!slice.pairedSlab || !this.eye) return false;
    const [, , z, w] = this.eye;
    if (w) {
      const eyeZ = z / w;
      const offsetLayers = slice.offsetLayers;
      const a = offsetLayers ? offsetLayers[0] : slice.layerId;
      const b = offsetLayers ? offsetLayers[1] : slice.layerId;
      const lift = 0.5 * ((layerOffsets?.[a] || 0) + (layerOffsets?.[b] || 0));
      return slice.faceDown ? eyeZ > slice.zTop + lift : eyeZ < slice.zBottom + lift;
    }
    return slice.faceDown ? z < -1e-6 : z > 1e-6;
  }

  encodeInto(pass, layerOffsets, visibleLayers, pick = false, context = {}) {
    this.context = context;
    // The renderer replaces its emphasis mask buffer when it grows.
    if (this.renderer.netMaskBuffer !== this.boundNetMask) this.rebind();
    const copper = this.copperLooks();
    const board = this.boardLooks();
    this._frameCopperLooks = copper;
    this._frameBoardLooks = board;
    if (context.matrix) this.writeView(context.matrix, layerOffsets, context);
    if (!pick && this.innerNeeded(context, visibleLayers)) this.ensureInnerSlices();
    const active = this.activeSet();
    const pipelines = pick ? this.pipelines.pick : active.color;
    const boardShown = this.boardShown(context);
    const solid = boardShown && (context.boardOpacity ?? 1) >= 0.999;
    let drawn = 0;
    if (!pick) this.drawnLayers.fill(0);
    // Order opaque slices front-to-back relative to the eye so Early-Z rejects
    // occluded inner layers from both top and bottom views.
    let ordered = this.slices;
    if (!pick && !context.flat && this.eye) {
      const [, , ez, ew] = this.eye;
      const fromBelow = ew ? ez < 0 : ez > 0;
      if (fromBelow) ordered = [...this.slices].reverse();
    }
    const wallsDrawn = !pick && !context.flat ? new Set() : null;
    // A quiet board draws one layer, so only that one is there to pick.
    const quiet = pick && context.quiet ? new Set(this.copperBackToFront(visibleLayers, { oneFace: true }).slice(-1)) : null;
    for (const slice of ordered) {
      const isCopper = slice.role === undefined || slice.role === "copper";
      if (isCopper ? visibleLayers && !visibleLayers.has(slice.layerId) : pick || slice.role !== "dielectric" || !solid) continue;
      // X-ray draws copper blended, back to front (encodeBlended).
      if (isCopper && context.xray && !pick) continue;
      // A highlight's id pass draws only the slices that hold a lit net.
      if (context.onlySlices && !context.onlySlices.has(slice)) continue;
      if (quiet && !quiet.has(slice)) continue;
      if (isCopper && !slice.outer && slice.role !== undefined && this.renderer.innerCopperMode === "none") continue;
      // A solid board that is not separated shows only its outside faces
      // (the viewer then draws inner copper only when lit, if at all).
      if (slice.role === "dielectric" && !slice.skin && this.renderer.innerCopperMode !== "all") continue;
      if (this.behindBoard(slice, context)) continue;
      if (!pick && !context.flat && !context.onlySlices && isCopper && this.slabBackFace(slice, layerOffsets)) continue;
      const drawWalls = !pick && !context.flat && (slice.walls || (isCopper && slice.pairedSlab)) && (!wallsDrawn || !wallsDrawn.has(slice.layerId));
      this.encodeSlice(pass, pipelines, slice, "opaque", layerOffsets, this.lookFor(slice, copper, board, context), drawWalls);
      if (drawWalls && wallsDrawn) wallsDrawn.add(slice.layerId);
      // The face arrows lie on: the top one, the underside on the bottom layer.
      if (!pick && isCopper && (slice.face === (slice.bottom ? "bottom" : "top") || slice.pairedSlab)) this.drawnLayers[slice.layerId] = 1;
      drawn += 1;
    }
    if (solid && !pick) drawn += this.encodeWalls(pass, false);
    // The base pipelines compare against reference 1.
    if (this.stencil) pass.setStencilReference(1);
    return drawn;
  }

  /** The outside faces of a solid board, into a pick pass: what it hides from a click. */
  encodeBodyPick(pass, layerOffsets, context) {
    this.context = context;
    if (this.renderer.netMaskBuffer !== this.boundNetMask) this.rebind();
    this.writeView(context.matrix, layerOffsets, context);
    const [copper, board] = [this.copperLooks(), this.boardLooks()];
    for (const slice of this.slices) {
      if (slice.role !== "dielectric" || !slice.skin || this.behindBoard(slice, context)) continue;
      this.encodeSlice(pass, this.pipelines.pick, slice, "opaque", layerOffsets, this.lookFor(slice, copper, board, context), false);
    }
    if (this.stencil) pass.setStencilReference(1);
  }

  /** A copper layer's height (world metres, the middle of its faces); null when no slice draws it. */
  layerZ(layerId) {
    const zs = this.slices.filter((slice) => (slice.role === undefined || slice.role === "copper") && slice.layerId === layerId).map((slice) => slice.z);
    return zs.length ? (Math.min(...zs) + Math.max(...zs)) / 2 : null;
  }

  boardShown(context) {
    return (context.showBoard ?? true) && !context.panelLayer;
  }

  /**
   * Whether a solid board that is not separated hides the slice from the
   * eye: from above its top face, everything facing down lies behind the
   * board, and from below its bottom face everything facing up. Such slices
   * are not drawn at all (their stencil passes would cost the same).
   */
  behindBoard(slice, context) {
    if (!this.skin || !this.eye || this.renderer.innerCopperMode === "all") return false;
    if (!this.boardShown(context) || (context.boardOpacity ?? 1) < 0.999) return false;
    const [, , z, w] = this.eye;
    // A perspective eye is a point; an orthographic one the view direction.
    const above = w ? z > this.skin.top : z < 0;
    const below = w ? z < this.skin.bottom : z > 0;
    return slice.faceDown ? above : below;
  }

  /**
   * Draw the blended board layers, after the opaque geometry and before the
   * mesh's own blended entries: a fading board's dielectrics and walls, the
   * solder mask (tinted over outer copper), paste and silkscreen.
   */
  encodeBlended(pass, layerOffsets, visibleLayers, context = {}) {
    if (!this.stencil) return 0;
    this.context = context;
    const copper = (context === this._lastViewContext && this._frameCopperLooks) ? this._frameCopperLooks : this.copperLooks();
    const board = (context === this._lastViewContext && this._frameBoardLooks) ? this._frameBoardLooks : this.boardLooks();
    const boardShown = this.boardShown(context);
    const fading = boardShown && (context.boardOpacity ?? 1) < 0.999;
    let drawn = 0;
    // X-ray's faint layers write no depth: the lit nets, drawn after, then occlude only by their own geometry (their barrels).
    const pipelines = context.xray ? this.faintPipelines() : this.activeSet().color;
    const draw = (slice, mode) => {
      if (this.behindBoard(slice, context)) return;
      this.encodeSlice(pass, pipelines, slice, mode, layerOffsets, this.lookFor(slice, copper, board, context));
      drawn += 1;
    };
    // X-ray: only the board's outside faces (its inner laminate faces would stack their tint, with no depth to stop them).
    if (this.innerNeeded(context, visibleLayers)) this.ensureInnerSlices();
    for (const slice of this.slices) if (fading && slice.role === "dielectric" && (!context.xray || slice.skin)) draw(slice, "blend");
    if (fading) drawn += this.encodeWalls(pass, true);
    if (context.xray) {
      // X-ray: every copper layer, faint and back to front; no mask, paste or silkscreen.
      const faces = this.copperBackToFront(visibleLayers, { oneFace: true }).slice(context.quiet ? -1 : -(context.faintFaces ?? Infinity));
      this.xrayFaces = faces.length;
      for (const slice of faces) draw(slice, "blend");
      pass.setStencilReference(1);
      return drawn;
    }
    const assembled = boardShown && (context.assemblyOpacity ?? 1) > 0.01;
    // Each side's mask coats its copper, its silkscreen printed on it; the
    // viewer hides any side's mask, silkscreen or paste on its own.
    const shown = (slice) => !hiddenBoardLayer(context.hiddenBoardLayers, slice);
    const printed = new Set();
    for (const mask of this.slices) {
      if (mask.role !== "mask" || !assembled || !shown(mask) || this.behindBoard(mask, context)) continue;
      const twins = this.twins.get(mask);
      // During active camera motion, use the single-pass flat mask + silk path
      // instead of 5-pass conformal relief; conformal snaps back on the 24ms settle frame.
      if (!twins?.foot || context.interactive) {
        draw(mask, "mask");
        continue;
      }
      const silks = this.slices.filter((slice) => slice.role === "silk" && slice.faceDown === mask.faceDown && shown(slice) && !this.behindBoard(slice, context));
      for (const silk of silks) printed.add(silk);
      drawn += this.encodeConformal(pass, mask, twins, silks, layerOffsets, (slice) => this.lookFor(slice, copper, board, context));
    }
    for (const slice of this.slices) {
      if (slice.role === "paste" && shown(slice) && !context.hidePaste && !context.panelLayer && (!visibleLayers || visibleLayers.has(slice.offsetLayers?.[0]))) draw(slice, "blend");
    }
    for (const slice of this.slices) if (slice.role === "silk" && assembled && shown(slice) && !printed.has(slice)) draw(slice, "blend");
    pass.setStencilReference(1);
    return drawn;
  }

  /** The shown copper slices, farthest from the eye first (planes: by height against the eye). */
  copperBackToFront(visibleLayers, { oneFace = false, only = null } = {}) {
    const copper = this.slices.filter((slice) => (slice.role === undefined || slice.role === "copper")
      && (!visibleLayers || visibleLayers.has(slice.layerId))
      && !(!slice.outer && slice.role !== undefined && this.renderer.innerCopperMode === "none"));
    const [, , z, w] = this.eye || [0, 0, 1, 1];
    // From above (a perspective eye over the stack's middle, or an orthographic view looking down) the lowest layer is farthest.
    const middle = copper.length ? copper.reduce((sum, slice) => sum + slice.z, 0) / copper.length : 0;
    const fromAbove = w ? z > middle : z < 0;
    // A layer's two faces lie 35 µm apart and look the same: X-ray's faint copper needs only the one facing the eye.
    const facing = fromAbove ? "top" : "bottom";
    return copper
      .filter((slice) => (!oneFace || !slice.face || slice.face === facing || !copper.some((other) => other !== slice && other.layerId === slice.layerId && other.face === facing))
        && (!only || only.has(slice)))
      .sort((a, b) => (fromAbove ? a.z - b.z : b.z - a.z));
  }

  /**
   * Per net, the copper slices holding it and its board extent (millimetres,
   * KiCad frame), read once from the lowered shapes and regions; rebuilt when
   * the operation → net table changes.
   */
  netIndex() {
    if (this.litIndex) return this.litIndex;
    const slices = new Map();
    const extents = new Map();
    const nets = this.operationNets || [];
    const grow = (net, slice, x0, y0, x1, y1) => {
      if (!net) return;
      let held = slices.get(net);
      if (!held) slices.set(net, (held = new Set()));
      held.add(slice);
      const e = extents.get(net);
      if (!e) extents.set(net, [Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1)]);
      else {
        e[0] = Math.min(e[0], x0, x1); e[1] = Math.min(e[1], y0, y1);
        e[2] = Math.max(e[2], x0, x1); e[3] = Math.max(e[3], y0, y1);
      }
    };
    for (const slice of this.slices) {
      if (!(slice.role === undefined || slice.role === "copper") || !slice.lowered) continue;
      const { shapes, covers } = slice.lowered;
      const sw = new Uint32Array(shapes.buffer, shapes.byteOffset, shapes.byteLength / 4);
      const sf = new Float32Array(shapes.buffer, shapes.byteOffset, shapes.byteLength / 4);
      for (let r = 0; r + SHAPE_WORDS <= sw.length; r += SHAPE_WORDS) {
        const net = nets[sw[r + 1]] || 0;
        if (!net) continue;
        // Local box through the record's 2×2 and translation (as vs_shape does).
        // mat2x2f(w4, w6, w5, w7) is column-major: x = w4·lx + w5·ly, y = w6·lx + w7·ly.
        const [m4, m5, m6, m7, tx, ty, lx, ly, hx, hy] = [sf[r + 4], sf[r + 5], sf[r + 6], sf[r + 7], sf[r + 8], sf[r + 9], sf[r + 10], sf[r + 11], sf[r + 12], sf[r + 13]];
        const xs = [m4 * lx + m5 * ly, m4 * hx + m5 * ly, m4 * lx + m5 * hy, m4 * hx + m5 * hy];
        const ys = [m6 * lx + m7 * ly, m6 * hx + m7 * ly, m6 * lx + m7 * hy, m6 * hx + m7 * hy];
        grow(net, slice, Math.min(...xs) + tx, Math.min(...ys) + ty, Math.max(...xs) + tx, Math.max(...ys) + ty);
      }
      const cw = new Uint32Array(covers.buffer, covers.byteOffset, covers.byteLength / 4);
      const cf = new Float32Array(covers.buffer, covers.byteOffset, covers.byteLength / 4);
      for (let r = 0; r + COVER_WORDS <= cw.length; r += COVER_WORDS) {
        grow(nets[cw[r]] || 0, slice, cf[r + 2], cf[r + 3], cf[r + 4], cf[r + 5]);
      }
    }
    this.litIndex = { slices, extents };
    return this.litIndex;
  }

  /** The slices holding any of `nets`, one face per layer (the one toward the eye): what a highlight draws. */
  litFacingSlices(nets, visibleLayers = null) {
    return new Set(this.copperBackToFront(visibleLayers, { oneFace: true, only: this.litSlices(nets) }));
  }

  /** The copper slices holding any of `nets`. */
  litSlices(nets) {
    if (nets?.size && this.hasInnerSlices && !this.innerLoaded) this.ensureInnerSlices();
    const { slices } = this.netIndex();
    const out = new Set();
    for (const net of nets) for (const slice of slices.get(net) || []) out.add(slice);
    return out;
  }

  /** The world box (metres, `[x0, y0, z0, x1, y1, z1]`) around `nets`' copper, or null when none is drawn. */
  litExtent(nets, layerOffsets) {
    if (nets?.size && this.hasInnerSlices && !this.innerLoaded) this.ensureInnerSlices();
    const { extents } = this.netIndex();
    let box = null;
    for (const net of nets) {
      const e = extents.get(net);
      if (!e) continue;
      box = box ? [Math.min(box[0], e[0]), Math.min(box[1], e[1]), Math.max(box[2], e[2]), Math.max(box[3], e[3])] : [...e];
    }
    if (!box) return null;
    let z0 = Infinity;
    let z1 = -Infinity;
    for (const slice of this.litSlices(nets)) {
      const [a, b] = slice.offsetLayers || [slice.layerId, slice.layerId];
      const lift = 0.5 * ((layerOffsets?.[a] || 0) + (layerOffsets?.[b] || 0));
      z0 = Math.min(z0, (slice.zBottom ?? slice.z) + lift);
      z1 = Math.max(z1, (slice.zTop ?? slice.z) + lift);
    }
    // Board millimetres (Y down) to world metres (Y up).
    return [box[0] / 1000, -box[3] / 1000, z0, box[2] / 1000, -box[1] / 1000, z1];
  }

  /**
   * X-ray: the lit nets' copper again, last, depth tested as usual. The faint
   * layers, board and parts wrote no depth, so a net on an inner layer is
   * never hidden by them, while its own barrels still hide the pads behind
   * them. Each slice draws through its own twin uniform: the blended pass
   * already wrote its own.
   */
  encodeNetOnTop(pass, layerOffsets, visibleLayers, context = {}) {
    if (!this.stencil) return 0;
    this.context = { ...context, isolateNet: true };
    const pipelines = this.activeSet().color;
    const copper = this.copperLooks();
    let drawn = 0;
    for (const slice of this.copperBackToFront(visibleLayers, { oneFace: true, only: context.litNets ? this.litSlices(context.litNets) : null })) {
      const twin = this.onTopTwin(this.drawnSlice(slice));
      const look = copper.get(slice.layerId);
      const rect = this.sliceRect(twin, layerOffsets);
      if (rect === null) continue;
      if (rect) pass.setScissorRect(rect.x, rect.y, rect.width, rect.height);
      this.writeSlice(twin, layerOffsets, look);
      pass.setBindGroup(0, twin.bindGroup);
      this.encodeStencilled(pass, pipelines, twin, "blend", layerOffsets, !this.context?.flat);
      if (rect) pass.setScissorRect(this.viewport.x, this.viewport.y, this.viewport.width, this.viewport.height);
      drawn += 1;
    }
    pass.setStencilReference(1);
    this.context = context;
    return drawn;
  }

  /** The stencil steps of a blended slice that write no depth (X-ray's faint layers); built on first use. */
  faintPipelines(samples = this.renderer?.activeSampleCount || this.samples) {
    let faint = this.faintBySamples.get(samples);
    if (!faint) {
      const needed = new Set(["shapeMask", "fan", "coverSubtract", "shapeBlend", "coverBlend", "coverClear", "clear"]);
      const descriptors = pipelineSet(pipelineContext(this.renderer, samples), this.renderer.format, false, (descriptor) => descriptor);
      faint = {};
      for (const [name, descriptor] of Object.entries(descriptors)) {
        if (!needed.has(name)) continue;
        faint[name] = this.device.createRenderPipeline({
          ...descriptor,
          label: `${descriptor.label}-faint`,
          depthStencil: { ...descriptor.depthStencil, depthWriteEnabled: false },
        });
      }
      this.faintBySamples.set(samples, faint);
    }
    return faint;
  }

  /** A slice's twin for the on-top pass: its geometry, its own uniform. */
  onTopTwin(slice) {
    this.onTopTwins ||= new Map();
    let twin = this.onTopTwins.get(slice);
    if (!twin) {
      twin = { ...slice, uniform: this.device.createBuffer({ label: `analytic-on-top-${slice.key}`, size: SLICE_UNIFORM_BYTES, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST }), field: null };
      twin.bindGroup = this.bindGroup(twin);
      this.onTopTwins.set(slice, twin);
    }
    return twin;
  }

  encodeSlice(pass, pipelines, face, mode, layerOffsets, look, drawWalls = face.walls) {
    const slice = this.drawnSlice(face);
    // Only where the slice can be: its stencil steps cover the whole viewport otherwise.
    // (A pick draws everything: its view may not be this frame's.)
    const rect = pipelines === this.pipelines.pick ? undefined : this.sliceRect(slice, layerOffsets);
    if (rect === null) return;
    if (rect) pass.setScissorRect(rect.x, rect.y, rect.width, rect.height);
    this.encodeSliceIn(pass, pipelines, slice, mode, layerOffsets, look, drawWalls);
    if (rect) pass.setScissorRect(this.viewport.x, this.viewport.y, this.viewport.width, this.viewport.height);
  }

  /**
   * The viewport pixels `slice` can cover in this frame (its board extent
   * between its lowest and highest face, lifted by its layers' offsets,
   * projected, grown by SCISSOR_MARGIN_PX): `{ x, y, width, height }`;
   * `undefined` for the whole viewport (no viewport or view known, or a
   * corner behind the eye); null when it lies off screen.
   */
  sliceRect(slice, layerOffsets) {
    const viewport = this.viewport;
    const matrix = this.viewMatrix;
    // A flat (2D) layer is moved in the shader; it takes the whole viewport.
    if (!viewport || !matrix || !slice.bounds || this.context?.flat) return undefined;
    const offsetLayers = slice.offsetLayers;
    const a = offsetLayers ? offsetLayers[0] : slice.layerId;
    const b = offsetLayers ? offsetLayers[1] : slice.layerId;
    const lift = 0.5 * ((layerOffsets?.[a] || 0) + (layerOffsets?.[b] || 0));
    const z0 = slice.z + lift;
    const z1 = (slice.zBottom ?? slice.z) + lift;
    const z2 = (slice.zTop ?? slice.z) + lift;
    const z3 = (slice.zLow ?? slice.z) + lift;
    const zMin = Math.min(z0, z1, z2, z3);
    const zMax = Math.max(z0, z1, z2, z3);
    const bounds = slice.bounds;
    const xLo = bounds[0] * 0.001;
    const xHi = bounds[2] * 0.001;
    const yLo = -bounds[1] * 0.001;
    const yHi = -bounds[3] * 0.001;
    const m0 = matrix[0], m1 = matrix[1], m3 = matrix[3];
    const m4 = matrix[4], m5 = matrix[5], m7 = matrix[7];
    const m8 = matrix[8], m9 = matrix[9], m11 = matrix[11];
    const m12 = matrix[12], m13 = matrix[13], m15 = matrix[15];
    const vx = viewport.x, vy = viewport.y, halfW = 0.5 * viewport.width, halfH = 0.5 * viewport.height;
    let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
    for (let c = 0; c < 8; c += 1) {
      const x = (c & 1) ? xHi : xLo;
      const y = (c & 2) ? yHi : yLo;
      const z = (c & 4) ? zMax : zMin;
      const w = m3 * x + m7 * y + m11 * z + m15;
      if (!(w > 1e-9)) return undefined;
      const invW = 1 / w;
      const px = vx + ((m0 * x + m4 * y + m8 * z + m12) * invW + 1) * halfW;
      const py = vy + (1 - (m1 * x + m5 * y + m9 * z + m13) * invW) * halfH;
      if (px < left) left = px;
      if (px > right) right = px;
      if (py < top) top = py;
      if (py > bottom) bottom = py;
    }
    const x = Math.max(vx, Math.floor(left - SCISSOR_MARGIN_PX));
    const y = Math.max(vy, Math.floor(top - SCISSOR_MARGIN_PX));
    const xEnd = Math.min(vx + viewport.width, Math.ceil(right + SCISSOR_MARGIN_PX));
    const yEnd = Math.min(vy + viewport.height, Math.ceil(bottom + SCISSOR_MARGIN_PX));
    if (xEnd <= x || yEnd <= y) return null;
    return { x, y, width: xEnd - x, height: yEnd - y };
  }

  encodeSliceIn(pass, pipelines, slice, mode, layerOffsets, look, drawWalls = slice.walls) {
    this.writeSlice(slice, layerOffsets, look);
    pass.setBindGroup(0, slice.bindGroup);
    const cull = pipelines !== this.pipelines.pick && !this.context?.flat;
    if (this.stencil) this.encodeStencilled(pass, pipelines, slice, mode, layerOffsets, cull);
    else this.encodeAddsOnly(pass, pipelines, slice);
    if (mode === "opaque" && drawWalls) this.encodeSlabWalls(pass, pipelines, slice, layerOffsets);
  }

  /**
   * Draw spatially bucketed wall edge tiles (region walls or skirts), skipping
   * tiles outside the camera frustum or whose wall height is sub-pixel.
   */
  drawWallTiles(pass, verticesPerEdge, tiles, fallbackFirst, fallbackCount, z0, z1, minPixels) {
    const planes = this._frustumPlanes;
    const height = z1 - z0;
    if (!tiles || !planes) {
      if (minPixels > 0 && this.wallPixels(height) < minPixels) return;
      pass.draw(verticesPerEdge, fallbackCount, 0, fallbackFirst);
      return;
    }
    const matrix = this.viewMatrix;
    const canvas = this.renderer.canvas;
    const eye = this.eye;
    let runFirst = -1;
    let runCount = 0;
    for (let i = 0; i < tiles.length; i += 1) {
      const tile = tiles[i];
      if (boxOutsidePlanes(planes, tile.x0, tile.y0, z0, tile.x1, tile.y1, z1)) continue;
      if (minPixels > 0 && boxWallPixels(matrix, canvas, eye, tile.x0, tile.y0, z0, tile.x1, tile.y1, z1, height) < minPixels) continue;
      if (runFirst >= 0 && runFirst + runCount === tile.first) {
        runCount += tile.count;
      } else {
        if (runCount > 0) pass.draw(verticesPerEdge, runCount, 0, runFirst);
        runFirst = tile.first;
        runCount = tile.count;
      }
    }
    if (runCount > 0) pass.draw(verticesPerEdge, runCount, 0, runFirst);
  }

  wallPixels(height) {
    const matrix = this.viewMatrix;
    const canvas = this.renderer.canvas;
    if (!matrix || !this.extent || !canvas) return Infinity;
    if (this._wallPixelsMatrix === matrix && this._wallPixelsCache?.has(height)) {
      return this._wallPixelsCache.get(height);
    }
    const [lo, hi] = this.extent;
    const most = boxWallPixels(matrix, canvas, this.eye, lo[0], lo[1], lo[2], hi[0], hi[1], hi[2], height);
    if (this._wallPixelsCache) {
      if (this._wallPixelsMatrix !== matrix) {
        this._wallPixelsMatrix = matrix;
        this._wallPixelsCache.clear();
      }
      this._wallPixelsCache.set(height, most);
    }
    return most;
  }

  /** Effective vertical pixel cutoff for copper walls/skirts (Retina-aware and relaxed during interactive motion). */
  wallMinPixels(kind = "region") {
    const canvas = this.renderer?.canvas;
    const dpr = canvas?.clientHeight > 0 ? Math.max(1, canvas.height / canvas.clientHeight) : 1;
    if (this.context?.interactive) {
      if (kind === "skirt") return Math.max(WALL_MIN_PIXELS, 2.5 * dpr);
      return Math.max(WALL_MIN_PIXELS, 1.5 * dpr);
    }
    if (kind === "skirt") return dpr > 1 ? Math.max(WALL_MIN_PIXELS, 0.85 * dpr) : WALL_MIN_PIXELS;
    return WALL_MIN_PIXELS * dpr;
  }

  /**
   * A copper slab's side walls: its regions' edges and its shapes' exact
   * walls. Frustum-culled and height-gated per 8x8 spatial tile so high-zoom
   * views only shade nearby visible edges instead of the whole board.
   */
  encodeSlabWalls(pass, pipelines, slice, layerOffsets = null) {
    const offsetLayers = slice.offsetLayers;
    const a = offsetLayers ? offsetLayers[0] : slice.layerId;
    const b = offsetLayers ? offsetLayers[1] : slice.layerId;
    const lift = 0.5 * ((layerOffsets?.[a] || 0) + (layerOffsets?.[b] || 0));
    const z0 = (slice.zBottom ?? slice.z) + lift;
    const z1 = (slice.zTop ?? slice.z) + lift;
    const height = z1 - z0;
    const regionMin = this.wallMinPixels("region");
    const skirtMin = this.wallMinPixels("skirt");
    const minNeeded = Math.min(regionMin, skirtMin);
    const maxPx = this.wallPixels(height);
    if (slice.wallsLoaded === false) {
      if (maxPx < minNeeded * 0.65) return;
      if (!this.ensureSliceWalls(slice)) return;
      pass.setBindGroup(0, slice.bindGroup);
    }
    if (!slice.regionTiles && !slice.skirtTiles && maxPx < minNeeded) return;
    this.lastWallUseAt = performance.now();
    if (this.stencil) pass.setStencilReference(0);
    if (slice.regionEdges && Number.isFinite(regionMin)) {
      pass.setPipeline(pipelines.regionWall);
      this.drawWallTiles(pass, 6, slice.regionTiles, 0, slice.regionEdges, z0, z1, regionMin);
    }
    if (slice.skirtEdges && Number.isFinite(skirtMin)) {
      pass.setPipeline(pipelines.skirt);
      // Each skirt edge: its skirt quad and its ring (see the shader).
      this.drawWallTiles(pass, 12, slice.skirtTiles, slice.regionEdges, slice.skirtEdges, z0, z1, skirtMin);
    }
  }

  encodeAddsOnly(pass, pipelines, slice) {
    const adds = slice.shapeCount - slice.subtractShapes;
    if (!adds) return;
    pass.setPipeline(pipelines.shapeAdd);
    pass.draw(6, adds, 0, slice.subtractShapes);
  }

  /**
   * One slice through the stencil plan. `mode` "opaque" colours and marks
   * (outer copper sets bit 0, dielectric clears it); "blend" colours blended
   * and leaves bit 0; "mask" lays the mask down uncoloured, then tints it.
   */
  encodeStencilled(pass, pipelines, slice, mode = "opaque", layerOffsets = null, cull = false) {
    const step = (name, reference = STENCIL_STEPS[name].reference) => {
      pass.setPipeline(pipelines[name]);
      pass.setStencilReference(reference);
    };
    this.encodeFill(pass, slice, step, mode, layerOffsets, cull);
    if (mode === "mask") {
      step("tintCovered");
      pass.draw(6);
      step("tintPlain");
      pass.draw(6);
    }
    step("clear");
    pass.draw(6);
  }

  /** Draw frustum-visible shape tiles, coalescing contiguous instance spans. */
  drawShapeTiles(pass, tiles, fallbackFirst, fallbackCount, z, planes) {
    if (!tiles || !planes) {
      pass.draw(6, fallbackCount, 0, fallbackFirst);
      return;
    }
    let runFirst = -1;
    let runCount = 0;
    for (let i = 0; i < tiles.length; i += 1) {
      const tile = tiles[i];
      if (boxOutsidePlanes(planes, tile.x0, tile.y0, z, tile.x1, tile.y1, z)) continue;
      if (runFirst >= 0 && runFirst + runCount === tile.first) {
        runCount += tile.count;
      } else {
        if (runCount > 0) pass.draw(6, runCount, 0, runFirst);
        runFirst = tile.first;
        runCount = tile.count;
      }
    }
    if (runCount > 0) pass.draw(6, runCount, 0, runFirst);
  }

  /**
   * A slice's shapes and regions through the stencil plan, by `mode`:
   * "opaque", "blend", "mask" (laid down uncoloured), "footprint" (bit 1,
   * no subtracts), "onFoot" and "offFoot" (blended, on or off bit 1).
   */
  encodeFill(pass, slice, step, mode, layerOffsets = null, cull = false) {
    const footprint = mode === "footprint";
    const planes = cull ? this._frustumPlanes : null;
    let z = slice.z || 0;
    if (planes && layerOffsets) {
      const offsetLayers = slice.offsetLayers;
      const a = offsetLayers ? offsetLayers[0] : slice.layerId;
      const b = offsetLayers ? offsetLayers[1] : slice.layerId;
      z += 0.5 * ((layerOffsets[a] || 0) + (layerOffsets[b] || 0));
    }
    if (slice.subtractShapes && !footprint) {
      step("shapeMask");
      this.drawShapeTiles(pass, slice.subtractShapeTiles, 0, slice.subtractShapes, z, planes);
    }
    if (!footprint) this.encodeBatches(pass, slice, true, step, mode, layerOffsets, cull);
    const adds = slice.shapeCount - slice.subtractShapes;
    if (adds) {
      // Outer copper marks bit 0, as the mesh copper does for the mask.
      if (mode === "opaque") step("shapeAdd", slice.mark ? 0x21 : 0x20);
      else step({ mask: "shapeLay", blend: "shapeBlend", footprint: "footShape", onFoot: "shapeOnFoot", offFoot: "shapeOffFoot" }[mode]);
      this.drawShapeTiles(pass, slice.addShapeTiles, slice.subtractShapes, adds, z, planes);
    }
    this.encodeBatches(pass, slice, false, step, mode, layerOffsets, cull);
  }

  /**
   * One side's solder mask, conformal: over its copper at the face the
   * stackup gives it, over bare laminate one copper thickness lower, and
   * coating the copper's walls; then that side's silkscreen on it. Bit 1
   * holds the copper's footprint at the mask's face.
   */
  encodeConformal(pass, mask, { low, foot }, silks, layerOffsets, lookOf) {
    // One rect around everything the side draws, its stencil cleanup with
    // it: the stencil outside it is never touched.
    const parts = [mask, low, foot, ...silks, ...silks.map((silk) => this.twins.get(silk)?.low).filter(Boolean)];
    const rect = unionRect(parts.map((part) => this.sliceRect(part, layerOffsets)));
    if (rect === null) return 0;
    if (rect) pass.setScissorRect(rect.x, rect.y, rect.width, rect.height);
    const drawn = this.encodeConformalIn(pass, mask, { low, foot }, silks, layerOffsets, lookOf);
    if (rect) pass.setScissorRect(this.viewport.x, this.viewport.y, this.viewport.width, this.viewport.height);
    return drawn;
  }

  encodeConformalIn(pass, mask, { low, foot }, silks, layerOffsets, lookOf) {
    const pipelines = this.activeSet().color;
    // The steps' pipelines run the coat plan.
    const plan = (name) => STENCIL_STEPS[name === "step" || name === "regionStep" ? "coat" : name];
    const step = (name, reference = plan(name).reference) => {
      pass.setPipeline(pipelines[name]);
      pass.setStencilReference(reference);
    };
    const use = (slice, look) => {
      this.writeSlice(slice, layerOffsets, look);
      pass.setBindGroup(0, slice.bindGroup);
    };
    const maskLook = lookOf(mask);
    const cull = !this.context?.flat;
    // The footprint (its colour the mask's, for the walls' coat).
    use(foot, maskLook);
    this.encodeFill(pass, foot, step, "footprint", layerOffsets, cull);
    // The mask over copper.
    use(mask, maskLook);
    this.encodeFill(pass, mask, step, "mask", layerOffsets, cull);
    step("tintHigh");
    pass.draw(6);
    // Its step down from copper to laminate, outside its openings.
    pass.setBindGroup(0, foot.bindGroup);
    const footLayers = foot.offsetLayers;
    const fa = footLayers ? footLayers[0] : foot.layerId;
    const fb = footLayers ? footLayers[1] : foot.layerId;
    const footLift = 0.5 * ((layerOffsets?.[fa] || 0) + (layerOffsets?.[fb] || 0));
    const footZ0 = (foot.zBottom ?? foot.z ?? 0) + footLift;
    const footZ1 = (foot.zTop ?? foot.z ?? 0) + footLift;
    const regionMin = this.wallMinPixels("region");
    const skirtMin = this.wallMinPixels("skirt");
    const minNeeded = Math.min(regionMin, skirtMin);
    const footEntry = this.twins.get(mask);
    const footHeight = footZ1 - footZ0;
    const footMaxPx = this.wallPixels(footHeight);
    let stepReady = !footEntry || footEntry.stepLoaded !== false;
    if (footEntry && footEntry.stepLoaded === false && footMaxPx >= minNeeded * 0.65) {
      stepReady = this.ensureMaskStep(mask, footEntry);
      if (stepReady) pass.setBindGroup(0, foot.bindGroup);
    }
    if (stepReady && foot.regionEdges && Number.isFinite(regionMin)) {
      step("regionStep");
      this.drawWallTiles(pass, 6, foot.regionTiles, 0, foot.regionEdges, footZ0, footZ1, foot.regionTiles ? regionMin : 0);
    }
    if (stepReady && foot.skirtEdges && Number.isFinite(skirtMin)) {
      if (foot.skirtTiles || footMaxPx >= skirtMin) {
        step("step");
        this.drawWallTiles(pass, 12, foot.skirtTiles, foot.regionEdges, foot.skirtEdges, footZ0, footZ1, skirtMin);
      }
    }
    pass.setBindGroup(0, mask.bindGroup);
    step("tintHighCopper");
    pass.draw(6);
    step("clearLay");
    pass.draw(6);
    // The mask over laminate.
    use(low, maskLook);
    this.encodeFill(pass, low, step, "mask", layerOffsets, cull);
    step("tintLow");
    pass.draw(6);
    step("clearLay");
    pass.draw(6);
    // Silkscreen on the mask: on the copper, then off it.
    for (const silk of silks) {
      const look = lookOf(silk);
      use(silk, look);
      this.encodeFill(pass, silk, step, "onFoot", layerOffsets, cull);
      step("clear");
      pass.draw(6);
      const flat = this.twins.get(silk)?.low;
      if (!flat) continue;
      use(flat, look);
      this.encodeFill(pass, flat, step, "offFoot", layerOffsets, cull);
      step("clear");
      pass.draw(6);
    }
    pass.setBindGroup(0, mask.bindGroup);
    step("clearFoot");
    pass.draw(6);
    pass.setStencilReference(1);
    return 1 + silks.length;
  }

  /** Draw frustum-visible fan tiles for a region batch, coalescing contiguous vertex ranges. Returns vertices drawn. */
  drawFanTiles(pass, batch, z, planes) {
    const tiles = batch.tiles;
    if (!tiles || !planes) {
      pass.draw(batch.vertexCount, 1, batch.firstVertex, 0);
      return batch.vertexCount;
    }
    let runFirst = -1;
    let runCount = 0;
    let drawn = 0;
    for (let i = 0; i < tiles.length; i += 1) {
      const tile = tiles[i];
      if (boxOutsidePlanes(planes, tile.x0, tile.y0, z, tile.x1, tile.y1, z)) continue;
      if (runFirst >= 0 && runFirst + runCount === tile.firstVertex) {
        runCount += tile.vertexCount;
      } else {
        if (runCount > 0) {
          pass.draw(runCount, 1, runFirst, 0);
          drawn += runCount;
        }
        runFirst = tile.firstVertex;
        runCount = tile.vertexCount;
      }
    }
    if (runCount > 0) {
      pass.draw(runCount, 1, runFirst, 0);
      drawn += runCount;
    }
    return drawn;
  }

  encodeBatches(pass, slice, subtract, step, mode = "opaque", layerOffsets = null, cull = false) {
    const last = slice.batches.findLast((batch) => !batch.subtract);
    const planes = cull ? this._frustumPlanes : null;
    let z = slice.z || 0;
    if (planes && layerOffsets) {
      const offsetLayers = slice.offsetLayers;
      const a = offsetLayers ? offsetLayers[0] : slice.layerId;
      const b = offsetLayers ? offsetLayers[1] : slice.layerId;
      z += 0.5 * ((layerOffsets[a] || 0) + (layerOffsets[b] || 0));
    }
    for (const batch of slice.batches) {
      if (batch.subtract !== subtract || !slice.fans) continue;
      step("fan");
      pass.setVertexBuffer(0, slice.fans);
      const drawn = this.drawFanTiles(pass, batch, z, planes);
      if (drawn === 0 && batch.tiles && planes) continue;
      if (!subtract && mode === "opaque" && (slice.mark || slice.role === "dielectric")) {
        // Outer copper marks bit 0 for the mask; a dielectric face nearer than any copper clears it.
        step("coverMark", slice.mark ? 0x41 : 0x40);
        pass.draw(6, batch.coverCount, 0, batch.firstCover);
      }
      const cover = { opaque: "coverAdd", blend: "coverBlend", mask: "coverLay", footprint: "footCover", onFoot: "coverOnFoot", offFoot: "coverOffFoot" }[mode];
      step(subtract ? "coverSubtract" : cover);
      pass.draw(6, batch.coverCount, 0, batch.firstCover);
      // The slice's closing clear clears bit 6 after the last batch (a
      // footprint has none: it clears its own).
      if (!subtract && (batch !== last || mode === "footprint")) {
        step("coverClear");
        pass.draw(6, batch.coverCount, 0, batch.firstCover);
      }
    }
  }

  gpuMemoryBytes() {
    let bytes = this.valuesBuffer === this.emptyValues ? 0 : this.valuesBuffer.size;
    bytes += this.netsBuffer?.size || 0;
    if (this.boardClip) bytes += this.boardClip.width * this.boardClip.height;
    if (this.barrels) bytes += this.barrels.count * BARREL_INSTANCE_BYTES;
    if (this.walls) bytes += this.walls.count * WALL_INSTANCE_BYTES;
    for (const slice of this.slices) bytes += slice.uniform.size + (slice.plain?.uniform.size || 0);
    for (const source of this.held) bytes += this.geometry.bytes(source);
    return bytes + this.fieldCache.bytes();
  }

  stats() {
    return {
      slices: this.slices.map((slice) => ({
        key: slice.key,
        role: slice.role || "copper",
        face: slice.face,
        layerId: slice.layerId,
        z: slice.z,
        shapes: slice.shapeCount,
        subtractShapes: slice.subtractShapes,
        regionBatches: slice.batches.length,
        fanVertices: slice.lowered.fanVertices.length / 2,
        covers: slice.lowered.covers.length / COVER_WORDS,
        approximations: slice.lowered.stats,
      })),
      overlay: this.overlay.mode,
      barrels: this.barrels ? { count: this.barrels.count, skipped: this.barrels.skipped } : null,
      walls: this.walls?.count || 0,
      gpuMemoryBytes: this.gpuMemoryBytes(),
      degraded: !this.stencil,
    };
  }

  /**
   * Each dielectric face's plain slab (`plainSlab`): what a separated stack
   * draws in its place. Faces lowered once share theirs, as they share
   * their buffers.
   */
  /** A dielectric slice's plain slab shares empty edge buffers (never draws slab walls). */
  makePlainSlabs() {
    for (const slice of this.slices) {
      if (slice.role !== "dielectric" || !slice.lowered) continue;
      if (!PLAIN_SLABS.has(slice.lowered)) PLAIN_SLABS.set(slice.lowered, plainSlab(slice.lowered));
      const plain = PLAIN_SLABS.get(slice.lowered);
      if (plain) slice.plain = this.uploadSlice({ ...slice, lowered: plain, plain: null });
    }
  }

  /** The slice a face draws: a separated stack's laminate as its plain slab. */
  drawnSlice(slice) {
    return this.separated && slice.plain ? slice.plain : slice;
  }

  releaseSlices() {
    for (const twin of this.onTopTwins?.values() || []) twin.uniform.destroy();
    this.onTopTwins = null;
    for (const entry of this.twins?.values() || []) {
      entry.low?.uniform?.destroy();
      entry.foot?.uniform?.destroy();
    }
    this.twins = new Map();
    for (const slice of this.slices) {
      slice.uniform.destroy();
      slice.plain?.uniform.destroy();
    }
    for (const source of this.held) this.geometry.release(source);
    this.held.clear();
    this.detailWalls?.clear();
    this.detailSteps?.clear();
    this.fieldCache?.clear();
    this.slices = [];
    this.innerLoaded = !this.hasInnerSlices;
    this.innerPending = false;
  }

  destroy() {
    this.destroyed = true;
    this.releaseSlices();
    this.barrels?.buffer.destroy();
    this.walls?.buffer.destroy();
    this.arrows?.buffer.destroy();
    this.drawnLayersBuffer?.destroy();
    this.palette?.destroy();
    this.netsBuffer?.destroy();
    this.barrelView?.destroy();
    this.layerOffsets?.destroy();
    if (this.valuesBuffer && this.valuesBuffer !== this.emptyValues) this.valuesBuffer.destroy();
    this.emptyValues?.destroy();
    this.emptyEdges?.destroy();
    this.emptyCuts?.destroy();
    this.emptyField?.destroy();
    this.boardClip?.texture.destroy();
    this.emptyClip?.destroy();
  }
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
  // Original (x, y) is padded (x + 1, y + 1): it marks padded x..x+2, y..y+2. Along the rows
  // first, then down the columns from the bottom up, so that each row is still as it was when read.
  for (let y = 0; y < height; y += 1) {
    const from = y * width;
    const to = y * w;
    for (let x = 0; x < width; x += 1) if (data[from + x]) out[to + x] = out[to + x + 1] = out[to + x + 2] = 1;
  }
  for (let i = out.length - 1; i >= w; i -= 1) out[i] |= out[i - w] | (i >= 2 * w ? out[i - 2 * w] : 0);
  return { data: out, width: w, height: h };
}

/**
 * The rect covering `rects` (sliceRect results): undefined when any is the
 * whole viewport, null when all lie off screen.
 */
export function unionRect(rects) {
  let out = null;
  for (const rect of rects) {
    if (rect === undefined) return undefined;
    if (!rect) continue;
    if (!out) {
      out = { ...rect };
      continue;
    }
    const x = Math.min(out.x, rect.x);
    const y = Math.min(out.y, rect.y);
    out = { x, y, width: Math.max(out.x + out.width, rect.x + rect.width) - x, height: Math.max(out.y + out.height, rect.y + rect.height) - y };
  }
  return out;
}

/**
 * The camera of view-projection `matrix` (column-major) in homogeneous world
 * coordinates: the eye point with w = 1 for a perspective view; for an
 * orthographic one, the view direction (into the scene) with w = 0.
 */
export function viewEye(matrix) {
  const inverse = invert4(Array.from(matrix, Number));
  if (!inverse) return [0, 0, -1, 0];
  const apply = (v) => [0, 1, 2, 3].map((row) => inverse[row] * v[0] + inverse[4 + row] * v[1] + inverse[8 + row] * v[2] + inverse[12 + row] * v[3]);
  const eye = apply([0, 0, 1, 0]);
  const length = Math.hypot(eye[0], eye[1], eye[2]);
  if (Math.abs(eye[3]) > 1e-9 * Math.max(length, 1e-30)) return [eye[0] / eye[3], eye[1] / eye[3], eye[2] / eye[3], 1];
  // Orthographic: from the near plane (depth 1, reversed) to the far one (0).
  const near = apply([0, 0, 1, 1]);
  const far = apply([0, 0, 0, 1]);
  const direction = [0, 1, 2].map((axis) => far[axis] / far[3] - near[axis] / near[3]);
  const norm = Math.hypot(...direction) || 1;
  return [...direction.map((value) => value / norm), 0];
}

function invert4(m) {
  const inv = new Array(16);
  inv[0] = m[5] * m[10] * m[15] - m[5] * m[11] * m[14] - m[9] * m[6] * m[15] + m[9] * m[7] * m[14] + m[13] * m[6] * m[11] - m[13] * m[7] * m[10];
  inv[4] = -m[4] * m[10] * m[15] + m[4] * m[11] * m[14] + m[8] * m[6] * m[15] - m[8] * m[7] * m[14] - m[12] * m[6] * m[11] + m[12] * m[7] * m[10];
  inv[8] = m[4] * m[9] * m[15] - m[4] * m[11] * m[13] - m[8] * m[5] * m[15] + m[8] * m[7] * m[13] + m[12] * m[5] * m[11] - m[12] * m[7] * m[9];
  inv[12] = -m[4] * m[9] * m[14] + m[4] * m[10] * m[13] + m[8] * m[5] * m[14] - m[8] * m[6] * m[13] - m[12] * m[5] * m[10] + m[12] * m[6] * m[9];
  inv[1] = -m[1] * m[10] * m[15] + m[1] * m[11] * m[14] + m[9] * m[2] * m[15] - m[9] * m[3] * m[14] - m[13] * m[2] * m[11] + m[13] * m[3] * m[10];
  inv[5] = m[0] * m[10] * m[15] - m[0] * m[11] * m[14] - m[8] * m[2] * m[15] + m[8] * m[3] * m[14] + m[12] * m[2] * m[11] - m[12] * m[3] * m[10];
  inv[9] = -m[0] * m[9] * m[15] + m[0] * m[11] * m[13] + m[8] * m[1] * m[15] - m[8] * m[3] * m[13] - m[12] * m[1] * m[11] + m[12] * m[3] * m[9];
  inv[13] = m[0] * m[9] * m[14] - m[0] * m[10] * m[13] - m[8] * m[1] * m[14] + m[8] * m[2] * m[13] + m[12] * m[1] * m[10] - m[12] * m[2] * m[9];
  inv[2] = m[1] * m[6] * m[15] - m[1] * m[7] * m[14] - m[5] * m[2] * m[15] + m[5] * m[3] * m[14] + m[13] * m[2] * m[7] - m[13] * m[3] * m[6];
  inv[6] = -m[0] * m[6] * m[15] + m[0] * m[7] * m[14] + m[4] * m[2] * m[15] - m[4] * m[3] * m[14] - m[12] * m[2] * m[7] + m[12] * m[3] * m[6];
  inv[10] = m[0] * m[5] * m[15] - m[0] * m[7] * m[13] - m[4] * m[1] * m[15] + m[4] * m[3] * m[13] + m[12] * m[1] * m[7] - m[12] * m[3] * m[5];
  inv[14] = -m[0] * m[5] * m[14] + m[0] * m[6] * m[13] + m[4] * m[1] * m[14] - m[4] * m[2] * m[13] - m[12] * m[1] * m[6] + m[12] * m[2] * m[5];
  inv[3] = -m[1] * m[6] * m[11] + m[1] * m[7] * m[10] + m[5] * m[2] * m[11] - m[5] * m[3] * m[10] - m[9] * m[2] * m[7] + m[9] * m[3] * m[6];
  inv[7] = m[0] * m[6] * m[11] - m[0] * m[7] * m[10] - m[4] * m[2] * m[11] + m[4] * m[3] * m[10] + m[8] * m[2] * m[7] - m[8] * m[3] * m[6];
  inv[11] = -m[0] * m[5] * m[11] + m[0] * m[7] * m[9] + m[4] * m[1] * m[11] - m[4] * m[3] * m[9] - m[8] * m[1] * m[7] + m[8] * m[3] * m[5];
  inv[15] = m[0] * m[5] * m[10] - m[0] * m[6] * m[9] - m[4] * m[1] * m[10] + m[4] * m[2] * m[9] + m[8] * m[1] * m[6] - m[8] * m[2] * m[5];
  const det = m[0] * inv[0] + m[1] * inv[4] + m[2] * inv[8] + m[3] * inv[12];
  if (!det) return null;
  return inv.map((value) => value / det);
}
