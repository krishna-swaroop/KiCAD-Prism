/**
 * Net tracking in the system 3D view: a net picked on one board lights the
 * system net it belongs to on every board, and the harness bundles whose
 * wires carry it (the board 3D tab's net highlight, across the system).
 */
import type { SystemNet, SystemView } from "../api";

/** The system net that board net `net` of occurrence `occ` belongs to; null when it joins nothing. */
export function systemNetOf(view: SystemView | undefined, occ: string, net: string): SystemNet | null {
  return view?.nets?.find((n) => n.nets.some((local) => local.occ === occ && local.net === net)) ?? null;
}

/** The viewer's emphasis set for `net`: its board nets on each drawn board (`bodyOf` names the board). */
export function emphasisSet(net: SystemNet, bodyOf: (occ: string) => string | null) {
  const members = net.nets.flatMap((local) => {
    const occurrence = bodyOf(local.occ);
    return occurrence ? [{ occurrence, net: local.net }] : [];
  });
  return { key: net.id, members };
}

/** Each harness's bundles that carry `net`, as `harness/bundle` ids. */
export function bundlesOn(view: SystemView | undefined, net: string): Set<string> {
  const out = new Set<string>();
  for (const h of view?.harnesses ?? []) {
    const wires = new Set<string>();
    for (const w of h.wires) if (w.net === net) wires.add(w.id);
    for (const b of h.bundles) if (b.wires.some((w) => wires.has(w))) out.add(`${h.id}/${b.id}`);
  }
  return out;
}

/** Each harness's wires on `net`, as `harness/wire` ids. */
export function wiresOn(view: SystemView | undefined, net: string): Set<string> {
  const out = new Set<string>();
  for (const h of view?.harnesses ?? []) for (const w of h.wires) if (w.net === net) out.add(`${h.id}/${w.id}`);
  return out;
}

/** `#rrggbb` as the RGBA a tube takes. */
export function hexColor(hex: string): [number, number, number, number] | null {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  return m ? [parseInt(m[1], 16) / 255, parseInt(m[2], 16) / 255, parseInt(m[3], 16) / 255, 1] : null;
}
