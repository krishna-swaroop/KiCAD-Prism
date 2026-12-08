import { Box, Check, Download, ListTodo, Loader2, Magnet, Move3d, Plug, Redo2, Route, Spline, Undo2, X } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { shortcutLabel } from "@/lib/shortcuts";
import { cn } from "@/lib/utils";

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
        <div
          className="pointer-events-none absolute top-2 z-20 flex items-center gap-1.5 rounded-full border bg-card/95 px-2.5 py-1 text-xs text-muted-foreground shadow-sm"
          style={{ left: leftInset + 12 }}
        >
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

const MODE_TOOLS: readonly { id: Exclude<Mode3d, null>; label: string; title: string; icon: typeof Move3d }[] = [
  { id: "move", label: "Move", title: "Move boards & assemblies (M)", icon: Move3d },
  { id: "route", label: "Route", title: "Route harness in 3D", icon: Spline },
  { id: "pathway", label: "Pathway", title: "Sketch or edit 3D Pathways (P)", icon: Route },
  { id: "inject", label: "Inject", title: "Insert Inline Patch Connector or Breakout on Trunk (I)", icon: Plug },
];

function ModeOptionsBar({
  mode, activeLabel, surfaceOffsetMm, exitMm, snapToTrunk, sketchCount,
  onOffsetChange, onExitChange, onSnapToggle, onFinishPathway, onCancelPathway, onExitMode,
}: {
  mode: Exclude<Mode3d, null>;
  activeLabel: string | null;
  surfaceOffsetMm: number;
  exitMm: number;
  snapToTrunk: boolean;
  sketchCount: number;
  onOffsetChange: (mm: number) => void;
  onExitChange: (mm: number) => void;
  onSnapToggle: () => void;
  onFinishPathway: () => void;
  onCancelPathway: () => void;
  onExitMode: () => void;
}) {
  return (
    <div className="flex min-h-8 shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b bg-muted/35 px-2.5 py-1 text-[11px]">
      <div className="flex flex-wrap items-center gap-2">
        {mode === "route" || mode === "pathway" ? (
          <label className="flex items-center gap-1.5 text-muted-foreground" title="Standoff height above clicked board/chassis surfaces">
            <span>Offset</span>
            <select
              aria-label="Surface offset (mm)"
              value={String(surfaceOffsetMm)}
              onChange={(e) => onOffsetChange(Number(e.target.value))}
              className="h-6 rounded border bg-background px-1.5 font-mono text-[11px] text-foreground"
            >
              {OFFSET_PRESETS_MM.map((v) => <option key={v} value={String(v)}>{`+${v}mm`}</option>)}
            </select>
          </label>
        ) : null}
        {mode === "route" ? (
          <>
            <label className="flex items-center gap-1.5 text-muted-foreground" title="Straight connector exit stub length">
              <span>Exit</span>
              <select
                aria-label="Connector exit stub (mm)"
                value={String(exitMm)}
                onChange={(e) => onExitChange(Number(e.target.value))}
                className="h-6 rounded border bg-background px-1.5 font-mono text-[11px] text-foreground"
              >
                {EXIT_PRESETS_MM.map((v) => <option key={v} value={String(v)}>{`${v}mm`}</option>)}
              </select>
            </label>
            <Button
              variant={snapToTrunk ? "secondary" : "outline"}
              size="xs"
              className="h-6 gap-1 px-2 text-[11px]"
              title="Magnetic snap to pathways & neighboring harness trunks within 8 mm"
              aria-pressed={snapToTrunk}
              onClick={onSnapToggle}
            >
              <Magnet className="h-3 w-3" />
              <span>Snap 8mm</span>
            </Button>
          </>
        ) : null}
        {mode === "pathway" && sketchCount > 0 ? (
          <>
            <span className="h-3.5 w-px bg-border" />
            <Button size="xs" variant="default" className="h-6 gap-1 px-2 text-[11px]" disabled={sketchCount < 2} onClick={onFinishPathway}>
              <Check className="h-3 w-3" />
              {`Save (${sketchCount} pts)`}
            </Button>
            <Button size="xs" variant="ghost" className="h-6 px-1.5 text-[11px]" onClick={onCancelPathway}>
              Clear
            </Button>
          </>
        ) : null}
        {mode === "move" ? (
          <span className="text-muted-foreground">Drag gizmo arrows to position boards & assemblies</span>
        ) : mode === "inject" ? (
          <span className="text-sky-600 dark:text-sky-400">Hover any harness trunk and click to insert a Patch Connector, Breakout, or Splice</span>
        ) : mode === "pathway" && sketchCount === 0 ? (
          <span className="text-muted-foreground">Click surfaces to sketch a shared corridor · Enter to save</span>
        ) : null}
      </div>

      <div className="flex items-center gap-2 text-muted-foreground">
        {mode === "route" ? (
          <span className="hidden truncate sm:inline">
            {activeLabel
              ? `${activeLabel} · click surfaces · drag X/Y/Z · Alt-slide`
              : "Pick a link from Queue or click a bundle to route"}
          </span>
        ) : null}
        <Button
          variant="ghost"
          size="xs"
          className="h-5 gap-1 px-1.5 text-[10px] text-muted-foreground hover:text-foreground"
          title="Exit active tool (Esc)"
          onClick={onExitMode}
        >
          <span>Esc</span>
          <X className="h-3 w-3" />
        </Button>
      </div>
    </div>
  );
}

export type Scene3dPanel = "queue" | "structure" | null;

export interface Scene3dQueueSummary {
  count: number;
  emcAlerts: number;
  visible: boolean;
}

