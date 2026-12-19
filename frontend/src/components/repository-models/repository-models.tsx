import { useCallback, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Box, Eye, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { fetchApi, fetchJson, readApiError } from "@/lib/api";
import { formatBytes } from "@/lib/file-utils";
import { useServerState } from "@/lib/server-state";
import { ModelViewport } from "./model-viewport";

interface ModelFile { path: string; name: string; sizeBytes: number }
interface Models { commit: string; outputFolders?: Partial<Record<"design" | "manufacturing", string>>; items: ModelFile[] }

/** Every committed STEP file at one pinned commit; shared by the list and the output trees. */
export function useRepositoryModels(projectId: string, commit?: string | null) {
    return useServerState(["repository-models", projectId, commit ?? "HEAD"], (signal) =>
        fetchJson<Models>(`/api/projects/${projectId}/repository-models${commit ? `?commit=${encodeURIComponent(commit)}` : ""}`, { signal }));
}

/** The repository path of a STEP file in an output folder, when it can be previewed. */
export function outputModelPath(models: Models | undefined, type: "design" | "manufacturing", path: string) {
    const folder = models?.outputFolders?.[type];
    if (folder === undefined) return null;
    const repoPath = folder ? `${folder}/${path}` : path;
    return models?.items.some((file) => file.path === repoPath) ? repoPath : null;
}

/** Open a repository STEP preview; the list below owns the dialog. */
export function useModelSelection() {
    const [, setSearch] = useSearchParams();
    return useCallback((path: string | null) => setSearch((current) => {
        const next = new URLSearchParams(current);
        if (path) next.set("model", path);
        else next.delete("model");
        return next;
    }), [setSearch]);
}

function Preview({ projectId, commit, file, onClose }: {
    projectId: string; commit: string; file: ModelFile; onClose: () => void;
}) {
    const params = new URLSearchParams({ commit, path: file.path });
    const model = useServerState(["repository-model", projectId, commit, file.path], async (signal) => {
        const response = await fetchApi(`/api/projects/${projectId}/repository-models/preview?${params}`, { signal });
        if (!response.ok) throw new Error(await readApiError(response, "Could not prepare this STEP preview"));
        return response.blob();
    }, { retainMs: 0 });
    return (
        <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
            <DialogContent className="flex h-[85vh] max-w-6xl flex-col gap-0 p-0">
                <DialogHeader className="shrink-0 border-b px-4 py-3">
                    <DialogTitle>STEP preview</DialogTitle>
                    <DialogDescription className="truncate font-mono text-xs">{file.path} · {commit.slice(0, 10)}</DialogDescription>
                </DialogHeader>
                <div className="min-h-0 flex-1">
                    {model.loading && <p role="status" className="p-4 text-sm">Preparing model…</p>}
                    {model.error && <p role="alert" className="p-4 text-sm text-destructive">{model.error.message}</p>}
                    {model.data && <ModelViewport blob={model.data} name={file.name} />}
                </div>
            </DialogContent>
        </Dialog>
    );
}

const FILTER_FROM = 6;

function folderOf(path: string) {
    const slash = path.lastIndexOf("/");
    return slash < 0 ? "" : path.slice(0, slash);
}

/** Repository-wide, so core/ exports next to a coil/ KiCad subproject are discoverable. */
export function RepositoryModels({ projectId, commit }: { projectId: string; commit?: string | null }) {
    const [search] = useSearchParams();
    const select = useModelSelection();
    const [filter, setFilter] = useState("");
    const models = useRepositoryModels(projectId, commit);
    const items = useMemo(
        () => [...(models.data?.items ?? [])].sort((a, b) => a.path.localeCompare(b.path)),
        [models.data],
    );
    const needle = filter.trim().toLowerCase();
    const shown = needle ? items.filter((file) => file.path.toLowerCase().includes(needle)) : items;
    const totalSize = items.reduce((sum, file) => sum + file.sizeBytes, 0);
    const selected = items.find((file) => file.path === search.get("model"));
    return (
        <section className="space-y-4 lg:col-span-2" aria-label="Repository STEP models">
            <div className="flex items-center justify-between gap-4">
                <h3 className="text-lg font-semibold">Repository STEP Models</h3>
                <div className="flex items-center gap-2">
                    {items.length >= FILTER_FROM && (
                        <div className="relative">
                            <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                            <Input value={filter} onChange={(event) => setFilter(event.target.value)}
                                placeholder="Filter" aria-label="Filter STEP models" className="h-8 w-48 pl-7 text-xs" />
                        </div>
                    )}
                    {models.data && <span className="text-xs text-muted-foreground">{formatBytes(totalSize)} total</span>}
                </div>
            </div>
            <div className="border rounded-lg p-4 max-h-[600px] overflow-y-auto">
                {models.loading && <p role="status" className="text-sm text-muted-foreground text-center py-8">Finding STEP files…</p>}
                {models.error && <p role="alert" className="text-sm text-destructive text-center py-8">{models.error.message}</p>}
                {models.data && shown.length === 0 && (
                    <p className="text-sm text-muted-foreground text-center py-8">{items.length ? "No matches" : "No STEP files"}</p>
                )}
                <div className="space-y-1">
                    {shown.map((file) => {
                        const folder = folderOf(file.path);
                        return (
                            <div key={file.path} className="flex items-center gap-2 p-2 rounded-md hover:bg-muted/50 transition-colors">
                                <Box className="h-4 w-4 text-primary flex-shrink-0" />
                                <div className="flex-1 min-w-0 flex items-center justify-between gap-4">
                                    <div className="min-w-0">
                                        <p className="text-sm font-medium truncate" title={file.path}>{file.name}</p>
                                        <p className="text-xs text-muted-foreground truncate">
                                            {folder && `${folder}/ · `}{formatBytes(file.sizeBytes)}
                                        </p>
                                    </div>
                                    <Button size="sm" variant="ghost" className="flex-shrink-0" title="Preview"
                                        aria-label={`Preview ${file.path}`} onClick={() => select(file.path)}>
                                        <Eye className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
            {selected && models.data && <Preview key={`${models.data.commit}:${selected.path}`} projectId={projectId}
                commit={models.data.commit} file={selected} onClose={() => select(null)} />}
        </section>
    );
}
