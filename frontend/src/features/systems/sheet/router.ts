/**
 * Sheet wires as orthogonal paths on the 1.27 mm grid. Two rules are never traded for a shorter
 * path: a wire keeps off bodies, and two wires only ever meet by crossing at a right angle, so
 * no two share a line and none turns where another runs. Wires on one pin meet at that pin.
 */
import type { Via } from "../api";
import type { Point, Port, Side } from "./geometry";

const GRID = 1.27;
const PITCH = 2.54;
/** Room round everything drawn, in cells, for a wire to go round the outside. */
const ROOM = 60;
/** Walls grow by this much: wires may pass one grid step from a body, never on its edge. */
const CLEAR = 0.6;
const BEND = 6;
const CROSS = 3;
/** For each cell right beside another wire: wires keep a pin pitch apart where there is room. */
const NEAR = 4;
/** Cells an end's surroundings must reach before the end counts as open. */
const OPEN = 1500;
const FAR = 0x7fffffff;

// Per-cell bit flags packed in one Uint8Array so A* checks wall, used, owner, edge and near in one read.
const F_USED_H = 0x01;
const F_USED_V = 0x02;
const F_USED = 0x03;
const F_WALL = 0x04;
const F_OWNER = 0x08;
const F_EDGE = 0x10;
const F_NEAR_USED = 0x20;
const F_NEAR_OWNER = 0x40;
/** A 3-wall dead-end alcove (e.g. between unconnected pins): impossible for a non-blocked path to enter and leave. */
const F_DEAD = 0x80;

/** Tile size in grid cells for the incremental route cache's explored-area bitmask. */
const TILE_SHIFT = 5; // 32 cells

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Routed {
  points: Point[];
  /** No path round the bodies: the wire passes through one. */
  blocked?: boolean;
  /** It runs through all the places given for it. */
  held?: boolean;
}

const cell = (v: number) => Math.round(v / GRID);

// Reusable scratch buffers across routeAll calls to avoid repeated large typed-array allocations.
let pooledFlags = new Uint8Array(0);
let pooledOwner = new Int32Array(0);
let pooledShutVis = new Uint8Array(0);
let pooledCFlags = new Uint8Array(0);
let pooledCDist = new Int32Array(0);
let pooledCPrev = new Int32Array(0);
let pooledReached = new Int32Array(262144);
let pooledBHead = new Int32Array(4096).fill(-1);
let pooledBVal = new Int32Array(262144);
let pooledBNext = new Int32Array(262144);
const bfsQueue = new Int32Array(OPEN + 16);

interface CachedWire {
  ax: number;
  ay: number;
  aSide: Side;
  bx: number;
  by: number;
  bSide: Side;
  tax: number;
  tay: number;
  tbx: number;
  tby: number;
  viasKey: string;
  hadVias: boolean;
  held: boolean;
  routed: Routed | null;
  /** World-grid polyline vertices `[x0, y0, d0, x1, y1, d1, ...]` to re-stamp `used` when reused. */
  pathCoords: Int32Array;
  tiles: Uint32Array;
  touchedEdge: boolean;
}

interface RouteCache {
  i0: number;
  j0: number;
  W: number;
  H: number;
  tileW: number;
  tileH: number;
  tileWords: number;
  /** Wall boxes in world grid cells `[loX, loY, hiX, hiY]` keyed for fast diffing. */
  wallKeys: Map<string, [number, number, number, number]>;
  wires: CachedWire[];
}

/**
 * Exact cache of the previous `routeAll` call. Stale for a wire whenever its endpoints/turns/vias
 * change, grid bounds change and the wire touched the border, or any changed wall/owner/earlier-wire
 * segment overlaps the tiles that wire's search touched (with a 2-cell margin for NEAR/wall checks).
 */
let lastRoute: RouteCache | null = null;

/** Where a wire is free to turn: `reach` out of its end, on the grid. */
function outward({ end, side }: Port, reach: number): Point {
  const x = end.x + (side === "right" ? reach : -reach);
  return { x: (side === "right" ? Math.ceil(x / GRID - 1e-6) : Math.floor(x / GRID + 1e-6)) * GRID, y: end.y };
}

function viasSignature(given: readonly Via[] | undefined): string {
  if (!given?.length) return "";
  let s = "";
  for (let i = 0; i < given.length; i += 1) {
    const v = given[i];
    s += `${cell(v.x)},${cell(v.y)},${v.along};`;
  }
  return s;
}

function markTileBox(bits: Uint32Array, i0: number, j0: number, tileW: number, tileH: number, x0: number, y0: number, x1: number, y1: number) {
  let tx0 = (x0 - i0) >> TILE_SHIFT;
  let tx1 = (x1 - i0) >> TILE_SHIFT;
  let ty0 = (y0 - j0) >> TILE_SHIFT;
  let ty1 = (y1 - j0) >> TILE_SHIFT;
  if (tx1 < 0 || ty1 < 0 || tx0 >= tileW || ty0 >= tileH) return;
  if (tx0 < 0) tx0 = 0;
  if (ty0 < 0) ty0 = 0;
  if (tx1 >= tileW) tx1 = tileW - 1;
  if (ty1 >= tileH) ty1 = tileH - 1;
  for (let ty = ty0; ty <= ty1; ty += 1) {
    const row = ty * tileW;
    for (let tx = tx0; tx <= tx1; tx += 1) {
      const idx = row + tx;
      bits[idx >> 5] |= 1 << (idx & 31);
    }
  }
}

function markPathTiles(bits: Uint32Array, i0: number, j0: number, tileW: number, tileH: number, coords: Int32Array) {
  for (let i = 0; i < coords.length; i += 3) {
    const x = coords[i];
    const y = coords[i + 1];
    if (i + 3 < coords.length) {
      const x2 = coords[i + 3];
      const y2 = coords[i + 4];
      markTileBox(bits, i0, j0, tileW, tileH, Math.min(x, x2) - 2, Math.min(y, y2) - 2, Math.max(x, x2) + 2, Math.max(y, y2) + 2);
    } else {
      markTileBox(bits, i0, j0, tileW, tileH, x - 2, y - 2, x + 2, y + 2);
    }
  }
}

