/**
 * A system as its editor sees it: the server's document with the edits still on their way applied on top.
 *
 * An edit shows at once and is sent in order. It leaves the queue only when the server has stored it, or when
 * the author discards it: a failed save keeps it on screen and says so. Someone else's save in between is read
 * and the edit sent again on top of it, unless both changed the same thing: then the author says whose stays.
 *
 * Undo puts back only what this author's edit changed, and refuses once someone else has changed it since.
 */
import { ApiHttpError } from "@/lib/api";
import { registerModuleCacheReset } from "@/lib/module-caches";

import { addedHarness, applyHarnessOp, applyPatchOp, harnessParts, renumbered, undoHarnessOps, type HarnessChange } from "./harness/edits";
import { applyPlacingOp, placingParts, undoPlacingOps, unplaced, type PlacingList } from "./placing";
import { applyOps, nextId, readSystem, usedIds, type DocumentPatch, type Op, type Through, type SystemDocument, type SystemRecord } from "./api";

type ListName = "occurrences" | "connections" | "subports" | "exports" | "patches";
type Item = { id: string } & Record<string, unknown>;

/** One thing an edit changed: an item, its layout, or a remembered key. */
interface Change {
  list: ListName | HarnessChange["list"] | PlacingList | "layout" | "savers" | "stackThrough" | "acceptedFindings" | "dismissedSuggestions" | "dismissedSubportSuggestions";
  id: string;
  before: unknown;
  after: unknown;
}

const LISTS: ListName[] = ["occurrences", "subports", "patches", "connections", "exports"];
export const same = (a: unknown, b: unknown) => deepEqual(a, b);

/** Fast structural equality matching JSON.stringify object-key semantics without full-doc stringification. */
function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (a === null || b === null || typeof a !== "object" || typeof b !== "object") return false;
  const aArr = Array.isArray(a);
  if (aArr !== Array.isArray(b)) return false;
  if (aArr) {
    const ba = b as unknown[];
    if (a.length !== ba.length) return false;
    for (let i = 0; i < a.length; i += 1) if (!deepEqual(a[i], ba[i])) return false;
    return true;
  }
  const ao = a as Record<string, unknown>;
  const bo = b as Record<string, unknown>;
  const aKeys = Object.keys(ao);
  const bKeys = Object.keys(bo);
  let aDefined = 0;
  for (let i = 0; i < aKeys.length; i += 1) {
    const k = aKeys[i];
    if (ao[k] === undefined) continue;
    aDefined += 1;
    if (bo[k] === undefined || !deepEqual(ao[k], bo[k])) return false;
  }
  let bDefined = 0;
  for (let i = 0; i < bKeys.length; i += 1) if (bo[bKeys[i]] !== undefined) bDefined += 1;
  return aDefined === bDefined;
}

/** Every changeable thing in the document, by list and id. */
function parts(document: SystemDocument): Map<string, { list: Change["list"]; id: string; value: unknown }> {
  const out = new Map<string, { list: Change["list"]; id: string; value: unknown }>();
  const add = (list: Change["list"], id: string, value: unknown) => out.set(`${list}\u0000${id}`, { list, id, value });
  for (const list of LISTS) for (const item of document[list] ?? []) add(list, item.id, item);
  for (const part of harnessParts(document)) add(part.list, part.id, part.value);
  for (const part of placingParts(document)) add(part.list, part.id, part.value);
  for (const [id, value] of Object.entries(document.layout ?? {})) add("layout", id, value);
  for (const [key, saver] of Object.entries(document.savers ?? {})) add("savers", key, saver);
  for (const key of document.stackThrough ?? []) add("stackThrough", key, true);
  for (const f of document.acceptedFindings ?? []) add("acceptedFindings", f.key, { note: f.note, fingerprint: f.fingerprint });
  for (const key of document.dismissedSuggestions ?? []) add("dismissedSuggestions", key, true);
  for (const key of document.dismissedSubportSuggestions ?? []) add("dismissedSubportSuggestions", key, true);
  return out;
}

export function changesBetween(before: SystemDocument, after: SystemDocument): Change[] {
  const [a, b] = [parts(before), parts(after)];
  return [...new Set([...a.keys(), ...b.keys()])].flatMap((key) => {
    const [was, now] = [a.get(key), b.get(key)];
    const { list, id } = (was ?? now)!;
    return same(was?.value, now?.value) ? [] : [{ list, id, before: was?.value, after: now?.value }];
  });
}

