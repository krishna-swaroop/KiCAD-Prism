import { parseGltfModelsBytes } from "./gltf-loader.js";
import { componentDraws } from "./component-models.js";
import { extractComponentBoxes } from "./component-proxy.js";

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
    const componentBoxes = extractComponentBoxes(loaded.models);
    const featureBounds = [];
    for (const model of loaded.models) {
      for (const placement of model.placements) {
        if (placement.designator && placement.bounds) {
          featureBounds.push([placement.designator, placement.bounds]);
        }
      }
    }
    const payload = {
      id,
      byteLength: loaded.byteLength,
      draws,
      componentBoxes,
      featureBounds,
      componentNodeCounts: [...loaded.componentNodeCounts.entries()],
    };
    const transfer = collectBuffers(draws);
    self.postMessage(payload, transfer);
  } catch (error) {
    self.postMessage({ id, error: error?.message || String(error) });
  }
};
