// Component models into draws (SB2-86). Instancing pays only for models placed
// several times; a part placed once or twice is cheaper baked into the board
// frame and merged by material, as before. Instanced models that share every
// placement (the primitives of one part model, one per material) merge into one
// draw per material, so a board keeps to a few hundred draws.

import { materialMergeKey, mergePrimitivesByMaterial } from "./bundle-geometry.js";

export const MIN_INSTANCES = 4;

/**
 * Split `loadGltfModels` models into instanced draws `{primitive, placements}`
 * and baked primitives (board frame, merged by material).
 */
export function componentDraws(models, minInstances = MIN_INSTANCES) {
  const groups = new Map();
  const baked = [];
  for (const model of models) {
    if (model.placements.length < minInstances) {
      for (const placement of model.placements) baked.push(bake(model.primitive, placement));
      continue;
    }
    const key = `${model.placements.map((placement) => placement.node).join(",")}|${materialMergeKey(model.primitive.material)}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(model);
  }
  const instanced = [...groups.values()].map((group) => ({
    primitive: concatenate(group.map((model) => model.primitive)),
    placements: group[0].placements,
  }));
  return { instanced, baked: mergePrimitivesByMaterial(baked) };
}

/** Each part's box over its placed faces, for the board to frame it by. */
export function featureBounds(models) {
  const boxes = new Map();
  for (const { placements } of models) {
    for (const { designator, bounds } of placements) {
      if (!designator || !bounds) continue;
      const box = boxes.get(designator);
      if (!box) boxes.set(designator, [...bounds]);
      else for (let axis = 0; axis < 3; axis += 1) {
        box[axis] = Math.min(box[axis], bounds[axis]);
        box[axis + 3] = Math.max(box[axis + 3], bounds[axis + 3]);
      }
    }
  }
  return [...boxes];
}

/** A model at one placement, in the board frame, as the flattening loader produced it. */
export function bake(primitive, placement) {
  const { rows, featureId, bounds } = placement;
  const srcPos = primitive.position;
  const srcNorm = primitive.normal;
  const srcObj = primitive.objectFeatureId;
  const count = srcPos.length / 3;
  const position = new Float32Array(count * 3);
  const normal = new Float32Array(count * 3);
  const objectFeatureId = new Uint32Array(count);
  const r0 = rows[0], r1 = rows[1], r2 = rows[2], r3 = rows[3];
  const r4 = rows[4], r5 = rows[5], r6 = rows[6], r7 = rows[7];
  const r8 = rows[8], r9 = rows[9], r10 = rows[10], r11 = rows[11];
  const fallbackId = featureId || 0;
  for (let index = 0; index < count; index += 1) {
    const at = index * 3;
    const x = srcPos[at], y = srcPos[at + 1], z = srcPos[at + 2];
    const nx = srcNorm[at], ny = srcNorm[at + 1], nz = srcNorm[at + 2];
    position[at] = r0 * x + r1 * y + r2 * z + r3;
    position[at + 1] = r4 * x + r5 * y + r6 * z + r7;
    position[at + 2] = r8 * x + r9 * y + r10 * z + r11;
    const tnx = r0 * nx + r1 * ny + r2 * nz;
    const tny = r4 * nx + r5 * ny + r6 * nz;
    const tnz = r8 * nx + r9 * ny + r10 * nz;
    const inv = 1 / (Math.hypot(tnx, tny, tnz) || 1);
    normal[at] = tnx * inv;
    normal[at + 1] = tny * inv;
    normal[at + 2] = tnz * inv;
    objectFeatureId[index] = srcObj[index] || fallbackId;
  }
  return {
    position,
    normal,
    netId: primitive.netId,
    objectFeatureId,
    indices: primitive.indices,
    material: primitive.material,
    bounds: [...bounds],
  };
}

/** Primitives drawn at the same placements, as one. */
function concatenate(primitives) {
  if (primitives.length === 1) return primitives[0];
  const vertexCount = primitives.reduce((sum, item) => sum + item.position.length / 3, 0);
  const indexCount = primitives.reduce((sum, item) => sum + item.indices.length, 0);
  const position = new Float32Array(vertexCount * 3);
  const normal = new Float32Array(vertexCount * 3);
  const netId = new Uint32Array(vertexCount);
  const objectFeatureId = new Uint32Array(vertexCount);
  const indices = new Uint32Array(indexCount);
  const bounds = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  let vertexOffset = 0;
  let indexOffset = 0;
  for (const item of primitives) {
    position.set(item.position, vertexOffset * 3);
    normal.set(item.normal, vertexOffset * 3);
    netId.set(item.netId, vertexOffset);
    objectFeatureId.set(item.objectFeatureId, vertexOffset);
    for (let index = 0; index < item.indices.length; index += 1) indices[indexOffset + index] = item.indices[index] + vertexOffset;
    for (let axis = 0; axis < 3; axis += 1) {
      bounds[axis] = Math.min(bounds[axis], item.bounds[axis]);
      bounds[axis + 3] = Math.max(bounds[axis + 3], item.bounds[axis + 3]);
    }
    vertexOffset += item.position.length / 3;
    indexOffset += item.indices.length;
  }
  return { position, normal, netId, objectFeatureId, indices, material: primitives[0].material, bounds };
}
