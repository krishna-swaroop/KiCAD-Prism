/** What the sheet lets a wire join, and the short reason when it does not. The engine has the last word. */
import { STACK_THROUGH, connectionName, type ConnectionEnd, type ConnectionKind, type SystemDocument, type ViewOccurrence } from "../api";

interface RuleContext {
  document: SystemDocument;
  occurrences: ViewOccurrence[];
}

const sameEnd = (a: ConnectionEnd, b: ConnectionEnd) =>
  a.occ === b.occ && a.conn === b.conn && (a.subport ?? null) === (b.subport ?? null);

export function nameOf(document: SystemDocument, occ: string): string {
  return document.occurrences?.find((o) => o.id === occ)?.name ?? occ;
}

/** `Main J30`, or `Main J3 CAN` for a sub-port. */
export function endName(document: SystemDocument, end: ConnectionEnd): string {
  const subport = end.subport ? document.subports?.find((s) => s.id === end.subport)?.name : undefined;
  return [nameOf(document, end.occ), end.conn, subport].filter(Boolean).join(" ");
}

/** Why `end` cannot start a wire of this kind, or finish the one from `from`; null when it can. */
export function refusal(kind: ConnectionKind, end: ConnectionEnd, from: ConnectionEnd | null, { document, occurrences }: RuleContext): string | null {
  const connections = document.connections ?? [];
  const here = (e: ConnectionEnd) => e.occ === end.occ && e.conn === end.conn;
  const mount = occurrences.find((o) => o.id === end.occ)?.connectors.find((c) => c.name === end.conn)?.mount;
  const mates = connections.filter((c) => c.kind === "mate" && (here(c.a) || here(c.b)));
  // A board plugs into each side of a stack-through connector.
  const stacks = mount === STACK_THROUGH;
  const mate = mates.length > (stacks ? 1 : 0) ? mates[0] : undefined;
  if (mate && stacks) return `Both sides of ${end.conn} are mated`;
  if (mate) {
    const other = mate.a.occ === end.occ && mate.a.conn === end.conn ? mate.b : mate.a;
    return `${end.conn} is mated to ${endName(document, other)}${kind === "mate" ? " and is not stack-through" : ""}`;
  }
  if (kind === "mate") {
    if (end.subport) return "Mate whole connectors";
    const link = connections.find((c) => c.kind === "link" && [c.a, c.b].some((e) => e.occ === end.occ && e.conn === end.conn));
    if (link && !(stacks && !mates.length)) return `${end.conn} is used by ${connectionName(link.id)}`;
    if (mount === "cable") return `${end.conn} takes a cable`;
  }
  if (!from) return null;
  if (from.occ === end.occ && from.conn === end.conn) return "Same connector";
  if (kind === "mate" && from.occ === end.occ) return "Same board";
  const twice = connections.find((c) => (sameEnd(c.a, from) && sameEnd(c.b, end)) || (sameEnd(c.b, from) && sameEnd(c.a, end)));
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
