/** What an edit takes along besides what it was asked to take. */
import type { SystemDocument } from "../api";

const COUNTED = [
  ["link", (d: SystemDocument) => (d.connections ?? []).filter((c) => c.kind === "link").length],
  ["mate", (d: SystemDocument) => (d.connections ?? []).filter((c) => c.kind === "mate").length],
  ["export", (d: SystemDocument) => d.exports?.length ?? 0],
  ["sub-port", (d: SystemDocument) => d.subports?.length ?? 0],
  ["wire", (d: SystemDocument) => (d.harnesses ?? []).reduce((n, h) => n + (h.wires?.length ?? 0), 0)],
  ["bundle", (d: SystemDocument) => (d.harnesses ?? []).reduce((n, h) => n + (h.bundles?.length ?? 0), 0)],
] as const;

/** `3 links, 2 bundles`, or null when nothing else went. `chosen` are the ids that were asked for. */
export function losses(before: SystemDocument, after: SystemDocument, chosen: readonly string[] = []): string | null {
  const own = (word: string) => chosen.filter((id) => (word === "export" ? before.exports?.some((x) => x.id === id) : word === "sub-port" ? before.subports?.some((s) => s.id === id)
    : before.connections?.some((c) => c.id === id && c.kind === word))).length;
  return COUNTED.flatMap(([word, count]) => {
    const n = count(before) - count(after) - own(word);
    return n > 0 ? [`${n} ${word}${n === 1 ? "" : "s"}`] : [];
  }).join(", ") || null;
}
