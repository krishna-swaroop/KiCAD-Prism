/** What to take from the mechanical team's CAD assembly, and the edits that take it. */
import {
  blockId, freeName, nextId, usedIds, type AssemblyFile, type AssemblyPart, type AssemblyPlacement, type AssemblyReview, type AssemblyUse, type Bounds, type Op, type Pose, type SystemDocument, type SystemModel,
} from "../api";
import { carried, pointAt } from "./scene";

export const USES: Record<AssemblyUse, string> = { section: "Section", board: "Board", device: "Device", patch: "Patch connector", model: "3D model" };
export type Marks = Record<string, AssemblyUse>;
/** Path → the id of something already in the system. Without one, taking the part makes something new. */
export type Targets = Record<string, string>;

/** All parts of one name. Those inside another of the same name are that part again. */
export interface NameRow { name: string; parts: AssemblyPlacement[]; /** The outermost assemblies they are in. */ within: string[]; /** Every one is inside a part that is taken whole. */ covered: boolean }

export interface Tree { list: AssemblyPlacement[]; rows: Omit<NameRow, "covered">[] }

export function readTree(list: AssemblyPlacement[]): Tree {
  const rows = new Map<string, { name: string; parts: AssemblyPlacement[]; within: Set<string> }>();
  for (const p of list) {
    const above = holders(list, p);
    if (above.some((h) => h.name === p.name)) continue;
    const row = rows.get(p.name) ?? { name: p.name, parts: [], within: new Set<string>() };
    row.parts.push(p);
    const top = above.at(-1);
    if (top) row.within.add(top.path.split("/").pop()!);
    rows.set(p.name, row);
  }
  // Assemblies and one-off parts first; screws and inserts, of which there are many, last.
  return { list, rows: [...rows.values()].map((r) => ({ ...r, within: [...r.within] })).sort((a, b) => a.parts.length - b.parts.length) };
}

/** What holds a part, nearest first. */
function holders(list: AssemblyPlacement[], part: AssemblyPlacement): AssemblyPlacement[] {
  const out: AssemblyPlacement[] = [];
  for (let at = part.parent; at !== null; at = list[at].parent) out.push(list[at]);
  return out;
}

/** Whether something it is in is taken whole. A section only holds things. */
const isCovered = (tree: Tree, marks: Marks, part: AssemblyPlacement) => holders(tree.list, part).some((h) => marks[h.name] && marks[h.name] !== "section");

export function nameRows(tree: Tree, marks: Marks, filter: string, markedOnly: boolean): NameRow[] {
  const words = filter.toLowerCase().split(/\s+/).filter(Boolean);
  return tree.rows.filter((r) => (!markedOnly || marks[r.name]) && words.every((w) => `${r.name} ${r.within.join(" ")}`.toLowerCase().includes(w)))
    .map((r) => ({ ...r, covered: r.parts.every((p) => isCovered(tree, marks, p)) }));
}

/** The pins a name says it has: `BRACKET 50PIN`, `15-way`. */
export function pinsIn(name: string): number | null {
  const found = /(?:^|[^0-9])(\d{1,3})[\s-]?(?:pins?|ways?|pos|p)(?![a-z])/i.exec(name);
  return found && Number(found[1]) > 0 ? Number(found[1]) : null;
}

export interface Pick { part: AssemblyPlacement; use: AssemblyUse; target: string | null }

/** The parts to take now: marked, not left out, not inside another taken part, and not taken before. */
export function picksOf(tree: Tree, marks: Marks, left: ReadonlySet<string>, targets: Targets, document: SystemDocument): Pick[] {
  const taken = new Set(Object.values(document.assemblyParts ?? {}).map((p) => p.path));
  return tree.rows.flatMap((r) => (marks[r.name] ? r.parts : [])).filter((p) => !left.has(p.path) && !taken.has(p.path) && !isCovered(tree, marks, p))
    .map((part) => ({ part, use: marks[part.name], target: targets[part.path] ?? null }));
}

/** Why a part cannot be taken yet. */
export function lacks(pick: Pick, pins: Record<string, number | null>): string | null {
  if (pick.use === "board" && !pick.target) return "Choose the board";
  if (pick.use === "patch" && !pick.target && !(pins[pick.part.name] ?? pinsIn(pick.part.name))) return "Pins?";
  return null;
}

/** Whether taking it reads its shape from the file. A board is drawn from its own project: its CAD shape only says where it is. */
export const needsShape = (pick: Pick) => pick.use !== "section";

const bare = ({ translationMm, rotation }: Pose): Pose => ({ translationMm, rotation });
const centre = (b: Bounds | null | undefined): Pose["translationMm"] => (b ? b.minMm.map((v, i) => (v + b.maxMm[i]) / 2) as Pose["translationMm"] : [0, 0, 0]);

