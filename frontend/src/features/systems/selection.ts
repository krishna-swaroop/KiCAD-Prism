/** What is selected, as the address has it: `obc`, `obc/J4`, `l3`, `l3,l4`, `h1`, `h1/w2,w5`. Every view shows it in its own way. */
import { usedIds, type DocumentHarness, type SystemDocument } from "./api";
import { endsOf, linkOf } from "./harness/stretches";

const harnessOf = (document: SystemDocument, id: string) => document.harnesses?.find((h) => h.id === id);
const itemIds = (h: DocumentHarness) => new Set([h.ends, h.nodes, h.bundles, h.wires, h.cables].flatMap((list) => (list ?? []).map((x) => x.id)));
const isLink = (document: SystemDocument, id: string) => document.connections?.some((c) => c.id === id && c.kind === "link") ?? false;

/** `selected` without what is no longer there. */
export function existing(document: SystemDocument, selected: string | null): string | null {
  if (!selected) return null;
  const used = usedIds(document);
  for (const id of document.retiredIds ?? []) used.delete(id);
  const [first, ...rest] = selected.split("/");
  const harness = harnessOf(document, first);
  if (harness && rest.length) {
    const own = itemIds(harness);
    const kept = rest.join("/").split(",").filter((id) => own.has(id));
    return kept.length ? `${first}/${kept.join(",")}` : first;
  }
  if (selected.startsWith("sug:")) return selected;
  if (rest.length) return used.has(first) ? selected : null;
  return selected.split(",").filter((id) => used.has(id)).join(",") || null;
}

/** The same thing on the Sheet: a wire is the link it is for, a harness's connector the one it plugs into. */
export function onSheet(document: SystemDocument, selected: string | null): string | null {
  if (!selected) return null;
  const [first, rest] = [selected.split("/")[0], selected.split("/").slice(1).join("/")];
  const harness = harnessOf(document, first);
  if (!harness) return selected.split(",").every((id) => document.patches?.some((p) => p.id === id)) ? null : selected;
  if (!rest) return [...new Set(harness.links.map((s) => s.link))].join(",") || null;
  const ids = rest.split(",");
  const end = ids.length === 1 ? harness.ends?.find((e) => e.id === ids[0]) : undefined;
  if (end) return end.occ ? `${end.occ}/${end.conn}` : null;
  const wires = (harness.wires ?? []).filter((w) => [w.id, w.cable, w.twist].some((id) => id !== undefined && ids.includes(id)));
  const joined = new Set(wires.flatMap((w) => [`${w.a.at} ${w.b.at}`, `${w.b.at} ${w.a.at}`]));
  const links = harness.links.filter((s) => {
    const [a, b] = endsOf(document, { ends: harness.ends ?? [] }, s);
    return a && b && joined.has(`${a.id} ${b.id}`);
  });
  return [...new Set(links.map((s) => s.link))].join(",") || null;
}

/** The same thing in 3D, which shows one thing or what is picked in one harness. */
export const in3d = (selected: string | null): string | null => (selected && !selected.includes("/") && selected.includes(",") ? null : selected);

/** Where the Harness tab was left. */
export interface HarnessPlace { harness: string | null; hview: string | null; scale: string | null; selected: string | null }

/** Where the Harness tab opens: on what is selected, else where it was left. */
export function inHarness(document: SystemDocument, selected: string | null, last: HarnessPlace | undefined): HarnessPlace {
  const left = last && (last.harness === null || harnessOf(document, last.harness)) ? { ...last, selected: existing(document, last.selected) } : { harness: null, hview: null, scale: null, selected: null };
  const at = (harness: string, item: string): HarnessPlace => ({ ...left, harness, hview: left.hview === "parts" || left.hview === "notes" ? null : left.hview, selected: `${harness}/${item}` });
  // Back with what the harness had selected, or with nothing else.
  if (left.harness && left.selected && onSheet(document, left.selected) === selected) return left;
  if (!selected) return { ...left, selected: null };
  const [first, ...rest] = selected.split("/");
  const harness = harnessOf(document, first);
  if (harness && rest.length) {
    const items = rest.join("/");
    const laid = harness.bundles?.some((b) => b.id === items) || harness.nodes?.some((n) => n.id === items && n.kind === "branch");
    return laid ? { ...at(first, items), hview: "layout" } : at(first, items);
  }
  if (harness) return left.harness === first ? { ...left, selected: null } : { harness: null, hview: null, scale: null, selected };
  const ids = selected.split(",");
  if (ids.every((id) => isLink(document, id) || document.patches?.some((p) => p.id === id))) return { harness: null, hview: null, scale: null, selected };
  if (rest.length) {
    const plugged = (h: DocumentHarness | undefined) => h?.ends?.find((e) => e.occ && `${e.occ}/${e.conn}` === selected);
    const holder = [harnessOf(document, left.harness ?? ""), ...(document.harnesses ?? [])].find(plugged);
    if (holder) return at(holder.id, plugged(holder)!.id);
  }
  return { ...left, selected: null };
}

/** What a finding is mainly about, of everything it names: something in a harness, then a connection, then a pin's connector, then a board. */
export function subjectOf(document: SystemDocument, items: readonly string[]): string | null {
  const rank = (id: string) => {
    const [first, ...rest] = id.split("/");
    if (harnessOf(document, first)) return rest.length ? 0 : 4;
    if (linkOf(document, id) || document.subports?.some((s) => s.id === id) || document.exports?.some((x) => x.id === id) || document.patches?.some((p) => p.id === id)) return 1;
    return rest.length ? 2 : 3;
  };
  const known = items.map((id) => {
    const [occ, ...rest] = id.split("/");
    // A pin is shown on its connector.
    return rest.length > 1 && !harnessOf(document, occ) ? `${occ}/${rest.slice(0, -1).join("/")}` : id;
  }).filter((id) => existing(document, id));
  return known.sort((p, q) => rank(p) - rank(q))[0] ?? null;
}

/** Whether the panel still shows the same list: some were left out of several, each named `harness pin ids`. */
export function goesOn(was: string, now: string): boolean {
  const [before, after] = [was, now].map((shown) => { const at = shown.lastIndexOf(" "); return { on: shown.slice(0, at), ids: shown.slice(at + 1).split(",") }; });
  return was === now || (before.on === after.on && after.ids.length > 1 && after.ids.every((id) => before.ids.includes(id)));
}
