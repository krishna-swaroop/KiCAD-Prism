/** Edits to what is in 3D and in which section: how they show before the server answers, and how they are undone. */
import type { AssemblyPart, Body, DocumentSection, Op, Pose, SystemAssembly, SystemDocument, TypedConnector } from "./api";

export type PlacingList = "sections" | "bodies" | "poses" | "inSection" | "assemblyParts" | "assembly";
interface Change { list: string; id: string; before: unknown; after: unknown }

/** Kept by the id of the thing they are about. */
const MAPS = { poses: "set-poses", inSection: "put-in-section", assemblyParts: "set-assembly-parts" } as const;
type MapName = keyof typeof MAPS;
const NAMES = Object.keys(MAPS) as MapName[];

export function placingParts(document: SystemDocument): { list: PlacingList; id: string; value: unknown }[] {
  return [
    ...(document.sections ?? []).map((x) => ({ list: "sections" as const, id: x.id, value: x })),
    ...(document.bodies ?? []).map((x) => ({ list: "bodies" as const, id: x.id, value: x })),
    ...NAMES.flatMap((list) => Object.entries(document[list] ?? {}).map(([id, value]) => ({ list, id, value }))),
    ...(document.assembly ? [{ list: "assembly" as const, id: "", value: document.assembly }] : []),
  ];
}

const without = <T,>(map: Record<string, T> | undefined, id: string) => Object.fromEntries(Object.entries(map ?? {}).filter(([key]) => key !== id));

/** The document once `id` is gone: nothing says where it was. */
export function unplaced(document: SystemDocument, id: string): SystemDocument {
  return { ...document, poses: without(document.poses, id), inSection: without(document.inSection, id), assemblyParts: without(document.assemblyParts, id) };
}

/** The document with a placing op applied, or null when the op is another kind. */
export function applyPlacingOp(document: SystemDocument, op: string, given: Record<string, unknown>): SystemDocument | null {
  const { id, name, model } = given as { id: string; name?: string; model?: string };
  const map = NAMES.find((n) => MAPS[n] === op);
  if (map) {
    const next: Record<string, unknown> = { ...document[map] };
    for (const [key, value] of Object.entries(given.items as Record<string, unknown>)) if (value) next[key] = value; else delete next[key];
    return { ...document, [map]: next };
  }
  const retired = [...(document.retiredIds ?? []), id];
  switch (op) {
    case "add-section": return { ...document, sections: [...(document.sections ?? []), { id, name: name! }] };
    case "rename-section": return { ...document, sections: document.sections?.map((s) => (s.id === id ? { ...s, name: name! } : s)) };
    case "remove-section": return {
      ...unplaced(document, id), sections: document.sections?.filter((s) => s.id !== id), retiredIds: retired,
      inSection: Object.fromEntries(Object.entries(document.inSection ?? {}).filter(([, section]) => section !== id)),
    };
    case "add-body": return { ...document, bodies: [...(document.bodies ?? []), { id, name: name!, model: model! }] };
    case "set-body": return { ...document, bodies: document.bodies?.map((b) => (b.id === id ? { ...b, ...(name === undefined ? {} : { name }), ...(model === undefined ? {} : { model }) } : b)) };
    case "remove-body": return { ...unplaced(document, id), bodies: document.bodies?.filter((b) => b.id !== id), retiredIds: retired };
    case "set-assembly": return { ...document, assembly: (given.assembly as SystemAssembly | null) ?? undefined, ...(given.assembly ? {} : { assemblyParts: {} }) };
    case "set-connectors": return { ...document, occurrences: document.occurrences?.map((o) => (o.id === id ? { ...o, connectors: given.connectors as TypedConnector[] } : o)) };
    default: return null;
  }
}

/** The ops that put placing changes back. They run once everything else is back; `gone` are the things that will have been taken out. */
export function undoPlacingOps(changes: Change[], gone: ReadonlySet<string>): Op[] {
  const of = <T,>(list: PlacingList) => changes.filter((c) => c.list === list) as { id: string; before: T | undefined; after: T | undefined }[];
  const [sections, bodies] = [of<DocumentSection>("sections"), of<Body>("bodies")];
  const [assembly] = of<SystemAssembly>("assembly");
  const leaving = new Set([...gone, ...[...sections, ...bodies].filter((c) => !c.before).map((c) => c.id)]);
  const put = (list: MapName): Op[] => {
    const items = of<Pose | string | AssemblyPart>(list).filter((c) => !leaving.has(c.id)).map((c) => [c.id, c.before ?? null]);
    return items.length ? [{ op: MAPS[list], items: Object.fromEntries(items) }] : [];
  };
  return [
    ...sections.flatMap((c): Op[] => (!c.before ? [] : c.after ? [{ op: "rename-section", id: c.id, name: c.before.name }] : [{ op: "add-section", ...c.before, restore: true }])),
    ...bodies.flatMap((c): Op[] => (!c.before ? [] : c.after ? [{ op: "set-body", id: c.id, name: c.before.name, model: c.before.model }] : [{ op: "add-body", ...c.before, restore: true }])),
    ...(assembly?.before ? [{ op: "set-assembly", assembly: assembly.before }] : []),
    ...NAMES.flatMap(put),
    ...(assembly && !assembly.before ? [{ op: "set-assembly", assembly: null }] : []),
    ...bodies.filter((c) => !c.before).map((c) => ({ op: "remove-body", id: c.id })),
    ...sections.filter((c) => !c.before).map((c) => ({ op: "remove-section", id: c.id })),
  ];
}
