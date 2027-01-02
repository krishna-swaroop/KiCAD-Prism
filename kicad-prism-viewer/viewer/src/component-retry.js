// Component-tier retry policy (IS-14): a components GLB that fails to load is
// retried a bounded number of times with exponential backoff, then stays failed
// for this board/session. Without the cap the tier check refetched it every
// 250 ms.
export const COMPONENT_MAX_FAILURES = 3;
export const COMPONENT_RETRY_BASE_MS = 2000;
export const COMPONENT_RETRY_FACTOR = 4;

export function componentRetryDelayMs(failures) {
  const count = Math.max(1, Math.floor(Number(failures) || 0));
  return COMPONENT_RETRY_BASE_MS * COMPONENT_RETRY_FACTOR ** (count - 1);
}

/** Record one load failure and the earliest time its retry is allowed. */
export function noteComponentFailure(failures, now) {
  const next = Math.max(0, Math.floor(Number(failures) || 0)) + 1;
  return {
    failures: next,
    retryAt: Number(now) + componentRetryDelayMs(next),
  };
}

/**
 * Whether components may load ahead of need: with room below the budget for
 * what they took when last evicted (`bytes`), or they would load and be
 * evicted in turn.
 */
export function componentPrefetchFits(totalBytes, budgetBytes, bytes) {
  return totalBytes + (bytes || 0) < budgetBytes * 0.9;
}

/** A failed tier becomes eligible again only below the cap, once its backoff elapsed. */
export function componentRetryDue(now, failures, retryAt) {
  const count = Math.max(0, Math.floor(Number(failures) || 0));
  return count < COMPONENT_MAX_FAILURES && Number(now) >= Number(retryAt);
}

/**
 * Run one component-GLB load lifecycle (decode -> uploadBudget -> apply).
 * Captures `renderer` and `signal` at the start and stops without touching
 * `b.scene.componentTier` whenever either has changed, so an unloaded and
 * reloaded board never has its tier clobbered or parts drawn twice.
 */
export async function runComponentLoad({
  b,
  path,
  isSessionActive,
  isSystemAborted = () => false,
  decode,
  awaitUploadBudget,
  applyDecoded,
  now = () => performance.now(),
}) {
  const renderer = b.renderer;
  const signal = b.abort?.signal ?? null;
  if (!path || !renderer || b.scene.componentTier !== "idle") return false;
  const stillCurrent = () => (
    isSessionActive()
    && b.renderer === renderer
    && !renderer.disposed
    && (b.abort?.signal ?? null) === signal
    && !signal?.aborted
  );
  b.scene.componentTier = "loading";
  let decoded;
  try {
    decoded = await decode(signal);
    if (!stillCurrent()) return false;
    if (!decoded) {
      b.scene.componentTier = "idle";
      return false;
    }
  } catch (error) {
    if (!stillCurrent()) return false;
    if (isSystemAborted()) {
      b.scene.componentTier = "idle";
      return false;
    }
    const retry = noteComponentFailure(b.scene.componentFailures, now());
    b.scene.componentFailures = retry.failures;
    b.scene.componentRetryAt = retry.retryAt;
    b.scene.componentTier = "failed";
    throw error;
  }
  await awaitUploadBudget(decoded, renderer);
  if (!stillCurrent()) return false;
  b.scene.componentTier = "loaded";
  b.scene.componentFailures = 0;
  b.scene.componentRetryAt = 0;
  applyDecoded(decoded, renderer);
  return true;
}
