/** Parts bought with their wires: a pre-wired connector, or a ready-made cable with a connector at both ends. */
import { listComponents, readPinout } from "@/components/workspace/catalog-client";

import type { Op, Pinout, PinoutWire, ViewCable, ViewEnd, ViewHarness, ViewWire } from "../api";
import { mm, setItems, sizeText } from "./model";

/** `4 × 28 AWG, 300 mm`. */
export function pinoutText({ wires, lengthMm }: Pinout): string {
  const sizes = new Map<string, number>();
  for (const w of wires) { const size = sizeText(w.awg, w.mm2) ?? ""; sizes.set(size, (sizes.get(size) ?? 0) + 1); }
  const counted = [...sizes].map(([size, n]) => (size ? `${n} × ${size}` : n === 1 ? "1 wire" : `${n} wires`));
  return [...counted, ...(lengthMm ? [`${mm(lengthMm)} mm`] : [])].join(", ");
}

type Match = [ViewWire, PinoutWire];
const same = (x?: string | null, y?: string | null) => (x ?? "").trim().toLowerCase() === (y ?? "").trim().toLowerCase();
/** Each wire of a pinout once, for the first wire `is` finds it for. */
function match(wires: ViewWire[], pinout: Pinout, is: (w: ViewWire, p: PinoutWire) => boolean): Match[] {
  const left = [...pinout.wires];
  return wires.flatMap((w) => { const at = left.findIndex((p) => is(w, p)); return at < 0 ? [] : [[w, left.splice(at, 1)[0]] as Match]; });
}

/** The wires on a pre-wired connector, each with the one of the pinout it is. */
export const onEnd = (h: ViewHarness, end: ViewEnd, pinout: Pinout): Match[] => (
  match(h.wires.filter((w) => !w.cable), pinout, (w, p) => [w.a, w.b].find((e) => e.at === end.id)?.cavity === p.pin));

/** The same for a ready-made cable's. Its pinout may be written from either end: the way more wires agree with counts. */
export function inCable(h: ViewHarness, cable: ViewCable, pinout: Pinout): Match[] {
  const cores = h.wires.filter((w) => w.cable === cable.id && w.core !== "S");
  const first = cores[0]?.a.at;
  const way = (turned: boolean) => match(cores, pinout, (w, p) => {
    const [x, y] = (w.a.at === first) === turned ? [w.b, w.a] : [w.a, w.b];
    return !!y.cavity && x.cavity === p.pin && y.cavity === p.to;
  });
  const [straight, turned] = [way(false), way(true)];
  // A crossed pair agrees either way round, and then its colours tell.
  const alike = (found: Match[]) => found.filter(([w, p]) => !p.color || (same(w.color, p.color) && same(w.stripe, p.stripe))).length;
  return turned.length > straight.length || (turned.length === straight.length && alike(turned) > alike(straight)) ? turned : straight;
}

/** The ops that give wires the colours of their part. Their size is the part's while they have none of their own. */
const looks = (h: ViewHarness, found: Match[], whole: boolean): Op[] => found.map(([w, p]) => (
  setItems(h, "wires", [w.id], { ...(p.color ? { color: p.color, stripe: p.stripe ?? null } : {}), awg: null, mm2: null, part: null, ...(whole ? { lengthMm: null } : {}) })));

export async function findPinout(mpn: string): Promise<Pinout | null> {
  const { items } = await listComponents(new URLSearchParams({ q: mpn, page_size: "20" }));
  const part = items.find((c) => c.mpn?.toLowerCase() === mpn.toLowerCase());
  const pinout = part && await readPinout(part.id);
  return pinout?.wires.length ? pinout : null;
}

/** The ops that make `mpn` the part of a pre-wired connector or a ready-made cable, and its wires the part's. Without a
 *  pinout the part is chosen all the same. */
export function boughtOps(h: ViewHarness, item: { end: ViewEnd } | { cable: ViewCable }, mpn: string | null, pinout: Pinout | null): Op[] {
  const set = "end" in item ? setItems(h, "ends", [item.end.id], { part: mpn }) : setItems(h, "cables", [item.cable.id], { part: mpn });
  if (!pinout) return [set];
  return [set, ..."end" in item ? looks(h, onEnd(h, item.end, pinout), false) : looks(h, inCable(h, item.cable, pinout), !!pinout.lengthMm)];
}
