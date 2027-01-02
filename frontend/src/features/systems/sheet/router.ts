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
export const CLEAR = 0.6;
const BEND = 6;
const CROSS = 3;
/** For each cell right beside another wire: wires keep a pin pitch apart where there is room. */
const NEAR = 4;
/** Cells an end's surroundings must reach before the end counts as open. */
const OPEN = 1500;
const FAR = 0x7fffffff;

// Per-cell flags packed into one byte so A* checks wall, used, owner, edge and near in one read.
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
  ax: number; ay: number; aSide: Side;
  bx: number; by: number; bSide: Side;
  tax: number; tay: number; tbx: number; tby: number;
  vias: readonly Via[] | undefined;
  held: boolean;
  routed: Routed | null;
  /** World-grid vertices `[x0, y0, d0, ...]` to re-stamp `used` when new wires are appended at the end. */
  pathCoords: Int32Array;
}

interface RouteCache {
  i0: number; j0: number; W: number; H: number;
  /** Flattened exact wall bounds `[x, y, w, h, ...]`. */
  walls: Float64Array;
  /** Initial active columns/rows before wire routing (so appended ports cannot alter compressed-grid tie order). */
  initCols: Uint8Array;
  initRows: Uint8Array;
  wires: CachedWire[];
  out: (Routed | null)[];
}

/**
 * Exact/append-only cache of the previous `routeAll` call:
 * - Unchanged call (same walls and exact wires in the same order): returns cloned results immediately.
 * - Append-only call (same walls, bounds, and exact previous wires first, plus new non-via wires at the end
 *   whose stubs do not lie on or beside any kept path): re-stamps the kept wires and routes only the new ones.
 * - Any removal, edit, reorder, wall/bound change, or stub conflict routes everything afresh.
 */
let lastRoute: RouteCache | null = null;

function cloneRouted(r: Routed | null): Routed | null {
  return r ? { ...r, points: r.points.map((p) => ({ x: p.x, y: p.y })) } : null;
}

/** Where a wire is free to turn: `reach` out of its end, on the grid. */
function outward({ end, side }: Port, reach: number): Point {
  const x = end.x + (side === "right" ? reach : -reach);
  return { x: (side === "right" ? Math.ceil(x / GRID - 1e-6) : Math.floor(x / GRID + 1e-6)) * GRID, y: end.y };
}

function sameVias(a: readonly Via[] | undefined, b: readonly Via[] | undefined): boolean {
  if (a === b) return true;
  if (!a || !b) return (a?.length ?? 0) === (b?.length ?? 0);
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i].x !== b[i].x || a[i].y !== b[i].y || a[i].along !== b[i].along) return false;
  }
  return true;
}

function sameWalls(cached: Float64Array, walls: Box[]): boolean {
  if (cached.length !== walls.length * 4) return false;
  for (let i = 0; i < walls.length; i += 1) {
    const b = walls[i];
    if (cached[i * 4] !== b.x || cached[i * 4 + 1] !== b.y || cached[i * 4 + 2] !== b.w || cached[i * 4 + 3] !== b.h) return false;
  }
  return true;
}

function sameEnds(cw: CachedWire, a: Port, b: Port, given: readonly Via[] | undefined): boolean {
  return cw.aSide === a.side && cw.bSide === b.side
    && cw.ax === a.end.x && cw.ay === a.end.y
    && cw.bx === b.end.x && cw.by === b.end.y
    && sameVias(cw.vias, given);
}

function sameWireWithTurns(cw: CachedWire, a: Port, b: Port, ta: Point, tb: Point, given: readonly Via[] | undefined): boolean {
  return sameEnds(cw, a, b, given)
    && cw.tax === ta.x && cw.tay === ta.y
    && cw.tbx === tb.x && cw.tby === tb.y;
}

