import type { ReactNode } from "react";
import { CircuitBoard, Cpu, FileCode, FileText, Minus, Plus, RefreshCw, Settings } from "lucide-react";

import { historyFileOpenAction, visualizerTabForFile } from "./history-file-open";

export interface CommitFile {
    path: string;
    filename: string;
    status: "added" | "removed" | "modified" | "renamed";
    additions: number | null;
    deletions: number | null;
}

export interface CommitSummary {
    files: CommitFile[];
    base_commit: string | null;
    compare_commit: string;
    parent_count: number;
    comparison_basis: "first-parent" | "root";
}

const STATUS_COLOR: Record<string, string> = {
    added: "text-success",
    removed: "text-destructive",
    modified: "text-warning",
    renamed: "text-primary",
};

const STATUS_ICON: Record<string, ReactNode> = {
    added:    <Plus className="h-3 w-3" />,
    removed:  <Minus className="h-3 w-3" />,
    modified: <RefreshCw className="h-3 w-3" />,
    renamed:  <RefreshCw className="h-3 w-3" />,
};

// Sort rank for the file list inside an expanded commit. Lower rank = shown
// first. Schematic and PCB files lead, followed by project, libraries, then
// everything else. Within a rank, original order is preserved (stable sort).
function fileSortRank(filename: string): number {
    if (filename.endsWith(".kicad_sch")) return 0;
    if (filename.endsWith(".kicad_pcb")) return 1;
    if (filename.endsWith(".kicad_pro")) return 2;
    if (filename.endsWith(".kicad_sym") || filename.endsWith(".kicad_mod")) return 3;
    return 4;
}

// File-type icon picker. Returns the icon + a colour class so KiCad files
// stand out from generic ones in the file list.
function fileTypeIcon(filename: string): { Icon: typeof FileText; color: string } {
    if (filename.endsWith(".kicad_sch")) return { Icon: CircuitBoard, color: "text-primary" };
    if (filename.endsWith(".kicad_pcb")) return { Icon: Cpu, color: "text-success" };
    if (filename.endsWith(".kicad_pro")) return { Icon: Settings, color: "text-muted-foreground" };
    if (filename.endsWith(".kicad_sym") || filename.endsWith(".kicad_mod")) {
        return { Icon: FileCode, color: "text-primary" };
    }
    return { Icon: FileText, color: "text-muted-foreground" };
}

interface CommitFileListProps {
    files: CommitFile[];
    projectId: string;
    commitHash: string;
    onOpenVisualizer: (hash: string, tab?: string) => void;
}

function CommitFileRow({ file, projectId, commitHash, onOpenVisualizer }: Omit<CommitFileListProps, "files"> & { file: CommitFile }) {
    const { Icon: TypeIcon, color: typeColor } = fileTypeIcon(file.filename);
    const openAction = historyFileOpenAction(file.filename);
    const rowClassName = "flex w-full items-center gap-2 rounded px-1 py-0.5 text-left text-xs";
    const rowBody = (
        <>
            <span className={`flex items-center gap-1 shrink-0 ${STATUS_COLOR[file.status] ?? "text-muted-foreground"}`}>
                {STATUS_ICON[file.status]}
            </span>
            <TypeIcon className={`h-3.5 w-3.5 shrink-0 ${typeColor}`} />
            <span className="font-medium truncate">{file.filename}</span>
            <span className="text-muted-foreground truncate hidden sm:block">
                {file.path.includes("/") ? file.path.substring(0, file.path.lastIndexOf("/")) : ""}
            </span>
            {(file.additions !== null || file.deletions !== null) && (
                <span className="ml-auto shrink-0 flex items-center gap-1.5 font-mono text-[10px]">
                    {file.additions !== null && file.additions > 0 && (
                        <span className="text-success">+{file.additions}</span>
                    )}
                    {file.deletions !== null && file.deletions > 0 && (
                        <span className="text-destructive">-{file.deletions}</span>
                    )}
                </span>
            )}
        </>
    );
    if (openAction === "none") {
        return (
            <div className={rowClassName}>
                {rowBody}
            </div>
        );
    }
    return (
        <button
            type="button"
            className={`${rowClassName} hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring`}
            onClick={() => {
                if (openAction === "browser") {
                    const url = `/api/projects/${projectId}/commits/${commitHash}/file?path=${encodeURIComponent(file.path)}`;
                    window.open(url, "_blank", "noopener");
                    return;
                }
                onOpenVisualizer(
                    commitHash,
                    visualizerTabForFile(file.filename),
                );
            }}
            title={
                openAction === "browser"
                    ? `Open ${file.filename} in a new tab`
                    : `Open ${file.filename} at this commit`
            }
        >
            {rowBody}
        </button>
    );
}

/** The files one commit changed, schematics and boards first; each opens at that commit when Prism can show it. */
export function CommitFileList({ files, ...open }: CommitFileListProps) {
    if (files.length === 0) return <p className="text-xs text-muted-foreground py-1">No tracked files changed</p>;
    return [...files]
        .sort((a, b) => fileSortRank(a.filename) - fileSortRank(b.filename))
        .map((file) => <CommitFileRow key={file.path} file={file} {...open} />);
}
