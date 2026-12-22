// IS-15: an explicit "Show board" must win over the pre-isolation snapshot.
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  applyIsolationPrefs,
  applyNetProbePrefs,
  applyRestorePrefs,
  applyShowBoard,
  boardBodyShown,
  forgetNetLayers,
  rememberNetLayers,
  settleBoardOverPartial,
  takeNetLayers,
} from "./visibility-prefs.js";

function visibleState() {
  return {
    showBoard: true,
    showComponents: true,
    savedShowBoard: true,
    savedShowComponents: true,
    isolateNet: false,
    preIsolationShowBoard: null,
    boardOverPartial: false,
  };
}

// Mirrors main.js setNetIsolation's visibility coupling, so the assertions
// describe the state the viewer ends up in; setShowBoard is the real code.
function probe(state) {
  applyNetProbePrefs(state);
}

function isolate(state) {
  const wasIsolating = state.isolateNet;
  state.isolateNet = true;
  applyIsolationPrefs(state, wasIsolating, true);
}

// The viewer's setNetIsolation(false), reduced to its visibility coupling.
function exitIsolation(state) {
  applyIsolationPrefs(state, state.isolateNet, false);
  state.isolateNet = false;
}

function showBoard(state, visible) {
  applyShowBoard(state, visible, () => exitIsolation(state));
}

describe("explicit show-board during isolation", () => {
  it("wins over the pre-isolation snapshot after probe -> isolate", () => {
    const state = visibleState();
    probe(state);
    assert.equal(state.showBoard, false);
    assert.equal(state.savedShowBoard, true);

    isolate(state);
    assert.equal(state.showBoard, false);
    assert.equal(state.isolateNet, true);
    assert.equal(state.preIsolationShowBoard, false);

    showBoard(state, true);
    assert.equal(state.showBoard, true);
    assert.equal(state.savedShowBoard, true);
    assert.equal(state.isolateNet, false);
    assert.equal(state.preIsolationShowBoard, null);
  });

  it("does not let a later exit restore the snapshot", () => {
    const state = visibleState();
    probe(state);
    isolate(state);
    showBoard(state, true);
    // No-op exit: the snapshot is gone, so the explicit toggle stands.
    applyIsolationPrefs(state, false, false);
    assert.equal(state.showBoard, true);
    applyRestorePrefs(state);
    assert.equal(state.showBoard, true);
  });

  it("keeps isolation when the board stays hidden", () => {
    const state = visibleState();
    probe(state);
    isolate(state);
    showBoard(state, false);
    assert.equal(state.showBoard, false);
    assert.equal(state.isolateNet, true);
    assert.equal(state.preIsolationShowBoard, false);
  });

  it("leaves the snapshot alone outside isolation", () => {
    const state = visibleState();
    showBoard(state, true);
    assert.equal(state.showBoard, true);
    assert.equal(state.isolateNet, false);
    assert.equal(state.preIsolationShowBoard, null);
  });
});

describe("the board body in a partial view of the copper", () => {
  it("steps aside while only some layers show, and comes back", () => {
    const state = visibleState();
    assert.equal(boardBodyShown(state, 6, 6), true);
    assert.equal(boardBodyShown(state, 1, 6), false);
    assert.equal(boardBodyShown(state, 6, 6), true);
  });

  it("stays as the user set it with no layer visible", () => {
    const state = visibleState();
    assert.equal(boardBodyShown(state, 0, 6), true);
    showBoard(state, false);
    assert.equal(boardBodyShown(state, 0, 6), false);
    assert.equal(boardBodyShown(state, 6, 6), false);
  });

  it("stays on when the user turns it on, until every layer is back", () => {
    const state = visibleState();
    showBoard(state, true);
    settleBoardOverPartial(state, false);
    assert.equal(boardBodyShown(state, 2, 6), true);
    assert.equal(boardBodyShown(state, 1, 6), true);
    settleBoardOverPartial(state, true);
    assert.equal(boardBodyShown(state, 6, 6), true);
    assert.equal(boardBodyShown(state, 2, 6), false);
  });

  it("keeps the user's choice through an isolation that shows every layer", () => {
    const state = visibleState();
    showBoard(state, true);
    isolate(state);
    assert.equal(boardBodyShown(state, 6, 6), false);
    settleBoardOverPartial(state, true);
    exitIsolation(state);
    assert.equal(boardBodyShown(state, 2, 6), true);
  });
});

describe("the layers Net layers gives back", () => {
  const all = [1, 2, 3, 4];

  it("are those before the first net, unless the user changed them since", () => {
    const board = {};
    rememberNetLayers(board, "3d", false, all);
    rememberNetLayers(board, "3d", false, [2]);
    assert.deepEqual([...takeNetLayers(board, "3d", false)], all);
    assert.equal(takeNetLayers(board, "3d", false), null);
    rememberNetLayers(board, "3d", false, all);
    forgetNetLayers(board, "3d", false);
    assert.equal(takeNetLayers(board, "3d", false), null);
  });

  it("are kept per view mode", () => {
    const board = {};
    rememberNetLayers(board, "3d", false, all);
    rememberNetLayers(board, "layer", false, [1, 4]);
    forgetNetLayers(board, "layer", false);
    assert.deepEqual([...takeNetLayers(board, "3d", false)], all);
    assert.equal(takeNetLayers(board, "layer", false), null);
  });

  it("are never isolation's narrowed layers", () => {
    const board = { preIsolation3dLayers: new Set(all) };
    rememberNetLayers(board, "3d", true, [2]);
    // A change while isolated ends with the isolation.
    forgetNetLayers(board, "3d", true);
    assert.deepEqual([...takeNetLayers(board, "3d", false)], all);
  });

  it("wait for an isolation that other nets hold", () => {
    const board = {};
    rememberNetLayers(board, "3d", false, all);
    board.preIsolation3dLayers = new Set([2]);
    assert.equal(takeNetLayers(board, "3d", true), null);
    assert.deepEqual([...board.preIsolation3dLayers], all);
  });
});
