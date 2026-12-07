/**
 * Net tracking in the system 3D view: a net picked on one board lights the
 * system net it belongs to on every board, and the harness bundles whose
 * wires carry it (the board 3D tab's net highlight, across the system).
 */
import type { DesignSearchHit } from "@/lib/design-search";

import type { SystemNet, SystemView } from "../api";

/** The system net that board net `net` of occurrence `occ` belongs to; null when it joins nothing. */
export function systemNetOf(view: SystemView | undefined, occ: string, net: string): SystemNet | null {
  return view?.nets?.find((n) => n.nets.some((local) => local.occ === occ && local.net === net)) ?? null;
}

/** The viewer's emphasis set for `net`: its board nets on each drawn board (`bodiesOf` names an occurrence's drawn board(s)). */
export function emphasisSet(net: SystemNet, bodiesOf: (occ: string) => string | readonly string[] | null) {
  const members: { occurrence: string; net: string }[] = [];
  const seen = new Set<string>();
  for (const local of net.nets) {
    const resolved = bodiesOf(local.occ);
    const list = !resolved ? [] : typeof resolved === "string" ? [resolved] : resolved;
    for (const occurrence of list) {
      const key = `${occurrence}\0${local.net}`;
      if (seen.has(key)) continue;
      seen.add(key);
      members.push({ occurrence, net: local.net });
    }
  }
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

/** How well `name` matches `q` (lower case): 3 exact, 2 prefix, 1 contained, 0 none; a sheet path's last part counts. */
function nameScore(name: string, q: string): number {
  const s = name.toLowerCase();
  const bare = s.slice(s.lastIndexOf("/") + 1);
  if (s === q || bare === q) return 3;
  if (s.startsWith(q) || bare.startsWith(q)) return 2;
  return s.includes(q) ? 1 : 0;
}

/** The system nets matching `query` by name, label or any board net name, best first. */
export function searchSystemNets(view: SystemView | undefined, query: string, limit = 25): DesignSearchHit[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const wires = new Map<string, number>();
  for (const h of view?.harnesses ?? []) for (const w of h.wires) if (w.net) wires.set(w.net, (wires.get(w.net) ?? 0) + 1);
  const hits: DesignSearchHit[] = [];
  for (const net of view?.nets ?? []) {
    const score = Math.max(...[net.label, net.name ?? "", ...net.nets.map((local) => local.net)].map((n) => nameScore(n, q)));
    if (!score) continue;
    const boards = [...new Set(net.nets.map((local) => local.occ))];
    const count = wires.get(net.id) ?? 0;
    hits.push({ kind: "net", id: net.id, title: net.label, score,
      subtitle: [boards.join(" · "), count ? `${count} wire${count === 1 ? "" : "s"}` : ""].filter(Boolean).join(" · ") });
  }
  return hits.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title)).slice(0, limit);
}
