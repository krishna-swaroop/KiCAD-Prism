import { useMemo, useState } from "react";

import { useServerState } from "@/lib/server-state";

import { readCad, readScene, type Pose, type SystemCad, type SystemDocument, type SystemRecord, type SystemScene } from "../api";
import { useRetry } from "../use-system";
import { cadChanges, NO_CHANGES, ownPoses, type CadChanges, type Settled } from "./scene";

export interface SceneState {
  scene: SystemScene | undefined;
  error: string | null;
  cad: SystemCad | null;
  own: ReadonlyMap<string, Pose>;
  changes: CadChanges;
}

/** The 3D scene and the CAD design it is linked to, followed closely while the view is open. */
export function useScene(systemId: string, record: SystemRecord | null, open: boolean): SceneState {
  const etag = open ? record?.etag ?? null : null;
  const document: SystemDocument | undefined = record?.document;
  const read = useServerState(etag ? ["systems", "scene", systemId, etag] : null, (signal) => readScene(systemId, signal), { keepPrevious: true, retainMs: 60_000 });
  useRetry(read.data, read.refresh);
  const [live, setLive] = useState(false);
  const link = useServerState(etag ? ["systems", "cad", systemId] : null, (signal) => readCad(systemId, signal), {
    keepPrevious: true, pollMs: live ? 400 : 4000, whileVisible: true,
  });
  const cad = link.data?.link ? link.data : null;
  const now = cad?.link?.live ?? false;
  if (now !== live) setLive(now);

  const scene = read.data;
  const own = useMemo(() => (scene && document ? ownPoses(scene, document) : new Map<string, Pose>()), [scene, document]);
  const [settled, setSettled] = useState<Settled | null>(null);
  if (scene && cad?.caughtUp === scene.etag && scene.etag === record?.etag && settled?.etag !== scene.etag) setSettled({ etag: scene.etag, poses: own });
  const changes = useMemo(() => (document ? cadChanges(own, cad, settled, document) : NO_CHANGES), [own, cad, settled, document]);
  return { scene, error: read.error && !scene ? read.error.message : null, cad, own, changes };
}