/** The things of one use that no part is yet, to match a part to. */
export function targetsFor(document: SystemDocument, use: AssemblyUse): { id: string; name: string }[] {
  const lists: Record<AssemblyUse, { id: string; name: string }[] | undefined> = {
    section: document.sections, board: document.occurrences?.filter((o) => o.kind !== "device"), device: document.occurrences?.filter((o) => o.kind === "device"), patch: document.patches, model: document.bodies,
  };
  return (lists[use] ?? []).filter((x) => !document.assemblyParts?.[x.id]);
}

/** Rows below everything on the sheet, one for each section. */
function sheetSpots(blocks: { id: string; section: string | null }[], below: number): Record<string, { x: number; y: number }> {
  const [WIDE, TALL, ACROSS] = [50.8, 30.48, 6];
  const out: Record<string, { x: number; y: number }> = {};
  let y = below;
  for (const section of new Set(blocks.map((b) => b.section))) {
    const own = blocks.filter((b) => b.section === section);
    own.forEach((b, i) => { out[b.id] = { x: (i % ACROSS) * WIDE, y: y + Math.floor(i / ACROSS) * TALL }; });
    y += Math.ceil(own.length / ACROSS) * TALL + TALL / 2;
  }
  return out;
}

export interface Shapes { get: (path: string) => { model: SystemModel | null; reason: string | null } | undefined }

/** The edits that take `picks`, and the parts that could not be taken. `below` is where the sheet ends; `sizes` the boxes of what is in the system. */
export function takeOps({ document, file, tree, marks, picks, pins, shapes, below, sizes }: {
  document: SystemDocument; file: { key: string; name: string }; tree: Tree; marks: Marks; picks: Pick[]; pins: Record<string, number | null>; shapes: Shapes; below: number; sizes: ReadonlyMap<string, Bounds | null>;
}): { ops: Op[]; failed: { name: string; reason: string }[] } {
  const used = new Set(usedIds(document));
  const names = { section: (document.sections ?? []).map((x) => x.name), block: (document.occurrences ?? []).map((x) => x.name), patch: (document.patches ?? []).map((x) => x.name), body: (document.bodies ?? []).map((x) => x.name) };
  const failed: { name: string; reason: string }[] = [];
  const made: Op[] = [];
  const poses: Record<string, unknown> = {};
  const parts: Record<string, AssemblyPart> = {};
  const sections: Record<string, string> = {};
  const blocks: { id: string; section: string | null }[] = [];
  const sectionAt = new Map(Object.entries(document.assemblyParts ?? {}).flatMap(([id, p]) => (document.sections?.some((s) => s.id === id) ? [[p.path, id] as const] : [])));
  const name = (list: string[], base: string) => { const free = freeName(base.slice(0, 110), list); list.push(free); return free; };
  const claim = (id: string) => { used.add(id); return id; };
  const measured = { tool: "step", design: file.name };

  for (const { part, use, target } of [...picks].sort((a, b) => Number(b.use === "section") - Number(a.use === "section"))) {
    const at = bare(part.anchor);
    if (use === "section") {
      const id = target ?? claim(nextId("s", used));
      if (!target) made.push({ op: "add-section", id, name: name(names.section, part.name) });
      parts[id] = { path: part.path, at };
      sectionAt.set(part.path, id);
      continue;
    }
    const shape = shapes.get(part.path);
    let id = target;
    if (use === "model" && !shape?.model) { failed.push({ name: part.name, reason: shape?.reason ?? "No shape" }); continue; }
    if (use === "board") {
      if (!id) continue;
      // Its own project says nothing of how the mechanical team drew it, so the middles go together.
      const middle = shape?.model ? pointAt(part.anchor, centre(shape.model.boundsMm)) : at.translationMm;
      const own = pointAt({ translationMm: [0, 0, 0], rotation: part.anchor.rotation }, centre(sizes.get(id)));
      poses[id] = { translationMm: middle.map((v, i) => v - own[i]), rotation: part.anchor.rotation, measured };
      parts[id] = { path: part.path, at };
      if (!shape?.model) failed.push({ name: part.name, reason: shape?.reason ?? "No shape" });
    } else {
      if (use === "device") {
        const label = id ? "" : name(names.block, part.name);
        id ??= claim(blockId(label, "device", used));
        if (!target) { made.push({ op: "add-occurrence", id, kind: "device", name: label, connectors: [] }); blocks.push({ id, section: null }); }
      } else if (use === "patch") {
        id ??= claim(nextId("pc", used));
        if (!target) made.push({ op: "add-patch", id, name: name(names.patch, id.toUpperCase()), kind: "plug-socket", mounting: "panel", pinCount: pins[part.name] ?? pinsIn(part.name) ?? 1 });
      } else {
        id ??= claim(nextId("part-", used));
        made.push(target ? { op: "set-body", id, model: shape!.model!.key } : { op: "add-body", id, name: name(names.body, part.name), model: shape!.model!.key });
      }
      // Its shape is cut in the same frame.
      poses[id] = { ...at, measured };
      parts[id] = { path: part.path, at, ...(use !== "model" && shape?.model ? { model: shape.model.key } : {}) };
      if (!shape?.model) failed.push({ name: part.name, reason: shape?.reason ?? "No shape" });
    }
    const section = holders(tree.list, part).map((h) => sectionAt.get(h.path)).find(Boolean);
    if (section) sections[id] = section;
    const block = blocks.find((b) => b.id === id);
    if (block) block.section = section ?? null;
  }
  const layout = sheetSpots(blocks, below);
  const items = (op: string, map: Record<string, unknown>): Op[] => (Object.keys(map).length ? [{ op, items: map }] : []);
  return {
    ops: [{ op: "set-assembly", assembly: { file: file.key, name: file.name, marks } }, ...made, ...items("set-layout", layout), ...items("set-poses", poses), ...items("put-in-section", sections), ...items("set-assembly-parts", parts)],
    failed,
  };
}

