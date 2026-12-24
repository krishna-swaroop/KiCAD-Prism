import assert from "node:assert/strict";
import test from "node:test";
import { Document, VertexLayout, WebIO } from "@gltf-transform/core";

import { featureBounds } from "./component-models.js";
import { parseGltfModelsBytes, parseModelGlbBytes } from "./gltf-loader.js";
import { plainGlb } from "./plain-glb.js";

/** Two parts of one shape and one of another, the first inside a turned, moved and scaled assembly. */
async function parts({ colours = false } = {}) {
  const document = new Document();
  const buffer = document.createBuffer();
  const values = (type, array) => document.createAccessor().setType(type).setArray(array).setBuffer(buffer);
  const face = (size, material) => {
    const primitive = document.createPrimitive()
      .setAttribute("POSITION", values("VEC3", new Float32Array([0, 0, 0, size, 0, 0, 0, size, 0])))
      .setAttribute("NORMAL", values("VEC3", new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1])))
      .setIndices(values("SCALAR", new Uint16Array([0, 1, 2])))
      .setMaterial(material);
    return colours ? primitive.setAttribute("COLOR_0", values("VEC3", new Float32Array(9))) : primitive;
  };
  const grey = document.createMaterial("grey").setBaseColorFactor([0.2, 0.3, 0.4, 1]).setRoughnessFactor(0.5);
  const chip = document.createMesh().addPrimitive(face(1, grey)).addPrimitive(face(2, document.createMaterial("plain")));
  const node = (name, mesh) => document.createNode(name).setMesh(mesh);
  const inner = node("", chip).setTranslation([1, 2, 3]).setRotation([0, Math.SQRT1_2, 0, Math.SQRT1_2]);
  const turned = document.createNode("U1").setRotation([0.5, 0.5, 0.5, 0.5]).setScale([1, 2, 3]).setTranslation([4, 5, 6]).addChild(inner);
  document.createScene().addChild(turned).addChild(node("U2", chip)).addChild(node("R1", document.createMesh().addPrimitive(face(1, grey))));
  return new WebIO().setVertexLayout(VertexLayout.SEPARATE).writeBinary(document);
}

/** `bytes` with an unused extension named, so that the library reads it. */
function forLibrary(bytes) {
  const size = new DataView(bytes.buffer, bytes.byteOffset).getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + size)));
  let text = JSON.stringify({ ...json, extensionsUsed: ["TEST_unused"] });
  text = text.padEnd(Math.ceil(text.length / 4) * 4);
  const rest = bytes.subarray(20 + size);
  const out = new Uint8Array(20 + text.length + rest.length);
  const view = new DataView(out.buffer);
  out.set(bytes.subarray(0, 20));
  view.setUint32(8, out.length, true);
  view.setUint32(12, text.length, true);
  out.set(new TextEncoder().encode(text), 20);
  out.set(rest, 20 + text.length);
  return out;
}

test("a plain file reads as the library reads it", async () => {
  const bytes = await parts();
  const options = { componentFeatures: new Map([["U1", { featureId: 7 }], ["U2", { featureId: 8 }], ["R1", { featureId: 9 }]]), zOffset: 0.5 };
  assert.ok(plainGlb(bytes));
  assert.equal(plainGlb(forLibrary(bytes)), null);
  const read = await parseGltfModelsBytes(bytes, options);
  const expected = await parseGltfModelsBytes(forLibrary(bytes), options);
  assert.deepEqual(read.componentNodeCounts, expected.componentNodeCounts);
  assert.equal(read.models.length, expected.models.length);
  read.models.forEach((model, index) => {
    const other = expected.models[index];
    for (const name of ["position", "normal", "netId", "objectFeatureId", "indices", "material"]) {
      assert.deepEqual(model.primitive[name], other.primitive[name]);
    }
    assert.deepEqual(model.placements.map((p) => [p.node, p.designator, p.featureId]), other.placements.map((p) => [p.node, p.designator, p.featureId]));
    model.placements.forEach((placement, at) => placement.rows.forEach((value, row) => {
      assert.ok(Math.abs(value - other.placements[at].rows[row]) < 1e-9);
    }));
  });
});

test("a part's faces are read once, however many meshes repeat them", async () => {
  const bytes = await parts();
  const { models } = await parseGltfModelsBytes(bytes, {});
  assert.deepEqual(models.map((model) => model.placements.length), [3, 2], "the small face is also the third part");
});

test("anything beyond plain geometry is left to the library", async () => {
  const bytes = await parts({ colours: true });
  assert.equal(plainGlb(bytes), null);
  assert.equal(plainGlb(new Uint8Array(8)), null);
  assert.equal(plainGlb(new Uint8Array(64)), null);
});

test("a part has one box over all its faces", () => {
  const placement = (designator, bounds) => ({ designator, bounds });
  assert.deepEqual(featureBounds([
    { placements: [placement("U1", [0, 0, 0, 1, 1, 1]), placement("", [9, 9, 9, 9, 9, 9])] },
    { placements: [placement("U1", [-1, 0, 0, 0, 2, 1]), placement("U2", [5, 5, 5, 6, 6, 6])] },
  ]), [["U1", [-1, 0, 0, 1, 2, 1]], ["U2", [5, 5, 5, 6, 6, 6]]]);
});

test("plain-glb accessors provide getElement and getScalar and parseModelGlbBytes matches library", async () => {
  const bytes = await parts();
  const doc = plainGlb(bytes);
  assert.ok(doc);
  const firstNode = doc.getRoot().listScenes()[0].listChildren()[0].listChildren()[0];
  const prim = firstNode.getMesh().listPrimitives()[0];
  const pos = prim.getAttribute("POSITION");
  const idx = prim.getIndices();
  const out = [];
  assert.deepEqual(pos.getElement(1, out), [1, 0, 0]);
  assert.equal(idx.getScalar(2), 2);

  const parsed = await parseModelGlbBytes(bytes);
  const expected = await parseModelGlbBytes(forLibrary(bytes));
  assert.ok(parsed.primitives.length >= 2, "distinct materials produce merged primitives");
  assert.equal(parsed.primitives.length, expected.primitives.length);
  parsed.primitives.forEach((p, i) => {
    const q = expected.primitives[i];
    assert.deepEqual(p.material, q.material);
    assert.deepEqual(p.indices, q.indices);
    p.position.forEach((v, k) => assert.ok(Math.abs(v - q.position[k]) < 1e-6));
    p.normal.forEach((v, k) => assert.ok(Math.abs(v - q.normal[k]) < 1e-6));
  });
  parsed.bounds.forEach((v, k) => assert.ok(Math.abs(v - expected.bounds[k]) < 1e-6));
});