/**
 * Routes `pairs` in order, each keeping to the rules against the ones before it. Null: no path at all.
 * Those with `vias` go first, so the rest keep clear of what was placed by hand; one that cannot run
 * through its vias takes its turn as if it had none. Those in `kept` are there already and stay as they
 * are; the rest keep clear of them too.
 */
export function routeAll(pairs: [Port, Port][], walls: Box[], vias: (readonly Via[] | undefined)[] = [], kept?: (Routed | undefined)[]): (Routed | null)[] {
  if (!pairs.length) {
    lastRoute = null;
    return [];
  }

  // Exact unchanged call: same walls and exact same wires in the same order -> return fresh copies immediately.
  if (!kept && lastRoute && pairs.length === lastRoute.wires.length && sameWalls(lastRoute.walls, walls)) {
    let allSame = true;
    for (let i = 0; i < pairs.length; i += 1) {
      if (!sameEnds(lastRoute.wires[i], pairs[i][0], pairs[i][1], vias[i])) { allSame = false; break; }
    }
    if (allSame) return lastRoute.out.map(cloneRouted);
  }

  const ports = pairs.flat();
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  const grow = (x: number, y: number) => {
    if (x < left) left = x;
    if (y < top) top = y;
    if (x > right) right = x;
    if (y > bottom) bottom = y;
  };
  for (const p of ports) grow(p.end.x, p.end.y);
  for (const list of vias) if (list) for (const p of list) grow(p.x, p.y);
  for (const r of kept ?? []) if (r) for (const p of r.points) grow(p.x, p.y);
  for (const b of walls) { grow(b.x, b.y); grow(b.x + b.w, b.y + b.h); }

  const i0 = cell(left) - ROOM;
  const j0 = cell(top) - ROOM;
  const W = cell(right) + ROOM - i0 + 1;
  const H = cell(bottom) + ROOM - j0 + 1;
  const gx = (p: Point) => cell(p.x) - i0;
  const gy = (p: Point) => cell(p.y) - j0;
  const at = (p: Point) => gy(p) * W + gx(p);

  // One pin pitch out, or half of one where that would meet the way out of a pin facing it.
  const claims = new Map<number, Set<number>>();
  for (const p of ports) {
    const a = at(p.end), t = at(outward(p, PITCH));
    for (let c = Math.min(a, t), hi = Math.max(a, t); c <= hi; c += 1) {
      let s = claims.get(c);
      if (!s) { s = new Set(); claims.set(c, s); }
      s.add(a);
    }
  }
  const turns = ports.map((p) => {
    const full = outward(p, PITCH);
    const a = at(p.end), t = at(full);
    for (let c = Math.min(a, t), hi = Math.max(a, t); c <= hi; c += 1) {
      const claimed = claims.get(c);
      if (claimed && claimed.size > 1) return outward(p, GRID);
    }
    return full;
  });

  const wallExact = new Float64Array(walls.length * 4);
  const wallBox = new Int32Array(walls.length * 4);
  for (let i = 0; i < walls.length; i += 1) {
    const b = walls[i];
    wallExact[i * 4] = b.x; wallExact[i * 4 + 1] = b.y;
    wallExact[i * 4 + 2] = b.w; wallExact[i * 4 + 3] = b.h;
    wallBox[i * 4] = Math.ceil((b.x - CLEAR) / GRID);
    wallBox[i * 4 + 1] = Math.ceil((b.y - CLEAR) / GRID);
    wallBox[i * 4 + 2] = Math.floor((b.x + b.w + CLEAR) / GRID);
    wallBox[i * 4 + 3] = Math.floor((b.y + b.h + CLEAR) / GRID);
  }

  // Append-only reuse: ALL wires of the last call must appear first, identically, with same walls & bounds,
  // and no added wire may carry vias (which run in Pass 1 ahead of Pass-2 wires).
  const prevCache = !kept && lastRoute && pairs.length > lastRoute.wires.length
    && lastRoute.i0 === i0 && lastRoute.j0 === j0 && lastRoute.W === W && lastRoute.H === H
    && sameWalls(lastRoute.walls, walls)
    ? lastRoute : null;
  let canAppend = false;
  if (prevCache) {
    canAppend = true;
    const prevLen = prevCache.wires.length;
    for (let i = 0; i < prevLen; i += 1) {
      if (!sameWireWithTurns(prevCache.wires[i], ports[i * 2], ports[i * 2 + 1], turns[i * 2], turns[i * 2 + 1], vias[i])) {
        canAppend = false; break;
      }
    }
    for (let i = prevLen; i < pairs.length && canAppend; i += 1) {
      if (vias[i]?.length) canAppend = false;
    }
  }

  const cells = W * H;
  if (pooledFlags.length < cells) pooledFlags = new Uint8Array(cells);
  if (pooledOwner.length < cells) pooledOwner = new Int32Array(cells);
  if (pooledShutVis.length < cells) pooledShutVis = new Uint8Array(cells);
  const flags = pooledFlags.subarray(0, cells);
  const owner = pooledOwner.subarray(0, cells);
  flags.fill(0);

  for (let x = 0; x < W; x += 1) { flags[x] = F_EDGE; flags[(H - 1) * W + x] = F_EDGE; }
  for (let y = 0; y < H; y += 1) { flags[y * W] |= F_EDGE; flags[y * W + W - 1] |= F_EDGE; }

  for (let i = 0; i < walls.length; i += 1) {
    const loX = wallBox[i * 4] - i0, loY = wallBox[i * 4 + 1] - j0;
    const hiX = wallBox[i * 4 + 2] - i0, hiY = wallBox[i * 4 + 3] - j0;
    for (let j = loY; j <= hiY; j += 1) {
      const base = j * W;
      for (let x = loX; x <= hiX; x += 1) flags[base + x] |= F_WALL;
    }
  }

  const ownerOf = ports.map((p) => at(p.end) + 1);
  const ownerCells: number[] = [];
  const prevPorts = canAppend && prevCache ? prevCache.wires.length * 2 : ports.length;
  const newStubZone = new Set<number>();
  for (let n = 0; n < ports.length; n += 1) {
    const p = ports[n], t = turns[n];
    const x0 = Math.min(gx(p.end), gx(t)), x1 = Math.max(gx(p.end), gx(t)), y = gy(p.end);
    for (let x = x0; x <= x1; x += 1) {
      const idx = y * W + x;
      if (n >= prevPorts && canAppend) {
        if (owner[idx] !== 0 && owner[idx] !== ownerOf[n]) {
          // New wire's stub overwrote a different existing port's owner cell.
          canAppend = false;
        } else if (owner[idx] === 0) {
          newStubZone.add(idx);
          newStubZone.add(idx + 1); newStubZone.add(idx - 1);
          newStubZone.add(idx + W); newStubZone.add(idx - W);
        }
      }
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
  for (const list of vias) if (list) for (const v of list) viaSet.add(at(v));

  // Seal 3-wall dead-end alcoves between unconnected pins before compressing coordinates.
  // Because reversing direction is forbidden, no non-blocked path can enter and exit a 3-wall cell.
  const deadQueue: number[] = [];
  const checkDead = (c: number) => {
    if ((flags[c] & (F_DEAD | F_EDGE | F_OWNER | F_WALL | F_NEAR_OWNER)) !== 0 || viaSet.has(c)) return;
    const blocked = ((flags[c + 1] & (F_WALL | F_DEAD | F_EDGE)) ? 1 : 0)
      + ((flags[c - 1] & (F_WALL | F_DEAD | F_EDGE)) ? 1 : 0)
      + ((flags[c + W] & (F_WALL | F_DEAD | F_EDGE)) ? 1 : 0)
      + ((flags[c - W] & (F_WALL | F_DEAD | F_EDGE)) ? 1 : 0);
    if (blocked >= 3) { flags[c] |= F_DEAD; deadQueue.push(c); }
  };
  for (let i = 0; i < walls.length; i += 1) {
    if (walls[i].h !== 0) continue;
    const loX = wallBox[i * 4] - i0, hiX = wallBox[i * 4 + 2] - i0, j = wallBox[i * 4 + 3] - j0 + 1;
    if (j <= 0 || j >= H - 1) continue;
    const base = j * W;
    for (let x = loX; x <= hiX; x += 1) checkDead(base + x);
  }
  for (let q = 0; q < deadQueue.length; q += 1) {
    const c = deadQueue[q];
    checkDead(c + 1); checkDead(c - 1); checkDead(c + W); checkDead(c - W);
  }

  // Sparse coordinate compression: only rows/columns near walls, owners, vias, or laid wire corners
  // are expanded; uniform empty corridors are crossed in one weighted step.
  const colActive = new Uint8Array(W);
  const rowActive = new Uint8Array(H);
  let coordsDirty = true;
  const markCol = (x: number, pad: number) => {
    for (let i = Math.max(0, x - pad), b = Math.min(W - 1, x + pad); i <= b; i += 1) {
      if (!colActive[i]) { colActive[i] = 1; coordsDirty = true; }
    }
  };
  const markRow = (y: number, pad: number) => {
    for (let j = Math.max(0, y - pad), b = Math.min(H - 1, y + pad); j <= b; j += 1) {
      if (!rowActive[j]) { rowActive[j] = 1; coordsDirty = true; }
    }
  };
  colActive[0] = colActive[1] = colActive[W - 2] = colActive[W - 1] = 1;
  rowActive[0] = rowActive[1] = rowActive[H - 2] = rowActive[H - 1] = 1;

  for (let i = 0; i < walls.length; i += 1) {
    const loX = wallBox[i * 4] - i0, loY = wallBox[i * 4 + 1] - j0;
    const hiX = wallBox[i * 4 + 2] - i0, hiY = wallBox[i * 4 + 3] - j0;
    markCol(loX, 1); markCol(hiX, 1);
    if (walls[i].h !== 0) {
      markRow(loY, 1); markRow(hiY, 1);
    } else {
      let topOpen = false, botOpen = false;
      const rTop = (loY - 1) * W, rBot = (hiY + 1) * W;
      for (let x = loX; x <= hiX; x += 1) {
        if ((flags[rTop + x] & (F_WALL | F_DEAD)) === 0) topOpen = true;
        if ((flags[rBot + x] & (F_WALL | F_DEAD)) === 0) botOpen = true;
      }
      if (topOpen) markRow(loY, 1);
      if (botOpen) markRow(hiY, 1);
    }
  }
  for (let n = 0; n < ports.length; n += 1) {
    const p = ports[n], t = turns[n];
    const x0 = Math.min(gx(p.end), gx(t)), x1 = Math.max(gx(p.end), gx(t));
    markCol(x0, 2); markCol(x1, 2);
    for (let x = x0; x <= x1; x += 1) colActive[x] = 1;
    markRow(gy(p.end), 2);
  }
  for (const list of vias) if (list) for (const v of list) { markCol(gx(v), 2); markRow(gy(v), 2); }

  const initCols = colActive.slice();
  const initRows = rowActive.slice();
  if (canAppend && prevCache) {
    for (let x = 0; x < W; x += 1) if (colActive[x] !== prevCache.initCols[x]) { canAppend = false; break; }
    for (let y = 0; y < H && canAppend; y += 1) if (rowActive[y] !== prevCache.initRows[y]) { canAppend = false; break; }
  }

  const xs = new Int32Array(W), ys = new Int32Array(H);
  const xToU = new Int32Array(W), yToV = new Int32Array(H);
  const xGapR = new Int32Array(W), xGapL = new Int32Array(W);
  const yGapD = new Int32Array(H), yGapU = new Int32Array(H);
  const hx = new Int32Array(W), hy = new Int32Array(H);
  let nx = 0, ny = 0, shift = 0, stride = 0, mask = 0;
  let cFlagsDirty = true;

  const syncCompressed = () => {
    if (coordsDirty) {
      nx = 0; for (let i = 0; i < W; i += 1) if (colActive[i]) { xToU[i] = nx; xs[nx++] = i; }
      ny = 0; for (let j = 0; j < H; j += 1) if (rowActive[j]) { yToV[j] = ny; ys[ny++] = j; }
      for (let u = 0; u < nx - 1; u += 1) { const g = xs[u + 1] - xs[u]; xGapR[u] = g; xGapL[u + 1] = g; }
      for (let v = 0; v < ny - 1; v += 1) { const g = ys[v + 1] - ys[v]; yGapD[v] = g; yGapU[v + 1] = g; }
      shift = 1; while ((1 << shift) < nx) shift += 1;
      stride = 1 << shift; mask = stride - 1;
      coordsDirty = false; cFlagsDirty = true;
    }
    if (cFlagsDirty) {
      const cCells = ny * stride;
      if (pooledCFlags.length < cCells) pooledCFlags = new Uint8Array(cCells);
      for (let v = 0; v < ny; v += 1) {
        const srcRow = ys[v] * W, dstRow = v << shift;
        for (let u = 0; u < nx; u += 1) pooledCFlags[dstRow + u] = flags[srcRow + xs[u]];
      }
      cFlagsDirty = false;
    }
  };

  const setUsed = (idx: number, bits: number) => {
    flags[idx] |= bits;
    flags[idx + 1] |= F_NEAR_USED; flags[idx - 1] |= F_NEAR_USED;
    flags[idx + W] |= F_NEAR_USED; flags[idx - W] |= F_NEAR_USED;
    cFlagsDirty = true;
  };

  const step = [1, W, -1, -W];
  /** Whether `from` is shut in: its surroundings run out before they reach far. */
  const shutIn = (from: number, to: number) => {
    let head = 0, tail = 0, res = true;
    pooledShutVis[from] = 1;
    bfsQueue[tail++] = from;
    while (head < tail && res) {
      const c = bfsQueue[head++];
      if (c === to || tail > OPEN) { res = false; break; }
      for (let d = 0; d < 4; d += 1) {
        const nc = c + step[d];
        if (!pooledShutVis[nc] && (flags[nc] & (F_WALL | F_EDGE)) === 0) {
          pooledShutVis[nc] = 1;
          bfsQueue[tail++] = nc;
          if (tail > OPEN) { res = false; break; }
        }
      }
    }
    for (let i = 0; i < tail; i += 1) pooledShutVis[bfsQueue[i]] = 0;
    return res;
  };

  let reachedLen = 0;
  const home = (n: number) => {
    const into = ports[n + 1].side === "right" ? 2 : 0;
    return (d: number) => ((d + 2) % 4 === into ? Infinity : d === into ? 0 : BEND);
  };

  const search = (n: number, fromFull: number, goalFull: number, arrive: (d: number) => number, through: boolean): { path: number[]; cost: number } | null => {
    syncCompressed();
    const states = (ny * stride) << 2;
    if (pooledCDist.length < states) {
      const alloc = Math.max(states, pooledCDist.length * 2);
      pooledCDist = new Int32Array(alloc).fill(FAR);
      pooledCPrev = new Int32Array(alloc);
    }
    const cDist = pooledCDist, cPrev = pooledCPrev, cFlags = pooledCFlags;
    for (let r = 0; r < reachedLen; r += 1) cDist[pooledReached[r]] = FAR;
    reachedLen = 0;

    const startCell = fromFull >> 2, su = xToU[startCell % W], sv = yToV[(startCell / W) | 0];
    const gi = goalFull % W, gj = (goalFull / W) | 0;
    const goalUV = (yToV[gj] << shift) | xToU[gi];
    for (let u = 0; u < nx; u += 1) { const dx = xs[u] - gi; hx[u] = dx < 0 ? -dx : dx; }
    for (let v = 0; v < ny; v += 1) { const dy = ys[v] - gj; hy[v] = dy < 0 ? -dy : dy; }

    const mine = ownerOf[n], theirs = ownerOf[n + 1];
    const own = (c: number) => owner[c] === mine || owner[c] === theirs;

    const fromK = (((sv << shift) | su) << 2) | (fromFull & 3);
    const startF = hx[su] + hy[sv];
    cDist[fromK] = 0; cPrev[fromK] = -1;
    pooledReached[reachedLen++] = fromK;

    let bLen = 0, maxIdx = 0;
    const minBuckets = (W + H) * 2 + 4096;
    if (pooledBHead.length < minBuckets) pooledBHead = new Int32Array(minBuckets).fill(-1);
    pooledBVal[bLen] = fromK;
    pooledBNext[bLen] = pooledBHead[0];
    pooledBHead[0] = bLen++;

    let best = Infinity, found = -1;
    const maxU = nx - 1, maxV = ny - 1;
    const wallMask = through ? 0 : (F_WALL | F_DEAD);

    outer: for (let fi = 0; fi <= maxIdx && fi + startF < best; fi += 1) {
      let head = pooledBHead[fi];
      if (head === -1) continue;
      const f = fi + startF;
      while (head !== -1) {
        const k = pooledBVal[head];
        head = pooledBNext[head];
        pooledBHead[fi] = head;
        const d = k & 3, uv = k >> 2, u = uv & mask, v = uv >> shift, dk = cDist[k];
        if (dk + hx[u] + hy[v] !== f) continue;

        if (uv === goalUV) {
          const arr = arrive(d);
          if (arr < Infinity) {
            const total = dk + arr;
            if (total < best) {
              best = total; found = k;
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
            if ((nf & F_EDGE) !== 0) continue;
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
              if ((nf & F_NEAR_OWNER) === 0) isNear = true;
              else {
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
              if (reachedLen === pooledReached.length) {
                const grown = new Int32Array(pooledReached.length * 2);
                grown.set(pooledReached);
                pooledReached = grown;
              }
              pooledReached[reachedLen++] = nk;
            }
            cDist[nk] = cost; cPrev[nk] = k;
            const nfVal = cost + hx[nu] + hy[nv];
            if (nfVal < best) {
              const idx = nfVal - startF;
              if (idx >= pooledBHead.length) {
                const oldLen = pooledBHead.length;
                const grown = new Int32Array(Math.max(idx + 256, oldLen * 2));
                grown.set(pooledBHead); grown.fill(-1, oldLen);
                pooledBHead = grown;
              }
              if (bLen === pooledBVal.length) {
                const gv = new Int32Array(bLen * 2), gn = new Int32Array(bLen * 2);
                gv.set(pooledBVal); gn.set(pooledBNext);
                pooledBVal = gv; pooledBNext = gn;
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
      path: cPath.map((k) => (((ys[(k >> 2) >> shift] * W + xs[(k >> 2) & mask]) << 2) | (k & 3))),
      cost: best,
    };
  };

  const leaving = (n: number) => at(turns[n]) * 4 + (ports[n].side === "right" ? 0 : 2);

  const hasRepeatCell = (path: number[]): boolean => {
    const seen = new Set<number>();
    for (let m = 0; m < path.length; m += 1) {
      const c = path[m] >> 2;
      if (seen.has(c)) return true;
      seen.add(c);
      if (m + 1 < path.length) {
        const nc = path[m + 1] >> 2;
        const x1 = c % W, y1 = (c / W) | 0, x2 = nc % W, y2 = (nc / W) | 0;
        if (x1 === x2) {
          for (let y = y1 + (y2 > y1 ? 1 : -1); y !== y2; y += y2 > y1 ? 1 : -1) {
            const mid = y * W + x1;
            if (seen.has(mid)) return true;
            seen.add(mid);
          }
        } else {
          for (let x = x1 + (x2 > x1 ? 1 : -1); x !== x2; x += x2 > x1 ? 1 : -1) {
            const mid = y1 * W + x;
            if (seen.has(mid)) return true;
            seen.add(mid);
          }
        }
      }
    }
    return false;
  };

  const throughVias = (n: number, given: readonly Via[]): number[] | null => {
    const mine0 = ownerOf[n], mine1 = ownerOf[n + 1];
    let ways = [{ path: [leaving(n)], cost: 0 }];
    const stops = [
      ...given.map((v) => ({ goal: at(v), arrivals: (v.along === "x" ? [0, 2] : [1, 3]).map((want) => (d: number) => (d === want ? 0 : Infinity)) })),
      { goal: at(turns[n + 1]), arrivals: [home(n)] },
    ];
    for (const { goal, arrivals } of stops) {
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

  const stampSegment = (x1: number, y1: number, x2: number, y2: number, axis: number) => {
    if (x1 === x2) {
      for (let yy = Math.min(y1, y2) + 1, hi = Math.max(y1, y2); yy < hi; yy += 1) setUsed(yy * W + x1, axis);
    } else {
      for (let xx = Math.min(x1, x2) + 1, hi = Math.max(x1, x2); xx < hi; xx += 1) setUsed(y1 * W + xx, axis);
    }
  };

  const lay = (n: number, path: number[]): { points: Point[]; pathCoords: Int32Array } => {
    const [a, b] = [ports[n], ports[n + 1]];
    const points: Point[] = [a.end, turns[n]];
    const coords: number[] = [];
    for (let m = 0; m < path.length; m += 1) {
      const k = path[m], c = k >> 2, d = k & 3, x = c % W, y = (c / W) | 0;
      const turned = m + 1 < path.length && (path[m + 1] & 3) !== d;
      setUsed(c, turned ? F_USED : d & 1 ? F_USED_V : F_USED_H);
      if (turned) points.push({ x: (x + i0) * GRID, y: (y + j0) * GRID });
      if (m === 0 || m === path.length - 1 || turned) {
        markCol(x, 2); markRow(y, 2);
        coords.push(x + i0, y + j0, d);
      }
      if (m + 1 < path.length) {
        const nk = path[m + 1], nc = nk >> 2;
        stampSegment(x, y, nc % W, (nc / W) | 0, (nk & 3) & 1 ? F_USED_V : F_USED_H);
      }
    }
    points.push(turns[n + 1], b.end);
    return { points: orthogonal(points), pathCoords: Int32Array.from(coords) };
  };

  const stampCached = (coords: Int32Array) => {
    for (let i = 0; i < coords.length; i += 3) {
      const x = coords[i] - i0, y = coords[i + 1] - j0, d = coords[i + 2];
      const hasNext = i + 3 < coords.length;
      const turned = hasNext && coords[i + 5] !== d;
      setUsed(y * W + x, turned ? F_USED : d & 1 ? F_USED_V : F_USED_H);
      markCol(x, 2); markRow(y, 2);
      if (hasNext) stampSegment(x, y, coords[i + 3] - i0, coords[i + 4] - j0, coords[i + 5] & 1 ? F_USED_V : F_USED_H);
    }
  };

  const record = (pair: number, held: boolean, routed: Routed | null, pathCoords: Int32Array): CachedWire => {
    const n = pair * 2;
    return {
      ax: ports[n].end.x, ay: ports[n].end.y, aSide: ports[n].side,
      bx: ports[n + 1].end.x, by: ports[n + 1].end.y, bSide: ports[n + 1].side,
      tax: turns[n].x, tay: turns[n].y,
      tbx: turns[n + 1].x, tby: turns[n + 1].y,
      vias: vias[pair]?.map((v) => ({ ...v })), held, routed, pathCoords,
    };
  };

  /** True if a kept path does not touch any newly added pin's stub or its immediate orthogonal neighbours. */
  const pathClearOfNewStubs = (coords: Int32Array): boolean => {
    for (let i = 0; i < coords.length; i += 3) {
      const x = coords[i] - i0, y = coords[i + 1] - j0;
      if (newStubZone.has(y * W + x)) return false;
      if (i + 3 < coords.length) {
        const x2 = coords[i + 3] - i0, y2 = coords[i + 4] - j0;
        if (x === x2) {
          for (let yy = Math.min(y, y2) + 1, hi = Math.max(y, y2); yy < hi; yy += 1) if (newStubZone.has(yy * W + x)) return false;
        } else {
          for (let xx = Math.min(x, x2) + 1, hi = Math.max(x, x2); xx < hi; xx += 1) if (newStubZone.has(y * W + xx)) return false;
        }
      }
    }
    return true;
  };

  if (canAppend && prevCache && newStubZone.size > 0) {
    for (let pair = 0; pair < prevCache.wires.length; pair += 1) {
      if (!pathClearOfNewStubs(prevCache.wires[pair].pathCoords)) { canAppend = false; break; }
    }
  }

  const out: (Routed | null)[] = pairs.map(() => null);
  const nextWires: CachedWire[] = new Array(pairs.length);

  try {
    kept?.forEach((r, pair) => {
      if (!r) return;
      const coords: number[] = [];
      for (let m = 0; m < r.points.length; m += 1) {
        const [p, q] = m ? [r.points[m - 1], r.points[m]] : [r.points[0], r.points[1]];
        const d = Math.abs(q.x - p.x) >= Math.abs(q.y - p.y) ? (q.x >= p.x ? 0 : 2) : q.y > p.y ? 1 : 3;
        coords.push(cell(r.points[m].x), cell(r.points[m].y), d);
      }
      stampCached(Int32Array.from(coords));
      out[pair] = r;
    });
    const startPair = canAppend && prevCache ? prevCache.wires.length : 0;
    if (canAppend && prevCache) {
      for (let pair = 0; pair < startPair; pair += 1) {
        const cw = prevCache.wires[pair];
        stampCached(cw.pathCoords);
        out[pair] = cw.routed;
        nextWires[pair] = cw;
      }
    } else {
      for (let pair = 0; pair < pairs.length; pair += 1) {
        const given = vias[pair];
        if (!given?.length || out[pair]) continue;
        const path = throughVias(pair * 2, given);
        if (path) {
          const laid = lay(pair * 2, path);
          const routed: Routed = { points: laid.points, held: true };
          out[pair] = routed;
          nextWires[pair] = record(pair, true, routed, laid.pathCoords);
        }
      }
    }

    for (let pair = startPair; pair < pairs.length; pair += 1) {
      if (out[pair]) continue;
      const n = pair * 2;
      const start = at(turns[n]), goal = at(turns[n + 1]);
      const open = !shutIn(start, goal) && !shutIn(goal, start);
      const round = open ? search(n, leaving(n), goal, home(n), false) : null;
      const found = round ?? search(n, leaving(n), goal, home(n), true);
      if (found) {
        const laid = lay(n, found.path);
        const routed: Routed = { points: laid.points, ...(round ? {} : { blocked: true }) };
        out[pair] = routed;
        nextWires[pair] = record(pair, false, routed, laid.pathCoords);
      } else {
        nextWires[pair] = record(pair, false, null, new Int32Array(0));
      }
    }

    if (!kept) lastRoute = { i0, j0, W, H, walls: wallExact, initCols, initRows, wires: nextWires, out: out.slice() };
  } finally {
    for (let r = 0; r < reachedLen; r += 1) pooledCDist[pooledReached[r]] = FAR;
    reachedLen = 0;
    for (let i = 0; i < ownerCells.length; i += 1) owner[ownerCells[i]] = 0;
  }
  return out.map(cloneRouted);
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