const without = (value: Item, ...keys: string[]) => Object.fromEntries(Object.entries(value).filter(([k]) => !keys.includes(k)));

const ADD: Record<ListName, string> = {
  occurrences: "add-occurrence", connections: "connect", subports: "add-subport", exports: "export", patches: "add-patch",
};
const REMOVE: Record<ListName, string> = {
  occurrences: "remove-occurrence", connections: "disconnect", subports: "delete-subport", exports: "unexport", patches: "remove-patch",
};

/** The ops that turn an item from `from` into `to`, both present. */
function editOps(list: ListName, id: string, from: Item, to: Item): Op[] | null {
  const ops: Op[] = [];
  let left = Object.keys({ ...from, ...to }).filter((k) => !same(from[k], to[k]));
  const take = (key: string, op: Op) => {
    if (left.includes(key)) ops.push(op);
    left = left.filter((k) => k !== key);
  };
  if (list === "occurrences") {
    take("name", { op: "rename-occurrence", id, name: to.name });
    take("connectors", { op: "set-connectors", id, connectors: to.connectors });
    const [was, now] = [from.source, to.source] as Record<string, unknown>[];
    if (left.includes("source") && same({ ...was, follow: null }, { ...now, follow: null })) {
      take("source", { op: "set-follow", id, follow: now.follow === true });
    } else if (left.includes("source")) {
      take("source", { op: "accept-change", id, to: now.commit ?? now.revisionId ?? now.revision });
    }
  }
  if (list === "connections") {
    take("mapping", { op: "set-mapping", id, mapping: to.mapping ?? null });
    const mate = Object.fromEntries(left.filter((k) => k === "faces" || k === "gapMm").map((k) => [k, to[k] ?? null]));
    if (Object.keys(mate).length) ops.push({ op: "set-mate", id, ...mate });
    left = left.filter((k) => !(k in mate));
    take("testOnly", { op: "set-link", id, testOnly: to.testOnly ?? false });
    // Its way changes in two steps, around the harnesses that go it.
    left = left.filter((k) => k !== "through");
  }
  if (list === "patches") {
    const set = Object.fromEntries(left.filter((k) => k !== "pins").map((k) => [k, to[k] ?? null]));
    if ("pinCount" in set) set.pinCount = Math.max(from.pinCount as number, to.pinCount as number);
    if (Object.keys(set).length) ops.push({ op: "set-patch", id, set });
    left = [];
  }
  if (list === "subports") {
    take("name", { op: "rename-subport", id, name: to.name });
    take("pins", { op: "set-subport-pins", id, pins: to.pins });
  }
  if (list === "exports") take("name", { op: "rename-export", id, name: to.name });
  return left.length ? null : ops;
}

/** Puts back the way links take and the pins of patch connectors: `before` lets the harnesses go either way, `after`
 *  leaves only the way it was. */
function undoPatches(changes: Change[]): { before: Op[]; after: Op[] } {
  const [before, after]: [Op[], Op[]] = [[], []];
  const of = (list: ListName) => changes.filter((c) => c.list === list && c.before !== undefined);
  for (const c of of("connections")) {
    const [was, now] = [c.before, c.after].map((v) => (v as { through?: Through[] } | undefined)?.through ?? []);
    if (c.after === undefined || same(was, now)) continue;
    const both = [...was];
    for (const [i, t] of now.entries()) if (!was.some((x) => x.patch === t.patch)) both.splice(both.findIndex((x) => x.patch === now[i - 1]?.patch) + 1, 0, t);
    before.push({ op: "set-through", id: c.id, through: both });
    if (!same(both, was)) after.push({ op: "set-through", id: c.id, through: was });
  }
  for (const c of of("patches")) {
    const [was, now] = [c.before, c.after] as [DocumentPatch, DocumentPatch | undefined];
    const pins = Object.fromEntries([...new Set([...Object.keys(was.pins ?? {}), ...Object.keys(now?.pins ?? {})])]
      .filter((k) => !same(was.pins?.[k], now?.pins?.[k])).map((k) => [k, was.pins?.[k] ?? null]));
    if (Object.keys(pins).length) after.push({ op: "set-patch-pins", id: c.id, pins });
    if (now && now.pinCount > was.pinCount) after.push({ op: "set-patch", id: c.id, set: { pinCount: was.pinCount } });
  }
  return { before, after };
}

