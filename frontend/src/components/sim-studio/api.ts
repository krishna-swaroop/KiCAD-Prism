import { fetchChecked, fetchJson } from "@/lib/api";
import type { PrismSemanticIndex } from "@/types/prism-selection";

import type { Candidates } from "./dc-drop/candidates";
import type { CanvasLayout, InferredTree } from "./dc-drop/power-tree-model";

import type {
    JsonPatchOperation,
    SetupRecord,
    SetupReadiness,
    SetupRecordSummary,
    SetupReport,
    SimCatalog,
    SimRun,
    SimSetup,
} from "./types";

const setups = (projectId: string) => `/api/projects/${encodeURIComponent(projectId)}/sim/a0/setups`;
const setup = (projectId: string, setupId: string) => `${setups(projectId)}/${encodeURIComponent(setupId)}`;

const json = (method: string, body: unknown, headers: Record<string, string> = {}): RequestInit => ({
    method,
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
});

/** A stored model file: its name in a setup, and the hash the setup pins. */
export interface ModelFile {
    name: string;
    sha256: string;
    size: number;
}

/** Store a part's Touchstone or SPICE file for the project's setups. */
export function uploadModelFile(projectId: string, file: Blob, name: string): Promise<ModelFile> {
    const form = new FormData();
    form.append("file", file, name);
    return fetchJson(`/api/projects/${encodeURIComponent(projectId)}/sim/a0/model-files`, { method: "POST", body: form },
        "Could not store the model file");
}

export function readCatalog(): Promise<SimCatalog> {
    return fetchJson<SimCatalog>("/api/sim/a0/catalog", undefined, "Could not load the simulation catalog");
}

export function listSetups(projectId: string): Promise<SetupRecordSummary[]> {
    return fetchJson(setups(projectId), undefined, "Could not load setups");
}

/** A new setup. `seed` fills its power tree from the netlist, or leaves it blank; without one it has the netlist's rails only. */
export function draftSetup(
    projectId: string, kind: string, name: string, options: { commit?: string; seed?: "inferred" | "blank" } = {},
): Promise<SetupRecord> {
    return fetchJson(setups(projectId), json("POST", { kind, name, ...options }), "Could not draft the setup");
}

export function readSetup(projectId: string, setupId: string): Promise<SetupRecord> {
    return fetchJson(setup(projectId, setupId), undefined, "Could not load the setup");
}

export function patchSetup(
    projectId: string, setupId: string, etag: string, operations: JsonPatchOperation[],
): Promise<SetupRecord> {
    return fetchJson(
        setup(projectId, setupId),
        json("PATCH", operations, { "Content-Type": "application/json-patch+json", "If-Match": etag }),
        "Could not change the setup",
    );
}

export function replaceSetup(projectId: string, setupId: string, etag: string, document: SimSetup): Promise<SetupRecord> {
    return fetchJson(setup(projectId, setupId), json("PUT", document, { "If-Match": etag }), "Could not save the setup");
}

export async function deleteSetup(projectId: string, setupId: string, etag: string): Promise<void> {
    await fetchChecked(setup(projectId, setupId), { method: "DELETE", headers: { "If-Match": etag } }, "Could not delete the setup");
}

export function submitSetup(projectId: string, setupId: string, etag: string, analysisId: string): Promise<SimRun> {
    return fetchJson(`${setup(projectId, setupId)}/submit`, json("POST", { analysis_id: analysisId }, { "If-Match": etag }), "Could not start the run");
}

export function listRuns(projectId: string, signal?: AbortSignal): Promise<SimRun[]> {
    return fetchJson(`/api/projects/${encodeURIComponent(projectId)}/sim/a0/runs`, { signal }, "Could not load runs");
}

export function checkSetup(projectId: string, setupId: string, stage: "validate" | "preflight"): Promise<SetupReport> {
    return fetchJson(`${setup(projectId, setupId)}/${stage}`, { method: "POST" }, `Could not ${stage} the setup`);
}

