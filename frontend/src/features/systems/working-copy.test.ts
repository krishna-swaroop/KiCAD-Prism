// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";

import { ApiHttpError } from "@/lib/api";
import { forgetModuleCaches } from "@/lib/module-caches";

import type { Op, SystemDocument, SystemRecord } from "./api";
import { changesBetween, preview, rebase, undoOps, workingCopy, WorkingCopy } from "./working-copy";

const link = (id: string, conn = "J1") => ({ id, kind: "link" as const, a: { occ: "a", conn }, b: { occ: "b", conn } });
const connect = (id: string, conn?: string): Op => ({ op: "connect", ...link(id, conn) });

function record(document: SystemDocument, version: number): SystemRecord {
  return { id: "s", name: "S", etag: `v${version}`, latestRevision: null, unexportedChanges: true, document } as unknown as SystemRecord;
}

const START = {
  occurrences: [{ id: "a", kind: "board", name: "A", source: {} }, { id: "b", kind: "board", name: "B", source: {} }], connections: [],
} as unknown as SystemDocument;

/** A server that stores ops the way the engine does, as far as these tests need. */
function server(start = START, stored = (document: SystemDocument) => document) {
  const at = { document: start, version: 1 };
  const fail: unknown[] = [];
  /** How many of the next saves are stored though their answer never comes. */
  const lose = { next: 0 };
  const api = {
    apply: vi.fn(async (_id: string, etag: string, ops: Op[]) => {
      await Promise.resolve();
      const error = fail.shift();
      if (error) throw error;
      if (etag !== `v${at.version}`) throw new ApiHttpError(412, "changed", {});
      at.document = stored(preview(at.document, ops));
      at.version += 1;
      if (lose.next) { lose.next -= 1; throw new Error("offline"); }
      return record(at.document, at.version);
    }),
    read: vi.fn(async () => record(at.document, at.version)),
  };
  /** Someone else's save. */
  const other = (ops: Op[]) => { at.document = preview(at.document, ops); at.version += 1; };
  const copy = new WorkingCopy("s", api);
  copy.load(record(at.document, at.version));
  return { at, api, fail, lose, other, copy };
}

const ids = (copy: WorkingCopy) => copy.snapshot().record!.document.connections!.map((c) => c.id);
const settled = (copy: WorkingCopy) => vi.waitFor(() => expect(copy.snapshot().saving).toBe(false));

afterEach(() => { vi.useRealTimers(); });