/** The ops that put back what `changes` changed, or null when `document` no longer holds what they left. */
export function undoOps(document: SystemDocument, changes: Change[]): Op[] | null {
  const now = parts(document);
  const ops: Op[] = [];
  const layout: Record<string, unknown> = {};
  const gone = new Set<string>();
  const ordered = (lists: ListName[], pick: (c: Change) => boolean) =>
    lists.flatMap((list) => changes.filter((c) => c.list === list && pick(c)));
  for (const c of changes) if (!same(now.get(`${c.list}\u0000${c.id}`)?.value, c.after)) return null;

  // A harness goes before the links it carries, and comes back after them.
  const harness = undoHarnessOps(changes.filter((c): c is HarnessChange => c.list.startsWith("harness")));
  ops.push(...harness.before);
  // Take out what depends on something before it, then put things back in the opposite order.
  const added = ordered(["connections", "exports", "subports", "occurrences"], (x) => x.before === undefined);
  // What a harness still holds waits until it has let go.
  const left = document.harnesses?.filter((h) => !harness.before.some((o) => o.id === h.id)) ?? [];
  const waits = added.some((c) => left.some((h) => h.links.some((s) => s.link === c.id)));
  const removals: Op[] = [];
  for (const c of added) {
    gone.add(c.id);
    removals.push({ op: REMOVE[c.list as ListName], id: c.id });
  }
  if (!waits) ops.push(...removals);
  for (const c of ordered(LISTS, (x) => x.after === undefined)) {
    const { pins, ...patch } = c.before as Item;
    ops.push({ op: ADD[c.list as ListName], ...(c.list === "patches" ? patch : { ...patch, ...(pins ? { pins } : {}) }), restore: true });
  }
  for (const c of ordered(LISTS, (x) => x.before !== undefined && x.after !== undefined)) {
    const edits = editOps(c.list as ListName, c.id, c.after as Item, c.before as Item);
    if (!edits) return null;
    ops.push(...edits);
  }
  const patches = undoPatches(changes);
  ops.push(...patches.before, ...harness.after, ...patches.after);
  if (waits) ops.push(...removals);
  for (const c of ordered(["patches"], (x) => x.before === undefined)) {
    gone.add(c.id);
    ops.push({ op: "remove-patch", id: c.id });
  }
  const savers = changes.filter((c) => c.list === "savers" && !(c.after !== undefined && gone.has(c.id.split("/")[0])));
  if (savers.length) ops.push({ op: "set-savers", items: Object.fromEntries(savers.map((c) => [c.id, c.before ?? null])) });
  const stacks = changes.filter((c) => c.list === "stackThrough" && !gone.has(c.id.split("/")[0]));
  if (stacks.length) ops.push({ op: "set-stack-through", items: Object.fromEntries(stacks.map((c) => [c.id, c.before === true])) });
  ops.push(...undoPlacingOps(changes, gone));
  for (const c of changes) if ((c.list === "sections" || c.list === "bodies") && c.before === undefined) gone.add(c.id);
  for (const id of harness.gone) gone.add(id);
  for (const c of changes) {
    if (c.list === "layout" && !gone.has(c.id) && !gone.has(c.id.split("/")[0])) layout[c.id] = c.before ?? null;
    if (c.list === "acceptedFindings") {
      ops.push(c.before ? { op: "accept-finding", key: c.id, ...(c.before as object) } : { op: "unaccept-finding", key: c.id });
    }
    if (c.list === "dismissedSuggestions") ops.push({ op: c.before ? "dismiss-suggestion" : "restore-suggestion", key: c.id });
    if (c.list === "dismissedSubportSuggestions") {
      ops.push({ op: c.before ? "dismiss-subport-suggestion" : "restore-suggestion", key: c.id });
    }
  }
  if (Object.keys(layout).length) ops.push({ op: "set-layout", items: layout });
  return ops;
}

/**
 * What `ops` will do to the document, for showing before the server has answered. It judges nothing: the server's
 * document replaces it. Ops only the engine can work out (accept-suggestions) show when they are stored.
 */
