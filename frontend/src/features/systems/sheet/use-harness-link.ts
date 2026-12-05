import { useState } from "react";

import { connectorKey, snap } from "../api";
import { portAt, type BlockPort, type Source } from "./blocks";
import { itemAt, sourceAt, type Point, type SheetGeometry, type Side } from "./geometry";

type Held = { source: Source } | { port: BlockPort };

function pinKey(pin: { occ: string; conn: string } | null): string | null {
  return pin ? connectorKey(pin.occ, pin.conn) : null;
}

function portKey(port: BlockPort | null): string | null {
  return port ? `${port.harness}/${port.end}` : null;
}

/**
 * The Harness tool (D-H1): a click on empty sheet places a block; a source (pin, sub-port branch or export)
 * and a port, in either order, by click-click or drag, bind that port.
 */
export function useHarnessLink(active: boolean, canEdit: boolean, onBind: (harness: string, end: string, source: Source) => void,
  onAddHarness: (at: Point) => void) {
  const [held, setHeld] = useState<Held | null>(null);
  const from = active ? held : null;

  /** Bind when one side is a port and the other a source; true when it did. */
  const link = (start: Held, port: BlockPort | null, source: Source | null) => {
    if ("port" in start && source) onBind(start.port.harness, start.port.end, source);
    else if ("source" in start && port) onBind(port.harness, port.end, start.source);
    else return false;
    return true;
  };

  return {
    from,
    /** A press with the tool; true when it was used. */
    press(geometry: SheetGeometry, at: Point): boolean {
      if (!active || !canEdit) return false;
      const port = portAt(geometry.blocks, at);
      const source = port ? null : sourceAt(geometry, at);
      if (from) {
        link(from, port, source);
        setHeld(null);
        return true;
      }
      if (port) setHeld({ port });
      else if (source) setHeld({ source });
      else if (!itemAt(geometry, at)) onAddHarness({ x: snap(at.x), y: snap(at.y) });
      else return false;
      return true;
    },
    /** A release: binds when the press started on the other kind of end. */
    release(geometry: SheetGeometry, at: Point) {
      if (!from) return;
      const port = portAt(geometry.blocks, at);
      if (link(from, port, port ? null : sourceAt(geometry, at))) setHeld(null);
    },
    /** What the cursor is over, where a wire in progress starts, and the keys to highlight. */
    hover(geometry: SheetGeometry, cursor: Point | null) {
      const port = active && cursor ? portAt(geometry.blocks, cursor) : null;
      const source = active && cursor && !port ? sourceAt(geometry, cursor) : null;
      const start: { end: Point; side: Side } | null = from
        ? ("port" in from ? { end: from.port.at, side: from.port.side } : from.source)
        : null;
      const target: { end: Point; side: Side } | null = port ? { end: port.at, side: port.side } : source;
      return {
        start, target,
        hotPin: pinKey(source) ?? (from && "source" in from ? pinKey(from.source) : null),
        hotPort: portKey(port) ?? (from && "port" in from ? portKey(from.port) : null),
      };
    },
  };
}

export { pinKey };
