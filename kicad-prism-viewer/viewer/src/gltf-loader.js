import { WebIO } from "@gltf-transform/core";
import {
  EXTMeshFeatures,
  EXTMeshoptCompression,
  KHRMeshQuantization,
} from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import { materialMergeKey, mergePrimitivesByMaterial } from "./bundle-geometry.js";
import { plainGlb } from "./plain-glb.js";

const io = new WebIO()
  .registerExtensions([EXTMeshFeatures, EXTMeshoptCompression, KHRMeshQuantization])
  .registerDependencies({ "meshopt.decoder": MeshoptDecoder });

export async function loadGltf(url, options = {}) {
  await MeshoptDecoder.ready;
  // `fetchBytes` (SB2-26) serves bundle assets from the browser cache when it holds them.
  let bytes;
  if (options.fetchBytes) {
    bytes = new Uint8Array(await options.fetchBytes(url));
  } else {
    const response = await fetch(url, { cache: options.fetchCache || "no-store" });
    if (!response.ok) throw new Error(`Failed to load ${url}: ${response.status}`);
    bytes = new Uint8Array(await response.arrayBuffer());
  }
  const document = await io.readBinary(bytes);
  const primitives = [];
  const componentFeatures = options.componentFeatures || new Map();
  const componentNodeCounts = new Map();

  function visit(node, inheritedDesignator = "") {
    const isComponentRoot = componentFeatures.has(node.getName());
    if (isComponentRoot) {
      componentNodeCounts.set(
        node.getName(),
        (componentNodeCounts.get(node.getName()) || 0) + 1,
      );
    }
    const designator = isComponentRoot ? node.getName() : inheritedDesignator;
    const mesh = node.getMesh();
    if (mesh) {
      const matrix = node.getWorldMatrix();
      for (const primitive of mesh.listPrimitives()) {
        const positionAccessor = primitive.getAttribute("POSITION");
        const normalAccessor = primitive.getAttribute("NORMAL");
        const netAccessor = primitive.getAttribute("_FEATURE_ID_0");
        const objectAccessor = primitive.getAttribute("_FEATURE_ID_1");
        const indices = primitive.getIndices()?.getArray();
        if (!positionAccessor || !indices) continue;
        const count = positionAccessor.getCount();
        const position = new Float32Array(count * 3);
        const normal = new Float32Array(count * 3);
        const netId = new Uint32Array(count);
        const objectFeatureId = new Uint32Array(count);
        const bounds = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
        const value = [];
        const featureId = componentFeatures.get(designator)?.featureId || options.defaultFeatureId || 0;
        for (let index = 0; index < count; index += 1) {
          positionAccessor.getElement(index, value);
          transformPoint(position, index * 3, value, matrix);
          bounds[0] = Math.min(bounds[0], position[index * 3]);
          bounds[1] = Math.min(bounds[1], position[index * 3 + 1]);
          bounds[2] = Math.min(bounds[2], position[index * 3 + 2]);
          bounds[3] = Math.max(bounds[3], position[index * 3]);
          bounds[4] = Math.max(bounds[4], position[index * 3 + 1]);
          bounds[5] = Math.max(bounds[5], position[index * 3 + 2]);
          if (normalAccessor) {
            normalAccessor.getElement(index, value);
            transformNormal(normal, index * 3, value, matrix);
          } else {
            normal.set([0, 0, 1], index * 3);
          }
          netId[index] = Number(netAccessor?.getScalar(index) || 0);
          objectFeatureId[index] = objectAccessor
            ? Number(objectAccessor.getScalar(index) || 0)
            : Number(featureId);
        }
        const material = primitive.getMaterial();
        primitives.push({
          position,
          normal,
          netId,
          objectFeatureId,
          indices,
          designator,
          nodeName: node.getName(),
          meshName: mesh.getName(),
          bounds,
          material: material
            ? {
                name: material.getName(),
                baseColor: material.getBaseColorFactor(),
                metallic: material.getMetallicFactor(),
                roughness: material.getRoughnessFactor(),
                emissive: material.getEmissiveFactor(),
              }
            : { baseColor: options.baseColor || [0.55, 0.58, 0.64, 1], metallic: 0.05, roughness: 0.72, emissive: [0, 0, 0] },
        });
      }
    }
    for (const child of node.listChildren()) visit(child, designator);
  }

  for (const scene of document.getRoot().listScenes()) {
    for (const child of scene.listChildren()) visit(child);
  }
  return { byteLength: bytes.byteLength, primitives, componentNodeCounts };
}

