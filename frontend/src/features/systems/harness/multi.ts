/** Wire gauges offered, AWG. */
export const GAUGES = [16, 18, 20, 22, 24, 26, 28, 30];

/** Several wires selected at once, as one item: `w1+w2+w3`. */
export const SEP = "+";

/** The wires an item names: a multi-wire item's, or a single wire, or none. */
export function wiresOf(item: string | null, wires: { id: string }[]): string[] {
  if (!item) return [];
  const ids = item.split(SEP);
  return ids.every((id) => wires.some((w) => w.id === id)) ? ids : [];
}

/** The item after a modifier-click on `wire`: added to the selected wires, or taken out of them. */
export function toggleWire(item: string | null, wire: string, wires: { id: string }[]): string | null {
  const ids = wiresOf(item, wires);
  const next = ids.includes(wire) ? ids.filter((id) => id !== wire) : [...ids, wire];
  return next.length ? next.join(SEP) : null;
}

/** Whether a pointer or click event asks to add to the selection. */
export function adds(event: { metaKey: boolean; ctrlKey: boolean; shiftKey: boolean }): boolean {
  return event.metaKey || event.ctrlKey || event.shiftKey;
}