export function preview(document: SystemDocument, ops: Op[]): SystemDocument {
  const doc: SystemDocument = { ...document };
  const edit = (list: ListName, id: unknown, patch: (item: Item) => Item | null) => {
    const items = (doc[list] ?? []) as unknown as Item[];
    Object.assign(doc, { [list]: items.flatMap((x) => (x.id === id ? patch(x) ?? [] : [x])) });
  };
  const add = (list: ListName, item: Record<string, unknown>) => Object.assign(doc, { [list]: [...(doc[list] ?? []), item] });
  const drop = (id: unknown) => {
    doc.layout = Object.fromEntries(Object.entries(doc.layout ?? {}).filter(([key]) => key !== id));
    doc.retiredIds = [...(doc.retiredIds ?? []), String(id)];
    Object.assign(doc, unplaced(doc, String(id)));
  };
  for (const { op, ...given } of ops) {
    const args = without(given as Item, "restore", "key");
    const { id } = given as { id?: string };
    switch (op) {
      case "add-occurrence": add("occurrences", args); break;
      case "connect": add("connections", args); break;
      case "add-subport": case "accept-subport-suggestion": add("subports", args); break;
      case "export": add("exports", args); break;
      case "remove-occurrence": {
        for (const s of doc.subports ?? []) if (s.occ === id) drop(s.id);
        doc.subports = (doc.subports ?? []).filter((s) => s.occ !== id);
        if (doc.savers) doc.savers = Object.fromEntries(Object.entries(doc.savers).filter(([at]) => !at.startsWith(`${id}/`)));
        if (doc.stackThrough) doc.stackThrough = doc.stackThrough.filter((at) => !at.startsWith(`${id}/`));
        edit("occurrences", id, () => null); drop(id); break;
      }
      case "disconnect": edit("connections", id, () => null); drop(id); break;
      case "delete-subport": edit("subports", id, () => null); drop(id); break;
      case "unexport": edit("exports", id, () => null); drop(id); break;
      case "rename-occurrence": edit("occurrences", id, (x) => ({ ...x, name: given.name })); break;
      case "rename-subport": edit("subports", id, (x) => ({ ...x, name: given.name })); break;
      case "rename-export": edit("exports", id, (x) => ({ ...x, name: given.name })); break;
      case "set-subport-pins": edit("subports", id, (x) => ({ ...x, pins: given.pins })); break;
      case "set-mapping": edit("connections", id, (x) => ({ ...x, mapping: given.mapping ?? undefined })); break;
      case "set-mate": edit("connections", id, (x) => Object.fromEntries(Object.entries({ ...x, ...args }).filter(([, v]) => v !== null)) as Item); break;
      case "set-stack-through": {
        const marks = new Set(doc.stackThrough);
        for (const [key, stacks] of Object.entries(given.items as Record<string, boolean>)) if (stacks) marks.add(key); else marks.delete(key);
        doc.stackThrough = [...marks].sort(); break;
      }
      case "set-follow": edit("occurrences", id, (x) => ({ ...x, source: { ...(x.source as object), follow: given.follow } })); break;
      case "set-layout": {
        const layout = { ...doc.layout };
        for (const [key, value] of Object.entries(given.items as Record<string, object | null>)) {
          if (value) layout[key] = value; else delete layout[key];
        }
        doc.layout = layout; break;
      }
      case "dismiss-suggestion": doc.dismissedSuggestions = [...(doc.dismissedSuggestions ?? []), String(given.key)]; break;
      case "add-harness": Object.assign(doc, addedHarness(doc, given)); break;
      default: Object.assign(doc, applyPlacingOp(doc, op, given) ?? applyPatchOp(applyHarnessOp(doc, op, given), op, given)); break;
    }
  }
  return doc;
}

const LIST_OF = new Map<string, ListName | "harnesses" | "sections" | "bodies">([
  ...LISTS.map((list) => [ADD[list], list] as const), ["add-harness", "harnesses"], ["add-section", "sections"], ["add-body", "bodies"],
]);

