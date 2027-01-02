// The boards of a system load a few at a time: each decodes in a pool of
// workers of its own, and ten pools at once finish later than ten in turn.
// Copies of one design wait for the first of them, whose artwork they then share.

/** Boards that load at once: with MAX_LOWER_WORKERS each, about a worker per core. */
export const BOARDS_AT_ONCE = 3;

export class LoadQueue {
  constructor(atOnce = BOARDS_AT_ONCE) {
    this.atOnce = atOnce;
    this.waiting = [];
    this.running = 0;
    /** Designs loading. */
    this.held = new Set();
    this.paused = false;
    this.cancelled = false;
  }

  /** Run `task` in its turn: after any other load of `design`. */
  run(design, task) {
    if (this.cancelled) return Promise.resolve();
    return new Promise((resolve, reject) => {
      this.waiting.push({ design, task, resolve, reject });
      this.next();
    });
  }

  /** Pause starting new queued tasks (e.g. while the 3D tab is hidden). */
  pause() {
    this.paused = true;
  }

  /** Resume starting queued tasks when the view becomes visible again. */
  resume() {
    if (!this.paused) return;
    this.paused = false;
    this.next();
  }

  /** Drop all queued tasks on unmount/dispose without starting them. */
  cancel() {
    this.cancelled = true;
    const dropped = this.waiting.splice(0);
    for (const entry of dropped) entry.resolve();
  }

  next() {
    if (this.paused || this.cancelled) return;
    while (this.running < this.atOnce) {
      const at = this.waiting.findIndex(({ design }) => !this.held.has(design));
      if (at < 0) return;
      const [entry] = this.waiting.splice(at, 1);
      void this.start(entry);
    }
  }

  async start({ design, task, resolve, reject }) {
    this.running += 1;
    this.held.add(design);
    try {
      await task();
      resolve();
    } catch (error) {
      reject(error);
    }
    this.running -= 1;
    this.held.delete(design);
    this.next();
  }
}