export interface Scene3dHistoryControls {
  canUndo: boolean;
  canRedo: boolean;
  undo: () => void;
  redo: () => void;
}

export function Scene3dToolbar({
  canEdit, mode, activeLabel, history, surfaceOffsetMm, exitMm, snapToTrunk, sketchCount,
  openPanel, queue, meshClashCount, canExportNx,
  onModeChange, onOffsetChange, onExitChange, onSnapToggle, onFinishPathway, onCancelPathway,
  onTogglePanel, onExportNx,
}: {
  canEdit: boolean;
  mode: Mode3d;
  activeLabel: string | null;
  history: Scene3dHistoryControls;
  surfaceOffsetMm: number;
  exitMm: number;
  snapToTrunk: boolean;
  sketchCount: number;
  openPanel: Scene3dPanel;
  queue: Scene3dQueueSummary;
  meshClashCount: number;
  canExportNx: boolean;
  onModeChange: (next: Mode3d) => void;
  onOffsetChange: (mm: number) => void;
  onExitChange: (mm: number) => void;
  onSnapToggle: () => void;
  onFinishPathway: () => void;
  onCancelPathway: () => void;
  onTogglePanel: (panel: Exclude<Scene3dPanel, null>) => void;
  onExportNx: () => void;
}) {
  return (
    <div className="shrink-0">
      <div
        className="flex min-h-10 flex-wrap items-center justify-between gap-2 border-b bg-card px-2.5 py-1"
        role="toolbar"
        aria-label="3D tools"
      >
        <div className="flex items-center gap-1.5">
          {canEdit ? (
            <>
              <div className="flex items-center gap-0.5 rounded-md bg-muted/50 p-0.5">
                {MODE_TOOLS.map(({ id, label, title, icon: Icon }) => {
                  const active = mode === id;
                  return (
                    <Button
                      key={id}
                      variant={active ? "secondary" : "ghost"}
                      size="xs"
                      className={cn("h-7 gap-1.5 px-2 text-xs font-medium", active && "bg-background shadow-xs")}
                      title={title}
                      aria-label={label}
                      aria-pressed={active}
                      onClick={() => onModeChange(active ? null : id)}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span className="hidden md:inline">{label}</span>
                    </Button>
                  );
                })}
              </div>
              <div className="mx-0.5 h-4 w-px bg-border" />
              <Button variant="ghost" size="icon-sm" className="h-7 w-7" title={`Undo (${shortcutLabel("mod+z")})`} aria-label="Undo" disabled={!history.canUndo} onClick={history.undo}>
                <Undo2 className="h-3.5 w-3.5" />
              </Button>
              <Button variant="ghost" size="icon-sm" className="h-7 w-7" title={`Redo (${shortcutLabel("mod+shift+z")})`} aria-label="Redo" disabled={!history.canRedo} onClick={history.redo}>
                <Redo2 className="h-3.5 w-3.5" />
              </Button>
            </>
          ) : null}
        </div>

        <div className="flex items-center gap-1">
          {queue.visible ? (
            <Button
              variant={openPanel === "queue" ? "secondary" : "ghost"}
              size="xs"
              className="h-7 gap-1.5 px-2 text-xs"
              title="3D Routing Queue & Shared Corridors"
              aria-pressed={openPanel === "queue"}
              onClick={() => onTogglePanel("queue")}
            >
              <ListTodo className="h-3.5 w-3.5 text-sky-500" />
              <span>Queue</span>
              {queue.count > 0 ? (
                <Badge variant="secondary" className="h-4 px-1.5 font-mono text-[10px]">{queue.count}</Badge>
              ) : null}
              {queue.emcAlerts > 0 ? (
                <Badge variant="warning" className="h-4 px-1.5 font-mono text-[10px]">{`${queue.emcAlerts} EMC`}</Badge>
              ) : null}
            </Button>
          ) : null}
          {canEdit ? (
            <Button
              variant={openPanel === "structure" ? "secondary" : "ghost"}
              size="xs"
              className="h-7 gap-1.5 px-2 text-xs"
              title="Reference mechanical structure (GLB), ghost opacity & 3D BVH clash detection"
              aria-pressed={openPanel === "structure"}
              onClick={() => onTogglePanel("structure")}
            >
              <Box className="h-3.5 w-3.5" />
              <span>Structure</span>
              {meshClashCount > 0 ? (
                <span className="rounded-full bg-destructive px-1.5 font-mono text-[10px] text-destructive-foreground">
                  {meshClashCount}
                </span>
              ) : null}
            </Button>
          ) : null}
          {canExportNx ? (
            <Button
              variant="ghost"
              size="xs"
              className="h-7 gap-1.5 px-2 text-xs"
              title="Export 3D STEP centerlines, Siemens NX .cmp/.hrn & JSON/CSV exchange archive"
              onClick={onExportNx}
            >
              <Download className="h-3.5 w-3.5" />
              <span>NX 3D</span>
            </Button>
          ) : null}
        </div>
      </div>

      {canEdit && mode ? (
        <ModeOptionsBar
          mode={mode}
          activeLabel={activeLabel}
          surfaceOffsetMm={surfaceOffsetMm}
          exitMm={exitMm}
          snapToTrunk={snapToTrunk}
          sketchCount={sketchCount}
          onOffsetChange={onOffsetChange}
          onExitChange={onExitChange}
          onSnapToggle={onSnapToggle}
          onFinishPathway={onFinishPathway}
          onCancelPathway={onCancelPathway}
          onExitMode={() => onModeChange(null)}
        />
      ) : null}
    </div>
  );
}