describe("WorkingCopy", () => {
  it("shows an edit before the server has it", async () => {
    const { at, copy } = server();
    copy.apply([connect("l1")]);
    expect(ids(copy)).toEqual(["l1"]);
    expect(at.document.connections).toEqual([]);
    await settled(copy);
    expect(at.document.connections).toHaveLength(1);
  });

  it("keeps an edit that could not be saved, and sends it on retry", async () => {
    const { at, copy, fail } = server();
    fail.push(new Error("offline"));
    copy.apply([connect("l1")]);
    await settled(copy);
    expect(copy.snapshot().failure).toEqual({ message: "offline", refused: false });
    copy.apply([connect("l2")]);
    expect(ids(copy)).toEqual(["l1", "l2"]);
    copy.retry();
    await settled(copy);
    expect(copy.snapshot().failure).toBeNull();
    expect(at.document.connections!.map((c) => c.id)).toEqual(["l1", "l2"]);
  });

  it("discards only the edit that was refused", async () => {
    const { copy, fail } = server();
    fail.push(new ApiHttpError(409, "J1 is mated", {}));
    copy.apply([connect("l1")]);
    copy.apply([connect("l2")]);
    await settled(copy);
    expect(copy.snapshot().failure?.refused).toBe(true);
    copy.discard();
    await settled(copy);
    expect(ids(copy)).toEqual(["l2"]);
  });

  it("puts an edit on top of someone else's, under a free id", async () => {
    const { other, copy } = server();
    other([connect("l1", "J9")]);
    copy.apply([connect("l1", "J1")]);
    copy.apply([{ op: "set-mapping", id: "l1", mapping: { kind: "by-number" } }]);
    await settled(copy);
    const [theirs, mine] = copy.snapshot().record!.document.connections!;
    expect(theirs).toMatchObject({ id: "l1", a: { conn: "J9" } });
    expect(theirs.mapping).toBeUndefined();
    expect(mine).toMatchObject({ id: "l2", a: { conn: "J1" }, mapping: { kind: "by-number" } });
  });

  it("puts edits still waiting on top of what a read brings, once each", async () => {
    const { at, api, fail, other, copy } = server();
    fail.push(new Error("offline"));
    copy.apply([connect("l1", "J1")]);
    copy.apply([connect("l2", "J2")]);
    await settled(copy);
    // The first was stored though its answer never came, and someone else took the id of the second.
    other([connect("l1", "J1")]);
    other([connect("l2", "J9")]);
    copy.load(record(at.document, at.version));
    expect(ids(copy)).toEqual(["l1", "l2", "l3"]);
    copy.retry();
    await settled(copy);
    expect(at.document.connections!.map((c) => [c.id, c.a.conn])).toEqual([["l1", "J1"], ["l2", "J9"], ["l3", "J2"]]);
    expect(api.read).not.toHaveBeenCalled();
  });

  it("undoes and redoes a removal under the same id", async () => {
    const { api, copy } = server();
    copy.apply([connect("l1")]);
    copy.apply([{ op: "disconnect", id: "l1" }]);
    await settled(copy);
    copy.undo();
    await settled(copy);
    expect(ids(copy)).toEqual(["l1"]);
    expect(api.apply.mock.lastCall![2][0]).toMatchObject({ op: "connect", id: "l1", restore: true });
    copy.redo();
    await settled(copy);
    expect(ids(copy)).toEqual([]);
  });

  it("does not undo what someone else has changed since", async () => {
    const { at, other, copy } = server();
    copy.apply([connect("l1")]);
    await settled(copy);
    other([{ op: "set-mapping", id: "l1", mapping: { kind: "by-number" } }]);
    copy.load(record(at.document, at.version));
    copy.undo();
    await settled(copy);
    expect(ids(copy)).toEqual(["l1"]);
    expect(copy.snapshot().notice).not.toBeNull();
    expect(copy.snapshot().failure).toBeNull();
  });

  const joins = (pins: object): Op => ({ op: "set-mapping", id: "l1", mapping: { kind: "pin-map", pinMap: pins } });

  it("never puts an edit over someone else's change to the same thing without asking", async () => {
    const { at, other, copy } = server();
    copy.apply([connect("l1")]);
    await settled(copy);
    const mapping = () => at.document.connections![0].mapping;
    other([joins({ 11: "11" })]);
    copy.apply([joins({ 1: "1" })]);
    await settled(copy);
    expect(copy.snapshot().failure).toMatchObject({ clash: true });
    expect(mapping()).toMatchObject({ pinMap: { 11: "11" } });
    copy.discard();
    await settled(copy);
    expect(copy.snapshot().record!.document.connections![0].mapping).toMatchObject({ pinMap: { 11: "11" } });
    // Theirs to change again, and this time mine stays.
    other([joins({ 12: "12" })]);
    copy.apply([joins({ 2: "2" })]);
    await settled(copy);
    copy.retry();
    await settled(copy);
    expect(copy.snapshot().failure).toBeNull();
    expect(mapping()).toMatchObject({ pinMap: { 2: "2" } });
  });

  it("asks too when their change is read while an edit waits, and not about another field", async () => {
    const { at, other, fail, copy } = server();
    copy.apply([connect("l1")]);
    await settled(copy);
    fail.push(new Error("offline"));
    copy.apply([joins({ 1: "1" })]);
    await settled(copy);
    other([joins({ 9: "9" })]);
    copy.load(record(at.document, at.version));
    copy.retry();
    await settled(copy);
    expect(copy.snapshot().failure).toMatchObject({ clash: true });
    copy.retry();
    await settled(copy);
    other([{ op: "set-follow", id: "a", follow: false }]);
    copy.apply([{ op: "rename-occurrence", id: "a", name: "X" }]);
    await settled(copy);
    expect(copy.snapshot().failure).toBeNull();
    expect(at.document.occurrences![0]).toMatchObject({ name: "X", source: { follow: false } });
  });

  it("takes an edit that could not be saved off again with undo, and leaves the saved ones", async () => {
    const { at, fail, copy } = server();
    copy.apply([connect("l1")]);
    await settled(copy);
    fail.push(new ApiHttpError(409, "no", {}));
    copy.apply([connect("l2", "J2")]);
    await settled(copy);
    copy.undo();
    await settled(copy);
    expect(copy.snapshot().failure).toBeNull();
    expect(ids(copy)).toEqual(["l1"]);
    expect(at.document.connections).toHaveLength(1);
  });

  it("discards what needs the discarded edit too, and says how many wait", async () => {
    const { fail, copy } = server();
    fail.push(new ApiHttpError(409, "no", {}));
    copy.apply([connect("l1")]);
    copy.apply([joins({ 1: "1" })]);
    copy.apply([connect("l2", "J2")]);
    await settled(copy);
    expect(copy.snapshot().waiting).toBe(3);
    copy.discard();
    await settled(copy);
    expect(copy.snapshot().failure).toBeNull();
    expect(ids(copy)).toEqual(["l2"]);
  });

  it("discards the undo of a refused edit with it, and never undoes the one before", async () => {
    const { at, fail, copy } = server();
    copy.apply([connect("l1")]);
    await settled(copy);
    fail.push(new ApiHttpError(409, "no", {}));
    copy.apply([connect("l2", "J2")]);
    copy.apply([{ op: "set-mapping", id: "l2", mapping: { kind: "by-number" } }]);
    copy.undo();
    copy.undo();
    copy.apply([connect("l3", "J3")]);
    await settled(copy);
    copy.discard();
    await settled(copy);
    expect(at.document.connections!.map((c) => c.id)).toEqual(["l1", "l3"]);
  });

  it("undoes a given edit only while it is the last", async () => {
    const { copy } = server();
    const passed = vi.fn();
    const first = copy.apply([connect("l1")], passed);
    expect(passed).not.toHaveBeenCalled();
    const second = copy.apply([connect("l2", "J2")]);
    expect(passed).toHaveBeenCalledOnce();
    first();
    await settled(copy);
    expect(ids(copy)).toEqual(["l1", "l2"]);
    second();
    second();
    await settled(copy);
    expect(ids(copy)).toEqual(["l1"]);
  });

  const HARNESS = { ...START, connections: [link("l1"), link("l2", "J2")], harnesses: [{ id: "h1", name: "H", links: [], wires: [] }] } as unknown as SystemDocument;
  // The engine writes its defaults into what it stores.
  const filled = (document: SystemDocument) => ({
    ...document, patches: document.patches?.map((p) => ({ kind: "plug-socket" as const, mounting: "loose" as const, ...p })),
    harnesses: document.harnesses?.map((h) => ({ ...h, defaults: h.defaults ?? {}, ends: h.ends?.map((e) => ({ label: "", ...e })) })),
  }) as SystemDocument;

  it.each<[string, Op[]]>([
    ["a patch connector", [{ op: "add-patch", id: "pc1", name: "P1", pinCount: 4 }]],
    ["a splice", [{ op: "add-harness-items", harness: "h1", list: "nodes", items: [{ kind: "splice" }] }]],
    ["a harness with links", [{ op: "add-harness", id: "h2", name: "New", links: [{ link: "l1" }] }, { op: "set-layout", items: { h2: { x: 1, y: 2 } } }]],
    ["a removal", [{ op: "disconnect", id: "l2" }]],
    ["a new name", [{ op: "rename-occurrence", id: "a", name: "X" }]],
  ])("stores %s once when the answer was lost, and undoes it first", async (_, ops) => {
    const { at, api, lose, other, copy } = server(HARNESS, filled);
    copy.apply([connect("l9", "J9")]);
    await settled(copy);
    const before = at.document;
    lose.next = 1;
    copy.apply(ops);
    await settled(copy);
    const once = at.document;
    other([{ op: "rename-occurrence", id: "b", name: "Theirs" }]);
    copy.retry();
    await settled(copy);
    expect(copy.snapshot()).toMatchObject({ failure: null, waiting: 0, renamed: null });
    expect(at.document).toEqual({ ...once, occurrences: at.document.occurrences });
    // Sent, answered with a conflict, and not sent again.
    expect(api.apply).toHaveBeenCalledTimes(3);
    copy.undo();
    await settled(copy);
    expect(copy.snapshot().notice).toBeNull();
    expect(at.document.connections!.map((c) => c.id).sort()).toEqual(["l1", "l2", "l9"]);
    expect(at.document.harnesses!.map((h) => [h.id, h.nodes?.length ?? 0])).toEqual([["h1", 0]]);
    expect(at.document.patches ?? []).toEqual(before.patches ?? []);
    expect(at.document.occurrences!.map((o) => o.name)).toEqual(["A", "Theirs"]);
  });

  it("sends again an edit that never arrived, on top of someone else's", async () => {
    const { at, fail, other, copy } = server(HARNESS);
    copy.apply([joins({ 1: "1", 2: "2" })]);
    await settled(copy);
    fail.push(new Error("offline"));
    copy.apply([joins({ 1: "1" })]);
    await settled(copy);
    other([{ op: "rename-occurrence", id: "b", name: "Theirs" }]);
    copy.retry();
    await settled(copy);
    expect(at.document.connections![0].mapping).toMatchObject({ pinMap: { 1: "1" } });
    expect((at.document.connections![0].mapping as { pinMap: object }).pinMap).not.toHaveProperty("2");
  });

  it("does not take the next edit for a clash with a stored one whose answer was lost", async () => {
    const { at, lose, copy } = server();
    lose.next = 1;
    copy.apply([{ op: "rename-occurrence", id: "a", name: "X" }]);
    copy.apply([{ op: "rename-occurrence", id: "a", name: "Y" }]);
    await settled(copy);
    copy.retry();
    await settled(copy);
    expect(copy.snapshot().failure).toBeNull();
    expect(at.document.occurrences![0].name).toBe("Y");
  });

  it("undoes once when the answer to the undo was lost, and can do it again", async () => {
    const { at, lose, copy } = server();
    copy.apply([connect("l1")]);
    copy.apply([connect("l2", "J2")]);
    await settled(copy);
    lose.next = 1;
    copy.undo();
    await settled(copy);
    copy.retry();
    await settled(copy);
    expect(copy.snapshot().notice).toBeNull();
    expect(at.document.connections!.map((c) => c.id)).toEqual(["l1"]);
    copy.redo();
    await settled(copy);
    expect(at.document.connections!.map((c) => c.id)).toEqual(["l1", "l2"]);
  });

  it("asks before a harness goes with wires someone else has just added", async () => {
    const { at, other, copy } = server(HARNESS);
    other([{ op: "add-harness-items", harness: "h1", list: "wires", items: [{ a: { at: "c1", cavity: "1" }, b: { at: "c2", cavity: "1" } }] }]);
    copy.apply([{ op: "remove-harness", id: "h1" }]);
    await settled(copy);
    expect(copy.snapshot().failure).toMatchObject({ clash: true });
    expect(at.document.harnesses![0].wires).toHaveLength(1);
    copy.retry();
    await settled(copy);
    expect(at.document.harnesses).toEqual([]);
  });

  it("says which new thing got another id, once", async () => {
    const { other, copy } = server();
    other([connect("l1", "J9")]);
    copy.apply([connect("l1", "J1")]);
    await settled(copy);
    expect([...copy.snapshot().renamed!]).toEqual([["l1", "l2"]]);
    copy.shown();
    expect(copy.snapshot().renamed).toBeNull();
  });
});