/** Marks only segments that differ between `oldCoords` and `newCoords` (with a 2-cell NEAR margin). */
function markDiffPathTiles(bits: Uint32Array, i0: number, j0: number, tileW: number, tileH: number, oldCoords: Int32Array, newCoords: Int32Array) {
  if (!oldCoords.length) { markPathTiles(bits, i0, j0, tileW, tileH, newCoords); return; }
  if (!newCoords.length) { markPathTiles(bits, i0, j0, tileW, tileH, oldCoords); return; }
  const segSet = (c: Int32Array) => {
    const s = new Set<string>();
    for (let i = 0; i + 3 < c.length; i += 3) {
      const x1 = c[i], y1 = c[i + 1], x2 = c[i + 3], y2 = c[i + 4];
      const a = x1 < x2 || (x1 === x2 && y1 <= y2);
      s.add(a ? `${x1},${y1},${x2},${y2}` : `${x2},${y2},${x1},${y1}`);
    }
    return s;
  };
  const oldSet = segSet(oldCoords);
  const newSet = segSet(newCoords);
  const markDiff = (c: Int32Array, other: Set<string>) => {
    for (let i = 0; i + 3 < c.length; i += 3) {
      const x1 = c[i], y1 = c[i + 1], x2 = c[i + 3], y2 = c[i + 4];
      const a = x1 < x2 || (x1 === x2 && y1 <= y2);
      const key = a ? `${x1},${y1},${x2},${y2}` : `${x2},${y2},${x1},${y1}`;
      if (!other.has(key)) {
        markTileBox(bits, i0, j0, tileW, tileH, Math.min(x1, x2) - 2, Math.min(y1, y2) - 2, Math.max(x1, x2) + 2, Math.max(y1, y2) + 2);
      }
    }
  };
  markDiff(oldCoords, newSet);
  markDiff(newCoords, oldSet);
}

function coordsEqual(a: Int32Array, b: Int32Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) return false;
  return true;
}

function tilesOverlap(a: Uint32Array, b: Uint32Array): boolean {
  for (let i = 0; i < a.length; i += 1) if ((a[i] & b[i]) !== 0) return true;
  return false;
}

/**
 * Routes `pairs` in order, each keeping to the rules against the ones before it. Null: no path at all.
 * Those with `vias` go first, so the rest keep clear of what was placed by hand; one that cannot run
 * through its vias takes its turn as if it had none.
 */
