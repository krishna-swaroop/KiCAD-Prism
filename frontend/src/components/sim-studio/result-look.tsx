import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { SlidersHorizontal } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import type { PrismAnalyticStyle, PrismSemanticViewerElement } from "@/types/prism-semantic-viewer";

const STORAGE_KEY = "prism.sim.result-look";

/** What a host shows before the viewer reports its own colormaps. */
const FALLBACK_STOPS: Record<string, string[]> = {
    viridis: ["#440154", "#3b528b", "#21918c", "#5ec962", "#fde725"],
    ember: ["#e0e3ed", "#ff9e1f", "#db141a"],
};

/** The viewer's own style, and whether the marks on a board carry their names. */
type Choice = Partial<PrismAnalyticStyle> & { labels?: boolean };

function stored(): Choice {
    try {
        const text = window.localStorage.getItem(STORAGE_KEY);
        return text ? (JSON.parse(text) as Choice) : {};
    } catch {
        return {};
    }
}

// One look for every board: a tab left open behind another follows a change too.
let shared: Choice | null = null;
const followers = new Set<() => void>();
const current = () => (shared ??= stored());

function follow(changed: () => void) {
    followers.add(changed);
    return () => { followers.delete(changed); };
}

function change(look: Choice) {
    shared = look;
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(look));
    } catch {
        // A blocked store only loses the preference.
    }
    for (const changed of followers) changed();
}

/** Whether the marks on every board carry their names. */
export const useMarkLabels = () => useSyncExternalStore(follow, current).labels ?? true;

/** A CSS gradient through a colormap's stops. */
export function gradientOf(stops: string[]): string {
    return `linear-gradient(to right, ${stops.join(", ")})`;
}

/**
 * The look of result overlays (colormaps and arrows): remembered in this
 * browser, applied to the viewer whenever `active` (its overlay is drawn),
 * with the viewer's colormap stops for legends and pickers.
 */
export function useResultLook(viewer: PrismSemanticViewerElement | null, active: boolean) {
    const choice = useSyncExternalStore(follow, current);
    const look = useMemo<Partial<PrismAnalyticStyle>>(() => { const { labels: _labels, ...rest } = choice; return rest; }, [choice]);
    const [catalog, setCatalog] = useState<{ colormaps: Record<string, string[]>; defaults: PrismAnalyticStyle } | null>(null);

    useEffect(() => {
        if (!viewer || !active || typeof viewer.setAnalyticStyle !== "function") return;
        setCatalog(viewer.analyticColormaps?.() ?? null);
        try {
            // react-doctor-disable-next-line no-pass-data-to-parent, no-pass-live-state-to-parent - `viewer` is the element adapter, not a parent callback
            viewer.setAnalyticStyle(look);
        } catch {
            // A stored look the viewer no longer accepts: back to its defaults.
            if (Object.keys(look).length) change({ labels: current().labels });
        }
    }, [active, look, viewer]);

    const style = { ...(catalog?.defaults ?? {}), ...look } as Partial<PrismAnalyticStyle>;
    const stopsOf = (colormap: string | string[] | undefined, fallback: string) =>
        Array.isArray(colormap) ? colormap : catalog?.colormaps[colormap ?? fallback] ?? FALLBACK_STOPS[fallback];
    return {
        style,
        labels: choice.labels ?? true,
        colormaps: catalog ? Object.keys(catalog.colormaps) : Object.keys(FALLBACK_STOPS),
        fieldStops: stopsOf(style.fieldColormap, "viridis"),
        arrowStops: stopsOf(style.arrowColormap, "ember"),
        stopsOf: (name: string) => stopsOf(name, "viridis"),
        update: (part: Choice) => change({ ...current(), ...part }),
        reset: () => change({}),
    };
}

export type Look = ReturnType<typeof useResultLook>;

const ROW = "flex h-7 items-center justify-between gap-3";

function Swatch({ stops }: { stops: string[] }) {
    return <span className="h-2 w-16 rounded-sm" style={{ background: gradientOf(stops) }} />;
}

function Ramp({ label, value, look, onChange }: { label: string; value: string | string[] | undefined; look: Look; onChange: (name: string) => void }) {
    return (
        <div className={ROW}>
            <span>{label}</span>
            <Select value={typeof value === "string" ? value : ""} onValueChange={onChange}>
                <SelectTrigger size="sm" aria-label={label} className="h-7 w-40 text-xs"><SelectValue placeholder={Array.isArray(value) ? <Swatch stops={value} /> : "Default"} /></SelectTrigger>
                <SelectContent>
                    {look.colormaps.map((name) => (
                        <SelectItem key={name} value={name} className="text-xs"><span className="flex items-center gap-2 capitalize"><Swatch stops={look.stopsOf(name)} /> {name}</span></SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
    );
}

function Amount({ label, value, min, max, step, onChange }: { label: string; value: number; min: number; max: number; step: number; onChange: (value: number) => void }) {
    return (
        <div className={ROW}>
            <span>{label}</span>
            <Slider aria-label={label} className="w-40" min={min} max={max} step={step} value={[value]} onValueChange={([next]) => onChange(next)} />
        </div>
    );
}

/** The overlay's look, off a button; every change applies at once, on every board. `arrows` where the overlay draws them, `marks` where the board has marks. */
export function LookPanel({ look, arrows = false, marks = true, className }: { look: Look; arrows?: boolean; marks?: boolean; className?: string }) {
    const { style } = look;
    return (
        <Popover>
            <PopoverTrigger asChild>
                <Button variant="ghost" size="xs" title="How the board shows results" className={className}>
                    <SlidersHorizontal aria-hidden /> Look
                </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-72 gap-1 p-3 text-xs">
                <Ramp label="Colours" value={style.fieldColormap} look={look} onChange={(name) => look.update({ fieldColormap: name })} />
                {marks && (
                    <label className={ROW}>Labels <Switch checked={look.labels} onCheckedChange={(labels) => look.update({ labels })} /></label>
                )}
                {arrows && (
                    <>
                        <Ramp label="Arrow colours" value={style.arrowColormap} look={look} onChange={(name) => look.update({ arrowColormap: name })} />
                        <Amount label="Arrow density" value={style.arrowDensity ?? 70} min={15} max={200} step={5} onChange={(value) => look.update({ arrowDensity: value })} />
                        <Amount label="Arrow width" value={style.arrowWidth ?? 0.07} min={0.02} max={0.2} step={0.01} onChange={(value) => look.update({ arrowWidth: value })} />
                        <Amount label="Shortest arrow" value={style.arrowMinLength ?? 0.3} min={0.05} max={1} step={0.05} onChange={(value) => look.update({ arrowMinLength: value })} />
                        <Amount label="Arrow outline" value={style.arrowOutline?.[3] ?? 0.85} min={0} max={1} step={0.05}
                            onChange={(value) => look.update({ arrowOutline: [...(style.arrowOutline ?? [0.05, 0.05, 0.07, 0.85]).slice(0, 3), value] as PrismAnalyticStyle["arrowOutline"] })} />
                    </>
                )}
                <Button variant="ghost" size="sm" className="mt-1 h-7 w-full text-xs" onClick={look.reset}>Reset to defaults</Button>
            </PopoverContent>
        </Popover>
    );
}