/** Per question, what the power tree can answer now, and each fact it lacks with the patch that enters it. */
export function readReadiness(projectId: string, setupId: string, signal?: AbortSignal): Promise<SetupReadiness> {
    return fetchJson(`${setup(projectId, setupId)}/readiness`, { signal }, "Could not read what is missing");
}

const project = (projectId: string) => `/api/projects/${encodeURIComponent(projectId)}`;
const commitQuery = (commit?: string) => (commit ? `?commit=${encodeURIComponent(commit)}` : "");

/** The power tree inferred from the netlist (rails, sources, converters, loads, notes), and per kind what to offer (`candidates`). */
export function readPowerTree(projectId: string, commit?: string): Promise<InferredTree & { candidates?: Candidates }> {
    return fetchJson(`${project(projectId)}/sim/a0/power-tree${commitQuery(commit)}`, undefined, "Could not infer the power tree");
}

export function readLayout(projectId: string, setupId: string): Promise<unknown> {
    return fetchJson(`${setup(projectId, setupId)}/layout`, undefined, "Could not load the canvas layout");
}

export function writeLayout(projectId: string, setupId: string, layout: CanvasLayout): Promise<unknown> {
    return fetchJson(`${setup(projectId, setupId)}/layout`, json("PUT", layout), "Could not save the canvas layout");
}

export function readSemanticIndex(projectId: string, commit?: string, signal?: AbortSignal): Promise<PrismSemanticIndex> {
    return fetchJson(`${project(projectId)}/semantic-index/identity${commitQuery(commit)}`, { signal }, "Could not load the board's design index");
}

/** Rebuild the setup's derived analyses (impedance, decoupling, droop, thermal) from its power tree. */
export function refreshImpedance(projectId: string, setupId: string, etag: string): Promise<SetupRecord> {
    return fetchJson(`${setup(projectId, setupId)}/pi-ac`, { method: "POST", headers: { "If-Match": etag } });
}

const runPath = (projectId: string, runId: string) =>
    `/api/projects/${encodeURIComponent(projectId)}/sim/a0/runs/${encodeURIComponent(runId)}`;

/** Plane voltage of a pi-ac run at one frequency, 1 A into `drive`. */
export function submitField(projectId: string, runId: string, fHz: number, drive: string): Promise<SimRun> {
    return fetchJson(`${runPath(projectId, runId)}/field`, json("POST", { f_hz: fHz, drive }));
}

/** A pi-ac run's frozen setup with `operations` applied; the saved setup is untouched. */
export function submitWhatIf(projectId: string, runId: string, operations: JsonPatchOperation[]): Promise<SimRun> {
    return fetchJson(`${runPath(projectId, runId)}/what-if`, json("POST", { operations }));
}

export function listChildren(projectId: string, runId: string, signal?: AbortSignal): Promise<SimRun[]> {
    return fetchJson(`${runPath(projectId, runId)}/children`, { signal });
}

export function readResult<T>(projectId: string, runId: string): Promise<T> {
    return fetchJson(`${runPath(projectId, runId)}/result`);
}

export function readRunSetup(projectId: string, runId: string): Promise<SimSetup> {
    return fetchJson(`${runPath(projectId, runId)}/setup`);
}

export function runFileUrl(projectId: string, runId: string, path: string): string {
    return `${runPath(projectId, runId)}/files/${path.split("/").map(encodeURIComponent).join("/")}`;
}

/** A decoupling site of an impedance check: its part, board value and the setup's model for it. */
export interface PiSite {
    part: string;
    rail: string;
    value: string;
    library_ref: string;
    model: { kind: string; ac?: Record<string, unknown>; derating?: unknown } | null;
    source: string | null;
}

export interface PiSites {
    analysis_id: string;
    rails: string[];
    reference: string;
    sites: PiSite[];
    /** The check's regulator (the rail's source part), when it has one. */
    regulator: (Omit<PiSite, "rail"> & { kind?: "converter" | "source" }) | null;
}

export function readPiSites(projectId: string, setupId: string): Promise<PiSites[]> {
    return fetchJson(`${setup(projectId, setupId)}/pi-ac/sites`);
}