function transformPoint(output, offset, point, matrix) {
  const x = matrix[0] * point[0] + matrix[4] * point[1] + matrix[8] * point[2] + matrix[12];
  const y = matrix[1] * point[0] + matrix[5] * point[1] + matrix[9] * point[2] + matrix[13];
  const z = matrix[2] * point[0] + matrix[6] * point[1] + matrix[10] * point[2] + matrix[14];
  output[offset] = x;
  output[offset + 1] = -z;
  output[offset + 2] = y;
}

function transformNormal(output, offset, normal, matrix) {
  const x = matrix[0] * normal[0] + matrix[4] * normal[1] + matrix[8] * normal[2];
  const y = matrix[1] * normal[0] + matrix[5] * normal[1] + matrix[9] * normal[2];
  const z = matrix[2] * normal[0] + matrix[6] * normal[1] + matrix[10] * normal[2];
  const size = Math.hypot(x, y, z) || 1;
  output[offset] = x / size;
  output[offset + 1] = -z / size;
  output[offset + 2] = y / size;
}

/** Local axis-aligned bounding box of interleaved xyz positions. */
function localBoundsOf(position) {
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i];
    const y = position[i + 1];
    const z = position[i + 2];
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (z < minZ) minZ = z;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
    if (z > maxZ) maxZ = z;
  }
  return [minX, minY, minZ, maxX, maxY, maxZ];
}

/**
 * Fast O(1) placed bounds by transforming the 8 local AABB corners instead of
 * every vertex of the mesh (identical to exact vertex bounds for axis-aligned
 * 0°/90°/180°/270° PCB component rotations, conservative bound otherwise).
 */
export function placedBoundsFromBox(box, rows) {
  const [x0, y0, z0, x1, y1, z1] = box;
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  const r0 = rows[0], r1 = rows[1], r2 = rows[2], r3 = rows[3];
  const r4 = rows[4], r5 = rows[5], r6 = rows[6], r7 = rows[7];
  const r8 = rows[8], r9 = rows[9], r10 = rows[10], r11 = rows[11];
  for (let corner = 0; corner < 8; corner += 1) {
    const x = (corner & 1) ? x1 : x0;
    const y = (corner & 2) ? y1 : y0;
    const z = (corner & 4) ? z1 : z0;
    const px = r0 * x + r1 * y + r2 * z + r3;
    const py = r4 * x + r5 * y + r6 * z + r7;
    const pz = r8 * x + r9 * y + r10 * z + r11;
    if (px < minX) minX = px;
    if (px > maxX) maxX = px;
    if (py < minY) minY = py;
    if (py > maxY) maxY = py;
    if (pz < minZ) minZ = pz;
    if (pz > maxZ) maxZ = pz;
  }
  return [minX, minY, minZ, maxX, maxY, maxZ];
}

function readVec3Accessor(accessor, count, out, defaultY) {
  if (!accessor) {
    for (let i = 0; i < count; i += 1) {
      const at = i * 3;
      out[at] = 0;
      out[at + 1] = defaultY;
      out[at + 2] = 0;
    }
    return;
  }
  const raw = accessor.getArray();
  if (raw instanceof Float32Array && raw.length === count * 3 && !accessor.getNormalized()) {
    out.set(raw);
    return;
  }
  const scratch = [0, 0, 0, 0];
  for (let i = 0; i < count; i += 1) {
    accessor.getElement(i, scratch);
    const at = i * 3;
    out[at] = scratch[0];
    out[at + 1] = scratch[1];
    out[at + 2] = scratch[2];
  }
}

