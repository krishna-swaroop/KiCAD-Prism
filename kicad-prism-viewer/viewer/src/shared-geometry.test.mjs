import assert from "node:assert/strict";
import test from "node:test";

import { SharedGeometry, sharedHold } from "./shared-geometry.js";

const buffer = (size) => ({ size, gone: 0, destroy() { this.gone += 1; } });

test("copies of a design draw from one upload, gone with the last of them", () => {
  const geometry = new SharedGeometry();
  const slice = {};
  const shapes = buffer(300);
  const edges = buffer(100);
  let uploads = 0;
  const upload = () => { uploads += 1; return { shapes, edges, fans: null, batches: [] }; };
  const first = geometry.take(slice, upload);
  assert.equal(geometry.bytes(slice), 400);
  assert.equal(geometry.take(slice, upload), first);
  assert.equal(uploads, 1);
  assert.equal(geometry.bytes(slice) * 2, 400, "the copies' shares add up to what is held");
  geometry.release(slice);
  assert.equal(shapes.gone, 0, "the other copy still draws it");
  geometry.release(slice);
  geometry.release(slice);
  assert.deepEqual([shapes.gone, edges.gone, geometry.entries.size], [1, 1, 0]);
  geometry.take(slice, upload);
  assert.equal(uploads, 2, "uploaded again for a copy placed later");
});

test("a shared pack is freed once, by the last board to let go of it", () => {
  let freed = 0;
  const first = sharedHold({ header: { a: 1 }, free: () => { freed += 1; } });
  const second = first.again();
  assert.equal(second.header.a, 1);
  first.free();
  first.free();
  assert.equal(freed, 0);
  const third = second.again();
  second.free();
  third.free();
  assert.equal(freed, 1);
});