export type Change = AssemblyReview & { state: "moved" | "renamed" | "unclear" | "gone" };
/** What a newer file does to what was taken: everything that is not where it was. */
export const changesIn = (file: AssemblyFile): Change[] => file.parts.filter((p): p is Change => p.state !== "same");

/** Where everything the file still has is in it; `chosen` settles the unclear ones. */
function located(file: AssemblyFile, chosen: Targets): { id: string; part: AssemblyPlacement }[] {
  const byPath = new Map(file.placements.map((p) => [p.path, p]));
  return file.parts.flatMap((p) => { const part = byPath.get(p.path ?? chosen[p.id] ?? ""); return part ? [{ id: p.id, part }] : []; });
}

/** Things whose shape may have changed with the file: their paths in it. */
export function shapesToRead(document: SystemDocument, file: AssemblyFile, chosen: Targets): string[] {
  return located(file, chosen).filter(({ id }) => document.assemblyParts?.[id]?.model || document.bodies?.some((b) => b.id === id)).map(({ part }) => part.path);
}

/** The edits that go over to a newer file. What it no longer has stays where it is. */
export function acceptOps(document: SystemDocument, file: AssemblyFile, chosen: Targets, shapes: Shapes): Op[] {
  const poses: Record<string, unknown> = {};
  const parts: Record<string, AssemblyPart> = {};
  const bodies: Op[] = [];
  const marks = { ...document.assembly?.marks };
  const moved = new Set(changesIn(file).filter((p) => p.state === "moved" || p.state === "unclear").map((p) => p.id));
  for (const { id, part } of located(file, chosen)) {
    const was = document.assemblyParts?.[id];
    if (!was) continue;
    const key = shapes.get(part.path)?.model?.key;
    // A part under a new name keeps its use.
    const use = marks[was.path.split("/").pop()!.replace(/\[\d+\]$/, "")];
    if (use && !marks[part.name]) marks[part.name] = use;
    const own = document.poses?.[id];
    if (own && moved.has(id)) poses[id] = { ...carried(bare(own), was.at, part.anchor), measured: { tool: "step", design: file.name } };
    parts[id] = { path: part.path, at: bare(part.anchor), ...(was.model ? { model: key ?? was.model } : {}) };
    const body = document.bodies?.find((b) => b.id === id);
    if (body && key && key !== body.model) bodies.push({ op: "set-body", id, model: key });
  }
  return [
    { op: "set-assembly", assembly: { file: file.key, name: file.name, marks } }, ...bodies,
    ...(Object.keys(poses).length ? [{ op: "set-poses", items: poses }] : []),
    ...(Object.keys(parts).length ? [{ op: "set-assembly-parts", items: parts }] : []),
  ];
}

/** How far a part has moved, mm. */
export function distance(a: Pose, b: Pose): number {
  return Math.hypot(...a.translationMm.map((v, i) => v - b.translationMm[i]));
}

/** What everything that can be taken from the assembly is called. */
export function thingNames(document: SystemDocument): Map<string, string> {
  return new Map([...(document.sections ?? []), ...(document.occurrences ?? []), ...(document.patches ?? []), ...(document.bodies ?? [])].map((x) => [x.id, x.name]));
}
