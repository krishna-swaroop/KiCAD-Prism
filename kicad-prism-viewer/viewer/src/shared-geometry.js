// Graphics memory that several boards draw from. Copies of one design in a
// system are separate boards (each with its own place, layers and lit nets),
// but their artwork is the same, and it is most of what a board holds: one
// copy uploads it, the others take the same buffers, and the last to let go
// destroys them.

export class SharedGeometry {
  constructor() {
    this.entries = new Map();
  }

  /** What was uploaded for `source` (the prepared arrays themselves are the identity), made with `upload` the first time. */
  take(source, upload) {
    let entry = this.entries.get(source);
    if (!entry) {
      entry = { uploaded: upload(), users: 0 };
      this.entries.set(source, entry);
    }
    entry.users += 1;
    return entry.uploaded;
  }

  /** One user of `source` is done with it. */
  release(source) {
    const entry = this.entries.get(source);
    if (!entry) return;
    entry.users -= 1;
    if (entry.users) return;
    this.entries.delete(source);
    for (const buffer of buffersOf(entry.uploaded)) buffer.destroy();
  }

  /** One user's share of `source`'s bytes: the shares of every user add up to what is held. */
  bytes(source) {
    const entry = this.entries.get(source);
    return entry ? buffersOf(entry.uploaded).reduce((sum, buffer) => sum + buffer.size, 0) / entry.users : 0;
  }
}

const buffersOf = ({ shapes, covers, fans, edges, cuts }) => [shapes, covers, fans, edges, cuts].filter(Boolean);

/**
 * `resource` for several users: `free` lets go of one user's hold, once, and
 * the last hold frees the resource. `again()` is another user's hold.
 */
export function sharedHold(resource, count = { holds: 0 }) {
  count.holds += 1;
  let freed = false;
  return {
    ...resource,
    again: () => sharedHold(resource, count),
    free() {
      if (freed) return;
      freed = true;
      count.holds -= 1;
      if (!count.holds) resource.free();
    },
  };
}
