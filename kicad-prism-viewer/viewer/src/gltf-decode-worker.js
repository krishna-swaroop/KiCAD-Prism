import { parseGltfModelsBytes, parseModelGlbBytes } from "./gltf-loader.js";
import { componentDraws, featureBounds } from "./component-models.js";
import { packPrimitiveForGpu } from "./vertex-pack.js";

function collectBuffers(lists) {
  const seen = new Set();
  const transfer = [];
  const add = (buf) => {
    if (buf instanceof ArrayBuffer && !seen.has(buf)) {
      seen.add(buf);
      transfer.push(buf);
    }
  };
  for (const buf of lists) add(buf);
  return transfer;
}

self.onmessage = async ({ data }) => {
  const { id, mode = "components", bytes, componentFeatureEntries, zOffset, defaultFeatureId } = data;
  try {
    if (mode === "model") {
      const loaded = await parseModelGlbBytes(bytes, { defaultFeatureId });
      const transferList = [];
      const primitives = loaded.primitives.map((primitive) => {
        const packed = packPrimitiveForGpu(primitive);
        transferList.push(packed.vertices, packed.indices.buffer, primitive.position.buffer, primitive.indices.buffer);
        // Keep position + indices for CPU surface picks; drop normal/id arrays to save transfer & RAM.
        return {
          material: primitive.material,
          bounds: primitive.bounds,
          position: primitive.position,
          indices: primitive.indices,
          packed,
        };
      });
      self.postMessage(
        { id, byteLength: loaded.byteLength, bounds: loaded.bounds, primitives },
        collectBuffers(transferList),
      );
      return;
    }
    const componentFeatures = new Map(componentFeatureEntries || []);
    const loaded = await parseGltfModelsBytes(bytes, {
      componentFeatures,
      zOffset,
      defaultFeatureId,
    });
    const draws = componentDraws(loaded.models);
    const transferList = [];
    const packAndStrip = (primitive) => {
      const packed = packPrimitiveForGpu(primitive);
      transferList.push(packed.vertices, packed.indices.buffer);
      return { material: primitive.material, bounds: primitive.bounds, packed };
    };
    const packedDraws = {
      instanced: draws.instanced.map((item) => ({
        primitive: packAndStrip(item.primitive),
        placements: item.placements,
      })),
      baked: draws.baked.map(packAndStrip),
    };
    const payload = {
      id,
      byteLength: loaded.byteLength,
      draws: packedDraws,
      featureBounds: featureBounds(loaded.models),
      componentNodeCounts: [...loaded.componentNodeCounts.entries()],
    };
    self.postMessage(payload, collectBuffers(transferList));
  } catch (error) {
    self.postMessage({ id, error: error?.message || String(error) });
  }
};