function readScalarUint32(accessor, count, out) {
  if (!accessor) return;
  const raw = accessor.getArray();
  if (raw && raw.length === count && !accessor.getNormalized()) {
    for (let i = 0; i < count; i += 1) out[i] = raw[i] || 0;
    return;
  }
  for (let i = 0; i < count; i += 1) out[i] = Number(accessor.getScalar(i) || 0);
}

async function readAnyGlb(bytes) {
  await MeshoptDecoder.ready;
  return io.readBinary(bytes);
}

/**
 * Parse component GLB bytes into deduplicated models + placements.
 * Separated from fetching so it can run inside a Web Worker off the main thread.
 */
export async function parseGltfModelsBytes(bytesInput, options = {}) {
  const bytes = bytesInput instanceof Uint8Array ? bytesInput : new Uint8Array(bytesInput);
  const document = plainGlb(bytes) || await readAnyGlb(bytes);
  const componentFeatures = options.componentFeatures || new Map();
  const componentNodeCounts = new Map();
  const models = new Map();
  const local = new Map(); // a glTF primitive's model, read once even when nodes share it
  const localBoxes = new WeakMap();
  let nextNode = 0;

  function modelOf(primitive) {
    if (local.has(primitive)) return local.get(primitive);
    const positionAccessor = primitive.getAttribute("POSITION");
    const indices = primitive.getIndices()?.getArray();
    if (!positionAccessor || !indices) {
      local.set(primitive, null);
      return null;
    }
    const normalAccessor = primitive.getAttribute("NORMAL");
    const netAccessor = primitive.getAttribute("_FEATURE_ID_0");
    const objectAccessor = primitive.getAttribute("_FEATURE_ID_1");
    const count = positionAccessor.getCount();
    const position = new Float32Array(count * 3);
    const normal = new Float32Array(count * 3);
    const netId = new Uint32Array(count);
    const objectFeatureId = new Uint32Array(count);
    readVec3Accessor(positionAccessor, count, position, 0);
    readVec3Accessor(normalAccessor, count, normal, 1); // +Y in GLB frame is board +Z
    readScalarUint32(netAccessor, count, netId);
    readScalarUint32(objectAccessor, count, objectFeatureId);
    const material = materialOf(primitive.getMaterial(), options);
  const key = [
      hashWords(position), hashWords(normal), hashWords(netId), hashWords(objectFeatureId), hashWords(indices),
      count, indices.length, materialMergeKey(material),
    ].join(":");
    const existing = models.get(key);
    let model = existing;
    if (!existing || !sameModel(existing.primitive, position, normal, netId, objectFeatureId, indices)) {
      const typedIndices = indices instanceof Uint32Array ? new Uint32Array(indices) : Uint32Array.from(indices);
      model = {
        primitive: { position, normal, netId, objectFeatureId, indices: typedIndices, material, bounds: null },
        placements: [],
      };
      localBoxes.set(model, localBoundsOf(position));
      models.set(existing ? `${key}:${models.size}` : key, model);
    }
    local.set(primitive, model);
    return model;
  }

  function visit(node, inheritedDesignator = "") {
    const isComponentRoot = componentFeatures.has(node.getName());
    if (isComponentRoot) componentNodeCounts.set(node.getName(), (componentNodeCounts.get(node.getName()) || 0) + 1);
    const designator = isComponentRoot ? node.getName() : inheritedDesignator;
    const mesh = node.getMesh();
    if (mesh) {
      const rows = placementRows(node.getWorldMatrix());
      rows[11] += Number(options.zOffset || 0);
      const featureId = Number(componentFeatures.get(designator)?.featureId || options.defaultFeatureId || 0);
      const nodeIndex = nextNode++;
      for (const primitive of mesh.listPrimitives()) {
        const model = modelOf(primitive);
        if (!model) continue;
        const localBox = localBoxes.get(model);
        const bounds = localBox ? placedBoundsFromBox(localBox, rows) : placedBounds(model.primitive.position, rows);
        model.placements.push({ rows, featureId, designator, bounds, node: nodeIndex });
        const union = model.primitive.bounds;
        model.primitive.bounds = union
          ? [Math.min(union[0], bounds[0]), Math.min(union[1], bounds[1]), Math.min(union[2], bounds[2]),
            Math.max(union[3], bounds[3]), Math.max(union[4], bounds[4]), Math.max(union[5], bounds[5])]
          : [...bounds];
      }
    }
    for (const child of node.listChildren()) visit(child, designator);
  }

  for (const scene of document.getRoot().listScenes()) {
    for (const child of scene.listChildren()) visit(child);
  }
  return { byteLength: bytes.byteLength, models: [...models.values()], componentNodeCounts };
}

