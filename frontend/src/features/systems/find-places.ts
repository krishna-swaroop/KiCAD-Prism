/** Connectors, patch connectors and bundles by what is written on them, for going to one from the bench. */
import { connectionName, connectorKey, type SystemDocument, type SystemView } from "./api";
import { endTitle } from "./harness/model";
import { endName } from "./sheet/rules";

export interface Place { /** What the page selects. */ id: string; label: string; about: string; kind: "Board" | "Device" | "Package" | "Mate" | "Link" | "Harness" | "Connector" | "Patch connector" | "Bundle" }

/** `CMD-J4`, `CMD J4` and `cmd.j4` are one. */
const words = (text: string) => text.toLowerCase().split(/[\s.\-/:]+/).filter(Boolean).join(" ");

const UNIT = { board: "Board", device: "Device", package: "Package" } as const;

/** The best first: the whole name first, then those it begins, then those a word of which it begins. */
export function findPlaces(document: SystemDocument, view: Pick<SystemView, "occurrences" | "harnesses">, query: string): Place[] {
  const asked = words(query);
  if (asked.length < 2) return [];
  const found: { rank: number; place: Place }[] = [];
  const offer = (place: Place, names: (string | null | undefined)[]) => {
    const ranks = names.flatMap((n) => { const w = words(n ?? ""); return w === asked ? [0] : w.startsWith(asked) ? [1] : ` ${w}`.includes(` ${asked}`) ? [2] : []; });
    if (ranks.length) found.push({ rank: Math.min(...ranks), place });
  };
  for (const o of view.occurrences) offer({ id: o.id, label: o.name, about: o.connectors.length === 1 ? "1 connector" : `${o.connectors.length} connectors`, kind: UNIT[o.kind] }, [o.name]);
  for (const c of document.connections ?? []) offer({ id: c.id, label: connectionName(c.id), about: `${endName(document, c.a)} – ${endName(document, c.b)}`, kind: c.kind === "mate" ? "Mate" : "Link" }, [connectionName(c.id)]);
  for (const o of view.occurrences) for (const c of o.connectors) offer({ id: connectorKey(o.id, c.name), label: c.name, about: o.name, kind: "Connector" }, [c.name, `${o.name} ${c.name}`]);
  for (const p of document.patches ?? []) offer({ id: p.id, label: p.name, about: `${p.pinCount} pins`, kind: "Patch connector" }, [p.name]);
  for (const h of view.harnesses) {
    const own = h.id.toUpperCase();
    offer({ id: h.id, label: h.name, about: `${h.wires?.length ?? 0} wires`, kind: "Harness" }, [h.name]);
    // What a harness's end plugs into is listed above; its own number is what its label says.
    for (const e of h.ends) offer({ id: `${h.id}/${e.id}`, label: `${own}-${e.designator}`, about: `${endTitle(e)} · ${h.name}`, kind: "Connector" }, [`${own} ${e.designator}`, e.designator]);
    for (const b of h.bundles) offer({ id: `${h.id}/${b.id}`, label: `${own}-${b.designator}`, about: [b.label, h.name].filter(Boolean).join(" · "), kind: "Bundle" }, [`${own} ${b.designator}`, b.designator, b.label]);
  }
  return found.sort((p, q) => p.rank - q.rank || p.place.label.localeCompare(q.place.label, undefined, { numeric: true })).map((f) => f.place);
}