/** `op` with the ids in `names` replaced, wherever an op holds an id. */
function renamed(op: Op, names: ReadonlyMap<string, string>): Op {
  const walk = (value: unknown, key: string): unknown => {
    if (typeof value === "string") return ["id", "ids", "occ", "subport", "harness", "links", "link", "patch", "from", "to"].includes(key) ? names.get(value) ?? value : value;
    if (Array.isArray(value)) return value.map((v) => walk(v, key));
    if (!value || typeof value !== "object") return value;
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [key === "items" || key === "savers" ? k.replace(/^[^/]+/, (id) => names.get(id) ?? id) : k, walk(v, k)]));
  };
  // The ids inside a harness are its own; only the harness itself can have been renamed.
  if (op.harness) return { ...op, harness: names.get(String(op.harness)) ?? op.harness };
  const next = walk(op, "") as Op;
  if (op.op !== "put-in-section") return next;
  return { ...next, items: Object.fromEntries(Object.entries(next.items as Record<string, string | null>).map(([id, section]) => [id, section && (names.get(section) ?? section)])) };
}

/**
 * Unsaved edits, ready to send on top of a document someone else has saved: an id they took meanwhile is
 * replaced with a free one, and an item already stored (the answer to its save was lost) is not added twice.
 */
export function rebase(edits: Op[][], document: SystemDocument, /** Filled with the ids that had to change. */ names = new Map<string, string>()): Op[][] {
  const used = new Set(usedIds(document));
  const taken = new Set(used);
  for (const op of edits.flat()) if (LIST_OF.has(op.op)) used.add(String(op.id));
  return renumbered(edits.map((ops) => ops.flatMap((op) => {
    const list = LIST_OF.get(op.op);
    const id = String(op.id);
    if (list && taken.has(id)) {
      const stored = document[list]?.find((x) => x.id === id);
      // The engine adds the sides a new mate takes to those it was sent with.
      const faces = { ...(stored as { faces?: object } | undefined)?.faces, ...(op.faces as object | undefined) };
      if (stored && same({ ...stored, faces }, { ...without(op as unknown as Item, "op"), faces }) && same(faces, (stored as { faces?: object }).faces ?? {})) return [];
      const free = nextId(id.replace(/\d+$/, ""), used);
      used.add(free);
      names.set(id, free);
    }
    return [renamed(op, names)];
  })), document);
}

type Edit = ({ ops: Op[]; step?: undefined; /** Who changed the same thing meanwhile. */ clash?: string } | { step: "undo" | "redo"; ops?: undefined; clash?: undefined })
  & { /** What was sent and never answered: it may be stored. */ sent?: Op[]; /** Called once it is no longer the last thing asked for. */ passed?: () => void };

/** What of an item a change touched: its fields, or all of it. */
function touched({ before, after }: Change): string[] | null {
  const plain = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
  if (!plain(before) || !plain(after)) return null;
  return Object.keys({ ...before, ...after }).filter((k) => !same(before[k], after[k]));
}

const blank = (v: unknown) => v === undefined || v === null || v === false || (typeof v === "object" && !Object.keys(v).length);
const keyOf = (c: Pick<Change, "list" | "id">) => `${c.list}\u0000${c.id}`;

/** What `ops`, sent on top of `before` and never answered, changed if `now` has all of it; else null. */
function landed(before: SystemDocument, ops: Op[], now: SystemDocument): Change[] | null {
  const mine = changesBetween(before, preview(before, ops));
  const have = parts(now);
  // The engine may lay things out in its own way, so that alone does not tell.
  const telling = mine.some((c) => c.list !== "layout") ? mine.filter((c) => c.list !== "layout") : mine;
  const found = telling.length > 0 && telling.every((c) => {
    const value = have.get(keyOf(c))?.value;
    if (c.after === undefined || value === undefined) return value === c.after;
    // A new item is stored with the engine's defaults besides what was sent.
    const sent = c.before === undefined && typeof c.after === "object" ? Object.keys(c.after as object) : touched(c);
    if (!sent) return same(value, c.after);
    const [x, y] = [value, c.after] as Record<string, unknown>[];
    return sent.every((k) => same(x[k], y[k]) || (blank(x[k]) && blank(y[k])));
  });
  if (!found) return null;
  return mine.flatMap((c) => {
    const after = have.get(keyOf(c))?.value;
    const own = after === undefined ? null : touched(c);
    // Another field someone else has changed since is not this edit's to undo.
    const was = own ? { ...(after as object), ...Object.fromEntries(own.map((k) => [k, (c.before as Item)[k]])) } : c.before;
    return same(was, after) ? [] : [{ ...c, before: was, after }];
  });
}