/**
 * Parse a bought-out device or body GLB off the main thread using `plainGlb`
 * when possible, flattening node transforms and merging primitives by optical
 * PBR properties so CAD assemblies collapse from thousands of draws to a handful.
 */
export async function parseModelGlbBytes(bytesInput, options = {}) {
  const bytes = bytesInput instanceof Uint8Array ? bytesInput : new Uint8Array(bytesInput);
  const document = plainGlb(bytes) || await readAnyGlb(bytes);
  const raw = [];
  function visit(node) {
    const mesh = node.getMesh();
    if (mesh) {
      const matrix = node.getWorldMatrix();
      for (const primitive of mesh.listPrimitives()) {
        const positionAccessor = primitive.getAttribute("POSITION");
        const normalAccessor = primitive.getAttribute("NORMAL");
        const netAccessor = primitive.getAttribute("_FEATURE_ID_0");
        const objectAccessor = primitive.getAttribute("_FEATURE_ID_1");
        const indices = primitive.getIndices()?.getArray();
        if (!positionAccessor || !indices) continue;
        const count = positionAccessor.getCount();
        const rawPosition = new Float32Array(count * 3);
        const rawNormal = new Float32Array(count * 3);
        const position = new Float32Array(count * 3);
        const normal = new Float32Array(count * 3);
        const netId = new Uint32Array(count);
        const objectFeatureId = new Uint32Array(count);
        readVec3Accessor(positionAccessor, count, rawPosition, 0);
        readVec3Accessor(normalAccessor, count, rawNormal, 1);
        readScalarUint32(netAccessor, count, netId);
        readScalarUint32(objectAccessor, count, objectFeatureId);
        if (!objectAccessor && options.defaultFeatureId) {
          objectFeatureId.fill(Number(options.defaultFeatureId));
        }
        const bounds = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
        const point = [0, 0, 0];
        for (let index = 0; index < count; index += 1) {
          const at = index * 3;
          point[0] = rawPosition[at];
          point[1] = rawPosition[at + 1];
          point[2] = rawPosition[at + 2];
          transformPoint(position, at, point, matrix);
          const x = position[at], y = position[at + 1], z = position[at + 2];
          if (x < bounds[0]) bounds[0] = x;
          if (y < bounds[1]) bounds[1] = y;
          if (z < bounds[2]) bounds[2] = z;
          if (x > bounds[3]) bounds[3] = x;
          if (y > bounds[4]) bounds[4] = y;
          if (z > bounds[5]) bounds[5] = z;
          if (normalAccessor) {
            point[0] = rawNormal[at];
            point[1] = rawNormal[at + 1];
            point[2] = rawNormal[at + 2];
            transformNormal(normal, at, point, matrix);
          } else {
            normal[at] = 0;
            normal[at + 1] = 0;
            normal[at + 2] = 1;
          }
        }
        raw.push({
          position,
          normal,
          netId,
          objectFeatureId,
          indices,
          bounds,
          material: materialOf(primitive.getMaterial(), options),
        });
      }
    }
    for (const child of node.listChildren()) visit(child);
  }
  for (const scene of document.getRoot().listScenes()) {
    for (const child of scene.listChildren()) visit(child);
  }
  const primitives = mergePrimitivesByMaterial(raw);
  const bounds = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (const p of primitives) {
    if (!p.bounds) continue;
    for (let axis = 0; axis < 3; axis += 1) {
      bounds[axis] = Math.min(bounds[axis], p.bounds[axis]);
      bounds[axis + 3] = Math.max(bounds[axis + 3], p.bounds[axis + 3]);
    }
  }
  return { byteLength: bytes.byteLength, primitives, bounds };
}

