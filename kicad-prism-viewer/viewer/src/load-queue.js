// The boards of a system load a few at a time: each decodes in a pool of
// workers of its own, and ten pools at once finish later than ten in turn.
// Copies of one design wait for the first of them, whose decoded result they
// then read from the cache.

/** Boards that load at once: with MAX_LOWER_WORKERS each, about a worker per core. */
export const BOARDS_AT_ONCE = 3;

export class LoadQueue {
  constructor(atOnce = BOARDS_AT_ONCE) {
    this.atOnce = atOnce;
    this.waiting = [];
    this.running = 0;
    /** Designs loading, or loaded but not in the cache yet. */
    this.held = new Set();
  }

  /**
   * Run `task` in its turn. It may resolve to `{ stored }`, a promise `design`'s next load
   * has to wait for; the queue goes on to other designs meanwhile.
   */
  run(design, task) {
    return new Promise((resolve, reject) => {
      this.waiting.push({ design, task, resolve, reject });
      this.next();
    });
  }

  next() {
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
    let stored;
    try {
      stored = (await task())?.stored;
      resolve();
    } catch (error) {
      reject(error);
    }
    this.running -= 1;
    this.next();
    await Promise.resolve(stored).catch(() => undefined);
    this.held.delete(design);
    this.next();
  }
}
