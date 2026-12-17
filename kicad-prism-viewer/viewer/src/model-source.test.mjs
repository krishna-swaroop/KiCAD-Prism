import test from "node:test";
import assert from "node:assert/strict";
import { modelSource } from "./model-source.js";

const BASE = "https://prism.example/project/p1";
test("catalog models keep their existing URL and cache key", () => {
  assert.deepEqual(modelSource({ glbKey: "abc" }, BASE), { key: "abc", url: "https://prism.example/api/catalog/models/abc.glb" });
});
test("repository previews and local blobs use their own source identity", () => {
  for (const url of ["/api/projects/p1/repository-models/preview?commit=abc&path=core.step", "blob:https://prism.example/uuid"]) {
    const source = modelSource({ glbKey: "preview", url }, BASE);
    assert.equal(source.url, new URL(url, BASE).href);
    assert.equal(source.key, `url:${source.url}`);
  }
});
test("rejects external and active-content model sources", () => {
  for (const url of ["https://elsewhere.example/x.glb", "//elsewhere.example/x.glb", "javascript:alert(1)", "data:model/gltf-binary,abc", "blob:https://elsewhere.example/uuid"]) {
    assert.throws(() => modelSource({ glbKey: "x", url }, BASE), /same-origin/);
  }
});
test("missing model has no source", () => assert.equal(modelSource(null, BASE), null));
