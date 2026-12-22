// Visibility preference transitions shared by the viewer and its tests (IS-15).
//
// `state` is the viewer's visibility slice: showBoard, showComponents,
// savedShowBoard, savedShowComponents, isolateNet, preIsolationShowBoard and
// boardOverPartial. `board` holds one board's layer sets.
// Keeping these transitions pure lets the probe -> isolate -> show-board
// ordering stay covered without a WebGPU context.

/**
 * Snapshot the user's last ON prefs and hide substrate and parts for a net
 * probe. Chained probes must not overwrite the snapshot with the previous
 * probe's false values.
 */
export function applyNetProbePrefs(state) {
  if (state.showBoard || state.showComponents) {
    state.savedShowBoard = state.showBoard;
    state.savedShowComponents = state.showComponents;
  }
  state.showBoard = false;
  state.showComponents = false;
}

/** Esc/clear: return to the pre-probe preference, defaulting to visible. */
export function applyRestorePrefs(state) {
  state.showBoard = state.savedShowBoard !== false;
  state.showComponents = state.savedShowComponents !== false;
}

/**
 * Substrate coupling for the Isolate toggle. Entering snapshots showBoard and
 * hides the substrate; leaving restores the snapshot. Parts are unrelated.
 */
export function applyIsolationPrefs(state, wasIsolating, next) {
  if (next && !wasIsolating) {
    state.preIsolationShowBoard = state.showBoard;
    state.showBoard = false;
  } else if (!next && wasIsolating) {
    if (typeof state.preIsolationShowBoard === "boolean") {
      state.showBoard = state.preIsolationShowBoard;
    }
    state.preIsolationShowBoard = null;
  }
}

/**
 * An explicit "Show board" toggle. Turning it on during isolation exits
 * isolation first (`exitIsolation` runs the viewer's full transition, which
 * restores the pre-isolation snapshot and the layers), then the requested value
 * wins and the snapshot is dropped so a later exit cannot override it.
 */
export function applyShowBoard(state, visible, exitIsolation) {
  const next = Boolean(visible);
  const exiting = next && Boolean(state.isolateNet);
  if (exiting) exitIsolation();
  state.showBoard = next;
  state.savedShowBoard = next;
  state.boardOverPartial = next;
  if (exiting) state.preIsolationShowBoard = null;
  return exiting;
}

/** Whether some, but not all, of `total` copper layers are visible. */
function partialCopper(visible, total) {
  return visible > 0 && visible < total;
}

/**
 * Whether the board body draws: as the user set it, except that a partial view
 * of the copper hides it unless the user turned it on during that view.
 */
export function boardBodyShown(state, visible, total) {
  return state.showBoard && (!partialCopper(visible, total) || state.boardOverPartial);
}

/**
 * After a layer change: once every layer is back, the next partial view hides
 * the body again. Isolation's own layers do not count; it restores the view.
 */
export function settleBoardOverPartial(state, allVisible) {
  if (allVisible && !state.isolateNet) state.boardOverPartial = false;
}

// A board's layer sets per view mode: before Isolate, and before Net layers.
const LAYER_SETS = {
  "3d": { isolation: "preIsolation3dLayers", net: "preNet3dLayers" },
  layer: { isolation: "preIsolationCompareLayers", net: "preNetCompareLayers" },
};

/**
 * Net layers is about to replace the `shown` layers: keep the ones to return
 * to. A second net keeps the first snapshot, and isolation's narrowed layers
 * are never it.
 */
export function rememberNetLayers(board, mode, isolating, shown) {
  const { isolation, net } = LAYER_SETS[mode];
  board[net] ||= new Set((isolating && board[isolation]) || shown);
}

/** The user changed layers by hand: they stay. While isolated the change ends with the isolation. */
export function forgetNetLayers(board, mode, isolating) {
  if (!isolating) board[LAYER_SETS[mode].net] = null;
}

/**
 * The selection was cleared: the layers to show again, or null for no change.
 * While other nets stay isolated, they become what leaving isolation restores.
 */
export function takeNetLayers(board, mode, isolating) {
  const { isolation, net } = LAYER_SETS[mode];
  const before = board[net];
  board[net] = null;
  if (!before || !isolating) return before || null;
  board[isolation] = before;
  return null;
}