/** Whether someone else's save changed the very thing this edit changes, to something else. New things never clash: they get another id. */
export function clashes(mine: Change[], theirs: Change[]): boolean {
  const other = new Map(theirs.map((c) => [keyOf(c), c]));
  return mine.some((c) => {
    // What they added to a harness goes with it, though this edit never saw it.
    if (c.list === "harnesses" && c.after === undefined && theirs.some((t) => t.before === undefined && t.list.startsWith(`harness:${c.id}/`))) return true;
    const their = other.get(keyOf(c));
    if (!their || c.list === "layout" || c.before === undefined || same(c.after, their.after)) return false;
    const [a, b] = [touched(c), touched(their)];
    return !a || !b || a.some((k) => b.includes(k));
  });
}

/** Whether an op names one of `ids`. */
function names(op: Op, ids: ReadonlySet<string>): boolean {
  const holds = (value: unknown): boolean => (typeof value === "string" ? ids.has(value) || ids.has(value.split("/")[0])
    : Array.isArray(value) ? value.some(holds) : typeof value === "object" && value !== null ? Object.entries(value).some(([k, v]) => ids.has(k) || ids.has(k.split("/")[0]) || holds(v)) : false);
  return holds(op);
}

interface WorkingCopyState {
  /** What to show: the server's record with unsaved edits on top. */
  record: SystemRecord | null;
  /** Etag advancing only on non-layout changes (so 2D Sheet/Layout drags skip /view, /changes, /scene, /trace refetches). */
  contentEtag: string | null;
  saving: boolean;
  /** Why the oldest unsaved edit is not stored; `refused` when sending it again cannot help. */
  failure: { message: string; refused: boolean; /** Someone else changed the same thing: this author's or theirs stays. */ clash?: boolean } | null;
  /** How many edits are not stored. */
  waiting: number;
  /** Ids this author's new things had, that someone else took first, and what they have now. */
  renamed: ReadonlyMap<string, string> | null;
  /** Why the last undo or redo did nothing. */
  notice: { message: string } | null;
  canUndo: boolean;
  canRedo: boolean;
}

interface Server {
  apply: (id: string, etag: string, ops: Op[]) => Promise<SystemRecord>;
  read: (id: string) => Promise<SystemRecord>;
}

const RETRY_MS = 5000;

export class WorkingCopy {
  private server: SystemRecord | null = null;
  private contentEtag: string | null = null;
  private seenEtags = new Set<string>();
  private lastPublishedServer: SystemRecord | null = null;
  private lastPublishedPendingKey = "";
  private lastPublishedRecord: SystemRecord | null = null;
  private queue: Edit[] = [];
  private undoable: Change[][] = [];
  private redoable: Change[][] = [];
  private busy = false;
  private failure: WorkingCopyState["failure"] = null;
  private notice: WorkingCopyState["notice"] = null;
  private renamed: WorkingCopyState["renamed"] = null;
  /** The last thing asked for here, while it can still be taken back on its own. */
  private latest: Edit | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private listeners = new Set<() => void>();
  private state: WorkingCopyState = { record: null, contentEtag: null, saving: false, failure: null, waiting: 0, renamed: null, notice: null, canUndo: false, canRedo: false };

