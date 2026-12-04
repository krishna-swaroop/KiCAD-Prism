/**
 * The system's 3D scene (P3-04) as the `prism.system_scene.a0` descriptor that
 * `<prism-semantic-viewer mode="system">` draws (D58). Every body is a model
 * occurrence: the viewer loads each model key's GLB once and draws all its
 * bodies as instances of it, at `matrix × toBody`.
 */
import type { Matrix4, SceneBody, SystemScene } from "../api";

export const SYSTEM_SCENE_SCHEMA = "prism.system_scene.a0";

export interface DescriptorOccurrence {
  path: string;
  label: string;
  kind: "body";
  assetId: null;
  /** The model the viewer instances: one renderer per `glbKey`, read from `url`. */
  model: { glbKey: string; url: string; matrixMm: Matrix4; boundsMm: null };
  /** Body → root frame, mm. */
  worldMatrix: Matrix4;
  boundsMm: null;
  restricted: false;
  movable: false;
  explode: null;
}

export interface SystemSceneDescriptor {
  schema: typeof SYSTEM_SCENE_SCHEMA;
  occurrences: DescriptorOccurrence[];
  assets: [];
  harnesses: [];
  showHarnesses: false;
}

/** The bodies drawn with each model, by model key; bodies without a model (or a known one) draw nothing. */
export function modelInstances(scene: SystemScene): Map<string, SceneBody[]> {
  const out = new Map<string, SceneBody[]>();
  for (const body of scene.bodies) {
    if (body.model == null || !scene.models[body.model]) continue;
    const list = out.get(body.model);
    if (list) list.push(body);
    else out.set(body.model, [body]);
  }
  return out;
}

export function buildSceneDescriptor(scene: SystemScene): SystemSceneDescriptor {
  const occurrences: DescriptorOccurrence[] = [];
  for (const [key, bodies] of modelInstances(scene)) {
    const model = scene.models[key];
    for (const body of bodies) {
      occurrences.push({
        path: body.id,
        label: body.name,
        kind: "body",
        assetId: null,
        model: { glbKey: key, url: model.url, matrixMm: model.toBody, boundsMm: null },
        worldMatrix: body.matrix,
        boundsMm: null,
        restricted: false,
        movable: false,
        explode: null,
      });
    }
  }
  return { schema: SYSTEM_SCENE_SCHEMA, occurrences, assets: [], harnesses: [], showHarnesses: false };
}

/** The sheet's occurrence a body belongs to: the top of its path. */
export function sheetOccurrence(body: SceneBody): string {
  return body.path[0] ?? body.id;
}

/**
 * The body to show selected for the sheet's selection: the body itself, else
 * the first body of that occurrence; null when none is drawn.
 */
export function bodyForSelection(scene: SystemScene, selected: string | null): string | null {
  if (!selected) return null;
  const drawn = scene.bodies.filter((body) => body.model != null && scene.models[body.model]);
  return (drawn.find((body) => body.id === selected) ?? drawn.find((body) => sheetOccurrence(body) === selected))?.id ?? null;
}
