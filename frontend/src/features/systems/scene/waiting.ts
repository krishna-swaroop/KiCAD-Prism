/** What the 3D view still lacks: why each bundle or thing is not where it belongs, and where that is put right. */
import type { SystemDocument, SystemScene, ViewHarness } from "../api";
import { designator } from "../harness/model";
import type { Pointing } from "./connector-marks";

export interface Waiting {
  key: string;
  name: string;
  why: string;
  /** What to select. */
  select: string;
  /** What to bring into view, by path. */
  frame: string[];
  /** The connector to point at on its device's shape, when its position is what is missing. */
  point?: Pointing;
  /** It has to be moved to where it belongs. */
  move?: boolean;
  /** Drawn where it may run: nothing holds it up. */
  estimated?: boolean;
}

/** Bundles with no path, then those with an estimated one. Connectors with no position hold bundles up: each is one line.
 *  `shaped` has what has a 3D model to point at. */
export function notRouted(harnesses: readonly ViewHarness[], document: SystemDocument, shaped: ReadonlySet<string>): Waiting[] {
  const names = new Map([...(document.occurrences ?? []), ...(document.patches ?? [])].map((o) => [o.id, o.name]));
  const lost = new Map<string, Waiting>();
  const rest: Waiting[] = [];
  for (const h of harnesses) {
    const nowhere = h.ends.filter((e) => (e.occ || e.patch) && !e.at);
    for (const b of h.bundles) {
      if (b.run && b.run.source !== "estimated") continue;
      if (b.run || !nowhere.length) {
        const near = h.ends.filter((e) => e.id === b.a || e.id === b.b).flatMap((e) => e.occ ?? e.patch ?? []);
        rest.push({
          key: `${h.id}/${b.id}`, name: `${h.name} ${b.designator}`, why: b.run ? "Not shaped" : `Nothing joins ${designator(b.a)} to a connector`,
          select: `${h.id}/${b.id}`, frame: [...new Set(near)], ...(b.run ? { estimated: true } : {}),
        });
        continue;
      }
      for (const e of nowhere) {
        const on = (e.occ ?? e.patch)!;
        const key = `${on}/${e.conn ?? ""}`;
        const name = names.get(on) ?? on;
        // Only a device with connectors of its own, or a patch connector, has its place pointed at: on its shape.
        const typed = e.patch || document.occurrences?.find((o) => o.id === on)?.connectors;
        lost.set(key, {
          key, name: e.conn ? `${name} ${e.conn}` : name, why: typed && !shaped.has(on) ? "No 3D model" : "No position for the connector", select: on, frame: [on],
          ...(typed && shaped.has(on) ? { point: { device: on, name: e.conn ?? name } } : {}),
        });
      }
    }
  }
  return [...lost.values(), ...rest];
}

/** Things no person, mate or CAD design has given a place: they stand where there was room. */
export function notPlaced(scene: SystemScene, names: ReadonlyMap<string, string>): Waiting[] {
  return scene.items.filter((i) => i.source === "unplaced" && !i.path.includes("/")).map((i) => ({
    key: i.path, name: names.get(i.path) ?? i.name, why: "No mate or position", select: i.path, frame: [i.path], move: true,
  }));
}
