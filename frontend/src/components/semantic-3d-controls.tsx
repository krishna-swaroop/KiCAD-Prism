import { useEffect, useMemo, useState } from "react";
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
 * The PCB 3D side menu. Same frame and parts as the Schematic/PCB menu; the
 * viewer has no controls of its own: this drives it through its element API.
 * Finding things is the global design search, not this rail.
 */
export function Semantic3dControls({
    viewer,
    onVisibleWidthChange,
}: {
    viewer: PrismSemanticViewerElement | null;
    onVisibleWidthChange?: (width: number) => void;
}) {
    const [section, setSection] = useState<"layers" | "settings">("layers");
    const [viewState, setViewState] = useState<PrismSemanticViewState | null>(null);

    useEffect(() => {
        if (!viewer) return;
        setViewState(viewer.getViewState?.() ?? null);
        const onChange = (event: Event) => {
            setViewState((event as CustomEvent<PrismSemanticViewState>).detail);
        };
        viewer.addEventListener("prism-semantic-viewer:viewstatechange", onChange);
        return () => viewer.removeEventListener("prism-semantic-viewer:viewstatechange", onChange);
    }, [viewer]);

    const layers = useMemo(
        () => (viewState?.layers ?? []).map((layer) => ({ ...layer, highlighted: false })),
        [viewState],
    );
    const layerIdByName = useMemo(
        () => new Map((viewState?.layers ?? []).map((layer) => [layer.name, layer.id])),
        [viewState],
    );

    return (
        <ViewerSideRail
            ariaLabel="3D display controls"
            icon={<Box className="size-4" />}
            title="Board 3D"
            onVisibleWidthChange={onVisibleWidthChange}
        >
            <div className="shrink-0 space-y-2 border-b p-3">
                <div className="grid grid-cols-2 gap-1">
                    {([["3d", "3D"], ["layer", "2D"]] as const).map(([mode, label]) => (
                        <Button
                            key={mode}
                            variant={viewState?.mode === mode ? "secondary" : "ghost"}
                            size="sm"
                            className="h-8 text-xs"
                            aria-pressed={viewState?.mode === mode}
                            onClick={() => viewer?.setViewMode?.(mode)}
                        >
                            {label}
                        </Button>
                    ))}
                </div>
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
                    {viewState?.mode !== "layer" && (
                        <div className="border-b p-3">
                            <RailSlider
                                label="Stackup separation"
                                value={viewState?.separation ?? 0}
                                onChange={(value) => viewer?.setSeparation?.(value)}
                            />
                        </div>
                    )}
                    <div className="border-b p-3">
                        <Select
                            onValueChange={(value) => viewer?.applyLayerPreset?.(value as PrismSemanticLayerPreset)}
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
                    <ScrollArea className="themed-scrollbar min-h-0 flex-1">
                        <div className="p-2">
                            <PcbLayerList
                                layers={layers}
                                onToggleVisibility={(names, visible) => {
                                    for (const name of names) {
                                        const id = layerIdByName.get(name);
                                        if (id !== undefined) viewer?.setLayerVisible?.(id, visible);
                                    }
                                }}
                            />
                            {!layers.length && (
                                <p className="px-2 py-8 text-center text-xs text-muted-foreground">Layers are loading…</p>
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
