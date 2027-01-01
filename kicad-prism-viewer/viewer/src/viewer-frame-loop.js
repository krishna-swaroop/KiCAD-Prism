/**
 * RequestAnimationFrame lifecycle for the semantic viewer.
 *
 * Keeps at most one frame scheduled, stops scheduling when a viewer session
 * is hidden (after its initial frame has run), and wakes with invalidation
 * when the host marks the viewer active again.
 */
export function createViewerFrameLoop({
  isCurrent,
  isActive,
  onFrame,
  invalidate,
  requestFrame = (callback) => requestAnimationFrame(callback),
  cancelFrame = (id) => cancelAnimationFrame(id),
  now = () => performance.now(),
}) {
  let frameId = 0;

  const schedule = (token) => {
    if (!isCurrent(token) || frameId) return false;
    frameId = requestFrame((timestamp) => {
      frameId = 0;
      onFrame(timestamp, token);
    });
    return true;
  };

  return {
    get pending() {
      return Boolean(frameId);
    },
    schedule,
    cancel() {
      if (!frameId) return;
      cancelFrame(frameId);
      frameId = 0;
    },
    shouldPause(hasInitialFrame) {
      return !isActive() && Boolean(hasInitialFrame);
    },
    wake(token) {
      if (!isCurrent(token) || !isActive()) return false;
      invalidate?.(now());
      schedule(token);
      return true;
    },
  };
}
