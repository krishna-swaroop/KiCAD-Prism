import { useEffect, useMemo, useState } from "react";
import { referenceFor } from "./comparison-change-facts";
import type { ComparisonSelection } from "./comparison-selection-bridge";
import type {
    ChangeItem,
    KiCadDocumentDiff,
    KiCadProjectDiffBundle,
    SourceFileRef,
} from "./types";
import { fetchApi } from "@/lib/api";
import { isAbortError } from "@/lib/jobs";
import { registerModuleCacheReset } from "@/lib/module-caches";

export type ComparisonDomain = "schematic" | "pcb";
export type ViewerBlobSource = { filename: string; content: string };

const SUPPORT_FILES_CACHE_LIMIT = 32;
const supportFilesCache = new Map<string, Promise<ViewerBlobSource[]>>();

registerModuleCacheReset(() => {
    supportFilesCache.clear();
});

function loadSupportFiles(
    projectId: string,
    commit: string,
): Promise<ViewerBlobSource[]> {
    const cacheKey = `${projectId}:${commit}`;
    const existing = supportFilesCache.get(cacheKey);
    if (existing) {
        // Refresh LRU order.
        supportFilesCache.delete(cacheKey);
        supportFilesCache.set(cacheKey, existing);
        return existing;
    }
    const root = `/api/projects/${projectId}`;
    const query = `commit=${encodeURIComponent(commit)}`;
    const pending = fetchApi(`${root}/viewer/support-files?${query}`)
        .then(async (response): Promise<ViewerBlobSource[]> => {
            if (!response.ok) {
                throw new Error(`Support files request failed (${response.status})`);
            }
            const payload = (await response.json()) as {
                files?: ViewerBlobSource[];
            };
            return payload.files ?? [];
        })
        .catch((error: unknown) => {
            if (supportFilesCache.get(cacheKey) === pending) {
                supportFilesCache.delete(cacheKey);
            }
            throw error;
        });
    supportFilesCache.set(cacheKey, pending);
    if (supportFilesCache.size > SUPPORT_FILES_CACHE_LIMIT) {
        const oldest = supportFilesCache.keys().next().value;
        if (oldest !== undefined) supportFilesCache.delete(oldest);
    }
    return pending;
}

/** Each sheet below the root, by name, with its text, from one `/schematic/subsheets` read; empty when it fails. */
async function loadSubsheetContent(
    projectId: string,
    commit: string,
    signal: AbortSignal,
): Promise<Map<string, string>> {
    const content = new Map<string, string>();
    try {
        const response = await fetchApi(
            `/api/projects/${projectId}/schematic/subsheets?include=content&commit=${encodeURIComponent(commit)}`,
            { signal },
        );
        if (!response.ok) return content;
        const payload = (await response.json()) as {
            files?: { name?: string; content?: string }[];
        };
        for (const file of payload.files ?? []) {
            if (file.name && typeof file.content === "string") {
                content.set(file.name, file.content);
            }
        }
    } catch {
        // An unavailable hierarchy read leaves every sheet to its own request.
    }
    return content;
}

function rootSchematicPath(files: SourceFileRef[]): string {
    const project = files.find((file) => file.path.endsWith(".kicad_pro"));
    if (project) {
        const expected = project.path.replace(/\.kicad_pro$/, ".kicad_sch");
        if (files.some((file) => file.path === expected)) return expected;
    }
    return files.find((file) => file.path.endsWith(".kicad_sch"))?.path
        ?? "root.kicad_sch";
}

export function sourceNameForDomain(
    domain: ComparisonDomain,
    files: SourceFileRef[],
): string {
    if (domain === "schematic") return rootSchematicPath(files);
    return files.find((file) => file.path.endsWith(".kicad_pcb"))?.path
        ?? "board.kicad_pcb";
}

function encodeAssetPath(path: string): string {
    return path
        .split("/")
        .map((part) => encodeURIComponent(part))
        .join("/");
}

export function revisionSourceKey(
    projectId: string,
    commit: string,
    domain: ComparisonDomain,
): string {
    return `${projectId}:${commit}:${domain}`;
}