/**
 * Component models for instancing (SB2-86): every distinct model once, in its
 * own frame, with the placements that draw it. Models are identical when their
 * vertices, feature ids, indices and material are; a placement is the node's
 * world transform (with the axis turn `transformPoint` applies) as three rows,
 * its component feature id, and its board-frame bounds (exact for 0/90/180/270°
 * rotations, conservative AABB otherwise).
 */
export async function loadGltfModels(url, options = {}) {
  let bytes;
  if (options.fetchBytes) {
    bytes = new Uint8Array(await options.fetchBytes(url));
  } else {
    const response = await fetch(url, { cache: options.fetchCache || "no-store" });
    if (!response.ok) throw new Error(`Failed to load ${url}: ${response.status}`);
    bytes = new Uint8Array(await response.arrayBuffer());
  }
  return parseGltfModelsBytes(bytes, options);
}

/** A node's world matrix (column-major) as three rows in the board frame: x, −z, y, as `transformPoint` turns them. */
export function placementRows(m) {
  return [
    m[0], m[4], m[8], m[12],
    -m[2], -m[6], -m[10], -m[14],
    m[1], m[5], m[9], m[13],
  ];
}

/** Exact bounds of a model's vertices at a placement. */
export function placedBounds(position, rows) {
  const bounds = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (let index = 0; index < position.length; index += 3) {
    const x = position[index];
    const y = position[index + 1];
    const z = position[index + 2];
    for (let axis = 0; axis < 3; axis += 1) {
      const r = axis * 4;
      const value = rows[r] * x + rows[r + 1] * y + rows[r + 2] * z + rows[r + 3];
      if (value < bounds[axis]) bounds[axis] = value;
      if (value > bounds[axis + 3]) bounds[axis + 3] = value;
    }
  }
  return bounds;
}

function materialOf(material, options) {
  return material
    ? {
        name: material.getName(),
        baseColor: material.getBaseColorFactor(),
        metallic: material.getMetallicFactor(),
        roughness: material.getRoughnessFactor(),
        emissive: material.getEmissiveFactor(),
      }
    : { baseColor: options.baseColor || [0.55, 0.58, 0.64, 1], metallic: 0.05, roughness: 0.72, emissive: [0, 0, 0] };
}

// FNV-1a over the 32-bit words of a typed array (16-bit index arrays hash per element).
function hashWords(array) {
  const words = array.BYTES_PER_ELEMENT === 4 ? new Uint32Array(array.buffer, array.byteOffset, array.length) : array;
  let hash = 0x811c9dc5;
  for (let index = 0; index < words.length; index += 1) {
    hash ^= words[index];
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(36);
}

function sameModel(primitive, position, normal, netId, objectFeatureId, indices) {
  const same = (a, b) => a.length === b.length && a.every((value, index) => value === b[index]);
  return same(primitive.position, position) && same(primitive.normal, normal) && same(primitive.netId, netId)
    && same(primitive.objectFeatureId, objectFeatureId) && same(primitive.indices, indices);
}
