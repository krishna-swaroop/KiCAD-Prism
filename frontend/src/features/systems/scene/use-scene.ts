import { useMemo, useState } from "react";

import { useServerState } from "@/lib/server-state";

import { readCad, readHarnessCad, readScene, type HarnessCad, type Pose, type SystemCad, type SystemDocument, type SystemRecord, type SystemScene } from "../api";
import { useRetry } from "../use-system";
import { cadChanges, NO_CHANGES, ownPoses, type CadChanges, type Settled } from "./scene";

export interface SceneState {
  scene: SystemScene | undefined;
  /** Why the scene could not be read; one read before stays. */
  error: string | null;
  again: () => unknown;
  /** The link could not be asked for: what it last said may be old. */
  offline: boolean;
  cad: SystemCad | null;
  own: ReadonlyMap<string, Pose>;
  changes: CadChanges;
  /** The designs harnesses are being shaped in now. */
  shaping: ReadonlyMap<string, HarnessCad>;
}

/** The 3D scene and the CAD design it is linked to, followed closely while the view is open. */
export function useScene(systemId: string, record: SystemRecord | null, open: boolean, contentEtag: string | null = record?.etag ?? null): SceneState {
  const sceneEtag = contentEtag ?? record?.etag ?? null;
  const pollEtag = open ? sceneEtag : null;
  const document: SystemDocument | undefined = record?.document;
  // Never fetch /scene while 3D is closed (calling /scene queues missing board builds);
  // keep the last loaded scene for this system in local state across tab switches.
  const read = useServerState(pollEtag ? ["systems", "scene", systemId, pollEtag] : null, (signal) => readScene(systemId, signal), { keepPrevious: true, retainMs: 60_000 });
  useRetry(open ? read.data : undefined, read.refresh);
  const [kept, setKept] = useState<{ systemId: string; scene: SystemScene } | null>(null);
  if (read.data && (kept?.systemId !== systemId || kept.scene !== read.data)) {
    setKept({ systemId, scene: read.data });
  }
  const [live, setLive] = useState(false);
  const link = useServerState(pollEtag ? ["systems", "cad", systemId] : null, (signal) => readCad(systemId, signal), {
    keepPrevious: true, pollMs: live ? 100 : 4000, whileVisible: true,
  });
  const cad = link.data?.link ? link.data : null;
  const designs = link.data?.harnesses;
  const now = (cad?.link?.live ?? false) || Object.keys(designs ?? {}).length > 0;
  if (now !== live) setLive(now);

  // Read again only when a design changes, or what it is compared with.
  const drawn = JSON.stringify(Object.entries(designs ?? {}).sort());
  const paths = useServerState(pollEtag && drawn !== "[]" ? ["systems", "cad-harnesses", systemId, pollEtag, drawn] : null, (signal) =>
    Promise.all((JSON.parse(drawn) as [string, string][]).map(async ([id]) => [id, await readHarnessCad(systemId, id, signal)] as const)), { keepPrevious: true });
  const shaping = useMemo(() => new Map(drawn === "[]" ? [] : paths.data), [drawn, paths.data]);

  const scene = read.data ?? (kept?.systemId === systemId ? kept.scene : undefined);
  const own = useMemo(() => (scene && document ? ownPoses(scene, document) : new Map<string, Pose>()), [scene, document]);
  const [settled, setSettled] = useState<Settled | null>(null);
  // Blocks moved on the Sheet change nothing here, though they give the system a newer version.
  const current = scene?.etag === record?.etag || (scene !== undefined && scene === read.data && !read.placeholder);
  if (scene && (cad?.caughtUp === scene.etag || cad?.caughtUp === record?.etag) && current && settled?.etag !== scene.etag) setSettled({ etag: scene.etag, poses: own });
  const changes = useMemo(() => (document ? cadChanges(own, cad, settled, document) : NO_CHANGES), [own, cad, settled, document]);
  return { scene, error: read.error?.message ?? null, again: read.refresh, offline: Boolean(link.error), cad, own, changes, shaping };
}
