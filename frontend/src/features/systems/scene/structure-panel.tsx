import { AlertTriangle, Box, Eye, EyeOff, Ghost, Trash2, Upload, X } from "lucide-react";
import { useRef } from "react";

import { Button } from "@/components/ui/button";
import type { PrismSystemHarnessClash } from "@/types/prism-semantic-viewer";

import type { ReferenceStructure } from "./scene-descriptor";

/**
 * Floating 3D Reference Mechanical Structure & BVH Clash Panel (Phase 5).
 * Lets engineers attach a frozen chassis/spacecraft `.glb`, adjust Ghost opacity,
 * toggle visibility, and inspect live BVH tube-vs-structure clashes.
 */
export function StructurePanel({
  structures,
  mechanicalOpacity,
  hasMechanicalBodies,
  clashes,
  onAttachFile,
  onUpdateStructure,
  onRemoveStructure,
  onMechanicalOpacityChange,
  onSelectClash,
  onClose,
}: {
  structures: readonly ReferenceStructure[];
  mechanicalOpacity: number;
  hasMechanicalBodies: boolean;
  clashes: readonly PrismSystemHarnessClash[];
  onAttachFile: (file: File) => void;
  onUpdateStructure: (id: string, patch: Partial<ReferenceStructure>) => void;
  onRemoveStructure: (id: string) => void;
  onMechanicalOpacityChange: (opacity: number) => void;
  onSelectClash: (harnessId: string, bundleId: string) => void;
  onClose: () => void;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  return (
    <aside
      aria-label="Reference mechanical structure"
      className="absolute bottom-3 right-3 z-30 w-80 rounded-lg border bg-card/95 p-3 shadow-lg backdrop-blur-md"
    >
      <div className="flex items-center justify-between gap-2 border-b pb-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
          <Box className="h-3.5 w-3.5 text-sky-500" />
          <span>Mechanical Structure & Clashes</span>
        </div>
        <Button variant="ghost" size="icon-xs" aria-label="Close structure panel" onClick={onClose}>
          <X className="h-3.5 w-3.5" />
        </Button>
      </div>

      <div className="mt-2.5 space-y-3 text-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] text-muted-foreground">Attach reference CAD (.glb)</span>
          <Button size="xs" variant="outline" className="h-6 gap-1 px-2 text-[11px]" onClick={() => inputRef.current?.click()}>
            <Upload className="h-3 w-3" />
            Load GLB
          </Button>
          <input
            ref={inputRef}
            type="file"
            accept=".glb,.gltf"
            className="hidden"
            aria-label="Upload reference GLB"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onAttachFile(file);
              e.target.value = "";
            }}
          />
        </div>

        {hasMechanicalBodies ? (
          <div className="rounded border bg-muted/30 p-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-foreground">System Mechanical Bodies</span>
              <Button
                size="xs"
                variant={mechanicalOpacity <= 0.3 ? "secondary" : "ghost"}
                className="h-5 gap-1 px-1.5 text-[10px]"
                onClick={() => onMechanicalOpacityChange(mechanicalOpacity <= 0.3 ? 1 : 0.25)}
              >
                <Ghost className="h-3 w-3" />
                Ghost
              </Button>
            </div>
            <label className="mt-1.5 flex items-center gap-2 text-[10px] text-muted-foreground">
              <span>Opacity</span>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={Math.round(mechanicalOpacity * 100)}
                onChange={(e) => onMechanicalOpacityChange(Number(e.target.value) / 100)}
                className="h-1.5 flex-1 accent-sky-500"
              />
              <span className="w-8 text-right font-mono">{`${Math.round(mechanicalOpacity * 100)}%`}</span>
            </label>
          </div>
        ) : null}

        {structures.length > 0 ? (
          <div className="space-y-2">
            {structures.map((s) => (
              <div key={s.id} className="rounded border bg-background/80 p-2">
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate font-mono text-[11px] font-medium text-foreground" title={s.name}>{s.name}</span>
                  <div className="flex items-center gap-0.5">
                    <Button
                      size="icon-xs"
                      variant={s.opacity <= 0.3 ? "secondary" : "ghost"}
                      title="Toggle Ghost (25%)"
                      aria-label={`Ghost ${s.name}`}
                      onClick={() => onUpdateStructure(s.id, { opacity: s.opacity <= 0.3 ? 1 : 0.25, visible: true })}
                    >
                      <Ghost className="h-3 w-3" />
                    </Button>
                    <Button
                      size="icon-xs"
                      variant="ghost"
                      title={s.visible ? "Hide structure" : "Show structure"}
                      aria-label={s.visible ? `Hide ${s.name}` : `Show ${s.name}`}
                      onClick={() => onUpdateStructure(s.id, { visible: !s.visible })}
                    >
                      {s.visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3 text-muted-foreground" />}
                    </Button>
                    <Button
                      size="icon-xs"
                      variant="ghost"
                      title="Remove structure"
                      aria-label={`Remove ${s.name}`}
                      onClick={() => onRemoveStructure(s.id)}
                    >
                      <Trash2 className="h-3 w-3 text-muted-foreground hover:text-destructive" />
                    </Button>
                  </div>
                </div>
                <div className="mt-1.5 flex items-center gap-2 text-[10px] text-muted-foreground">
                  <span>Opacity</span>
                  <input
                    type="range"
                    aria-label={`Opacity for ${s.name}`}
                    min={10}
                    max={100}
                    step={5}
                    value={Math.round(s.opacity * 100)}
                    onChange={(e) => onUpdateStructure(s.id, { opacity: Number(e.target.value) / 100, visible: true })}
                    className="h-1.5 flex-1 accent-sky-500"
                  />
                  <span className="w-8 text-right font-mono">{`${Math.round(s.opacity * 100)}%`}</span>
                </div>
                <div className="mt-1 flex items-center justify-between text-[10px] text-muted-foreground">
                  <span>Units</span>
                  <select
                    aria-label={`Units for ${s.name}`}
                    value={String(s.scaleToMm)}
                    onChange={(e) => onUpdateStructure(s.id, { scaleToMm: Number(e.target.value) })}
                    className="h-5 rounded border bg-background px-1 font-mono text-[10px] text-foreground"
                  >
                    <option value="1000">Metres (glTF std)</option>
                    <option value="1">Millimetres</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        ) : !hasMechanicalBodies ? (
          <p className="rounded border border-dashed p-2 text-[11px] text-muted-foreground">
            Load a spacecraft chassis or enclosure <code className="font-mono">.glb</code> to click-route harnesses along its walls and run live 3D BVH clash checks.
          </p>
        ) : null}

        <div className="border-t pt-2">
          <div className="flex items-center justify-between text-[11px] font-medium">
            <span className="text-foreground">3D BVH Mesh Clashes</span>
            <span className={`font-mono text-[10px] ${clashes.length > 0 ? "text-destructive" : "text-emerald-600 dark:text-emerald-400"}`}>
              {clashes.length > 0 ? `${clashes.length} detected` : "0 clear"}
            </span>
          </div>
          {clashes.length > 0 ? (
            <ul className="mt-1.5 max-h-36 space-y-1 overflow-y-auto">
              {clashes.map((c) => (
                <li key={`${c.harness}-${c.bundle}-${c.occurrence}`}>
                  <button
                    type="button"
                    onClick={() => onSelectClash(c.harness, c.bundle)}
                    className="flex w-full items-center justify-between gap-2 rounded border border-destructive/30 bg-destructive/5 px-2 py-1 text-left text-[11px] hover:bg-destructive/10"
                  >
                    <span className="flex min-w-0 items-center gap-1.5">
                      <AlertTriangle className="h-3 w-3 shrink-0 text-destructive" />
                      <span className="truncate font-mono text-foreground">{`${c.harness}/${c.bundle}`}</span>
                    </span>
                    <span className="shrink-0 font-mono text-[10px] text-destructive">
                      {`${c.penetrationMm.toFixed(1)}mm`}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </aside>
  );
}