export function routeAll(pairs: [Port, Port][], walls: Box[], vias: (readonly Via[] | undefined)[] = []): (Routed | null)[] {
  if (!pairs.length) {
    lastRoute = null;
    return [];
  }
  const ports = pairs.flat();
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  for (let i = 0; i < ports.length; i += 1) {
    const p = ports[i].end;
    if (p.x < left) left = p.x;
    if (p.y < top) top = p.y;
    if (p.x > right) right = p.x;
    if (p.y > bottom) bottom = p.y;
  }
  for (let i = 0; i < vias.length; i += 1) {
    const list = vias[i];
    if (!list) continue;
    for (let j = 0; j < list.length; j += 1) {
      const p = list[j];
      if (p.x < left) left = p.x;
      if (p.y < top) top = p.y;
      if (p.x > right) right = p.x;
      if (p.y > bottom) bottom = p.y;
    }
  }
  for (let i = 0; i < walls.length; i += 1) {
    const b = walls[i];
    if (b.x < left) left = b.x;
    if (b.y < top) top = b.y;
    if (b.x + b.w > right) right = b.x + b.w;
    if (b.y + b.h > bottom) bottom = b.y + b.h;
  }

  const i0 = cell(left) - ROOM;
  const j0 = cell(top) - ROOM;
  const W = cell(right) + ROOM - i0 + 1;
  const H = cell(bottom) + ROOM - j0 + 1;
  const gx = (p: Point) => cell(p.x) - i0;
  const gy = (p: Point) => cell(p.y) - j0;
  const at = (p: Point) => gy(p) * W + gx(p);

  // One pin pitch out, or half of one where that would meet the way out of a pin facing it.
  const claims = new Map<number, Set<number>>();
  for (let i = 0; i < ports.length; i += 1) {
    const p = ports[i];
    const a = at(p.end);
    const t = at(outward(p, PITCH));
    const lo = a < t ? a : t;
    const hi = a < t ? t : a;
    for (let c = lo; c <= hi; c += 1) {
      let s = claims.get(c);
      if (!s) { s = new Set(); claims.set(c, s); }
      s.add(a);
    }
  }
  const turns = ports.map((p) => {
    const full = outward(p, PITCH);
    const a = at(p.end);
    const t = at(full);
    const lo = a < t ? a : t;
    const hi = a < t ? t : a;
    for (let c = lo; c <= hi; c += 1) {
      const claimed = claims.get(c);
      if (claimed && claimed.size > 1) return outward(p, GRID);
    }
    return full;
  });

  const cells = W * H;
  if (pooledFlags.length < cells) pooledFlags = new Uint8Array(cells);
  if (pooledOwner.length < cells) pooledOwner = new Int32Array(cells);
  if (pooledShutVis.length < cells) pooledShutVis = new Uint8Array(cells);
  const flags = pooledFlags.subarray(0, cells);
  const owner = pooledOwner.subarray(0, cells);
  flags.fill(0);

  // Border cells: a path that stays off them never wraps round a row.
  for (let x = 0; x < W; x += 1) {
    flags[x] = F_EDGE;
    flags[(H - 1) * W + x] = F_EDGE;
  }
  for (let y = 0; y < H; y += 1) {
    flags[y * W] |= F_EDGE;
    flags[y * W + W - 1] |= F_EDGE;
  }

  const wallKeys = new Map<string, [number, number, number, number]>();
  const wallCoords: [number, number, number, number, boolean][] = [];
  for (let i = 0; i < walls.length; i += 1) {
    const box = walls[i];
    const wLoX = Math.ceil((box.x - CLEAR) / GRID);
    const wLoY = Math.ceil((box.y - CLEAR) / GRID);
    const wHiX = Math.floor((box.x + box.w + CLEAR) / GRID);
    const wHiY = Math.floor((box.y + box.h + CLEAR) / GRID);
    const loX = wLoX - i0;
    const loY = wLoY - j0;
    const hiX = wHiX - i0;
    const hiY = wHiY - j0;
    wallKeys.set(`${wLoX},${wLoY},${wHiX},${wHiY}`, [wLoX, wLoY, wHiX, wHiY]);
    wallCoords.push([loX, loY, hiX, hiY, box.h === 0]);
    for (let j = loY; j <= hiY; j += 1) {
      const base = j * W;
      for (let x = loX; x <= hiX; x += 1) flags[base + x] |= F_WALL;
    }
  }

  // The way out of each end belongs to that end's wires.
  const ownerOf = ports.map((p) => at(p.end) + 1);
  const ownerCells: number[] = [];
  for (let n = 0; n < ports.length; n += 1) {
    const p = ports[n];
    const t = turns[n];
    const x0 = Math.min(gx(p.end), gx(t));
    const x1 = Math.max(gx(p.end), gx(t));
    const y = gy(p.end);
    for (let x = x0; x <= x1; x += 1) {
      const idx = y * W + x;
      owner[idx] = ownerOf[n];
      ownerCells.push(idx);
      flags[idx] |= F_OWNER;
      flags[idx + 1] |= F_NEAR_OWNER;
      flags[idx - 1] |= F_NEAR_OWNER;
      flags[idx + W] |= F_NEAR_OWNER;
      flags[idx - W] |= F_NEAR_OWNER;
    }
  }

  const viaSet = new Set<number>();
  for (let i = 0; i < vias.length; i += 1) {
    const list = vias[i];
    if (!list) continue;
    for (let j = 0; j < list.length; j += 1) viaSet.add(at(list[j]));
  }

  // Seal 3-wall dead-end alcoves between unconnected pins before compressing coordinates.
  // Because reversing direction is forbidden, no non-blocked path can enter and exit a 3-wall cell.
  const deadQueue: number[] = [];
  const checkDead = (c: number) => {
    if ((flags[c] & (F_DEAD | F_EDGE | F_OWNER | F_WALL | F_NEAR_OWNER)) !== 0 || viaSet.has(c)) return;
    const blocked = ((flags[c + 1] & (F_WALL | F_DEAD | F_EDGE)) ? 1 : 0)
      + ((flags[c - 1] & (F_WALL | F_DEAD | F_EDGE)) ? 1 : 0)
      + ((flags[c + W] & (F_WALL | F_DEAD | F_EDGE)) ? 1 : 0)
      + ((flags[c - W] & (F_WALL | F_DEAD | F_EDGE)) ? 1 : 0);
    if (blocked >= 3) {
      flags[c] |= F_DEAD;
      deadQueue.push(c);
    }
  };
  for (let i = 0; i < wallCoords.length; i += 1) {
    const [loX, , hiX, hiY, isPin] = wallCoords[i];
    if (!isPin) continue;
    const j = hiY + 1;
    if (j <= 0 || j >= H - 1) continue;
    const base = j * W;
    for (let x = loX; x <= hiX; x += 1) checkDead(base + x);
  }
  for (let q = 0; q < deadQueue.length; q += 1) {
    const c = deadQueue[q];
    checkDead(c + 1);
    checkDead(c - 1);
    checkDead(c + W);
    checkDead(c - W);
  }

  // Sparse coordinate compression: only columns/rows where walls, owners, vias, or laid wire corners
  // occur (plus their NEAR margin) are expanded; uniform empty spans are traversed in one weighted step.
  const colActive = new Uint8Array(W);
  const rowActive = new Uint8Array(H);
  let coordsDirty = true;
  const markCol = (x: number, pad: number) => {
    const a = x - pad < 0 ? 0 : x - pad;
    const b = x + pad >= W ? W - 1 : x + pad;
    for (let i = a; i <= b; i += 1) if (!colActive[i]) { colActive[i] = 1; coordsDirty = true; }
  };
  const markRow = (y: number, pad: number) => {
    const a = y - pad < 0 ? 0 : y - pad;
    const b = y + pad >= H ? H - 1 : y + pad;
    for (let j = a; j <= b; j += 1) if (!rowActive[j]) { rowActive[j] = 1; coordsDirty = true; }
  };
  colActive[0] = colActive[1] = colActive[W - 2] = colActive[W - 1] = 1;
  rowActive[0] = rowActive[1] = rowActive[H - 2] = rowActive[H - 1] = 1;

  for (let i = 0; i < wallCoords.length; i += 1) {
    const [loX, loY, hiX, hiY, isPin] = wallCoords[i];
    markCol(loX, 1);
    markCol(hiX, 1);
    if (!isPin) {
      markRow(loY, 1);
      markRow(hiY, 1);
    } else {
      let topOpen = false;
      let botOpen = false;
      const rTop = (loY - 1) * W;
      const rBot = (hiY + 1) * W;
      for (let x = loX; x <= hiX; x += 1) {
        if ((flags[rTop + x] & (F_WALL | F_DEAD)) === 0) topOpen = true;
        if ((flags[rBot + x] & (F_WALL | F_DEAD)) === 0) botOpen = true;
      }
      if (topOpen) markRow(loY, 1);
      if (botOpen) markRow(hiY, 1);
    }
  }
  for (let n = 0; n < ports.length; n += 1) {
    const p = ports[n];
    const t = turns[n];
    const x0 = Math.min(gx(p.end), gx(t));
    const x1 = Math.max(gx(p.end), gx(t));
    const y = gy(p.end);
    markCol(x0, 2);
    markCol(x1, 2);
    for (let x = x0; x <= x1; x += 1) colActive[x] = 1;
    markRow(y, 2);
  }
  for (let i = 0; i < vias.length; i += 1) {
    const list = vias[i];
    if (!list) continue;
    for (let j = 0; j < list.length; j += 1) {
      markCol(gx(list[j]), 2);
      markRow(gy(list[j]), 2);
    }
  }

  const xs = new Int32Array(W);
  const ys = new Int32Array(H);
  const xToU = new Int32Array(W);
  const yToV = new Int32Array(H);
  const xGapR = new Int32Array(W);
  const xGapL = new Int32Array(W);
  const yGapD = new Int32Array(H);
  const yGapU = new Int32Array(H);
  const uTile = new Int32Array(W);
  const vTileRow = new Int32Array(H);
  const hx = new Int32Array(W);
  const hy = new Int32Array(H);
  let nx = 0, ny = 0, shift = 0, stride = 0, mask = 0;
  let cFlagsDirty = true;

  // Coarse tile grid for exact incremental cache invalidation.
  const tileW = ((W - 1) >> TILE_SHIFT) + 1;
  const tileH = ((H - 1) >> TILE_SHIFT) + 1;
  const tileWords = ((tileW * tileH) + 31) >> 5;

  const syncCompressed = () => {
    if (coordsDirty) {
      nx = 0;
      for (let i = 0; i < W; i += 1) if (colActive[i]) { xToU[i] = nx; uTile[nx] = i >> TILE_SHIFT; xs[nx++] = i; }
      ny = 0;
      for (let j = 0; j < H; j += 1) if (rowActive[j]) { yToV[j] = ny; vTileRow[ny] = (j >> TILE_SHIFT) * tileW; ys[ny++] = j; }
      for (let u = 0; u < nx - 1; u += 1) { const g = xs[u + 1] - xs[u]; xGapR[u] = g; xGapL[u + 1] = g; }
      for (let v = 0; v < ny - 1; v += 1) { const g = ys[v + 1] - ys[v]; yGapD[v] = g; yGapU[v + 1] = g; }
      shift = 1;
      while ((1 << shift) < nx) shift += 1;
      stride = 1 << shift;
      mask = stride - 1;
      coordsDirty = false;
      cFlagsDirty = true;
    }
    if (cFlagsDirty) {
      const cCells = ny * stride;
      if (pooledCFlags.length < cCells) pooledCFlags = new Uint8Array(cCells);
      for (let v = 0; v < ny; v += 1) {
        const srcRow = ys[v] * W;
        const dstRow = v << shift;
        for (let u = 0; u < nx; u += 1) pooledCFlags[dstRow + u] = flags[srcRow + xs[u]];
      }
      cFlagsDirty = false;
    }
  };

  const setUsed = (idx: number, bits: number) => {
    flags[idx] |= bits;
    flags[idx + 1] |= F_NEAR_USED;
    flags[idx - 1] |= F_NEAR_USED;
    flags[idx + W] |= F_NEAR_USED;
    flags[idx - W] |= F_NEAR_USED;
    cFlagsDirty = true;
  };

  const prevCache = lastRoute && lastRoute.wires.length === pairs.length ? lastRoute : null;
  const boundsChanged = prevCache !== null && (prevCache.i0 !== i0 || prevCache.j0 !== j0 || prevCache.W !== W || prevCache.H !== H);
  const dirtyPrevTiles = prevCache ? new Uint32Array(prevCache.tileWords) : null;
  const viasKeys = pairs.map((_, pair) => viasSignature(vias[pair]));

  if (prevCache && dirtyPrevTiles) {
    // Diff walls against previous call.
    for (const [key, box] of wallKeys) {
      if (!prevCache.wallKeys.has(key)) {
        markTileBox(dirtyPrevTiles, prevCache.i0, prevCache.j0, prevCache.tileW, prevCache.tileH, box[0] - 2, box[1] - 2, box[2] + 2, box[3] + 2);
      }
    }
    for (const [key, box] of prevCache.wallKeys) {
      if (!wallKeys.has(key)) {
        markTileBox(dirtyPrevTiles, prevCache.i0, prevCache.j0, prevCache.tileW, prevCache.tileH, box[0] - 2, box[1] - 2, box[2] + 2, box[3] + 2);
      }
    }
    // Diff owner spans and wires that lost vias (their Pass-1 paths are gone).
    for (let pair = 0; pair < pairs.length; pair += 1) {
      const cw = prevCache.wires[pair];
      const n = pair * 2;
      const ax = cell(ports[n].end.x), ay = cell(ports[n].end.y);
      const bx = cell(ports[n + 1].end.x), by = cell(ports[n + 1].end.y);
      const tax = cell(turns[n].x), tay = cell(turns[n].y);
      const tbx = cell(turns[n + 1].x), tby = cell(turns[n + 1].y);
      if (ax !== cw.ax || ay !== cw.ay || tax !== cw.tax || tay !== cw.tay) {
        markTileBox(dirtyPrevTiles, prevCache.i0, prevCache.j0, prevCache.tileW, prevCache.tileH, Math.min(cw.ax, cw.tax) - 2, cw.ay - 2, Math.max(cw.ax, cw.tax) + 2, cw.ay + 2);
        markTileBox(dirtyPrevTiles, prevCache.i0, prevCache.j0, prevCache.tileW, prevCache.tileH, Math.min(ax, tax) - 2, ay - 2, Math.max(ax, tax) + 2, ay + 2);
      }
      if (bx !== cw.bx || by !== cw.by || tbx !== cw.tbx || tby !== cw.tby) {
        markTileBox(dirtyPrevTiles, prevCache.i0, prevCache.j0, prevCache.tileW, prevCache.tileH, Math.min(cw.bx, cw.tbx) - 2, cw.by - 2, Math.max(cw.bx, cw.tbx) + 2, cw.by + 2);
        markTileBox(dirtyPrevTiles, prevCache.i0, prevCache.j0, prevCache.tileW, prevCache.tileH, Math.min(bx, tbx) - 2, by - 2, Math.max(bx, tbx) + 2, by + 2);
      }
      const hasVias = viasKeys[pair].length > 0;
      if (cw.held && (!hasVias || cw.viasKey !== viasKeys[pair])) {
        markPathTiles(dirtyPrevTiles, prevCache.i0, prevCache.j0, prevCache.tileW, prevCache.tileH, cw.pathCoords);
      }
    }
  }

  let curTiles = new Uint32Array(tileWords);
  let curTouchedEdge = false;
  const markCurTile = (x: number, y: number) => {
    const idx = (y >> TILE_SHIFT) * tileW + (x >> TILE_SHIFT);
    curTiles[idx >> 5] |= 1 << (idx & 31);
  };
  const markCurTileSpanX = (x0: number, x1: number, y: number) => {
    const tx0 = x0 >> TILE_SHIFT;
    const tx1 = x1 >> TILE_SHIFT;
    const row = (y >> TILE_SHIFT) * tileW;
    for (let tx = tx0; tx <= tx1; tx += 1) {
      const idx = row + tx;
      curTiles[idx >> 5] |= 1 << (idx & 31);
    }
  };
  const markCurTileSpanY = (x: number, y0: number, y1: number) => {
    const tx = x >> TILE_SHIFT;
    const ty0 = y0 >> TILE_SHIFT;
    const ty1 = y1 >> TILE_SHIFT;
    for (let ty = ty0; ty <= ty1; ty += 1) {
      const idx = ty * tileW + tx;
      curTiles[idx >> 5] |= 1 << (idx & 31);
    }
  };

  const step = [1, W, -1, -W];
  /** Whether `from` is shut in: its surroundings run out before they reach far. */
  const shutIn = (from: number, to: number) => {
    let head = 0, tail = 0;
    pooledShutVis[from] = 1;
    bfsQueue[tail++] = from;
    let res = true;
    while (head < tail) {
      const c = bfsQueue[head++];
      const cx = c % W;
      const cy = (c / W) | 0;
      markCurTile(cx, cy);
      if (c === to || tail > OPEN) { res = false; break; }
      for (let d = 0; d < 4; d += 1) {
        const nc = c + step[d];
        const nf = flags[nc];
        if ((nf & F_EDGE) !== 0) { curTouchedEdge = true; continue; }
        if (!pooledShutVis[nc] && (nf & F_WALL) === 0) {
          pooledShutVis[nc] = 1;
          bfsQueue[tail++] = nc;
          if (tail > OPEN) { res = false; break; }
        }
      }
      if (!res) break;
    }
    for (let i = 0; i < tail; i += 1) pooledShutVis[bfsQueue[i]] = 0;
    return res;
  };

  let reachedLen = 0;
  /** What arriving at the end of a pair costs in each direction. */
  const home = (n: number) => {
    const into = ports[n + 1].side === "right" ? 2 : 0;
    return (d: number) => ((d + 2) % 4 === into ? Infinity : d === into ? 0 : BEND);
  };

  /**
   * States (`uv * 4 + direction`) of pair `n` from one state to a cell, cheapest first by A*; null when there is
   * no way. `arrive` prices the direction it ends in.
   */
  const search = (n: number, fromFull: number, goalFull: number, arrive: (d: number) => number, through: boolean): { path: number[]; cost: number } | null => {
    syncCompressed();
    const states = (ny * stride) << 2;
    if (pooledCDist.length < states) {
      const alloc = Math.max(states, pooledCDist.length * 2);
      pooledCDist = new Int32Array(alloc).fill(FAR);
      pooledCPrev = new Int32Array(alloc);
    }
    const cDist = pooledCDist;
    const cPrev = pooledCPrev;
    const cFlags = pooledCFlags;
    for (let r = 0; r < reachedLen; r += 1) cDist[pooledReached[r]] = FAR;
    reachedLen = 0;

    const startCell = fromFull >> 2;
    const startDir = fromFull & 3;
    const su = xToU[startCell % W];
    const sv = yToV[(startCell / W) | 0];
    const gi = goalFull % W;
    const gj = (goalFull / W) | 0;
    const gu = xToU[gi];
    const gv = yToV[gj];
    const goalUV = (gv << shift) | gu;

    for (let u = 0; u < nx; u += 1) { const dx = xs[u] - gi; hx[u] = dx < 0 ? -dx : dx; }
    for (let v = 0; v < ny; v += 1) { const dy = ys[v] - gj; hy[v] = dy < 0 ? -dy : dy; }

    const mine = ownerOf[n];
    const theirs = ownerOf[n + 1];
    const own = (c: number) => owner[c] === mine || owner[c] === theirs;

    const fromK = (((sv << shift) | su) << 2) | startDir;
    const startF = hx[su] + hy[sv];
    cDist[fromK] = 0;
    cPrev[fromK] = -1;
    pooledReached[reachedLen++] = fromK;

    let bLen = 0;
    let maxIdx = 0;
    const minBuckets = (W + H) * 2 + 4096;
    if (pooledBHead.length < minBuckets) {
      pooledBHead = new Int32Array(minBuckets).fill(-1);
    }
    pooledBVal[bLen] = fromK;
    pooledBNext[bLen] = pooledBHead[0];
    pooledBHead[0] = bLen++;

    let best = Infinity;
    let found = -1;
    const maxU = nx - 1;
    const maxV = ny - 1;
    const wallMask = through ? 0 : (F_WALL | F_DEAD);

    outer: for (let fi = 0; fi <= maxIdx && fi + startF < best; fi += 1) {
      let head = pooledBHead[fi];
      if (head === -1) continue;
      const f = fi + startF;
      while (head !== -1) {
        const k = pooledBVal[head];
        head = pooledBNext[head];
        pooledBHead[fi] = head;
        const d = k & 3;
        const uv = k >> 2;
        const u = uv & mask;
        const v = uv >> shift;
        const dk = cDist[k];
        if (dk + hx[u] + hy[v] !== f) continue;

        const tidx = vTileRow[v] + uTile[u];
        curTiles[tidx >> 5] |= 1 << (tidx & 31);

        if (uv === goalUV) {
          const arr = arrive(d);
          if (arr < Infinity) {
            const total = dk + arr;
            if (total < best) {
              best = total;
              found = k;
              // No remaining state in this bucket can achieve total < f.
              if (total === f) break outer;
            }
            continue;
          }
        }

        const cf = cFlags[uv];
        const canBend = (cf & F_USED) === 0 || ((cf & F_OWNER) !== 0 && own(ys[v] * W + xs[u]));

        for (let nd = 0; nd < 4; nd += 1) {
          if (((nd + 2) & 3) === d || (nd !== d && !canBend)) continue;
          let nu: number, nv: number, gap: number, nuv: number;
          if (nd === 0) { if (u >= maxU) continue; nu = u + 1; nv = v; gap = xGapR[u]; nuv = uv + 1; }
          else if (nd === 1) { if (v >= maxV) continue; nu = u; nv = v + 1; gap = yGapD[v]; nuv = uv + stride; }
          else if (nd === 2) { if (u <= 0) continue; nu = u - 1; nv = v; gap = xGapL[u]; nuv = uv - 1; }
          else { if (v <= 0) continue; nu = u; nv = v - 1; gap = yGapU[v]; nuv = uv - stride; }

          const nf = cFlags[nuv];
          let cost: number;
          if (nf === 0) {
            cost = dk + (nd === d ? gap : BEND + gap);
          } else {
            if (gap > 1) {
              if (nd === 0) markCurTileSpanX(xs[u], xs[nu], ys[v]);
              else if (nd === 2) markCurTileSpanX(xs[nu], xs[u], ys[v]);
              else if (nd === 1) markCurTileSpanY(xs[u], ys[v], ys[nv]);
              else markCurTileSpanY(xs[u], ys[nv], ys[v]);
            }
            if ((nf & F_EDGE) !== 0) { curTouchedEdge = true; continue; }
            if ((nf & wallMask) !== 0 && nuv !== goalUV) continue;
            let shared = false;
            if ((nf & F_OWNER) !== 0) {
              const o = owner[ys[nv] * W + xs[nu]];
              if (o !== mine && o !== theirs) continue;
              shared = true;
            }
            const nUsed = nf & F_USED;
            if (!shared && (nUsed & (nd & 1 ? 2 : 1)) !== 0) continue;
            let isNear = false;
            if (!shared && (nf & F_NEAR_USED) !== 0) {
              if ((nf & F_NEAR_OWNER) === 0) {
                isNear = true;
              } else {
                const nfc = ys[nv] * W + xs[nu];
                isNear = ((flags[nfc + 1] & F_USED) !== 0 && !own(nfc + 1))
                  || ((flags[nfc + W] & F_USED) !== 0 && !own(nfc + W))
                  || ((flags[nfc - 1] & F_USED) !== 0 && !own(nfc - 1))
                  || ((flags[nfc - W] & F_USED) !== 0 && !own(nfc - W));
              }
            }
            cost = gap === 1
              ? dk + 1 + (nd === d ? 0 : BEND) + (nUsed !== 0 ? CROSS : 0) + (isNear ? NEAR : 0)
              : dk + (nd === d ? 0 : BEND) + gap * (1 + (isNear ? NEAR : 0));
          }

          const nk = (nuv << 2) | nd;
          if (cost < cDist[nk]) {
            if (cDist[nk] === FAR) {
              if (gap > 1 && nf === 0) {
                if (nd === 0) markCurTileSpanX(xs[u], xs[nu], ys[v]);
                else if (nd === 2) markCurTileSpanX(xs[nu], xs[u], ys[v]);
                else if (nd === 1) markCurTileSpanY(xs[u], ys[v], ys[nv]);
                else markCurTileSpanY(xs[u], ys[nv], ys[v]);
              }
              if (reachedLen === pooledReached.length) {
                const grown = new Int32Array(pooledReached.length * 2);
                grown.set(pooledReached);
                pooledReached = grown;
              }
              pooledReached[reachedLen++] = nk;
            }
            cDist[nk] = cost;
            cPrev[nk] = k;
            const nfVal = cost + hx[nu] + hy[nv];
            if (nfVal < best) {
              const idx = nfVal - startF;
              if (idx >= pooledBHead.length) {
                const oldLen = pooledBHead.length;
                const grown = new Int32Array(Math.max(idx + 256, oldLen * 2));
                grown.set(pooledBHead);
                grown.fill(-1, oldLen);
                pooledBHead = grown;
              }
              if (bLen === pooledBVal.length) {
                const grownV = new Int32Array(bLen * 2);
                const grownN = new Int32Array(bLen * 2);
                grownV.set(pooledBVal);
                grownN.set(pooledBNext);
                pooledBVal = grownV;
                pooledBNext = grownN;
              }
              pooledBVal[bLen] = nk;
              pooledBNext[bLen] = pooledBHead[idx];
              pooledBHead[idx] = bLen++;
              if (idx === fi) head = pooledBHead[fi];
              if (idx > maxIdx) maxIdx = idx;
            }
          }
        }
      }
    }

    pooledBHead.fill(-1, 0, maxIdx + 1);
    if (found < 0) return null;
    const cPath: number[] = [];
    for (let k = found; k >= 0; k = cPrev[k]) cPath.push(k);
    cPath.reverse();
    return {
      path: cPath.map((k) => {
        const uv = k >> 2;
        return ((ys[uv >> shift] * W + xs[uv & mask]) << 2) | (k & 3);
      }),
      cost: best,
    };
  };

  const leaving = (n: number) => at(turns[n]) * 4 + (ports[n].side === "right" ? 0 : 2);

  /** Expands compressed path steps to check for self-intersection across via legs. */
  const hasRepeatCell = (path: number[]): boolean => {
    const seen = new Set<number>();
    for (let m = 0; m < path.length; m += 1) {
      const c = path[m] >> 2;
      if (seen.has(c)) return true;
      seen.add(c);
      if (m + 1 < path.length) {
        const nc = path[m + 1] >> 2;
        const x1 = c % W, y1 = (c / W) | 0;
        const x2 = nc % W, y2 = (nc / W) | 0;
        if (x1 === x2) {
          const stepY = y2 > y1 ? 1 : -1;
          for (let y = y1 + stepY; y !== y2; y += stepY) {
            const mid = y * W + x1;
            if (seen.has(mid)) return true;
            seen.add(mid);
          }
        } else {
          const stepX = x2 > x1 ? 1 : -1;
          for (let x = x1 + stepX; x !== x2; x += stepX) {
            const mid = y1 * W + x;
            if (seen.has(mid)) return true;
            seen.add(mid);
          }
        }
      }
    }
    return false;
  };

  /** The cheapest way through every via in turn, along each; null when one is out of reach or the wire would meet itself. */
  const throughVias = (n: number, given: readonly Via[]): number[] | null => {
    const mine0 = ownerOf[n];
    const mine1 = ownerOf[n + 1];
    let ways = [{ path: [leaving(n)], cost: 0 }];
    const stops = [
      ...given.map((v) => ({ goal: at(v), arrivals: (v.along === "x" ? [0, 2] : [1, 3]).map((want) => (d: number) => (d === want ? 0 : Infinity)) })),
      { goal: at(turns[n + 1]), arrivals: [home(n)] },
    ];
    for (const { goal, arrivals } of stops) {
      markCurTile(goal % W, (goal / W) | 0);
      if ((flags[goal] & F_WALL) !== 0 || (owner[goal] !== 0 && owner[goal] !== mine0 && owner[goal] !== mine1)) return null;
      ways = arrivals.flatMap((arrive) => {
        const next = ways.flatMap((way) => {
          const leg = search(n, way.path[way.path.length - 1], goal, arrive, false);
          if (!leg) return [];
          const path = [...way.path, ...leg.path.slice(1)];
          return hasRepeatCell(path) ? [] : [{ path, cost: way.cost + leg.cost }];
        });
        return next.sort((p, q) => p.cost - q.cost).slice(0, 1);
      });
    }
    return ways.sort((p, q) => p.cost - q.cost)[0]?.path ?? null;
  };

  /** Keeps the way for this wire, records its world-coord vertices, and gives its corners. */
  const lay = (n: number, path: number[]): { points: Point[]; pathCoords: Int32Array } => {
    const [a, b] = [ports[n], ports[n + 1]];
    const points: Point[] = [a.end, turns[n]];
    const coords: number[] = [];
    for (let m = 0; m < path.length; m += 1) {
      const k = path[m];
      const c = k >> 2;
      const d = k & 3;
      const x = c % W;
      const y = (c / W) | 0;
      const turned = m + 1 < path.length && (path[m + 1] & 3) !== d;
      setUsed(c, turned ? F_USED : d & 1 ? F_USED_V : F_USED_H);
      if (turned) points.push({ x: (x + i0) * GRID, y: (y + j0) * GRID });
      if (m === 0 || m === path.length - 1 || turned) {
        markCol(x, 2);
        markRow(y, 2);
        coords.push(x + i0, y + j0, d);
      }
      if (m + 1 < path.length) {
        const nk = path[m + 1];
        const nc = nk >> 2;
        const nd = nk & 3;
        const x2 = nc % W;
        const y2 = (nc / W) | 0;
        const axis = nd & 1 ? F_USED_V : F_USED_H;
        if (x === x2) {
          const yLo = y < y2 ? y : y2;
          const yHi = y < y2 ? y2 : y;
          for (let yy = yLo + 1; yy < yHi; yy += 1) setUsed(yy * W + x, axis);
        } else {
          const xLo = x < x2 ? x : x2;
          const xHi = x < x2 ? x2 : x;
          for (let xx = xLo + 1; xx < xHi; xx += 1) setUsed(y * W + xx, axis);
        }
      }
    }
    points.push(turns[n + 1], b.end);
    return { points: orthogonal(points), pathCoords: Int32Array.from(coords) };
  };

  /** Re-stamps a cached wire's world-coord vertices onto the current grid. */
  const stampCached = (coords: Int32Array) => {
    const count = coords.length;
    for (let i = 0; i < count; i += 3) {
      const x = coords[i] - i0;
      const y = coords[i + 1] - j0;
      const d = coords[i + 2];
      const hasNext = i + 3 < count;
      const turned = hasNext && coords[i + 5] !== d;
      setUsed(y * W + x, turned ? F_USED : d & 1 ? F_USED_V : F_USED_H);
      markCol(x, 2);
      markRow(y, 2);
      if (hasNext) {
        const x2 = coords[i + 3] - i0;
        const y2 = coords[i + 4] - j0;
        const nd = coords[i + 5];
        const axis = nd & 1 ? F_USED_V : F_USED_H;
        if (x === x2) {
          const yLo = y < y2 ? y : y2;
          const yHi = y < y2 ? y2 : y;
          for (let yy = yLo + 1; yy < yHi; yy += 1) setUsed(yy * W + x, axis);
        } else {
          const xLo = x < x2 ? x : x2;
          const xHi = x < x2 ? x2 : x;
          for (let xx = xLo + 1; xx < xHi; xx += 1) setUsed(y * W + xx, axis);
        }
      }
    }
  };

  const canReuse = (pair: number): CachedWire | null => {
    if (!prevCache || !dirtyPrevTiles) return null;
    const cw = prevCache.wires[pair];
    if (boundsChanged && cw.touchedEdge) return null;
    const n = pair * 2;
    if (
      cw.aSide !== ports[n].side || cw.bSide !== ports[n + 1].side
      || cw.ax !== cell(ports[n].end.x) || cw.ay !== cell(ports[n].end.y)
      || cw.bx !== cell(ports[n + 1].end.x) || cw.by !== cell(ports[n + 1].end.y)
      || cw.tax !== cell(turns[n].x) || cw.tay !== cell(turns[n].y)
      || cw.tbx !== cell(turns[n + 1].x) || cw.tby !== cell(turns[n + 1].y)
      || cw.viasKey !== viasKeys[pair]
    ) return null;
    if (tilesOverlap(cw.tiles, dirtyPrevTiles)) return null;
    return cw;
  };

  const remapTiles = (cw: CachedWire): Uint32Array => {
    if (!prevCache || (!boundsChanged && cw.tiles.length === tileWords)) return cw.tiles;
    const mapped = new Uint32Array(tileWords);
    const pW = prevCache.tileW;
    const pH = prevCache.tileH;
    for (let ty = 0; ty < pH; ty += 1) {
      for (let tx = 0; tx < pW; tx += 1) {
        const idx = ty * pW + tx;
        if ((cw.tiles[idx >> 5] & (1 << (idx & 31))) === 0) continue;
        const wx0 = prevCache.i0 + (tx << TILE_SHIFT);
        const wy0 = prevCache.j0 + (ty << TILE_SHIFT);
        markTileBox(mapped, i0, j0, tileW, tileH, wx0, wy0, wx0 + (1 << TILE_SHIFT) - 1, wy0 + (1 << TILE_SHIFT) - 1);
      }
    }
    return mapped;
  };

  const recordCache = (pair: number, held: boolean, routed: Routed | null, pathCoords: Int32Array, tiles: Uint32Array, touchedEdge: boolean): CachedWire => {
    const n = pair * 2;
    return {
      ax: cell(ports[n].end.x), ay: cell(ports[n].end.y), aSide: ports[n].side,
      bx: cell(ports[n + 1].end.x), by: cell(ports[n + 1].end.y), bSide: ports[n + 1].side,
      tax: cell(turns[n].x), tay: cell(turns[n].y),
      tbx: cell(turns[n + 1].x), tby: cell(turns[n + 1].y),
      viasKey: viasKeys[pair],
      hadVias: viasKeys[pair].length > 0,
      held,
      routed,
      pathCoords,
      tiles,
      touchedEdge,
    };
  };

  const out: (Routed | null)[] = pairs.map(() => null);
  const nextWires: CachedWire[] = new Array(pairs.length);
  const failedViaTiles: (Uint32Array | null)[] = new Array(pairs.length).fill(null);
  const failedViaEdge: boolean[] = new Array(pairs.length).fill(false);

  try {
    // Pass 1: held wires with vias.
    for (let pair = 0; pair < pairs.length; pair += 1) {
      const given = vias[pair];
      if (!given?.length) continue;
      const reused = canReuse(pair);
      if (reused) {
        if (reused.held) {
          stampCached(reused.pathCoords);
          out[pair] = reused.routed;
          nextWires[pair] = { ...reused, tiles: remapTiles(reused) };
        }
        continue;
      }
      curTiles = new Uint32Array(tileWords);
      curTouchedEdge = false;
      const path = throughVias(pair * 2, given);
      if (path) {
        const laid = lay(pair * 2, path);
        const routed: Routed = { points: laid.points, held: true };
        out[pair] = routed;
        nextWires[pair] = recordCache(pair, true, routed, laid.pathCoords, curTiles, curTouchedEdge);
    if (prevCache && dirtyPrevTiles) {
      const prevW = prevCache.wires[pair];
      if (!prevW.held || !coordsEqual(prevW.pathCoords, laid.pathCoords)) {
        markDiffPathTiles(dirtyPrevTiles, prevCache.i0, prevCache.j0, prevCache.tileW, prevCache.tileH, prevW.pathCoords, laid.pathCoords);
      }
    }
      } else {
        failedViaTiles[pair] = curTiles;
        failedViaEdge[pair] = curTouchedEdge;
      }
    }

    // Pass 2: normal wires (and via wires that could not hold their vias).
    for (let pair = 0; pair < pairs.length; pair += 1) {
      if (out[pair]) continue;
      const reused = canReuse(pair);
      if (reused && !reused.held) {
        stampCached(reused.pathCoords);
        out[pair] = reused.routed;
        nextWires[pair] = { ...reused, tiles: remapTiles(reused) };
        continue;
      }
      const n = pair * 2;
      curTiles = failedViaTiles[pair] ?? new Uint32Array(tileWords);
      curTouchedEdge = failedViaEdge[pair];
      const start = at(turns[n]);
      const goal = at(turns[n + 1]);
      const open = !shutIn(start, goal) && !shutIn(goal, start);
      const round = open ? search(n, leaving(n), goal, home(n), false) : null;
      const found = round ?? search(n, leaving(n), goal, home(n), true);
      if (found) {
        const laid = lay(n, found.path);
        const routed: Routed = { points: laid.points, ...(round ? {} : { blocked: true }) };
        out[pair] = routed;
        nextWires[pair] = recordCache(pair, false, routed, laid.pathCoords, curTiles, curTouchedEdge);
        if (prevCache && dirtyPrevTiles) {
          const prevW = prevCache.wires[pair];
          if (prevW.held || !coordsEqual(prevW.pathCoords, laid.pathCoords)) {
            markDiffPathTiles(dirtyPrevTiles, prevCache.i0, prevCache.j0, prevCache.tileW, prevCache.tileH, prevW.pathCoords, laid.pathCoords);
          }
        }
      } else {
        const empty = new Int32Array(0);
        nextWires[pair] = recordCache(pair, false, null, empty, curTiles, curTouchedEdge);
        if (prevCache && dirtyPrevTiles && prevCache.wires[pair].pathCoords.length) {
          markPathTiles(dirtyPrevTiles, prevCache.i0, prevCache.j0, prevCache.tileW, prevCache.tileH, prevCache.wires[pair].pathCoords);
        }
      }
    }

    lastRoute = { i0, j0, W, H, tileW, tileH, tileWords, wallKeys, wires: nextWires };
  } finally {
    for (let r = 0; r < reachedLen; r += 1) pooledCDist[pooledReached[r]] = FAR;
    reachedLen = 0;
    for (let i = 0; i < ownerCells.length; i += 1) owner[ownerCells[i]] = 0;
  }
  return out;
}

/** Grid maths leaves float dust: make each turn share its neighbours' exact x or y, then drop repeats. */
function orthogonal(points: Point[]): Point[] {
  const out = points.map((p) => ({ ...p }));
  const near = (u: number, v: number) => Math.abs(u - v) < 1e-6;
  // The two ends are exact pin points: only the turns between them move.
  for (let i = 1; i < out.length - 1; i += 1) {
    if (near(out[i].x, out[i - 1].x)) out[i].x = out[i - 1].x;
    if (near(out[i].y, out[i - 1].y)) out[i].y = out[i - 1].y;
  }
  for (let i = out.length - 2; i >= 1; i -= 1) {
    if (near(out[i].x, out[i + 1].x)) out[i].x = out[i + 1].x;
    if (near(out[i].y, out[i + 1].y)) out[i].y = out[i + 1].y;
  }
  return out.filter((p, i) => i === 0 || p.x !== out[i - 1].x || p.y !== out[i - 1].y);
}
