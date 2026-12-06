import { useState } from "react";

import type { ItemLayout } from "../api";
import { resizeAt, snap, type Point, type SheetGeometry } from "./geometry";

/** A press on an item or block to move it, or on a block's or sheet's corner to resize it. */
export type ItemGesture =
  | { kind: "move"; id: string; from: Point; origin: Point; moved: boolean }
  | { kind: "resize"; id: string; from: Point; origin: { w: number; h: number }; moved: boolean };

/**
 * Moving and resizing items on the sheet. The new place or size shows at once and stays until
 * the record that stores it arrives.
 */
export function useItemDrag(revision: number, slop: number, onMove: (id: string, at: Point) => void,
  onResize: (id: string, size: { w: number; h: number } | null) => void) {
  const [held, setHeld] = useState<{ id: string; at?: Point; size?: { w: number; h: number }; revision: number } | null>(null);
  const shown = held && held.revision === revision ? held : null;

  return {
    /** The layout with the item being dragged applied. */
    apply(layout: Record<string, ItemLayout> | undefined): Record<string, ItemLayout> | undefined {
      return shown ? { ...layout, [shown.id]: { ...layout?.[shown.id], ...shown.at, ...shown.size } } : layout;
    },
    /** The resize a press at `at` starts, if it is on a harness block's or package sheet's corner. */
    resizeAt(geometry: SheetGeometry, at: Point): ItemGesture | null {
      const box = resizeAt(geometry, at);
      return box ? { kind: "resize", id: box.id, from: at, origin: { w: box.w, h: box.h }, moved: false } : null;
    },
    /** A double click on a corner sets the size back to what the ports need; true when it did. */
    reset(geometry: SheetGeometry, at: Point): boolean {
      const box = resizeAt(geometry, at);
      if (box) onResize(box.id, null);
      return box !== null;
    },
    /** Follow the pointer once it has gone past `slop` screen pixels. */
    drag(g: ItemGesture, at: Point, zoom: number) {
      const dx = at.x - g.from.x;
      const dy = at.y - g.from.y;
      if (!g.moved && Math.hypot(dx, dy) * zoom < slop) return;
      g.moved = true;
      setHeld(g.kind === "move"
        ? { id: g.id, at: { x: snap(g.origin.x + dx), y: snap(g.origin.y + dy) }, revision }
        : { id: g.id, size: { w: snap(Math.max(0, g.origin.w + dx)), h: snap(Math.max(0, g.origin.h + dy)) }, revision });
    },
    /** Store the drag; a resize stores what is drawn, the size dragged to grown to what the ports need. */
    finish(g: ItemGesture, geometry: SheetGeometry) {
      if (!g.moved || !shown) return;
      if (g.kind === "move" && shown.at) onMove(g.id, shown.at);
      if (g.kind === "resize") {
        const box = geometry.blocks.find((b) => b.id === g.id) ?? geometry.items.find((i) => i.id === g.id);
        if (box) onResize(g.id, { w: box.w, h: box.h });
      }
    },
  };
}
