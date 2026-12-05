/**
 * The Parts view's part assignment (F5): a BOM line's part goes to every item the line counts,
 * through the ops that own each kind, and the catalog's harness role ranks the parts offered.
 */
import type { AccessoryKind, DocumentHarness, ViewHarness, ViewHarnessBomLine } from "../api";

type Op = Record<string, unknown>;

const ACCESSORY_KINDS = new Set<string>(["backshell", "boot", "dust-cover", "lock", "seal", "cavity-plug"]);

/** The catalog harness roles that suit a BOM line kind; none for kinds the catalog doesn't mark. */
export const ROLES: Record<string, string[]> = {
  housing: ["housing"], contact: ["contact"], cable: ["cable"], wire: ["cable"],
  covering: ["sleeve", "heat-shrink", "tape"],
};


function unique<T>(items: T[]): T[] {
  return [...new Set(items)];
}

/** The ops that give every item on `line` the part `mpn` (null clears it where the kind allows). */
export function assignOps(harness: DocumentHarness, shown: ViewHarness, line: ViewHarnessBomLine, mpn: string | null): Op[] {
  const h = harness.id;
  const refs = unique(line.refs);
  const kind = line.kind;
  if (kind === "housing") return refs.map((end) => ({ op: "set-harness-end-parts", harness: h, end, housing: mpn }));
  if (kind === "contact") return contactOps(harness, shown, refs, line.mpn, mpn);
  if (ACCESSORY_KINDS.has(kind)) {
    return refs.map((end) => {
      const qty = harness.ends.find((e) => e.id === end)?.accessories?.find((a) => a.kind === kind)?.qty;
      return { op: "set-end-accessory", harness: h, end, kind: kind as AccessoryKind, mpn, ...(qty && mpn ? { qty } : {}) };
    });
  }
  if (kind === "splice") return refs.map((node) => ({ op: "set-harness-node", harness: h, node, mpn }));
  if (kind === "patch-plug") return refs.map((node) => ({ op: "set-harness-node", harness: h, node, plug: mpn }));
  if (kind === "patch-receptacle") return refs.map((node) => ({ op: "set-harness-node", harness: h, node, receptacle: mpn }));
  if (kind === "cable") return refs.map((cable) => ({ op: "set-cable", harness: h, cable, mpn }));
  if (kind === "covering") {
    return refs.flatMap((bundle) => {
      const covering = harness.bundles.find((b) => b.id === bundle)?.covering;
      return covering ? [{ op: "set-bundle-covering", harness: h, bundle, covering: { kind: covering.kind, ...(mpn ? { mpn } : {}) } }] : [];
    });
  }
  if (kind === "wire") {
    const segments = new Set(refs);
    return shown.wires.flatMap((w) => (w.segments.some((s) => segments.has(s.id)) ? [{ op: "set-wire", harness: h, id: w.id, type: mpn }] : []));
  }
  return [];
}

/** A contact line counts cavities: an end whose own contact is the line's part changes it, and so does each cavity that names it. */
function contactOps(harness: DocumentHarness, shown: ViewHarness, ends: string[], from: string | null, to: string | null): Op[] {
  return ends.flatMap((id) => {
    const end = harness.ends.find((e) => e.id === id);
    if (!end) return [];
    const ops: Op[] = [];
    if (end.contact === from) ops.push({ op: "set-harness-end-parts", harness: harness.id, end: id, contact: to });
    const wired = new Set((shown.ends.find((e) => e.id === id)?.cavities ?? []).flatMap((c) => (c.wire ? [c.number] : [])));
    for (const [cavity, part] of Object.entries(end.contacts ?? {})) {
      if (part === from && wired.has(cavity)) ops.push({ op: "set-cavity-contact", harness: harness.id, end: id, cavity, contact: to });
    }
    return ops;
  });
}

interface Candidate {
  mpn: string;
  extra_fields?: Record<string, unknown>;
}

/** Catalog parts for a line, those whose harness role suits it first; parts without an MPN left out. */
export function rankParts<T extends Candidate>(items: T[], kind: string): T[] {
  const roles = ROLES[kind];
  const fits = (item: T) => (roles?.includes(String(item.extra_fields?.harness_role ?? "")) ? 0 : 1);
  return items.filter((item) => item.mpn).sort((a, b) => fits(a) - fits(b));
}
