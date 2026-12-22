// The mark on the camera's pivot while it pans or orbits. It is an SVG over
// the canvas: it cannot be picked, no canvas read holds it, and it fades
// without the scene drawing again.

const HOLD_MS = 300;
const FADE_MS = 400;

/** How visible the mark is `idleMs` after the last pan or orbit. */
export function pivotMarkerOpacity(idleMs) {
  if (!(idleMs < HOLD_MS + FADE_MS)) return 0;
  return idleMs <= HOLD_MS ? 1 : 1 - (idleMs - HOLD_MS) / FADE_MS;
}

export class PivotMarker {
  constructor(element) {
    this.element = element;
    this.movedAt = -Infinity;
    if (element) element.toggleAttribute("hidden", true);
  }

  /** The camera panned or orbited. */
  show(now) {
    this.movedAt = now;
  }

  /**
   * Place the mark for this frame. `held` keeps it while the pointer stays
   * down; `project` gives the pivot's place in CSS pixels, or null, and is
   * asked only while the mark shows.
   */
  update(now, held, project) {
    if (!this.element || this.movedAt === -Infinity) return;
    if (held) this.movedAt = Math.max(this.movedAt, now);
    const opacity = pivotMarkerOpacity(now - this.movedAt);
    const at = opacity > 0 ? project() : null;
    this.element.toggleAttribute("hidden", !at);
    if (opacity === 0) this.movedAt = -Infinity;
    if (!at) return;
    this.element.style.opacity = String(opacity);
    this.element.style.transform = `translate(${at.x}px, ${at.y}px)`;
  }
}