  constructor(readonly id: string, private readonly api: Server = { apply: applyOps, read: readSystem }) {}

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };

  snapshot = () => this.state;

  /** A fresh read. Ignored while an edit is on its way or if a stale poll echoes an already-superseded etag. */
  load(record: SystemRecord) {
    // An export changes the record but not the document's etag.
    if (this.busy) return;
    if (this.server && record.etag !== this.server.etag && this.seenEtags.has(record.etag)) return;
    if (this.server && same(this.server, record)) return;
    if (this.server && this.server.etag !== record.etag) {
      this.seenEtags.add(this.server.etag);
      const changed = changesBetween(this.server.document, record.document);
      if (changed.some((c) => c.list !== "layout")) this.contentEtag = record.etag;
      this.moveOnto(record, changed);
    } else {
      this.server = record;
      this.contentEtag ??= record.etag;
    }
    this.publish();
  }

  /** Someone else has saved: the edits still waiting go on top of theirs. */
  private moveOnto(record: SystemRecord, theirs: Change[]) {
    let shown = this.server!.document;
    const [head] = this.queue;
    const stored = head?.sent && landed(shown, head.sent, record.document);
    if (stored) {
      shown = preview(shown, head.sent!);
      const mine = new Set(stored.map(keyOf));
      theirs = theirs.filter((c) => !mine.has(keyOf(c)));
      this.done(head, stored);
      if (!this.queue.length) { this.failure = null; clearTimeout(this.timer); }
    }
    const clash = this.queue.map((e) => {
      if (!e.ops) return undefined;
      const before = shown;
      shown = preview(before, e.ops);
      return e.clash ?? (clashes(changesBetween(before, shown), theirs) ? record.updatedBy || "Someone else" : undefined);
    });
    this.server = record;
    const renamed = new Map<string, string>();
    const next = rebase(this.queue.flatMap((e) => (e.ops ? [e.ops] : [])), record.document, renamed);
    if (renamed.size) this.renamed = renamed;
    this.queue = this.queue.map((e, i) => (e.ops ? { ops: next.shift()!, clash: clash[i] } : { step: e.step }));
  }

  /** Makes an edit; what it returns undoes that one, until anything comes after it and `passed` is called. */
  apply = (ops: Op[], passed?: () => void): (() => void) => {
    const edit: Edit = { ops, passed };
    this.push(edit);
    return () => { if (this.latest === edit) this.undo(); };
  };
  undo = () => {
    if (!this.state.canUndo) return;
    // What could not be saved is on screen only: undoing it takes it off again.
    if (this.failure && this.queue.at(-1)?.ops) {
      this.queue.pop();
      this.newest(null);
      if (!this.queue.length) { this.failure = null; clearTimeout(this.timer); }
      this.publish();
      return;
    }
    this.push({ step: "undo" });
  };
  redo = () => { if (this.state.canRedo) this.push({ step: "redo" }); };

  /** Send the kept edits again. */
  retry = () => {
    this.failure = null;
    void this.run();
  };

  /** Give up the edit that cannot be stored, with those that need what it added and any undo of them, and send the rest. */
  discard = () => {
    const lost = new Set<string>();
    // The edits before each undo, the one it takes back last, and whether they go.
    const made: boolean[] = [];
    this.queue = this.queue.filter((e, i) => {
      if (e.step === "undo" && i > 0) return !made.pop();
      const goes = i === 0 || Boolean(e.ops?.some((op) => names(op, lost)));
      if (goes) for (const op of e.ops ?? []) if (LIST_OF.has(op.op)) lost.add(String(op.id));
      if (e.step !== "undo") made.push(goes);
      return !goes;
    });
    this.newest(null);
    this.retry();
  };

  /** What was said once has been shown. */
  shown = () => {
    if (!this.notice && !this.renamed) return;
    this.notice = null;
    this.renamed = null;
    this.publish();
  };

  /** Stops for good: whoever made these edits has signed out. */
  forget() {
    clearTimeout(this.timer);
    this.queue = [];
    this.failure = null;
    this.server = null;
    this.publish();
  }

  private newest(edit: Edit | null) {
    const before = this.latest;
    this.latest = edit;
    before?.passed?.();
  }

  private push(edit: Edit) {
    this.queue.push(edit);
    this.newest(edit);
    if (this.failure) this.publish(); else void this.run();
  }

  private publish() {
    const pending = this.queue.flatMap((e) => e.ops ?? []);
    const steps = this.queue.filter((e) => e.step);
    const pendingKey = pending.length ? String(pending.length) + ":" + pending.map((o) => o.op).join(",") : "";
    let record = this.lastPublishedRecord;
    if (this.server !== this.lastPublishedServer || pendingKey !== this.lastPublishedPendingKey || pending.length > 0) {
      record = this.server
        ? { ...this.server, document: pending.length ? preview(this.server.document, pending) : this.server.document }
        : null;
      this.lastPublishedServer = this.server;
      this.lastPublishedPendingKey = pendingKey;
      this.lastPublishedRecord = record;
    }
    this.state = {
      record,
      contentEtag: this.contentEtag ?? this.server?.etag ?? null,
      saving: this.busy,
      failure: this.failure,
      waiting: this.queue.length,
      renamed: this.renamed,
      notice: this.notice,
      canUndo: this.undoable.length + this.queue.filter((e) => e.ops).length > steps.length,
      canRedo: this.redoable.length > 0 && this.queue.length === 0,
    };
    for (const listener of this.listeners) listener();
  }

  private async run() {
    if (this.busy || !this.server) return this.publish();
    clearTimeout(this.timer);
    this.busy = true;
    this.publish();
    while (this.queue.length && !this.failure) await this.send(this.queue[0], this.queue.length > 1);
    this.busy = false;
    this.publish();
  }

  private async send(edit: Edit, moreQueued = false) {
    const server = this.server;
    if (!server) { this.queue = []; return; }
    if (edit.clash) {
      // Asked once: sent again, it goes on top of theirs.
      this.failure = { message: `${edit.clash} changed the same thing`, refused: true, clash: true };
      edit.clash = undefined;
      return;
    }
    const from = edit.step === "redo" ? this.redoable : this.undoable;
    const ops = edit.ops ?? undoOps(server.document, from.at(-1) ?? []);
    if (!ops) {
      this.giveUp(from, "Someone else has changed this since");
      return;
    }
    try {
      const { document, ...rest } = ops.length ? await this.api.apply(this.id, server.etag, ops) : server;
      const changes = changesBetween(server.document, document);
      if (rest.etag !== server.etag) {
        this.seenEtags.add(server.etag);
        if (changes.some((c) => c.list !== "layout")) this.contentEtag = rest.etag;
      }
      this.server = { ...rest, document };
      this.done(edit, changes);
      // Coalesce publish when this was the last queued edit (run() publishes immediately after setting busy = false).
      if (moreQueued && !this.failure) this.publish();
    } catch (error) {
      const status = error instanceof ApiHttpError ? error.status : 0;
      if (status === 412) {
        try {
          const fresh = await this.api.read(this.id);
          const changed = changesBetween(server.document, fresh.document);
          this.seenEtags.add(server.etag);
          if (changed.some((c) => c.list !== "layout")) this.contentEtag = fresh.etag;
          this.moveOnto(fresh, changed);
          this.publish();
          return;
        } catch (caught) {
          this.fail(messageOf(caught), false);
          return;
        }
      }
      const refused = status >= 400 && status < 500 && status !== 401 && status !== 408 && status !== 429;
      if (!refused) edit.sent = ops;
      if (edit.step && refused) this.giveUp(from, messageOf(error)); else this.fail(messageOf(error), refused);
    }
  }

  /** The oldest edit is stored: `changes` are what undoing it, or doing it again, puts back. */
  private done(edit: Edit, changes: Change[]) {
    if (edit.step) (edit.step === "redo" ? this.redoable : this.undoable).pop(); else this.redoable = [];
    if (changes.length) (edit.step === "undo" ? this.redoable : this.undoable).push(changes);
    this.queue.shift();
  }

  /** An undo or redo that cannot be done is dropped: nothing the author made is lost with it. */
  private giveUp(from: Change[][], message: string) {
    from.pop();
    this.queue.shift();
    this.notice = { message };
  }

  private fail(message: string, refused: boolean) {
    this.failure = { message, refused };
    if (!refused) this.timer = setTimeout(this.retry, RETRY_MS);
  }
}

function messageOf(error: unknown): string {
  // What the browser throws when nothing answers, and each browser words it its own way.
  if (error instanceof TypeError) return "no connection";
  return error instanceof Error ? error.message : String(error);
}

const open = new Map<string, WorkingCopy>();

const warn = (event: BeforeUnloadEvent) => { if (hasUnsaved()) event.preventDefault(); };

/** Drops every working copy: what one person read and did not save is not the next one's. */
export function forgetWorkingCopies() {
  for (const copy of open.values()) copy.forget();
  open.clear();
  window.removeEventListener("beforeunload", warn);
}
registerModuleCacheReset(forgetWorkingCopies);

/** The working copy of a system, kept while the app is open so leaving its page never drops an edit. */
export function workingCopy(id: string): WorkingCopy {
  let copy = open.get(id);
  // An edit that could not be saved is lost with the tab from any page, not only the system's own.
  if (!open.size) window.addEventListener("beforeunload", warn);
  if (!copy) open.set(id, copy = new WorkingCopy(id));
  return copy;
}

/** Whether any system still has an edit the server has not stored. */
export function hasUnsaved(): boolean {
  return [...open.values()].some((copy) => copy.snapshot().saving || copy.snapshot().failure !== null);
}
