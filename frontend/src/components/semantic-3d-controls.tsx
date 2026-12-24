import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { Box } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    ControlHeading,
    PcbLayerList,
    RailCheckbox,
    RailSectionSwitch,
    RailSlider,
    ViewerSideRail,
} from "./ecad-viewer-controls";
import type {
    PrismSemanticAppearancePart,
    PrismSemanticLayerPreset,
    PrismSemanticViewerElement,
    PrismSemanticViewState,
} from "@/types/prism-semantic-viewer";

/** Shared theme token bridge for `<prism-semantic-viewer>` wrappers (Board 3D and System 3D). */
export function prismViewerThemeStyle(leftInsetPx = 0): CSSProperties {
    return {
        "--prism-shell": "hsl(var(--background))",
        "--prism-panel": "hsl(var(--card))",
        "--prism-panel-raised": "hsl(var(--muted))",
        "--prism-control": "hsl(var(--secondary))",
        "--prism-control-hover": "hsl(var(--accent))",
        "--prism-foreground": "hsl(var(--foreground))",
        "--prism-muted": "hsl(var(--muted-foreground))",
        "--prism-border": "hsl(var(--border))",
        "--prism-primary": "hsl(var(--primary))",
        "--prism-primary-foreground": "hsl(var(--primary-foreground))",
        "--prism-viewport-inset-left": `${leftInsetPx}px`,
    } as CSSProperties;
}

const LAYER_PRESETS: readonly (readonly [PrismSemanticLayerPreset, string])[] = [
    ["all", "Show all"],
    ["none", "Hide all"],
    ["outer", "Outer copper"],
    ["inner", "Inner copper"],
];

const APPEARANCE_PARTS: readonly (readonly [PrismSemanticAppearancePart, string])[] = [
    ["soldermask", "Solder mask"],
    ["silkscreen", "Silkscreen"],
    ["finish", "Finish"],
];

/** The select's value for the board's own look; no preset has this name. */
const BOARD_OWN = "board";

