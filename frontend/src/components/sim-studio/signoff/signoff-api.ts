import { fetchJson } from "@/lib/api";

import type { RunAllResult, SignoffComparison, SignoffReport, SignoffRevision } from "./signoff-model";

const setup = (projectId: string, setupId: string) =>
    `/api/projects/${encodeURIComponent(projectId)}/sim/a0/setups/${encodeURIComponent(setupId)}`;

/** Per rail, part and question whether it passes, from the latest run of each analysis. */
export function readSignoff(projectId: string, setupId: string, signal?: AbortSignal): Promise<SignoffReport> {
    return fetchJson(`${setup(projectId, setupId)}/signoff`, { signal }, "Could not read the sign-off report");
}

/** Queue every analysis that is ready and has no current result. */
export function runAll(projectId: string, setupId: string, etag: string): Promise<RunAllResult> {
    return fetchJson(`${setup(projectId, setupId)}/run-all`, { method: "POST", headers: { "If-Match": etag } }, "Could not start the runs");
}

/** The setups and commits with results to compare with, newest first. */
export function listRevisions(projectId: string, setupId: string, signal?: AbortSignal): Promise<SignoffRevision[]> {
    return fetchJson(`${setup(projectId, setupId)}/signoff/revisions`, { signal }, "Could not list the revisions");
}

export function compareSignoff(projectId: string, setupId: string, base: { setup_id: string; commit?: string | null }, signal?: AbortSignal): Promise<SignoffComparison> {
    const query = new URLSearchParams({ base_setup: base.setup_id, ...(base.commit ? { base_commit: base.commit } : {}) });
    return fetchJson(`${setup(projectId, setupId)}/signoff/compare?${query}`, { signal }, "Could not compare the revisions");
}
