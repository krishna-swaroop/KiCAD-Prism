/**
 * The design block library's client for `/api/catalog/design-blocks`: one
 * function per operation, every request through `lib/api.ts`. Writes to one
 * block send the revision the page shows as `If-Match`; a stale one answers
 * 412 `revision_conflict`.
 */
import { fetchJson, fetchText, ifMatch } from "@/lib/api";
import type {
  ComponentBlockUse,
  DesignBlock,
  DesignBlockAuditEvent,
  DesignBlockFileKind,
  DesignBlockPage,
  DesignBlockProjectUse,
  DesignBlockRevision,
} from "@/types/design-blocks";

const BLOCKS = "/api/catalog/design-blocks";
const id = encodeURIComponent;
const block = (blockId: string) => `${BLOCKS}/${id(blockId)}`;
const withSignal = (signal?: AbortSignal): RequestInit | undefined => (signal ? { signal } : undefined);
type Items<T> = { items: T[] };

export interface DesignBlockListQuery {
  q?: string;
  library?: string;
  stage?: string;
  limit?: number;
  offset?: number;
}

export function listDesignBlocks(query: DesignBlockListQuery, signal?: AbortSignal) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  return fetchJson<DesignBlockPage>(`${BLOCKS}?${params.toString()}`, withSignal(signal));
}

export function getDesignBlock(blockId: string, signal?: AbortSignal) {
  return fetchJson<DesignBlock>(block(blockId), withSignal(signal));
}

export async function listDesignBlockRevisions(blockId: string, signal?: AbortSignal) {
  return (await fetchJson<Items<DesignBlockRevision>>(`${block(blockId)}/revisions`, withSignal(signal))).items;
}

export async function getDesignBlockAudit(blockId: string, signal?: AbortSignal) {
  return (await fetchJson<Items<DesignBlockAuditEvent>>(`${block(blockId)}/audit`, withSignal(signal))).items;
}

export async function getDesignBlockUsage(blockId: string, signal?: AbortSignal) {
  return (await fetchJson<Items<DesignBlockProjectUse>>(`${block(blockId)}/usage`, withSignal(signal))).items;
}

export async function listBlocksUsingComponent(componentId: string, signal?: AbortSignal) {
  return (await fetchJson<Items<ComponentBlockUse>>(`${BLOCKS}/by-component/${id(componentId)}`, withSignal(signal))).items;
}

export function designBlockFileUrl(blockId: string, revisionId: string, kind: DesignBlockFileKind) {
  return `${block(blockId)}/revisions/${id(revisionId)}/files/${kind}`;
}

export function readDesignBlockFile(blockId: string, revisionId: string, kind: DesignBlockFileKind, signal?: AbortSignal) {
  return fetchText(designBlockFileUrl(blockId, revisionId, kind), withSignal(signal));
}

export async function importDesignBlocks(archive: File, library: string) {
  const body = new FormData();
  body.set("file", archive);
  body.set("library", library);
  return (await fetchJson<Items<DesignBlock>>(`${BLOCKS}/import`, { method: "POST", body })).items;
}

export function updateDesignBlockMetadata(
  blockId: string,
  revisionId: string,
  patch: { description?: string; keywords?: string; fields?: Record<string, string> },
) {
  return fetchJson<DesignBlock>(block(blockId), {
    method: "PATCH",
    body: JSON.stringify(patch),
    headers: ifMatch("design-block", blockId, revisionId),
  });
}

export function replaceDesignBlockFiles(blockId: string, revisionId: string, schematic: File, board: File | null) {
  const body = new FormData();
  body.set("schematic", schematic);
  if (board) body.set("board", board);
  return fetchJson<DesignBlock>(`${block(blockId)}/files`, {
    method: "PUT",
    body,
    headers: ifMatch("design-block", blockId, revisionId),
  });
}

export interface DesignBlockTransition {
  workflow_stage: string;
  review_note: string;
  self_approval_override_reason: string;
  expected_manifest_hash: string;
}

export function transitionDesignBlock(blockId: string, revisionId: string, transition: DesignBlockTransition) {
  return fetchJson<DesignBlock>(`${block(blockId)}/release`, {
    method: "POST",
    body: JSON.stringify(transition),
    headers: ifMatch("design-block", blockId, revisionId),
  });
}
