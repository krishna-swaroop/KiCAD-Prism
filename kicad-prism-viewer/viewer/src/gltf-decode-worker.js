import { parseGltfModelsBytes } from "./gltf-loader.js";
import { componentDraws, featureBounds } from "./component-models.js";

function collectBuffers(draws) {
  const seen = new Set();
  const list = [];
  const add = (typed) => {
    if (typed?.buffer instanceof ArrayBuffer && !seen.has(typed.buffer)) {
      seen.add(typed.buffer);
      list.push(typed.buffer);
    }
  };
  for (const item of draws.instanced) {
    add(item.primitive.position);
    add(item.primitive.normal);
    add(item.primitive.netId);
    add(item.primitive.objectFeatureId);
    add(item.primitive.indices);
  }
  for (const primitive of draws.baked) {
    add(primitive.position);
    add(primitive.normal);
    add(primitive.netId);
    add(primitive.objectFeatureId);
    add(primitive.indices);
  }
  return list;
}

self.onmessage = async ({ data }) => {
  const { id, bytes, componentFeatureEntries, zOffset, defaultFeatureId } = data;
  try {
    const componentFeatures = new Map(componentFeatureEntries || []);
    const loaded = await parseGltfModelsBytes(bytes, {
      componentFeatures,
      zOffset,
      defaultFeatureId,
    });
    const draws = componentDraws(loaded.models);
    const payload = {
      id,
      byteLength: loaded.byteLength,
      draws,
      featureBounds: featureBounds(loaded.models),
      componentNodeCounts: [...loaded.componentNodeCounts.entries()],
    };
    const transfer = collectBuffers(draws);
    self.postMessage(payload, transfer);
  } catch (error) {
    self.postMessage({ id, error: error?.message || String(error) });
  }
};