export function useRevisionSources(
    projectId: string,
    domain: ComparisonDomain,
    commit: string,
    files: SourceFileRef[],
) {
    const [sources, setSources] = useState<ViewerBlobSource[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [resolvedKey, setResolvedKey] = useState<string | null>(null);
    const requestKey = revisionSourceKey(projectId, commit, domain);
    const rootName = useMemo(
        () => sourceNameForDomain(domain, files),
        [domain, files],
    );

    // Every await boundary checks `cancelled`, and cleanup flips it before
    // aborting the fetches. Promise.allSettled obscures that guard from the
    // scanner, but no stale request can reach a setter.
    // react-doctor-disable-next-line react-doctor/no-set-state-after-await-in-effect
    useEffect(() => {
        const controller = new AbortController();
        const { signal } = controller;
        let cancelled = false;
        setResolvedKey(null);
        setSources([]);
        setLoading(true);
        setError(null);

        void (async () => {
            try {
                const root = `/api/projects/${projectId}`;
                const query = `commit=${encodeURIComponent(commit)}`;
                const extension =
                    domain === "pcb" ? ".kicad_pcb" : ".kicad_sch";
                const sourcePaths = [...new Set(
                    files.flatMap((file) => (
                        file.path.endsWith(extension) ? [file.path] : []
                    )),
                )];
                if (!sourcePaths.includes(rootName)) {
                    sourcePaths.unshift(rootName);
                }
                const fetchAsset = async (path: string): Promise<ViewerBlobSource> => {
                    const response = await fetchApi(
                        `${root}/asset/${encodeAssetPath(path)}?${query}`,
                        { signal },
                    );
                    if (!response.ok) {
                        throw new Error(`${path} failed (${response.status})`);
                    }
                    return { filename: path, content: await response.text() };
                };
                // One hierarchy read inlines every sheet's text, in place of one
                // `/asset/` request per sheet. A sheet it does not carry (past
                // its size cap, or not in the hierarchy) is read on its own.
                const hierarchy = domain === "schematic" && sourcePaths.length > 1
                    ? loadSubsheetContent(projectId, commit, signal)
                    : Promise.resolve(new Map<string, string>());
                const [support, settled] = await Promise.all([
                    loadSupportFiles(projectId, commit).catch(() => [] as ViewerBlobSource[]),
                    Promise.allSettled(
                        sourcePaths.map(async (path): Promise<ViewerBlobSource> => {
                            if (path === rootName) return fetchAsset(path);
                            const inlined = (await hierarchy).get(path);
                            return inlined === undefined
                                ? fetchAsset(path)
                                : { filename: path, content: inlined };
                        }),
                    ),
                ]);
                if (cancelled) return;
                const collected = settled.flatMap((item) =>
                    item.status === "fulfilled" ? [item.value] : []
                );
                const hasRoot = collected.some(
                    (source) => source.filename === rootName,
                );
                // Missing-doc revisions are an explicit empty state for the host,
                // not a hard failure — the other side may still paint.
                collected.push(...support);
                if (cancelled) return;
                setSources(collected);
                if (!hasRoot) setError(null);
            } catch (caught) {
                if (!cancelled && !isAbortError(caught)) {
                    setError(
                        caught instanceof Error
                            ? caught.message
                            : "Failed to load revision",
                    );
                }
            } finally {
                if (!cancelled) {
                    setResolvedKey(requestKey);
                    setLoading(false);
                }
            }
        })();
        return () => {
            cancelled = true;
            controller.abort();
        };
        // `files` is intentionally NOT a dependency. For a fixed commit the source
        // list is fixed, but the parent re-creates the `files` array on most
        // renders, giving it a new identity each time. Including it re-ran this
        // effect on every render; each re-run aborted the in-flight fetch before
        // its `finally` could set `resolvedKey`, so `isCurrent` stayed false and
        // `loading` was reported true forever — the comparison hung at "Preparing
        // native comparison…" with no error. `requestKey` (projectId:commit:domain)
        // already captures every input that changes what is fetched.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [commit, domain, projectId, requestKey, rootName]);

    const isCurrent = resolvedKey === requestKey;
    return {
        sources: isCurrent ? sources : [],
        loading: loading || !isCurrent,
        error: isCurrent ? error : null,
        rootName,
    };
}

export function selectedChanges(
    selection: ComparisonSelection,
    groups: Array<{ id: string; changes: ChangeItem[] }>,
): ChangeItem[] {
    if (!selection) return [];
    const selectedGroup = groups.find((group) => group.id === selection.id);
    if (selection.kind === "group") return selectedGroup?.changes ?? [];
    if (selection.kind === "instance") {
        return (selectedGroup?.changes ?? []).filter(
            (change) => referenceFor(change) === selection.reference,
        );
    }
    return groups.flatMap((group) => (
        group.changes.filter((change) => change.id === selection.id)
    ));
}

export function resolveSelectedDocument(
    domain: ComparisonDomain,
    documentDiff: KiCadProjectDiffBundle,
    changes: ChangeItem[],
    preferredPath?: string | null,
): KiCadDocumentDiff | null {
    const expectedType = domain === "pcb" ? "kicad_pcb" : "kicad_sch";
    const selectedPath = preferredPath ?? changes
        .map((change) => documentDiff.navigation[change.id]?.documentPath)
        .find(Boolean);
    return (
        documentDiff.project.documents.find(
            (document) => document.path === selectedPath,
        )
        ?? documentDiff.project.documents.find(
            (document) => document.docType === expectedType,
        )
        ?? null
    );
}
