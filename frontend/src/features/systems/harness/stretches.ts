/** The way a link takes through patch connectors, and which harness carries each part of it. */
import { endName } from "../sheet/rules";
import type { DocumentConnection, DocumentHarness, Half, HarnessEnd, Stretch, SystemDocument } from "../api";

/** What a stretch ends on: a connector, or a half of a patch connector. */
export type Stop = { occ: string; conn: string } | { patch: string; half: Half };

export const otherHalf = (half: Half): Half => (half === "a" ? "b" : "a");
export const stopKey = (s: Stop | HarnessEnd): string => ("patch" in s && s.patch ? `${s.patch}:${s.half}` : `${(s as HarnessEnd).occ}/${(s as HarnessEnd).conn}`);
export const stretchKey = (s: Stretch) => `${s.link}/${s.from ?? ""}/${s.to ?? ""}`;
export const sameStretch = (p: Stretch, q: Stretch) => stretchKey(p) === stretchKey(q);
/** An op may name a whole link by its id alone. */
export const asStretch = (s: Stretch | string): Stretch => (typeof s === "string" ? { link: s } : s);
export const stretch = (link: string, from?: string | null, to?: string | null): Stretch => ({ link, ...(from ? { from } : {}), ...(to ? { to } : {}) });

/** The two stops of a stretch, or null when the link does not go that way. */
export function stopsOf(link: Pick<DocumentConnection, "a" | "b" | "through">, s: Stretch): [Stop, Stop] | null {
  const way = link.through ?? [];
  const [i, j] = [s.from === undefined ? -1 : way.findIndex((t) => t.patch === s.from), s.to === undefined ? way.length : way.findIndex((t) => t.patch === s.to)];
  if ((s.from !== undefined && i < 0) || (s.to !== undefined && j < 0) || i >= j) return null;
  return [
    i < 0 ? { occ: link.a.occ, conn: link.a.conn } : { patch: way[i].patch, half: otherHalf(way[i].half) },
    j === way.length ? { occ: link.b.occ, conn: link.b.conn } : { patch: way[j].patch, half: way[j].half },
  ];
}

export const linkOf = (document: SystemDocument, id: string) => document.connections?.find((c) => c.id === id);
export const isCarried = (document: SystemDocument, link: string) => !!document.harnesses?.some((h) => h.links.some((s) => s.link === link));

/** The ends a stretch has in a harness, from the link's `a`. */
export function endsOf<E extends HarnessEnd>(document: SystemDocument, h: { ends: E[] }, s: Stretch): [E | undefined, E | undefined] {
  const link = linkOf(document, s.link);
  const stops = link && stopsOf(link, s);
  const at = (stop: Stop) => h.ends.find((e) => (e.kind === "connector" || e.kind === "patch") && stopKey(e) === stopKey(stop));
  return stops ? [at(stops[0]), at(stops[1])] : [undefined, undefined];
}

/** The parts of links that no harness carries. */
export function freeStretches(document: SystemDocument): Stretch[] {
  const taken = new Set((document.harnesses ?? []).flatMap((h: DocumentHarness) => h.links.map(stretchKey)));
  return (document.connections ?? []).filter((c) => c.kind === "link").flatMap((c) => {
    const way = [undefined, ...(c.through ?? []).map((t) => t.patch), undefined];
    return way.slice(1).map((to, i) => stretch(c.id, way[i], to)).filter((s) => !taken.has(stretchKey(s)));
  });
}

/** What a stretch joins: `J1 – PC1`, by the names people gave. */
export function stretchName(document: SystemDocument, link: DocumentConnection | undefined, s: Stretch): string {
  const patch = (id: string) => document.patches?.find((p) => p.id === id)?.name ?? id;
  return link ? `${s.from ? patch(s.from) : endName(document, link.a)} – ${s.to ? patch(s.to) : endName(document, link.b)}` : "";
}