describe("stacking", () => {
  const mate = { ...connect("m1"), kind: "mate" };

  it("undoes a mark, the sides of a mate and its gap, each on its own", async () => {
    const { copy } = server();
    const now = () => copy.snapshot().record!.document;
    copy.apply([mate]);
    copy.apply([{ op: "set-stack-through", items: { "b/J1": true, "a/J1": true } }]);
    copy.apply([{ op: "set-mate", id: "m1", faces: { a: "top", b: "bottom" } }]);
    copy.apply([{ op: "set-mate", id: "m1", gapMm: 15.24 }]);
    await settled(copy);
    expect(now().stackThrough).toEqual(["a/J1", "b/J1"]);
    expect(now().connections![0]).toMatchObject({ faces: { a: "top", b: "bottom" }, gapMm: 15.24 });
    for (const left of [{ faces: { a: "top", b: "bottom" } }, {}]) {
      copy.undo();
      await settled(copy);
      expect(now().connections![0]).toEqual({ ...link("m1"), kind: "mate", ...left });
    }
    copy.undo();
    await settled(copy);
    expect(now().stackThrough).toEqual([]);
  });

  it("does not add a mate twice when the engine has stored it with its sides", () => {
    const stored = { ...START, connections: [{ ...link("m1"), kind: "mate", faces: { a: "top", b: "bottom" } }] } as unknown as SystemDocument;
    expect(rebase([[mate]], stored)).toEqual([[]]);
    expect(rebase([[{ ...mate, faces: { a: "top" } }]], stored)).toEqual([[]]);
    expect(rebase([[{ ...mate, faces: { a: "bottom" } }]], stored)[0]).toMatchObject([{ id: "m2" }]);
  });
});

