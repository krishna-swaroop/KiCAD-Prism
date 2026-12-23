/** A bought-out device's connectors as its catalog revision stores them, and what the editor does to them. */
import type { Op, SystemDocument, TypedConnector } from "@/features/systems/api";

export type Vector = [number, number, number];
/** In the 3D model's own frame, mm, Z up. `key` is the way pin 1 is, across `normal`. */
export interface DevicePlace { pointMm: Vector; normal: Vector; key?: Vector | null }
export interface DeviceConnector {
  name: string;
  part: string;
  matingParts: string[];
  contacts: string[];
  backshell: string;
  at: DevicePlace | null;
  /** Pins with the same `joined` label are one net inside the device. */
  pins: Array<{ number: string; name: string; joined?: string; noConnect?: boolean }>;
}

export const connectorsOf = (component: { interface?: unknown }): DeviceConnector[] =>
  (component.interface as { connectors?: DeviceConnector[] } | undefined)?.connectors ?? [];

export function newConnector(connectors: readonly DeviceConnector[]): DeviceConnector {
  let n = 1;
  while (connectors.some((c) => c.name === `J${n}`)) n += 1;
  return { name: `J${n}`, part: "", matingParts: [], contacts: [], backshell: "", at: null, pins: [] };
}

/** What a connector still lacks, the worst first. Only one without pins keeps the device from being released. */
export function missing(c: DeviceConnector): string[] {
  return [
    ...(c.pins.length ? [] : ["No pins"]), ...(c.part ? [] : ["No part"]),
    ...(c.matingParts.length ? [] : ["No mating part"]), ...(c.at ? [] : ["Not placed"]),
  ];
}

export const FACES: Record<string, Vector> = { "+X": [1, 0, 0], "-X": [-1, 0, 0], "+Y": [0, 1, 0], "-Y": [0, -1, 0], "+Z": [0, 0, 1], "-Z": [0, 0, -1] };
export const faceOf = (normal: Vector): string | null =>
  Object.keys(FACES).find((face) => FACES[face].every((v, i) => Math.abs(v - normal[i]) < 1e-4)) ?? null;

/** A connector moved or turned; pin 1's direction goes when it is no longer across the way it faces. */
export function placed(at: DevicePlace | null, change: Partial<DevicePlace>): DevicePlace {
  const next = { pointMm: [0, 0, 0] as Vector, normal: [0, 0, 1] as Vector, key: null, ...at, ...change };
  const along = next.key ? next.key.reduce((sum, v, i) => sum + v * next.normal[i], 0) : 0;
  return Math.abs(along) > 0.01 ? { ...next, key: null } : next;
}

/** Whether a converted model has anything to draw; a STEP file without a shape has no size. */
export const hasShape = ({ minMm, maxMm }: { minMm: readonly number[]; maxMm: readonly number[] }): boolean =>
  minMm.every((low, i) => low <= maxMm[i] && Math.abs(low) < 1e6);

/** The one thing a device's own drawing has. */
export const DEVICE = "device";

/** The device as a system of its own, which the pin list and the 3D marks work on. */
export function asDocument(name: string, connectors: readonly DeviceConnector[]): SystemDocument {
  return { occurrences: [{ id: DEVICE, name, kind: "device", connectors: connectors.map((c): TypedConnector => ({
    name: c.name, pinCount: c.pins.length, pins: c.pins.map(({ number, name, joined, noConnect }) => ({ number, ...(name ? { name } : {}), ...(joined ? { joined } : {}), ...(noConnect ? { noConnect } : {}) })), ...(c.at ? { at: { pointMm: c.at.pointMm, normal: c.at.normal } } : {}),
  })) }] } as unknown as SystemDocument;
}

/** The connectors after what the pin list or a click in 3D did to them. */
export function withOps(connectors: readonly DeviceConnector[], ops: readonly Op[]): DeviceConnector[] {
  let next = [...connectors];
  for (const op of ops) {
    if (op.op !== "set-connectors") continue;
    next = (op.connectors as TypedConnector[]).map((typed) => {
      const own = next.find((c) => c.name === typed.name) ?? { ...newConnector([]), name: typed.name };
      const moved = typed.at && JSON.stringify([typed.at.pointMm, typed.at.normal]) !== JSON.stringify([own.at?.pointMm, own.at?.normal]);
      return { ...own, pins: typed.pins ? typed.pins.map((p) => ({ number: p.number, name: p.name ?? "", ...(p.joined ? { joined: p.joined } : {}), ...(p.noConnect ? { noConnect: true } : {}) })) : own.pins, at: moved ? placed(own.at, typed.at!) : own.at };
    });
  }
  return next;
}