/** Previews KiCad's mask, silkscreen and finish choices; the viewer holds the override. */
function BoardAppearance({
    viewer,
    appearance,
}: {
    viewer: PrismSemanticViewerElement | null;
    appearance: NonNullable<PrismSemanticViewState["appearance"]>;
}) {
    return (
        <section className="space-y-2" aria-label="Board appearance">
            <div className="flex h-6 items-center justify-between">
                <ControlHeading>Board appearance</ControlHeading>
                <Button
                    variant="ghost"
                    size="sm"
                    className="-mr-2 h-6 px-2 text-[11px]"
                    disabled={APPEARANCE_PARTS.every(([part]) => appearance[part].value === null)}
                    onClick={() => viewer?.setBoardAppearance?.(null)}
                >
                    Reset
                </Button>
            </div>
            {APPEARANCE_PARTS.map(([part, label]) => {
                const { board, value, presets } = appearance[part];
                return (
                    <div key={part} className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-2 text-xs">
                        <span>{label}</span>
                        <Select
                            value={value ?? BOARD_OWN}
                            onValueChange={(next) => viewer?.setBoardAppearance?.({ [part]: next === BOARD_OWN ? null : next })}
                        >
                            <SelectTrigger size="sm" className="w-full pl-2" aria-label={label}>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value={BOARD_OWN}>{board ? `Board (${board})` : "Board"}</SelectItem>
                                {presets.map((preset) => (
                                    <SelectItem key={preset} value={preset}>{preset}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                );
            })}
        </section>
    );
}

/**
 * The 3D side menu shared by Board 3D and System 3D. Same frame and parts as
 * the Schematic/PCB menu; the viewer runs with `hide-panel` and this drives it
 * through its element API.
 */
export function Semantic3dControls({
    viewer,
    mode = "board",
    defaultOpen = true,
    onVisibleWidthChange,
}: {
    viewer: PrismSemanticViewerElement | null;
    mode?: "board" | "system";
    defaultOpen?: boolean;
    onVisibleWidthChange?: (width: number) => void;
}) {
    const isSystem = mode === "system";
    const [section, setSection] = useState<"layers" | "settings">(isSystem ? "settings" : "layers");
    const [viewState, setViewState] = useState<PrismSemanticViewState | null>(null);
    const [pickedBoard, setPickedBoard] = useState<string | null>(null);

    useEffect(() => {
        if (!viewer) return;
        setViewState(viewer.getViewState?.() ?? null);
        const onChange = (event: Event) => {
            setViewState((event as CustomEvent<PrismSemanticViewState>).detail);
        };
        viewer.addEventListener("prism-semantic-viewer:viewstatechange", onChange);
        return () => viewer.removeEventListener("prism-semantic-viewer:viewstatechange", onChange);
    }, [viewer]);

    const systemBoards = useMemo(
        () => (viewState?.boards ?? []).filter((b) => b.layers.length > 0),
        [viewState],
    );
    const activeBoard = useMemo(() => {
        if (!isSystem) return null;
        const preferred = pickedBoard ?? viewState?.selectedBoard ?? null;
        return systemBoards.find((b) => b.key === preferred) ?? systemBoards[0] ?? null;
    }, [isSystem, pickedBoard, viewState?.selectedBoard, systemBoards]);

    const activeLayers = useMemo(
        () => (isSystem ? (activeBoard?.layers ?? []) : (viewState?.layers ?? [])),
        [isSystem, activeBoard, viewState],
    );
    const activePlacement = isSystem ? (activeBoard?.key ?? null) : null;
    const activeSeparation = isSystem ? (activeBoard?.separation ?? 0) : (viewState?.separation ?? 0);

    const layers = useMemo(
        () => activeLayers.map((layer) => ({ ...layer, highlighted: false })),
        [activeLayers],
    );
    const layerIdByName = useMemo(
        () => new Map(activeLayers.map((layer) => [layer.name, layer.id])),
        [activeLayers],
    );

    return (
        <ViewerSideRail
            ariaLabel="3D display controls"
            icon={<Box className="size-4" />}
            title={isSystem ? "System 3D" : "Board 3D"}
            defaultOpen={defaultOpen}
            onVisibleWidthChange={onVisibleWidthChange}
        >
            <div className="shrink-0 space-y-2 border-b p-3">
                {!isSystem && (
                    <div className="grid grid-cols-2 gap-1">
                        {([["3d", "3D"], ["layer", "2D"]] as const).map(([viewMode, label]) => (
                            <Button
                                key={viewMode}
                                variant={viewState?.mode === viewMode ? "secondary" : "ghost"}
                                size="sm"
                                className="h-8 text-xs"
                                aria-pressed={viewState?.mode === viewMode}
                                onClick={() => viewer?.setViewMode?.(viewMode)}
                            >
                                {label}
                            </Button>
                        ))}
                    </div>
                )}
                <div className="grid grid-cols-2 gap-1">
                    <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-[11px]"
                        disabled={!viewState?.hasNet}
                        onClick={() => viewer?.showNetLayers?.()}
                        title="Show only the layers the selected net uses"
                    >
                        Net layers
                    </Button>
                    <Button
                        variant={viewState?.isolateNet ? "secondary" : "outline"}
                        size="sm"
                        className="h-7 text-[11px]"
                        disabled={!viewState?.hasNet}
                        aria-pressed={Boolean(viewState?.isolateNet)}
                        onClick={() => viewer?.setNetIsolation?.(!viewState?.isolateNet)}
                        title="Isolate the selected net (I)"
                    >
                        Isolate
                    </Button>
                </div>
            </div>

            <RailSectionSwitch
                value={section}
                onChange={setSection}
                options={[["layers", "Layers"], ["settings", "Settings"]]}
            />

            {section === "layers" ? (
                <>
                    {isSystem && systemBoards.length > 1 && (
                        <div className="border-b p-3">
                            <Select value={activeBoard?.key ?? ""} onValueChange={setPickedBoard}>
                                <SelectTrigger className="w-full" aria-label="Board">
                                    <SelectValue placeholder="Select board" />
                                </SelectTrigger>
                                <SelectContent>
                                    {systemBoards.map((board) => (
                                        <SelectItem key={board.key} value={board.key}>{board.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    )}
                    {(isSystem || viewState?.mode !== "layer") && (!isSystem || activeBoard) && (
                        <div className="border-b p-3">
                            <RailSlider
                                label="Stackup separation"
                                value={activeSeparation}
                                onChange={(value) => viewer?.setSeparation?.(value, activePlacement)}
                            />
                        </div>
                    )}
                    {(!isSystem || activeBoard) && (
                        <div className="border-b p-3">
                            <Select
                                value=""
                                onValueChange={(value) => viewer?.applyLayerPreset?.(value as PrismSemanticLayerPreset, activePlacement)}
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder="Layer preset" />
                                </SelectTrigger>
                                <SelectContent>
                                    {LAYER_PRESETS.map(([value, label]) => (
                                        <SelectItem key={value} value={value}>{label}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    )}
                    <ScrollArea className="themed-scrollbar min-h-0 flex-1">
                        <div className="p-2">
                            <PcbLayerList
                                layers={layers}
                                onToggleVisibility={(names, visible) => {
                                    for (const name of names) {
                                        const id = layerIdByName.get(name);
                                        if (id !== undefined) viewer?.setLayerVisible?.(id, visible, activePlacement);
                                    }
                                }}
                            />
                            {!layers.length && (
                                <p className="px-2 py-8 text-center text-xs text-muted-foreground">
                                    {isSystem ? "No board layers loaded" : "Layers are loading…"}
                                </p>
                            )}
                        </div>
                    </ScrollArea>
                </>
            ) : (
                <ScrollArea className="min-h-0 flex-1">
                    <div className="space-y-5 p-4">
                        <RailCheckbox
                            label="Board substrate"
                            checked={viewState?.showBoard ?? true}
                            onChange={(checked) => viewer?.setShowBoard?.(checked)}
                        />
                        <RailCheckbox
                            label="Vias"
                            checked={viewState?.showVias ?? true}
                            onChange={(checked) => viewer?.setShowVias?.(checked)}
                        />
                        <RailCheckbox
                            label="Components"
                            checked={viewState?.showComponents ?? true}
                            onChange={(checked) => viewer?.setShowComponents?.(checked)}
                        />
                        <RailCheckbox
                            label="Model placeholders"
                            checked={viewState?.showPlaceholders ?? true}
                            onChange={(checked) => viewer?.setShowPlaceholders?.(checked)}
                        />
                        <RailCheckbox
                            label="Realistic colours"
                            checked={viewState?.realisticColors ?? true}
                            onChange={(checked) => viewer?.setRealisticColors?.(checked)}
                        />
                        <Separator />
                        {viewState?.appearance && (
                            <>
                                <BoardAppearance viewer={viewer} appearance={viewState.appearance} />
                                <Separator />
                            </>
                        )}
                        <RailSlider
                            label="Orbit sensitivity"
                            value={viewState?.navigationSensitivity ?? 0.65}
                            min={0.2}
                            max={2}
                            step={0.05}
                            onChange={(value) => viewer?.setNavigationSensitivity?.(value)}
                        />
                    </div>
                </ScrollArea>
            )}
        </ViewerSideRail>
    );
}
