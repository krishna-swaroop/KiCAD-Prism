import { useState, useEffect, useCallback, useRef } from "react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import { Settings, RefreshCw, Check, AlertCircle, FileSearch } from "lucide-react";
import { toast } from "sonner";
import { fetchApi, fetchJson, readApiError } from "@/lib/api";
import { DesignDataSection } from "@/components/design-data-section";

interface PathConfig {
    schematic?: string;
    pcb?: string;
    subsheets?: string;
    designOutputs?: string;
    manufacturingOutputs?: string;
    documentation?: string;
    thumbnail?: string;
    readme?: string;
    jobset?: string;
    project_name?: string;
    description?: string;
    workflows?: unknown[];
}

interface PathConfigResponse {
    config?: PathConfig;
    resolved?: Record<string, string | null>;
    source?: string;
}

interface PathConfigDialogProps {
    projectId: string;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

const PATH_LABELS: Record<string, { label: string; description: string }> = {
    schematic: {
        label: "Schematic",
        description: "Main schematic file (e.g., *.kicad_sch or project.kicad_sch)",
    },
    pcb: {
        label: "PCB",
        description: "PCB layout file (e.g., *.kicad_pcb or project.kicad_pcb)",
    },
    subsheets: {
        label: "Subsheets Folder",
        description: "Directory for hierarchical sheets (leave empty for project root)",
    },
    designOutputs: {
        label: "Design Outputs",
        description: "Directory for design outputs (PDFs, 3D models, etc.)",
    },
    manufacturingOutputs: {
        label: "Manufacturing Outputs",
        description: "Directory for manufacturing files (Gerbers, BOMs)",
    },
    documentation: {
        label: "Documentation",
        description: "Directory containing project documentation (markdown files)",
    },
    thumbnail: {
        label: "Thumbnail",
        description: "Path to thumbnail image or folder containing images",
    },
    readme: {
        label: "README",
        description: "README file name (e.g., README.md)",
    },
    jobset: {
        label: "Jobset File",
        description: "KiCAD jobset file for workflows (e.g., Outputs.kicad_jobset)",
    },
};

// react-doctor-disable-next-line no-giant-component - config form, workflow editor, and path resolution share one fetch/save flow
// react-doctor-disable-next-line prefer-useReducer - the states belong to separate concerns: form draft, fetch results, busy flags
export function PathConfigDialog({ projectId, open, onOpenChange }: PathConfigDialogProps) {
    const [config, setConfig] = useState<PathConfig>({});
    const [originalConfig, setOriginalConfig] = useState<PathConfig>({});
    const [workflowsText, setWorkflowsText] = useState<string>("[]");
    const [workflowsError, setWorkflowsError] = useState<string | null>(null);
    const [resolvedPaths, setResolvedPaths] = useState<Record<string, string | null>>({});
    const [source, setSource] = useState<string>("auto-detected");
    const [loaded, setLoaded] = useState(false);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [saveError, setSaveError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [detecting, setDetecting] = useState(false);
    const fetchControllerRef = useRef<AbortController | null>(null);

    const formatWorkflows = useCallback(
        (workflows?: unknown[]) => JSON.stringify(Array.isArray(workflows) ? workflows : [], null, 2),
        []
    );

    const fetchConfig = useCallback(async () => {
        fetchControllerRef.current?.abort();
        const controller = new AbortController();
        fetchControllerRef.current = controller;
        const { signal } = controller;

        setLoaded(false);
        setLoadError(null);
        setSaveError(null);
        setConfig({});
        setOriginalConfig({});
        setResolvedPaths({});
        setSource("auto-detected");
        setWorkflowsText("[]");
        setWorkflowsError(null);

        try {
            const data = await fetchJson<PathConfigResponse>(`/api/projects/${projectId}/config`, { signal });
            if (signal.aborted) {
                return;
            }
            const nextConfig = data.config || {};
            setConfig(nextConfig);
            setOriginalConfig(nextConfig);
            setResolvedPaths(data.resolved || {});
            setSource(data.source || "auto-detected");
            setWorkflowsText(formatWorkflows(nextConfig.workflows));
            setWorkflowsError(null);
            setLoaded(true);
        } catch (err) {
            if (signal.aborted || (err instanceof DOMException && err.name === "AbortError")) {
                return;
            }
            const message = err instanceof Error && err.message
                ? err.message
                : "Failed to load project settings.";
            setLoadError(message);
            toast.error(message);
        } finally {
            if (fetchControllerRef.current === controller) {
                fetchControllerRef.current = null;
            }
        }
    }, [formatWorkflows, projectId]);

    const detectPaths = async () => {
        if (!loaded) {
            return;
        }
        setDetecting(true);
        setSaveError(null);
        try {
            const data = await fetchJson<{ detected?: Partial<PathConfig> }>(`/api/projects/${projectId}/detect-paths`, {
                method: "POST",
            });
            setConfig((prev) => ({ ...prev, ...(data.detected || {}) }));
            setSource("auto-detected (preview)");
        } catch (err) {
            const message = err instanceof Error && err.message
                ? err.message
                : "Failed to detect project paths.";
            setSaveError(message);
            toast.error(message);
        } finally {
            setDetecting(false);
        }
    };

    const saveConfig = async () => {
        if (!loaded || workflowsError) {
            return;
        }

        let parsedWorkflows: unknown[] = [];
        try {
            const parsed = JSON.parse(workflowsText || "[]");
            if (!Array.isArray(parsed)) {
                setWorkflowsError("Workflows must be a JSON array.");
                return;
            }
            parsedWorkflows = parsed;
        } catch {
            setWorkflowsError("Invalid JSON in workflows configuration.");
            return;
        }

        setSaving(true);
        setSaveError(null);
        try {
            const shouldSaveName =
                config.project_name !== originalConfig.project_name && Boolean(config.project_name?.trim());
            const normalizedName = config.project_name?.trim();
            const configPayload = {
                ...config,
                description: config.description ?? "",
                workflows: parsedWorkflows,
            };
            delete configPayload.project_name;

            const configResponse = await fetchApi(`/api/projects/${projectId}/config`, {
                method: "PUT",
                body: JSON.stringify(configPayload),
            });
            if (!configResponse.ok) {
                const message = await readApiError(configResponse, "Failed to save project configuration.");
                setSaveError(message);
                toast.error(message);
                return;
            }

            const data = (await configResponse.json()) as PathConfigResponse;
            const normalizedDescription =
                config.description?.trim() ? config.description.trim() : data.config?.description;

            let nameSaved = !shouldSaveName;
            let nameErrorMessage: string | null = null;
            if (shouldSaveName) {
                try {
                    const nameResponse = await fetchApi(`/api/projects/${projectId}/name`, {
                        method: "PUT",
                        body: JSON.stringify({ display_name: normalizedName }),
                    });
                    if (nameResponse.ok) {
                        nameSaved = true;
                    } else {
                        nameErrorMessage = await readApiError(nameResponse, "Failed to update project name.");
                    }
                } catch (nameErr) {
                    nameErrorMessage = nameErr instanceof Error && nameErr.message
                        ? nameErr.message
                        : "Failed to update project name.";
                }
            }

            const nextConfig = {
                ...config,
                project_name: shouldSaveName && nameSaved ? normalizedName : config.project_name,
                description: normalizedDescription,
                workflows: parsedWorkflows,
            };
            const nextOriginalConfig = {
                ...nextConfig,
                project_name: shouldSaveName && nameSaved ? normalizedName : originalConfig.project_name,
            };

            setConfig(nextConfig);
            setOriginalConfig(nextOriginalConfig);
            setResolvedPaths(data.resolved || {});
            setSource("explicit");

            if (nameErrorMessage) {
                const partialMessage = `Configuration saved, but updating the project name failed: ${nameErrorMessage}`;
                setSaveError(partialMessage);
                toast.error(partialMessage);
            }
        } catch (err) {
            const message = err instanceof Error && err.message
                ? err.message
                : "Failed to save project configuration.";
            setSaveError(message);
            toast.error(message);
        } finally {
            setSaving(false);
        }
    };

    useEffect(() => {
        if (!open) {
            fetchControllerRef.current?.abort();
            fetchControllerRef.current = null;
            return;
        }
        void fetchConfig();
        return () => {
            fetchControllerRef.current?.abort();
            fetchControllerRef.current = null;
        };
    }, [open, fetchConfig]);

    const handleChange = (key: keyof PathConfig, value: string) => {
        setConfig((prev) => ({ ...prev, [key]: value || undefined }));
    };

    const hasChanges =
        JSON.stringify(config) !== JSON.stringify(originalConfig) ||
        workflowsText !== formatWorkflows(originalConfig.workflows);

    const getStatusIcon = (key: string) => {
        const resolved = resolvedPaths[key];
        if (!resolved) return <AlertCircle className="h-4 w-4 text-muted-foreground" />;
        if (key === "thumbnail" && resolved) {
            return <Check className="h-4 w-4 text-success" />;
        }
        return <Check className="h-4 w-4 text-success" />;
    };

    const getResolvedPath = (key: string) => {
        const path = resolvedPaths[key];
        if (!path) return null;
        // Shorten the path for display
        const parts = path.split("/");
        if (parts.length > 3) {
            return ".../" + parts.slice(-3).join("/");
        }
        return path;
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-4xl max-h-[90vh] p-0">
                <DialogHeader className="p-6 pb-2">
                    <DialogTitle className="flex items-center gap-2">
                        <Settings className="h-5 w-5" />
                        Project Settings
                    </DialogTitle>
                    <DialogDescription>
                        Configure project metadata, workflows, and folder/file paths for this project.
                        <div className="flex items-center gap-2 mt-2">
                            <Badge variant={source === "explicit" ? "default" : "secondary"}>
                                {source}
                            </Badge>
                            {hasChanges && (
                                <Badge variant="destructive" className="text-xs">
                                    Unsaved changes
                                </Badge>
                            )}
                        </div>
                    </DialogDescription>
                </DialogHeader>

                {(loadError || saveError) && (
                    <div
                        role="alert"
                        className="mx-6 mt-2 flex items-center justify-between gap-3 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                    >
                        <div className="flex items-center gap-2 min-w-0">
                            <AlertCircle className="h-4 w-4 shrink-0" />
                            <span className="break-words">{loadError ?? saveError}</span>
                        </div>
                        {loadError && (
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => void fetchConfig()}
                                className="shrink-0"
                            >
                                Retry
                            </Button>
                        )}
                    </div>
                )}

                <ScrollArea className="px-6 py-2 max-h-[50vh]">
                    <div className="space-y-4">
                        {/* Project Name Field */}
                        <div className="space-y-1.5">
                            <div className="flex items-center gap-2">
                                <Label htmlFor="projectName" className="text-sm font-medium">
                                    Project Name
                                </Label>
                                <TooltipProvider>
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <span className="cursor-help">
                                                <Settings className="h-4 w-4 text-muted-foreground" />
                                            </span>
                                        </TooltipTrigger>
                                        <TooltipContent side="right">
                                            <p className="max-w-sm">Custom display name for this project. If not set, folder name will be used.</p>
                                        </TooltipContent>
                                    </Tooltip>
                                </TooltipProvider>
                            </div>
                            <Input
                                id="projectName"
                                value={config.project_name || ""}
                                onChange={(e) => handleChange("project_name", e.target.value)}
                                placeholder="Enter custom project name"
                                className="h-8"
                            />
                            <p className="text-xs text-muted-foreground">
                                This name will be displayed instead of the folder name throughout the interface.
                            </p>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="projectDescription" className="text-sm font-medium">
                                Project Description
                            </Label>
                            <Textarea
                                id="projectDescription"
                                value={config.description || ""}
                                onChange={(e) => handleChange("description", e.target.value)}
                                placeholder="Describe this project"
                                className="min-h-20"
                            />
                            <p className="text-xs text-muted-foreground">
                                Used in workspace listings and project search metadata.
                            </p>
                        </div>

                        <Separator />

                        <div className="space-y-1.5">
                            <Label htmlFor="workflowsJson" className="text-sm font-medium">
                                Workflows (JSON Array)
                            </Label>
                            <Textarea
                                id="workflowsJson"
                                value={workflowsText}
                                onChange={(e) => {
                                    const nextText = e.target.value;
                                    setWorkflowsText(nextText);
                                    try {
                                        const parsed = JSON.parse(nextText || "[]");
                                        if (!Array.isArray(parsed)) {
                                            setWorkflowsError("Workflows must be a JSON array.");
                                        } else {
                                            setWorkflowsError(null);
                                        }
                                    } catch {
                                        setWorkflowsError("Invalid JSON in workflows configuration.");
                                    }
                                }}
                                placeholder='[{"id":"design","name":"Design Outputs",...}]'
                                className="min-h-40 font-mono text-xs"
                            />
                            {workflowsError ? (
                                <p className="text-xs text-destructive">{workflowsError}</p>
                            ) : (
                                <p className="text-xs text-muted-foreground">
                                    Configure project workflows directly in `.prism.json` from this dialog.
                                </p>
                            )}
                        </div>

                        <Separator />

                        {/* Path Configuration Fields */}
                        {Object.entries(PATH_LABELS).map(([key, { label, description }]) => (
                            <div key={key} className="space-y-1.5">
                                <div className="flex items-center gap-2">
                                    <Label htmlFor={key} className="text-sm font-medium">
                                        {label}
                                    </Label>
                                    <TooltipProvider>
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <span className="cursor-help">
                                                    {getStatusIcon(key)}
                                                </span>
                                            </TooltipTrigger>
                                            <TooltipContent side="right">
                                                <p className="max-w-sm">{description}</p>
                                            </TooltipContent>
                                        </Tooltip>
                                    </TooltipProvider>
                                </div>
                                <Input
                                    id={key}
                                    value={(config[key as keyof PathConfig] as string) || ""}
                                    onChange={(e) => handleChange(key as keyof PathConfig, e.target.value)}
                                    placeholder={description}
                                    className="h-8"
                                />
                                {resolvedPaths[key] && (
                                    <p className="text-xs text-muted-foreground truncate">
                                        Resolved: {getResolvedPath(key)}
                                    </p>
                                )}
                                {key === "subsheets" && !config.subsheets && (
                                    <p className="text-xs text-primary">Using project root (all .kicad_sch files)</p>
                                )}
                            </div>
                        ))}

                        <Separator />

                        {/* The settings button only mounts this dialog for users who
                            may manage the project (ProjectDetailPage gates it on
                            canManageProjects), so editing is always allowed here. */}
                        <DesignDataSection projectId={projectId} canEdit={true} />
                    </div>
                </ScrollArea>

                <Separator />

                <DialogFooter className="p-6 pt-4 gap-2">
                    <Button
                        variant="outline"
                        onClick={detectPaths}
                        disabled={!loaded || detecting}
                        className="gap-2"
                    >
                        <FileSearch className="h-4 w-4" />
                        {detecting ? "Detecting..." : "Auto-Detect"}
                    </Button>
                    <div className="flex-1" />
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        Cancel
                    </Button>
                    <Button
                        onClick={saveConfig}
                        disabled={!loaded || saving || !hasChanges || Boolean(workflowsError)}
                        className="gap-2"
                    >
                        <RefreshCw className={`h-4 w-4 ${saving ? "animate-spin" : ""}`} />
                        {saving ? "Saving..." : "Save Configuration"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
