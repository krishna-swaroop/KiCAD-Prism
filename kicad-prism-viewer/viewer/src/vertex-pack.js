// Shared 20-byte vertex quantization and index packing used by both the main
// thread (BoardRenderer.addPrimitive) and the GLTF decode workers so model
// vertices cross the worker boundary ready for GPU upload.

export const VERTEX_STRIDE = 20;

/**
 * SB2-89: a primitive's positions are stored as unorm16 fractions of its own
 * bounds. The step is the extent / 65,535 on each axis.
 */
export function quantisationOf(position) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let index = 0; index < position.length; index += 3) {
    for (let axis = 0; axis < 3; axis += 1) {
      const value = position[index + axis];
      if (value < min[axis]) min[axis] = value;
      if (value > max[axis]) max[axis] = value;
    }
  }
  if (!Number.isFinite(min[0])) return { min: [0, 0, 0], size: [1, 1, 1] };
  return { min, size: min.map((low, axis) => (max[axis] > low ? max[axis] - low : 1)) };
}

/** A position as unorm16x4 at `offset` (in u16 units) within `quant`'s bounds. */
export function packPosition(target, offset, position, source, quant) {
  for (let axis = 0; axis < 3; axis += 1) {
    const fraction = (position[source + axis] - quant.min[axis]) / quant.size[axis];
    target[offset + axis] = Math.max(0, Math.min(65535, Math.round(fraction * 65535)));
  }
  target[offset + 3] = 0;
}

/** A unit normal as snorm8x4 at `offset` (SB2-84): each axis rounded to 1/127. */
export function packNormal(target, offset, normal, source) {
  for (let axis = 0; axis < 3; axis += 1) {
    const value = Number(normal[source + axis]) || 0;
    target[offset + axis] = Math.max(-127, Math.min(127, Math.round(value * 127)));
  }
  target[offset + 3] = 0;
}

/**
 * A primitive's indices as the GPU takes them (SB2-82): 16-bit when every vertex
 * fits, padded to a 4-byte multiple for writeBuffer; otherwise 32-bit.
 */
export function packIndices(indices, vertexCount) {
  if (vertexCount <= 0x10000) {
    const packed = new Uint16Array(indices.length + (indices.length & 1));
    packed.set(indices);
    return { indices: packed, format: "uint16" };
  }
  return { indices: indices instanceof Uint32Array ? indices : new Uint32Array(indices), format: "uint32" };
}

/** GPU bytes for a primitive with `vertexCount` vertices and `indexCount` indices. */
export function primitiveGpuBytes(vertexCount, indexCount) {
  return vertexCount * VERTEX_STRIDE + (vertexCount <= 0x10000 ? (indexCount + (indexCount & 1)) * 2 : indexCount * 4);
}

/** Quantize vertices and pack indices into transferable GPU-ready buffers. */
export function packPrimitiveForGpu(primitive) {
  const count = primitive.position.length / 3;
  const vertices = new ArrayBuffer(count * VERTEX_STRIDE);
  const vertexU32 = new Uint32Array(vertices);
  const vertexU16 = new Uint16Array(vertices);
  const vertexI8 = new Int8Array(vertices);
  const quant = quantisationOf(primitive.position);
  for (let index = 0; index < count; index += 1) {
    const word = index * 5;
    const source = index * 3;
    packPosition(vertexU16, word * 2, primitive.position, source, quant);
    packNormal(vertexI8, (word + 2) * 4, primitive.normal, source);
    vertexU32[word + 3] = primitive.netId[index] || 0;
    vertexU32[word + 4] = primitive.objectFeatureId[index] || 0;
  }
  const { indices, format: indexFormat } = packIndices(primitive.indices, count);
  return {
    vertices,
    indices,
    indexFormat,
    quantMin: quant.min,
    quantSize: quant.size,
    indexCount: primitive.indices.length,
  };
}
