import { useSearchParams } from "react-router-dom";
import { Box, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { fetchApi, fetchJson, readApiError } from "@/lib/api";
import { formatBytes } from "@/lib/file-utils";
import { useServerState } from "@/lib/server-state";
import { ModelViewport } from "./model-viewport";

interface ModelFile { path: string; name: string; sizeBytes: number }
interface Models { commit: string; items: ModelFile[] }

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

/** Repository-wide, so core/ exports next to a coil/ KiCad subproject are discoverable. */
export function RepositoryModels({ projectId, commit }: { projectId: string; commit?: string | null }) {
    const [search, setSearch] = useSearchParams();
    const models = useServerState(["repository-models", projectId, commit ?? "HEAD"], (signal) =>
        fetchJson<Models>(`/api/projects/${projectId}/repository-models${commit ? `?commit=${encodeURIComponent(commit)}` : ""}`, { signal }));
    const selected = models.data?.items.find((file) => file.path === search.get("model"));
    const select = (path: string | null) => setSearch((current) => {
        const next = new URLSearchParams(current);
        if (path) next.set("model", path);
        else next.delete("model");
        return next;
    });
    return (
        <section className="space-y-4 lg:col-span-2" aria-label="Repository STEP models">
            <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">Repository STEP models</h3>
                <Button size="sm" variant="ghost" aria-label="Refresh STEP models" onClick={() => void models.refresh()}>
                    <RefreshCw className="h-4 w-4" />
                </Button>
            </div>
            {models.loading && <p role="status" className="text-sm">Finding STEP files…</p>}
            {models.error && <p role="alert" className="text-sm text-destructive">{models.error.message}</p>}
            {models.data && models.data.items.length === 0 && <p className="text-sm text-muted-foreground">No STEP exports at this revision. Commit .step or .stp files to preview mechanical models.</p>}
            <div className="max-h-96 overflow-auto">
                {models.data?.items.map((file) => (
                    <div key={file.path} className="flex items-center justify-between gap-3 border-b py-2 text-sm">
                        <span className="truncate font-mono" title={file.path}>{file.path}</span>
                        <span className="ml-auto shrink-0 text-muted-foreground">{formatBytes(file.sizeBytes)}</span>
                        <Button size="sm" variant="ghost" aria-label={`Preview ${file.path}`} onClick={() => select(file.path)}>
                            <Box className="mr-2 h-4 w-4" />Preview
                        </Button>
                    </div>
                ))}
            </div>
            {selected && models.data && <Preview key={`${models.data.commit}:${selected.path}`} projectId={projectId}
                commit={models.data.commit} file={selected} onClose={() => select(null)} />}
        </section>
    );
}
