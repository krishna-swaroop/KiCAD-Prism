import assert from "node:assert/strict";
import test from "node:test";

import { viewEye } from "./analytic-renderer.js";
import { boardLightKey, buildImpostorQuadVertices, impostorBakeKey, impostorDimensions, impostorOrthoMatrix } from "./board-impostor.js";

function project(matrix, [x, y, z]) {
  const cx = matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12];
  const cy = matrix[1] * x + matrix[5] * y + matrix[9] * z + matrix[13];
  const cz = matrix[2] * x + matrix[6] * y + matrix[10] * z + matrix[14];
  const cw = matrix[3] * x + matrix[7] * y + matrix[11] * z + matrix[15];
  return [cx / cw, cy / cw, cz / cw];
}

test("impostorDimensions preserves board aspect ratio within [min, max] with mip count", () => {
  const wide = impostorDimensions([0, 0, -0.0008, 0.2, 0.1, 0.0008], 1024, 128);
  assert.equal(wide.width, 1024);
  assert.ok(Math.abs(wide.height - 512) <= 2);
  assert.equal(wide.mipLevelCount, 11);

  const narrow = impostorDimensions([0, 0, -0.0008, 0.01, 0.2, 0.0008], 1024, 128);
  assert.equal(narrow.height, 1024);
  assert.equal(narrow.width, 128);
});

test("impostorOrthoMatrix faces top/bottom correctly and uses reverse-Z", () => {
  const bounds = [-0.05, -0.03, -0.0008, 0.05, 0.03, 0.0008];
  const top = impostorOrthoMatrix(bounds, "top");
  const bottom = impostorOrthoMatrix(bounds, "bottom");

  // AnalyticRenderer's viewEye checks z < 0 for above (top) and z > 0 for below (bottom).
  const topEye = viewEye(top);
  const botEye = viewEye(bottom);
  assert.equal(topEye[3], 0);
  assert.ok(topEye[2] < 0, "top bake looks down (-Z)");
  assert.equal(botEye[3], 0);
  assert.ok(botEye[2] > 0, "bottom bake looks up (+Z)");

  // Top face closer to eye has larger reverse-Z than bottom face in top bake; vice versa in bottom bake.
  const [, , topNear] = project(top, [0, 0, 0.0008]);
  const [, , topFar] = project(top, [0, 0, -0.0008]);
  assert.ok(topNear > topFar && topNear <= 1 && topFar >= 0);

  const [, , botNear] = project(bottom, [0, 0, -0.0008]);
  const [, , botFar] = project(bottom, [0, 0, 0.0008]);
  assert.ok(botNear > botFar && botNear <= 1 && botFar >= 0);
});

test("impostor quad vertices match top and bottom ortho UV mapping", () => {
  const bounds = [-0.05, -0.03, -0.0008, 0.05, 0.03, 0.0008];
  const verts = buildImpostorQuadVertices(bounds);
  assert.equal(verts.length, 12 * 6);
  const top = impostorOrthoMatrix(bounds, "top");
  const bottom = impostorOrthoMatrix(bounds, "bottom");
  for (let i = 0; i < 12; i += 1) {
    const x = verts[i * 6];
    const y = verts[i * 6 + 1];
    const z = verts[i * 6 + 2];
    const u = verts[i * 6 + 3];
    const v = verts[i * 6 + 4];
    const face = verts[i * 6 + 5];
    const [nx, ny] = project(face > 0.5 ? bottom : top, [x, y, z]);
    assert.ok(Math.abs((nx * 0.5 + 0.5) - u) < 1e-4, `u mismatch at vertex ${i}`);
    assert.ok(Math.abs((0.5 - ny * 0.5) - v) < 1e-4, `v mismatch at vertex ${i}`);
  }
});

test("impostorBakeKey changes when visibility, realism, paste, or board rotation changes", () => {
  const a = impostorBakeKey({ copperRealism: true, visibleLayers: new Set([1, 2]), hiddenBoardLayers: new Set(), showPaste: true, lightKey: "0.350,-0.500,0.800", sliceCount: 4 });
  const b = impostorBakeKey({ copperRealism: true, visibleLayers: new Set([2, 1]), hiddenBoardLayers: new Set(), showPaste: true, lightKey: "0.350,-0.500,0.800", sliceCount: 4 });
  const c = impostorBakeKey({ copperRealism: false, visibleLayers: new Set([1, 2]), hiddenBoardLayers: new Set(), showPaste: true, lightKey: "0.350,-0.500,0.800", sliceCount: 4 });
  assert.equal(a, b);
  assert.notEqual(a, c);
  const kId = boardLightKey({ occurrenceMatrices: [[1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]] });
  const kRot90 = boardLightKey({ occurrenceMatrices: [[0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]] });
  assert.notEqual(kId, kRot90);
});
