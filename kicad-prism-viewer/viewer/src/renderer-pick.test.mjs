import assert from "node:assert/strict";
import test from "node:test";
import { Renderer } from "./renderer.js";

const COPPER = { kind: "analytic", operationIndex: 7 };
const EMPTY = { kind: "none", featureId: 0 };

function picker(answers) {
  const asked = [];
  const renderer = Object.create(Renderer.prototype);
  renderer.pickSerial = Promise.resolve();
  renderer.performPick = async (_panel, _x, _y, options) => {
    asked.push([options.isolateNet, options.showComponents]);
    return answers.shift();
  };
  return { renderer, asked };
}

test("x-ray picks the lit nets it draws on top before anything in front of them", async () => {
  const options = { xray: true, isolateNet: false, showComponents: true };
  const lit = picker([COPPER]);
  assert.equal(await lit.renderer.pick(null, 0, 0, options), COPPER);
  assert.deepEqual(lit.asked, [[true, false]]);

  const faint = picker([EMPTY, COPPER]);
  assert.equal(await faint.renderer.pick(null, 0, 0, options), COPPER);
  assert.deepEqual(faint.asked, [[true, false], [false, true]]);

  const plain = picker([EMPTY]);
  assert.equal(await plain.renderer.pick(null, 0, 0, { ...options, xray: false }), EMPTY);
  assert.deepEqual(plain.asked, [[false, true]]);
});
