import { Box, Check, Download, Loader2, Magnet, Move3d, Plug, Redo2, Route, Spline, Undo2, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { shortcutLabel } from "@/lib/shortcuts";

export interface TrackedNetBadge {
  id: string;
  label: string;
  color: string;
}

export function Scene3dStatusOverlays({
  leftInset, loading, pending, emptyScene, trackedNets, onRemoveNet, onClearNets,
}: {
  leftInset: number;
  loading: boolean;
  pending: boolean;
  emptyScene: boolean;
  trackedNets: readonly TrackedNetBadge[];
  onRemoveNet: (id: string) => void;
  onClearNets: () => void;
}) {
  return (
    <>
      {loading ? (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <div className="flex items-center gap-2 rounded-md border bg-card/95 px-3 py-2 text-xs text-muted-foreground shadow-sm">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Loading 3D assembly…
          </div>
        </div>
      ) : null}
      {pending ? (
        <div className="pointer-events-none absolute right-3 top-2 z-20 flex items-center gap-1.5 rounded-full border bg-card/95 px-2.5 py-1 text-xs text-muted-foreground shadow-sm">
          <Loader2 className="h-3 w-3 animate-spin" />
          Building 3D bodies…
        </div>
      ) : null}
      {emptyScene ? (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <div className="rounded-md border bg-card/95 px-4 py-3 text-center text-xs text-muted-foreground shadow-sm">
            No 3D boards or routed harnesses in this system yet. Add boards on the Sheet tab to see them here.
          </div>
        </div>
      ) : null}
      {trackedNets.length > 0 ? (
        <div
          className="absolute bottom-3 z-20 flex flex-wrap items-center gap-1.5 rounded-md border bg-card/95 p-1.5 shadow-sm backdrop-blur-sm"
          style={{ left: leftInset + 12 }}
          aria-label="Tracked nets"
        >
          {trackedNets.map((net) => (
            <span key={net.id} className="inline-flex items-center gap-1.5 rounded bg-muted px-2 py-0.5 font-mono text-[11px] text-foreground">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: net.color }} />
              <span className="max-w-44 truncate" title={net.label}>{net.label}</span>
              <button type="button" className="text-muted-foreground hover:text-foreground" aria-label={`Clear ${net.label}`}
                onClick={() => onRemoveNet(net.id)}>
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
          {trackedNets.length > 1 ? (
            <Button variant="ghost" size="sm" className="h-5 px-1.5 text-[11px]" onClick={onClearNets}>
              Clear all
            </Button>
          ) : null}
        </div>
      ) : null}
    </>
  );
}

export type Mode3d = "move" | "route" | "pathway" | "inject" | null;

const OFFSET_PRESETS_MM = [0, 2.5, 5, 10] as const;
const EXIT_PRESETS_MM = [0, 5, 10, 15] as const;

export function Scene3dToolbar({
  leftInset, mode, canUndo, canRedo, surfaceOffsetMm, exitMm, snapToTrunk, sketchCount,
  structureOpen, meshClashCount, canExportNx,
  onModeChange, onUndo, onRedo, onOffsetChange, onExitChange, onSnapToggle, onFinishPathway, onCancelPathway,
  onToggleStructure, onExportNx,
}: {
  leftInset: number;
  mode: Mode3d;
  canUndo: boolean;
  canRedo: boolean;
  surfaceOffsetMm: number;
  exitMm: number;
  snapToTrunk: boolean;
  sketchCount: number;
  structureOpen: boolean;
  meshClashCount: number;
  canExportNx: boolean;
  onModeChange: (next: Mode3d) => void;
  onUndo: () => void;
  onRedo: () => void;
  onOffsetChange: (mm: number) => void;
  onExitChange: (mm: number) => void;
  onSnapToggle: () => void;
  onFinishPathway: () => void;
  onCancelPathway: () => void;
  onToggleStructure: () => void;
  onExportNx: () => void;
}) {
  return (
    <div
      className="absolute top-2 z-20 flex flex-wrap items-center gap-1 rounded-md border bg-card/95 p-1 shadow-sm backdrop-blur-sm"
      style={{ left: leftInset + 8 }}
      role="toolbar"
      aria-label="3D tools"
    >
      <Button variant={mode === "move" ? "secondary" : "ghost"} size="icon-sm" title="Move (M)" aria-label="Move"
        aria-pressed={mode === "move"} onClick={() => onModeChange(mode === "move" ? null : "move")}>
        <Move3d className="h-4 w-4" />
      </Button>
      <Button variant={mode === "route" ? "secondary" : "ghost"} size="icon-sm" title="Route harness in 3D" aria-label="Route"
        aria-pressed={mode === "route"} onClick={() => onModeChange(mode === "route" ? null : "route")}>
        <Spline className="h-4 w-4" />
      </Button>
      <Button variant={mode === "pathway" ? "secondary" : "ghost"} size="icon-sm" title="Sketch or edit 3D Pathways (P)" aria-label="Pathway"
        aria-pressed={mode === "pathway"} onClick={() => onModeChange(mode === "pathway" ? null : "pathway")}>
        <Route className="h-4 w-4" />
      </Button>
      <Button variant={mode === "inject" ? "secondary" : "ghost"} size="icon-sm" title="Insert Inline Patch Connector or Breakout on Trunk (I)" aria-label="Inject connector"
        aria-pressed={mode === "inject"} onClick={() => onModeChange(mode === "inject" ? null : "inject")}>
        <Plug className="h-4 w-4" />
      </Button>
      <div className="mx-0.5 h-4 w-px bg-border" />
      <Button variant="ghost" size="icon-sm" title={`Undo (${shortcutLabel("mod+z")})`} aria-label="Undo" disabled={!canUndo} onClick={onUndo}>
        <Undo2 className="h-4 w-4" />
      </Button>
      <Button variant="ghost" size="icon-sm" title={`Redo (${shortcutLabel("mod+shift+z")})`} aria-label="Redo" disabled={!canRedo} onClick={onRedo}>
        <Redo2 className="h-4 w-4" />
      </Button>
      <div className="mx-0.5 h-4 w-px bg-border" />
      <Button
        variant={structureOpen ? "secondary" : "ghost"}
        size="xs"
        className="h-7 gap-1 px-2 text-[11px]"
        title="Reference mechanical structure (GLB), ghost opacity & 3D BVH clash detection"
        aria-pressed={structureOpen}
        onClick={onToggleStructure}
      >
        <Box className="h-3.5 w-3.5" />
        <span>Structure</span>
        {meshClashCount > 0 ? (
          <span className="ml-0.5 rounded-full bg-destructive px-1.5 text-[10px] font-mono text-destructive-foreground">
            {meshClashCount}
          </span>
        ) : null}
      </Button>
      {canExportNx ? (
        <Button
          variant="ghost"
          size="xs"
          className="h-7 gap-1 px-2 text-[11px]"
          title="Export 3D STEP centerlines, Siemens NX .cmp/.hrn & JSON/CSV exchange archive"
          onClick={onExportNx}
        >
          <Download className="h-3.5 w-3.5" />
          <span>NX 3D</span>
        </Button>
      ) : null}
      {mode === "route" || mode === "pathway" ? (
        <>
          <div className="mx-0.5 h-4 w-px bg-border" />
          <label className="flex items-center gap-1 px-1 text-[11px] text-muted-foreground" title="Standoff height above clicked board/chassis surfaces">
            <span>Offset</span>
            <select
              aria-label="Surface offset (mm)"
              value={String(surfaceOffsetMm)}
              onChange={(e) => onOffsetChange(Number(e.target.value))}
              className="h-6 rounded border bg-background px-1 font-mono text-[11px] text-foreground"
            >
              {OFFSET_PRESETS_MM.map((v) => <option key={v} value={String(v)}>{`+${v}mm`}</option>)}
            </select>
          </label>
        </>
      ) : null}
      {mode === "route" ? (
        <>
          <label className="flex items-center gap-1 px-1 text-[11px] text-muted-foreground" title="Straight connector exit stub length">
            <span>Exit</span>
            <select
              aria-label="Connector exit stub (mm)"
              value={String(exitMm)}
              onChange={(e) => onExitChange(Number(e.target.value))}
              className="h-6 rounded border bg-background px-1 font-mono text-[11px] text-foreground"
            >
              {EXIT_PRESETS_MM.map((v) => <option key={v} value={String(v)}>{`${v}mm`}</option>)}
            </select>
          </label>
          <Button
            variant={snapToTrunk ? "secondary" : "ghost"}
            size="xs"
            className="h-6 gap-1 px-1.5 text-[11px]"
            title="Magnetic snap to pathways & neighboring harness trunks within 8 mm"
            aria-pressed={snapToTrunk}
            onClick={onSnapToggle}
          >
            <Magnet className="h-3 w-3" />
            Snap
          </Button>
        </>
      ) : null}
      {mode === "inject" ? (
        <>
          <div className="mx-0.5 h-4 w-px bg-border" />
          <span className="px-1.5 text-[11px] text-sky-600 dark:text-sky-400">Click any bundle trunk to insert Patch / Breakout</span>
        </>
      ) : null}
      {mode === "pathway" && sketchCount > 0 ? (
        <>
          <div className="mx-0.5 h-4 w-px bg-border" />
          <Button size="xs" variant="default" className="h-6 gap-1 px-2 text-[11px]" disabled={sketchCount < 2} onClick={onFinishPathway}>
            <Check className="h-3 w-3" />
            {`Save (${sketchCount} pts)`}
          </Button>
          <Button size="xs" variant="ghost" className="h-6 px-1.5 text-[11px]" onClick={onCancelPathway}>
            Clear
          </Button>
        </>
      ) : null}
    </div>
  );
}
