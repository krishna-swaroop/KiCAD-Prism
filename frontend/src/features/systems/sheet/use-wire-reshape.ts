import { useState } from "react";

import type { ItemLayout } from "../api";
import { itemAt, snap, wireHandleAt, type Point, type SheetGeometry, type WireLayout } from "./geometry";

/** A press on a mate's mark, or on the run where a mate or harness link turns across. */
export interface WireGesture {
  kind: "wire";
  id: string;
  part: "mark" | "turn";
  from: Point;
  turnX: number;
  moved: boolean;
}

/**
 * Dragging a mate's shape on the sheet (cosmetic): its turn moves sideways, its mark slides along the wire.
 * The shape shows at once and stays until the record that stores it arrives.
 */
export function useWireReshape(revision: number, onReshape: (id: string, shape: WireLayout | null) => void) {
  const [held, setHeld] = useState<{ id: string; shape: WireLayout; revision: number } | null>(null);
  const shown = held && held.revision === revision ? held : null;

  return {
    /** The layout with the shape being dragged applied. */
    apply(layout: Record<string, ItemLayout> | undefined): Record<string, ItemLayout> | undefined {
      return shown ? { ...layout, [shown.id]: { ...layout?.[shown.id], ...shown.shape } } : layout;
    },
    /** The gesture a press at `at` starts, if it is on a mate's handle. */
    start(geometry: SheetGeometry, at: Point): WireGesture | null {
      const handle = wireHandleAt(geometry, at);
      const wire = handle ? [...geometry.wires, ...geometry.links].find((w) => w.id === handle.id) : undefined;
      return handle && wire ? { kind: "wire", id: handle.id, part: handle.part, from: at, turnX: wire.turnX, moved: false } : null;
    },
    drag(g: WireGesture, at: Point) {
      g.moved = true;
      const shape = g.part === "turn" ? { turnX: snap(g.turnX + at.x - g.from.x) } : { mark: { x: snap(at.x), y: snap(at.y) } };
      setHeld({ id: g.id, shape, revision });
    },
    finish(g: WireGesture) {
      if (g.moved && held) onReshape(g.id, held.shape);
    },
    /** Double-click on a reshaped mate: back to the shape the sheet draws by itself. */
    reset(geometry: SheetGeometry, layout: Record<string, ItemLayout> | undefined, at: Point) {
      const id = wireHandleAt(geometry, at)?.id ?? itemAt(geometry, at);
      if (id && layout?.[id] && [...geometry.wires, ...geometry.links].some((w) => w.id === id)) onReshape(id, null);
    },
  };
}
