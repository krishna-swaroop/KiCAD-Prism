// A direct reader for plain GLB files: what KiCad exports a board's parts as.
//
// Such a file names every part's faces separately, about 100,000 primitives
// for a large board over a tenth as many buffers. A general glTF library
// builds an object and its graph edges for each, which takes most of the time
// a board's parts need. This reads the same few things (`gltf-loader.js`
// calls) straight from the JSON, and gives primitives of the same accessors
// and material as one object. A file using anything else is left to the
// library: `plainGlb` returns null for it.

const GLB_MAGIC = 0x46546c67;
const JSON_CHUNK = 0x4e4f534a;
const BIN_CHUNK = 0x004e4942;
const TRIANGLES = 4;
const ARRAYS = new Map([[5123, Uint16Array], [5125, Uint32Array], [5126, Float32Array]]);
const SIZES = { SCALAR: 1, VEC3: 3 };
const ATTRIBUTES = new Set(["POSITION", "NORMAL"]);

/** The scenes of a plain GLB, with the glTF-Transform getters `parseGltfModelsBytes` uses; null when it is not plain. */
export function plainGlb(bytes) {
  const chunks = chunksOf(bytes);
  if (!chunks) return null;
  const { json, bin } = chunks;
  if (json.extensionsUsed?.length || json.extensionsRequired?.length) return null;
  if ((json.buffers || []).length > 1 || json.buffers?.[0]?.uri) return null;
  if ((json.nodes || []).some((node) => node.matrix || node.skin !== undefined || node.weights)) return null;

  const accessors = (json.accessors || []).map((accessor) => accessorOf(json, bin, accessor));
  if (accessors.includes(null)) return null;
  const materials = (json.materials || []).map(materialOf);
  const primitives = new Map();
  const meshes = [];
  for (const mesh of json.meshes || []) {
    const list = [];
    for (const primitive of mesh.primitives) {
      const { attributes, indices, material, mode = TRIANGLES, targets } = primitive;
      if (mode !== TRIANGLES || targets || Object.keys(attributes).some((name) => !ATTRIBUTES.has(name))) return null;
      const key = `${attributes.POSITION},${attributes.NORMAL},${indices},${material}`;
      if (!primitives.has(key)) {
        primitives.set(key, {
          getAttribute: (name) => accessors[attributes[name]] || null,
          getIndices: () => accessors[indices] || null,
          getMaterial: () => materials[material] || null,
        });
      }
      list.push(primitives.get(key));
    }
    meshes.push({ listPrimitives: () => list });
  }

  const nodeAt = (index, parent) => {
    const node = json.nodes[index];
    const local = composed(node);
    const world = parent ? multiplied(parent, local) : local;
    return {
      getName: () => node.name || "",
      getMesh: () => meshes[node.mesh] || null,
      getWorldMatrix: () => world,
      listChildren: () => (node.children || []).map((child) => nodeAt(child, world)),
    };
  };
  const scenes = (json.scenes || []).map((scene) => ({ listChildren: () => (scene.nodes || []).map((index) => nodeAt(index, null)) }));
  return { getRoot: () => ({ listScenes: () => scenes }) };
}

function chunksOf(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.byteLength < 20 || view.getUint32(0, true) !== GLB_MAGIC || view.getUint32(4, true) !== 2) return null;
  let json = null;
  let bin = null;
  for (let at = 12; at + 8 <= bytes.byteLength;) {
    const size = view.getUint32(at, true);
    const kind = view.getUint32(at + 4, true);
    const chunk = bytes.subarray(at + 8, at + 8 + size);
    if (chunk.byteLength !== size) return null;
    if (kind === JSON_CHUNK) json ??= JSON.parse(new TextDecoder().decode(chunk));
    else if (kind === BIN_CHUNK) bin ??= chunk;
    at += 8 + size;
  }
  return json && { json, bin };
}

/** An accessor as its values, read when first asked for; null when it is not a tightly packed one. */
function accessorOf(json, bin, accessor) {
  const Values = ARRAYS.get(accessor.componentType);
  const size = SIZES[accessor.type];
  const view = json.bufferViews?.[accessor.bufferView];
  if (!Values || !size || !view || !bin || accessor.sparse || accessor.normalized) return null;
  const step = size * Values.BYTES_PER_ELEMENT;
  if (view.byteStride && view.byteStride !== step) return null;
  const start = (view.byteOffset || 0) + (accessor.byteOffset || 0);
  if (start + accessor.count * step > bin.byteLength) return null;
  let values = null;
  const getArray = () => (values ??= new Values(bin.slice(start, start + accessor.count * step).buffer));
  return {
    getCount: () => accessor.count,
    getNormalized: () => false,
    // Copied out: a view needs its start aligned, and the file's bytes are let go.
    getArray,
    getElement(index, target = []) {
      const array = getArray();
      const base = index * size;
      for (let i = 0; i < size; i += 1) target[i] = array[base + i];
      return target;
    },
    getScalar(index) {
      return getArray()[index * size];
    },
  };
}

function materialOf(material) {
  const pbr = material.pbrMetallicRoughness || {};
  return {
    getName: () => material.name || "",
    getBaseColorFactor: () => pbr.baseColorFactor || [1, 1, 1, 1],
    getMetallicFactor: () => pbr.metallicFactor ?? 1,
    getRoughnessFactor: () => pbr.roughnessFactor ?? 1,
    getEmissiveFactor: () => material.emissiveFactor || [0, 0, 0],
  };
}

/** A node's own transform, column-major. */
function composed({ translation: [tx, ty, tz] = [0, 0, 0], rotation: [x, y, z, w] = [0, 0, 0, 1], scale: [sx, sy, sz] = [1, 1, 1] }) {
  return [
    (1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + w * z) * sx, 2 * (x * z - w * y) * sx, 0,
    2 * (x * y - w * z) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + w * x) * sy, 0,
    2 * (x * z + w * y) * sz, 2 * (y * z - w * x) * sz, (1 - 2 * (x * x + y * y)) * sz, 0,
    tx, ty, tz, 1,
  ];
}

function multiplied(a, b) {
  const out = new Array(16);
  for (let column = 0; column < 16; column += 4) {
    for (let row = 0; row < 4; row += 1) {
      out[column + row] = a[row] * b[column] + a[row + 4] * b[column + 1] + a[row + 8] * b[column + 2] + a[row + 12] * b[column + 3];
    }
  }
  return out;
}