describe("rebase", () => {
  it("does not add an item twice when the answer to its save was lost", () => {
    const stored = preview(START, [connect("l1")]);
    expect(rebase([[connect("l1")]], stored)).toEqual([[]]);
  });
});

it("keeps nothing for whoever signs in next", () => {
  const before = workingCopy("s1");
  before.load(record(START, 1));
  forgetModuleCaches();
  expect(before.snapshot().record).toBeNull();
  expect(workingCopy("s1")).not.toBe(before);
});

describe("F2 working-copy regression tests", () => {
  it("previews, lands and undoes accept-change, finding acceptances, and suggestion ops after a lost answer", async () => {
    const start = {
      occurrences: [
        { id: "a", kind: "board", name: "A", source: { projectId: "p1", commit: "1111111" } },
        { id: "b", kind: "board", name: "B", source: { projectId: "p2", commit: "2222222" } },
      ],
      connections: [],
      acceptedFindings: [],
      dismissedSuggestions: [],
      dismissedSubportSuggestions: [],
    } as unknown as SystemDocument;
    const cases: [string, Op[], (doc: SystemDocument) => unknown][] = [
      ["accept-change", [{ op: "accept-change", id: "a", to: "3333333" }], (d) => d.occurrences![0].source.commit],
      ["accept-finding", [{ op: "accept-finding", key: "f:1", note: "ok", fingerprint: "fp1" }], (d) => d.acceptedFindings?.map((f) => [f.key, f.note])],
      ["dismiss-subport-suggestion", [{ op: "dismiss-subport-suggestion", key: "sps:a/J1/bus" }], (d) => d.dismissedSubportSuggestions],
      ["accept-suggestions", [{ op: "accept-suggestions", keys: ["sug:a/J1~b/J1"], ids: ["m1"] }], (d) => d.connections?.map((c) => c.id)],
    ];
    for (const [, ops, read] of cases) {
      const { at, api, lose, other, copy } = server(start);
      const initial = read(at.document);
      lose.next = 1;
      copy.apply(ops);
      await settled(copy);
      other([{ op: "rename-occurrence", id: "b", name: "Theirs" }]);
      copy.retry();
      await settled(copy);
      expect(copy.snapshot().failure).toBeNull();
      expect(copy.snapshot().canUndo).toBe(true);
      // Sent once (lost), answered with 412 on retry, and not re-sent after read saw it had landed.
      expect(api.apply).toHaveBeenCalledTimes(2);
      copy.undo();
      await settled(copy);
      expect(read(at.document)).toEqual(initial);
    }
  });

  it("restores a lifted bundle's layout entry when undoing an endpoint edit", () => {
    const before = {
      ...START,
      connections: [link("l1")],
      harnesses: [{
        id: "h1", name: "H", links: [{ link: "l1" }],
        ends: [{ id: "c1", kind: "connector", occ: "a", conn: "J1" }, { id: "c2", kind: "connector", occ: "b", conn: "J1" }],
        nodes: [{ id: "s1", kind: "splice" }],
        bundles: [{ id: "b1", a: "c1", b: "s1" }, { id: "b2", a: "s1", b: "c2" }],
        wires: [],
      }],
      layout: { "h1/b1": { turn: 45 } },
    } as unknown as SystemDocument;
    const after = preview(before, [
      { op: "remove-harness-items", harness: "h1", list: "bundles", ids: ["b2"] },
      { op: "set-harness-items", harness: "h1", list: "bundles", ids: ["b1"], set: { a: "c1", b: "c2" } },
      { op: "remove-harness-items", harness: "h1", list: "nodes", ids: ["s1"] },
    ]);
    expect(after.layout?.["h1/b1"]).toEqual({ turn: 45 });
    const changes = changesBetween(before, after);
    const ops = undoOps(after, changes)!;
    const restored = preview(after, ops);
    expect(restored.layout?.["h1/b1"]).toEqual({ turn: 45 });
  });

  it("applies a polled collaborator save that arrived while a local save was in flight", async () => {
    let resolveApply!: (r: SystemRecord) => void;
    const v1 = record(START, 1);
    const v2Doc = preview(START, [{ op: "set-layout", items: { a: { x: 10, y: 20 } } }]);
    const v3Doc = preview(v2Doc, [{ op: "rename-occurrence", id: "b", name: "From Poll" }]);
    const api = {
      apply: vi.fn(() => new Promise<SystemRecord>((r) => { resolveApply = r; })),
      read: vi.fn(async () => record(v3Doc, 3)),
    };
    const copy = new WorkingCopy("s", api);
    copy.load(v1);
    copy.apply([{ op: "set-layout", items: { a: { x: 10, y: 20 } } }]);
    expect(copy.snapshot().saving).toBe(true);
    // Poll arrives with a newer collaborator save while the local layout save is in flight.
    copy.load(record(v3Doc, 3));
    // Local save resolves with v2; the deferred v3 must be applied once busy clears.
    resolveApply(record(v2Doc, 2));
    await settled(copy);
    expect(copy.snapshot().record!.etag).toBe("v3");
    expect(copy.snapshot().record!.document.occurrences![1].name).toBe("From Poll");
  });

  it("ignores a poll held back while saving when it is older than where the save ended", async () => {
    const { at, api, other, copy } = server();
    other([{ op: "rename-occurrence", id: "b", name: "X" }]);
    const late = record(at.document, at.version);
    other([{ op: "rename-occurrence", id: "b", name: "Y" }]);
    copy.apply([{ op: "rename-occurrence", id: "a", name: "Mine" }]);
    copy.load(late);
    await settled(copy);
    expect(api.read).toHaveBeenCalled();
    expect(copy.snapshot().record!.document.occurrences!.map((o) => o.name)).toEqual(["Mine", "Y"]);
    expect(copy.snapshot().canUndo).toBe(true);
  });

  it("shows no mate for a suggestion whose connector its key does not spell out", () => {
    const made = preview(START, [{ op: "accept-suggestions", keys: ["sug:a/J_1~b/J1", "sug:a/J2~b/J2"], ids: ["m1", "m2"] }]);
    expect(made.connections!.filter((c) => c.kind === "mate").map((c) => c.id)).toEqual(["m2"]);
    const stored = { ...START, connections: [{ id: "m1", kind: "mate", a: { occ: "a", conn: "J 1" }, b: { occ: "b", conn: "J1" } }] } as unknown as SystemDocument;
    expect(rebase([[{ op: "accept-suggestions", keys: ["sug:a/J_1~b/J1"], ids: ["m1"] }]], stored)).toEqual([[]]);
  });

  it("rebases conflicting ids created by accept-subport-suggestion and accept-suggestions", () => {
    const stored = {
      ...START,
      subports: [{ id: "sp1", occ: "a", conn: "J1", name: "Theirs", pins: ["1"] }],
      connections: [{ id: "m1", kind: "mate", a: { occ: "a", conn: "J9" }, b: { occ: "b", conn: "J9" } }],
    } as unknown as SystemDocument;
    const names = new Map<string, string>();
    const rebased = rebase([
      [{ op: "accept-subport-suggestion", key: "sps:a/J1/mine", id: "sp1", occ: "a", conn: "J1", name: "Mine", pins: ["2"] }],
      [{ op: "accept-suggestions", keys: ["sug:a/J1~b/J1"], ids: ["m1"] }],
    ], stored, names);
    expect(rebased[0][0]).toMatchObject({ op: "accept-subport-suggestion", id: "sp2" });
    expect(rebased[1][0]).toMatchObject({ op: "accept-suggestions", ids: ["m2"] });
    expect([...names]).toEqual([["sp1", "sp2"], ["m1", "m2"]]);
  });

  it("still flags a clash on another field of the same item after a lost-answer edit landed", async () => {
    const { at, lose, other, copy } = server();
    lose.next = 1;
    copy.apply([{ op: "rename-occurrence", id: "a", name: "Mine" }]);
    copy.apply([{ op: "set-follow", id: "a", follow: true }]);
    await settled(copy);
    other([{ op: "set-follow", id: "a", follow: false }]);
    copy.load(record(at.document, at.version));
    copy.retry();
    await settled(copy);
    expect(copy.snapshot().failure).toMatchObject({ clash: true });
  });

  it("drops an occurrence and all of its subports in one pass", () => {
    const doc = {
      ...START,
      subports: [
        { id: "sp1", occ: "a", conn: "J1", name: "S1", pins: ["1"] },
        { id: "sp2", occ: "a", conn: "J1", name: "S2", pins: ["2"] },
        { id: "sp3", occ: "b", conn: "J1", name: "S3", pins: ["1"] },
      ],
      layout: { a: { x: 1, y: 1 }, sp1: { x: 2, y: 2 }, sp2: { x: 3, y: 3 }, sp3: { x: 4, y: 4 } },
      inSection: { a: "sec1", sp1: "sec1", sp3: "sec1" },
    } as unknown as SystemDocument;
    const after = preview(doc, [{ op: "remove-occurrence", id: "a" }]);
    expect(after.subports!.map((s) => s.id)).toEqual(["sp3"]);
    expect(Object.keys(after.layout!)).toEqual(["sp3"]);
    expect(after.inSection).toEqual({ sp3: "sec1" });
    expect(after.retiredIds).toEqual(["sp1", "sp2", "a"]);
  });
});
