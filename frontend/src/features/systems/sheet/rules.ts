/** What the sheet lets a wire join, and the short reason when it does not. The engine has the last word. */
import { STACK_THROUGH, connectionName, connectorKey, type ConnectionEnd, type ConnectionKind, type DocumentConnection, type SystemDocument, type ViewOccurrence } from "../api";

export interface RuleIndex {
  mountByConn: Map<string, string | null>;
  matesByConn: Map<string, DocumentConnection[]>;
  firstLinkByConn: Map<string, DocumentConnection>;
  pairByEnds: Map<string, DocumentConnection>;
  occName: Map<string, string>;
  subportName: Map<string, string>;
}

interface RuleContext {
  document: SystemDocument;
  occurrences: ViewOccurrence[];
  index?: RuleIndex;
}

const sameEnd = (a: ConnectionEnd, b: ConnectionEnd) =>
  a.occ === b.occ && a.conn === b.conn && (a.subport ?? null) === (b.subport ?? null);

const endPairKey = (a: ConnectionEnd, b: ConnectionEnd) =>
  `${a.occ}\u0000${a.conn}\u0000${a.subport ?? ""}\u0001${b.occ}\u0000${b.conn}\u0000${b.subport ?? ""}`;

/** Precomputed lookups for `refusal` so evaluating every pin end on a large sheet is O(1) per end. */
export function buildRuleIndex(document: SystemDocument, occurrences: ViewOccurrence[]): RuleIndex {
  const mountByConn = new Map<string, string | null>();
  for (const o of occurrences) {
    for (const c of o.connectors) mountByConn.set(connectorKey(o.id, c.name), c.mount);
  }
  const matesByConn = new Map<string, DocumentConnection[]>();
  const firstLinkByConn = new Map<string, DocumentConnection>();
  const pairByEnds = new Map<string, DocumentConnection>();
  for (const c of document.connections ?? []) {
    const ka = connectorKey(c.a.occ, c.a.conn);
    const kb = connectorKey(c.b.occ, c.b.conn);
    if (c.kind === "mate") {
      let la = matesByConn.get(ka);
      if (!la) { la = []; matesByConn.set(ka, la); }
      la.push(c);
      if (kb !== ka) {
        let lb = matesByConn.get(kb);
        if (!lb) { lb = []; matesByConn.set(kb, lb); }
        lb.push(c);
      }
    } else if (c.kind === "link") {
      if (!firstLinkByConn.has(ka)) firstLinkByConn.set(ka, c);
      if (!firstLinkByConn.has(kb)) firstLinkByConn.set(kb, c);
    }
    const forward = endPairKey(c.a, c.b);
    const reverse = endPairKey(c.b, c.a);
    if (!pairByEnds.has(forward)) pairByEnds.set(forward, c);
    if (!pairByEnds.has(reverse)) pairByEnds.set(reverse, c);
  }
  const occName = new Map<string, string>();
  for (const o of document.occurrences ?? []) occName.set(o.id, o.name);
  const subportName = new Map<string, string>();
  for (const s of document.subports ?? []) subportName.set(s.id, s.name);
  return { mountByConn, matesByConn, firstLinkByConn, pairByEnds, occName, subportName };
}

export function nameOf(document: SystemDocument, occ: string): string {
  return document.occurrences?.find((o) => o.id === occ)?.name ?? occ;
}

/** `Main J30`, or `Main J3 CAN` for a sub-port. */
export function endName(document: SystemDocument, end: ConnectionEnd, index?: RuleIndex): string {
  const occ = index ? (index.occName.get(end.occ) ?? end.occ) : nameOf(document, end.occ);
  const subport = end.subport
    ? (index ? index.subportName.get(end.subport) : document.subports?.find((s) => s.id === end.subport)?.name)
    : undefined;
  return [occ, end.conn, subport].filter(Boolean).join(" ");
}

/** Why `end` cannot start a wire of this kind, or finish the one from `from`; null when it can. */
export function refusal(kind: ConnectionKind, end: ConnectionEnd, from: ConnectionEnd | null, { document, occurrences, index }: RuleContext): string | null {
  const key = connectorKey(end.occ, end.conn);
  const connections = document.connections ?? [];
  const mount = index
    ? index.mountByConn.get(key)
    : occurrences.find((o) => o.id === end.occ)?.connectors.find((c) => c.name === end.conn)?.mount;
  const mates = index
    ? (index.matesByConn.get(key) ?? [])
    : connections.filter((c) => c.kind === "mate" && ((c.a.occ === end.occ && c.a.conn === end.conn) || (c.b.occ === end.occ && c.b.conn === end.conn)));
  // A board plugs into each side of a stack-through connector.
  const stacks = mount === STACK_THROUGH;
  const mate = mates.length > (stacks ? 1 : 0) ? mates[0] : undefined;
  if (mate && stacks) return `Both sides of ${end.conn} are mated`;
  if (mate) {
    const other = mate.a.occ === end.occ && mate.a.conn === end.conn ? mate.b : mate.a;
    return `${end.conn} is mated to ${endName(document, other, index)}${kind === "mate" ? " and is not stack-through" : ""}`;
  }
  if (kind === "mate") {
    if (end.subport) return "Mate whole connectors";
    const link = index
      ? index.firstLinkByConn.get(key)
      : connections.find((c) => c.kind === "link" && ((c.a.occ === end.occ && c.a.conn === end.conn) || (c.b.occ === end.occ && c.b.conn === end.conn)));
    if (link && !(stacks && !mates.length)) return `${end.conn} is used by ${connectionName(link.id)}`;
    if (mount === "cable") return `${end.conn} takes a cable`;
  }
  if (!from) return null;
  if (from.occ === end.occ && from.conn === end.conn) return "Same connector";
  if (kind === "mate" && from.occ === end.occ) return "Same board";
  const twice = index
    ? index.pairByEnds.get(endPairKey(from, end))
    : connections.find((c) => (sameEnd(c.a, from) && sameEnd(c.b, end)) || (sameEnd(c.b, from) && sameEnd(c.a, end)));
  return twice ? `${connectionName(twice.id)} already joins these` : null;
}

/** The free spot for a `w` × `h` block nearest below `at`, on the grid. */
export function clearSpot(at: { x: number; y: number }, size: { w: number; h: number }, taken: { x: number; y: number; w: number; h: number }[]) {
  const gap = 7.62;
  let { y } = at;
  for (let i = 0; i <= taken.length; i += 1) {
    const hit = taken.find((b) => at.x < b.x + b.w + gap && at.x + size.w + gap > b.x && y < b.y + b.h + gap && y + size.h + gap > b.y);
    if (!hit) break;
    y = hit.y + hit.h + gap;
  }
  return { x: at.x, y: Math.ceil(y / 1.27) * 1.27 };
}

/** The connector a selection names, when it is one. */
export function connectorOf(id: string | null): { occ: string; conn: string } | null {
  const slash = id?.startsWith("sug:") ? -1 : (id?.indexOf("/") ?? -1);
  return id && slash > 0 ? { occ: id.slice(0, slash), conn: id.slice(slash + 1) } : null;
}
