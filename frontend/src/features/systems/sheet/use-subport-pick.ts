import { useState } from "react";

import { connectorKey, type DocumentSubport } from "../api";
import { entryAt, type Point, type SheetGeometry } from "./geometry";

export interface Picked {
  occ: string;
  conn: string;
  /** Picked pin numbers, in pin order. */
  pins: string[];
  anchor: string;
}

interface Drag {
  occ: string;
  conn: string;
  from: string;
  base: string[];
}

/** The connector's pins in order, and which are free. */
function rowsOf(geometry: SheetGeometry, occ: string, conn: string) {
  const bus = geometry.buses.find((b) => b.occ === occ && b.conn === conn);
  const order = bus?.entries.map((e) => e.pin) ?? [];
  const free = new Set(bus?.entries.flatMap((e) => (e.subport ? [] : [e.pin])) ?? []);
  return { order, free };
}

/** The free pins from `a` to `b`, in pin order. */
function run(order: string[], free: Set<string>, a: string, b: string) {
  const [i, j] = [order.indexOf(a), order.indexOf(b)].sort((x, y) => x - y);
  return order.slice(i, j + 1).filter((n) => free.has(n));
}

/**
 * Grouping in the Select tool: a click picks one free pin, ⌘/Ctrl-click adds or drops one,
 * Shift-click or a drag picks a run of free pins (⌘-drag adds it); pins already in a sub-port are
 * skipped. With a sub-port selected, ⌘/Ctrl-click adds a free pin to it and drops a member.
 */
export function useSubportPick(canEdit: boolean, subports: DocumentSubport[], selected: string | null,
  onSelect: (id: string | null) => void, onSetPins: (id: string, pins: string[]) => void) {
  const [picked, setPicked] = useState<Picked | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);

  return {
    picked,
    clear: () => { setPicked(null); setDrag(null); },
    /** A press in the Select tool; true when it landed on a pin row. */
    press(geometry: SheetGeometry, at: Point, mods: { add: boolean; range: boolean }): boolean {
      const entry = entryAt(geometry, at);
      if (!entry) return false;
      const { order, free } = rowsOf(geometry, entry.occ, entry.conn);
      const editing = subports.find((s) => s.id === selected && s.occ === entry.occ && s.conn === entry.conn);
      if (editing && canEdit && mods.add) {
        if (entry.subport === editing.id) {
          if (editing.pins.length > 1) onSetPins(editing.id, editing.pins.filter((n) => n !== entry.pin));
        } else if (!entry.subport) {
          const pins = new Set([...editing.pins, entry.pin]);
          onSetPins(editing.id, order.filter((n) => pins.has(n)));
        } else onSelect(entry.subport);
        return true;
      }
      if (entry.subport) {
        setPicked(null);
        onSelect(entry.subport);
        return true;
      }
      onSelect(connectorKey(entry.occ, entry.conn));
      if (!canEdit) return true;
      const same = picked && picked.occ === entry.occ && picked.conn === entry.conn ? picked : null;
      let pins: Set<string>;
      if (mods.range && same) pins = new Set([...same.pins, ...run(order, free, same.anchor, entry.pin)]);
      else if (mods.add && same) {
        pins = new Set(same.pins);
        if (pins.has(entry.pin)) pins.delete(entry.pin);
        else pins.add(entry.pin);
      } else pins = new Set([entry.pin]);
      const base = mods.add && same ? same.pins : [];
      setPicked(pins.size ? { occ: entry.occ, conn: entry.conn, pins: order.filter((n) => pins.has(n)), anchor: mods.range && same ? same.anchor : entry.pin } : null);
      if (!mods.range) setDrag({ occ: entry.occ, conn: entry.conn, from: entry.pin, base });
      return true;
    },
    /** A drag over the same connector's rows picks the run from where it started. */
    move(geometry: SheetGeometry, at: Point) {
      if (!drag) return;
      const entry = entryAt(geometry, at);
      if (!entry || entry.occ !== drag.occ || entry.conn !== drag.conn) return;
      const { order, free } = rowsOf(geometry, drag.occ, drag.conn);
      const pins = new Set([...drag.base, ...run(order, free, drag.from, entry.pin)]);
      setPicked({ occ: drag.occ, conn: drag.conn, pins: order.filter((n) => pins.has(n)), anchor: drag.from });
    },
    release: () => setDrag(null),
    dragging: drag !== null,
  };
}
