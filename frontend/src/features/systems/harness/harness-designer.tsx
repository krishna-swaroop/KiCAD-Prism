import { useEffect, useRef, useState } from "react";
import {
  ChevronLeft, CircleAlert, Columns2, CircleDot, FlipHorizontal2, Group, Hash, Highlighter, Maximize, Minus, Network, Package, Plus, Search, SeparatorHorizontal,
  Rows3, SlidersHorizontal, TableProperties, TriangleAlert, Redo2, Undo2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ResizablePanel } from "@/components/ui/resizable-panel";
import { Switch } from "@/components/ui/switch";
import { useHotkeys } from "@/hooks/use-hotkeys";
import { shortcutLabel } from "@/lib/shortcuts";
import { cn } from "@/lib/utils";

import { designator, type SystemRecord, type ViewHarness } from "../api";
import { findingItem, FindingsList } from "../findings-list";
import { SchematicCanvas, type CanvasHandle } from "./schematic-canvas";
import type { SchematicDisplay } from "./schematic-svg";
import type { HarnessTabs } from "./harness-tabs";
import type { HarnessHistory } from "./history";
import { WireMenu } from "./canvas-menu";
import { DesignerTable, VIEWS, ViewTabs, type DesignerView } from "./designer-tables";

const TOGGLES: { key: keyof SchematicDisplay; title: string; icon: typeof Network }[] = [
  { key: "highlight", title: "Highlight nets", icon: Highlighter },
  { key: "dashUnrouted", title: "Dash unrouted", icon: SeparatorHorizontal },
  { key: "parts", title: "Show parts", icon: Package },
  { key: "destinations", title: "Destinations", icon: TableProperties },
  { key: "wiring", title: "Wiring", icon: Rows3 },
  { key: "ids", title: "Show IDs", icon: Hash },
  { key: "warnings", title: "Show warnings", icon: TriangleAlert },
  { key: "pinouts", title: "Pinouts", icon: CircleDot },
  { key: "groups", title: "Groups", icon: Group },
];

const PANEL = "rounded-lg border bg-card/95 shadow-sm backdrop-blur-sm";

function count(n: number, one: string): string {
  return `${n} ${one}${n === 1 ? "" : "s"}`;
}

function mm(value: number | null | undefined): string {
  return value === null || value === undefined ? "—" : `${Math.round(value)} mm`;
}

interface Target {
  id: string;
  label: string;
  detail: string;
}

/** Everything in a harness search can jump to: ends, nodes, bundles and wires. */
function targetsOf(shown: ViewHarness): Target[] {
  const ref = (id: string) => designator(shown, id);
  return [
    ...shown.ends.map((e) => ({ id: e.id, label: ref(e.id), detail: `${e.occurrence} ${e.conn}` })),
    ...shown.nodes.map((n) => ({ id: n.id, label: n.name || ref(n.id), detail: n.kind })),
    ...shown.bundles.map((b) => ({ id: b.id, label: ref(b.id), detail: `${ref(b.a)} – ${ref(b.b)}` })),
    ...shown.wires.map((w) => ({ id: w.id, label: ref(w.id), detail: w.signal })),
  ];
}

/** The facts of what is selected, for the bottom-left of the designer. */
function selectionInfo(shown: ViewHarness, item: string | null): string[] {
  const ref = (id: string) => designator(shown, id);
  const where = (e: { end: string; cavity: string; termination?: string | null }) =>
    (e.termination ? `${ref(e.end)} ${e.termination}` : e.cavity ? `${ref(e.end)}.${e.cavity}` : ref(e.end));
  const wire = shown.wires.find((w) => w.id === item);
  if (wire) {
    return [ref(wire.id), wire.signal, `${where(wire.a)} → ${where(wire.b)}`, wire.awg ? `${wire.awg} AWG` : "", mm(wire.lengthMm)].filter(Boolean);
  }
  const end = shown.ends.find((e) => e.id === item);
  if (end) return [ref(end.id), `${end.occurrence} ${end.conn}`, end.subport ?? "", `${end.cavities.length} ${end.cavities.length === 1 ? "cavity" : "cavities"}`, end.status].filter(Boolean);
  const node = shown.nodes.find((n) => n.id === item);
  if (node) return [node.name || ref(node.id), node.kind, node.ways ? `${node.used}/${node.ways}` : ""].filter(Boolean);
  const bundle = shown.bundles.find((b) => b.id === item);
  if (bundle) return [ref(bundle.id), `${ref(bundle.a)} – ${ref(bundle.b)}`, count(bundle.wires.length, "wire"), mm(bundle.lengthMm)];
  return [count(shown.ends.length, "port"), count(shown.wires.length, "wire"), count(shown.bundles.length, "bundle")];
}

function SearchBox({ shown, onPick }: { shown: ViewHarness; onPick: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const needle = query.trim().toLowerCase();
  const hits = needle
    ? targetsOf(shown).filter((t) => t.label.toLowerCase().includes(needle) || t.id.toLowerCase().includes(needle) || t.detail.toLowerCase().includes(needle)).slice(0, 12)
    : [];
  const safeIndex = hits.length ? Math.min(activeIndex, hits.length - 1) : 0;
  const pick = (id: string) => {
    onPick(id);
    setOpen(false);
    setQuery("");
    setActiveIndex(0);
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" title="Search" aria-label="Search" className={`h-10 w-10 ${PANEL}`}>
          <Search className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-2">
        <Input autoFocus aria-label="Search" placeholder="Search wires, ports, bundles…" value={query}
          onChange={(event) => { setQuery(event.target.value); setActiveIndex(0); }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown" && hits.length) {
              event.preventDefault();
              setActiveIndex((i) => (i + 1) % hits.length);
            } else if (event.key === "ArrowUp" && hits.length) {
              event.preventDefault();
              setActiveIndex((i) => (i - 1 + hits.length) % hits.length);
            } else if (event.key === "Enter" && hits[safeIndex]) {
              event.preventDefault();
              pick(hits[safeIndex].id);
            }
          }} />
        {hits.length ? (
          <ul className="mt-1 max-h-64 overflow-y-auto" aria-label="Matches">
            {hits.map((hit, idx) => (
              <li key={hit.id}>
                <button type="button" onClick={() => pick(hit.id)} onMouseEnter={() => setActiveIndex(idx)}
                  className={cn("flex w-full items-center gap-2 rounded px-2 py-1 text-left text-sm hover:bg-accent", idx === safeIndex && "bg-accent")}>
                  <span className="shrink-0 font-mono">{hit.label}</span>
                  <span className="min-w-0 flex-1 truncate text-right text-xs text-muted-foreground">{hit.detail}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : needle ? (
          <p className="mt-1.5 px-2 py-1 text-xs text-muted-foreground">No matching wires, ports, or bundles</p>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}

/**
 * The harness designer (HB-3, D-H5..D-H7): one harness, full height, one view at a time behind
 * tabs, with the selection kept across them. Name and back at the top left, search and views at
 * the top right, the selection's facts at the bottom left and the canvas toolbar at the bottom right.
 */
export function HarnessDesigner({ record, tabs, canEdit, onSelect, history, onBack }: {
  record: SystemRecord; tabs: HarnessTabs; canEdit: boolean;
  onSelect: (id: string | null) => void; history: HarnessHistory; onBack: () => void;
}) {
  const onApply = history.apply;
  const [shownView, setView] = useState<DesignerView>("schematic");
  // Split (F3): the Schematic stays on the left and the tabs pick the table beside it.
  const [split, setSplit] = useState(false);
  const [display, setDisplay] = useState<SchematicDisplay>({
    pinouts: false, boardSide: false, groups: false, highlight: true, dashUnrouted: false, parts: false, destinations: false, wiring: false, ids: false, warnings: true,
  });
  const canvas = useRef<CanvasHandle>(null);
  const container = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(1280);
  useEffect(() => {
    const el = container.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const obs = new ResizeObserver(([entry]) => setContainerWidth(entry.contentRect.width));
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  const compact = containerWidth < 820;
  const canSplit = containerWidth >= 1024;
  const activeSplit = split && canSplit;
  const splitMaxWidth = Math.max(320, Math.min(820, Math.floor(containerWidth * 0.55)));
  const id = tabs.active;
  const shown = tabs.shown;
  const item = tabs.item;
  const select = (inner: string | null) => onSelect(inner && id ? `${id}/${inner}` : id);
  // Esc steps back: an item to the harness, the harness to the sheet. The Schematic canvas runs it after its own tools.
  const escape = () => (item ? select(null) : onBack());
  const table = shownView === "schematic" ? null : shownView;
  const onCanvas = shownView === "schematic" || activeSplit;
  useHotkeys([{ combo: "escape", handler: escape }], { enabled: !onCanvas });
  useHotkeys([
    { combo: "f", handler: () => canvas.current?.fit() },
    { combo: "home", handler: () => canvas.current?.fit() },
  ], { enabled: onCanvas });
  const pick = (v: DesignerView) => {
    if (v === "schematic") setSplit(false);
    setView(v);
  };
  const toggleSplit = () => {
    if (!split && shownView === "schematic") setView("connections");
    setSplit(!split);
  };
  useHotkeys([
    { combo: "mod+z", handler: history.undo },
    { combo: "mod+shift+z", handler: history.redo },
    { combo: "mod+y", handler: history.redo },
  ], { enabled: canEdit });

  if (!id) return null;
  const harnessDoc = record.document.harnesses?.find((x) => x.id === id);
  const errors = tabs.findings.filter((f) => f.severity === "error").length;
  const activeDisplayCount = TOGGLES.filter(({ key }) => display[key]).length + (display.pinouts && display.boardSide ? 1 : 0);

  const topBar = (
    <div className="flex items-center gap-2">
      <div className={`flex h-10 min-w-24 items-center gap-2 px-2 pr-3 ${PANEL}`}>
        <Button variant="ghost" size="icon-sm" title="Sheet (Esc)" aria-label="Sheet" onClick={onBack}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="truncate font-medium" title={tabs.harness?.name ?? id}>{tabs.harness?.name ?? id}</span>
        {shown ? <span className="shrink-0 text-xs text-muted-foreground">{count(shown.ends.length, "port")}</span> : null}
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-2">
        {shown ? <SearchBox shown={shown} onPick={select} /> : null}
        {canSplit ? (
          <Button variant={activeSplit ? "secondary" : "ghost"} size="icon-sm" title="Split view" aria-label="Split" aria-pressed={activeSplit}
            className={`size-10 ${PANEL}`} onClick={toggleSplit}>
            <Columns2 className="h-4 w-4" />
          </Button>
        ) : null}
        {activeSplit ? null : <ViewTabs views={VIEWS} value={shownView} compact={compact} className={`h-10 ${PANEL} p-1`} onChange={pick} />}
      </div>
    </div>
  );

  const bottomBar = (
    <div className="flex items-end gap-2">
      {shown ? (
        <div className={`flex h-9 min-w-0 items-center gap-4 overflow-hidden px-3 text-xs text-muted-foreground ${PANEL}`}
          aria-label="Selection">
          {selectionInfo(shown, item).slice(0, compact ? 1 : undefined).map((fact, i) => (
            <span key={`${i}-${fact}`} className={i === 0 ? "truncate font-mono text-foreground" : "shrink-0 whitespace-nowrap"}>{fact}</span>
          ))}
        </div>
      ) : null}
      <div className={`ml-auto flex min-w-0 items-center justify-end gap-0.5 p-0.5 ${PANEL}`} aria-label="Canvas">
        {canEdit ? (
          <>
            <Button variant="ghost" size="icon-sm" title={`Undo (${shortcutLabel("mod+z")})`} aria-label="Undo" disabled={!history.canUndo} onClick={history.undo}>
              <Undo2 className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon-sm" title={`Redo (${shortcutLabel("mod+shift+z")})`} aria-label="Redo" disabled={!history.canRedo} onClick={history.redo}>
              <Redo2 className="h-4 w-4" />
            </Button>
          </>
        ) : null}
        {onCanvas ? (
          <>
            <Button variant="ghost" size="icon-sm" title="Zoom in" aria-label="Zoom in" onClick={() => canvas.current?.zoom(1.25)}>
              <Plus className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon-sm" title="Zoom out" aria-label="Zoom out" onClick={() => canvas.current?.zoom(0.8)}>
              <Minus className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon-sm" title="Fit (F)" aria-label="Fit" onClick={() => canvas.current?.fit()}>
              <Maximize className="h-4 w-4" />
            </Button>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="ghost" size="sm" title="Display options" aria-label="Display options" className="h-7 gap-1.5 px-2 text-xs">
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  {compact ? null : "Display"}
                  <span className="rounded bg-muted px-1 font-mono text-[10px] text-muted-foreground">{activeDisplayCount}</span>
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" side="top" className="w-60 space-y-1.5 p-2.5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Schematic Display</p>
                {TOGGLES.map(({ key, title, icon: Icon }) => (
                  <label key={key} className="flex cursor-pointer items-center justify-between gap-2 rounded px-1.5 py-1 text-xs hover:bg-accent/60">
                    <span className="flex items-center gap-2">
                      <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                      {title}
                    </span>
                    <Switch aria-label={title} checked={display[key]}
                      onCheckedChange={(checked) => setDisplay((d) => ({ ...d, [key]: checked }))} />
                  </label>
                ))}
                {display.pinouts ? (
                  <label className="flex cursor-pointer items-center justify-between gap-2 rounded px-1.5 py-1 pl-6 text-xs hover:bg-accent/60">
                    <span className="flex items-center gap-2">
                      <FlipHorizontal2 className="h-3.5 w-3.5 text-muted-foreground" />
                      Board side view
                    </span>
                    <Switch aria-label="Board side" checked={display.boardSide}
                      onCheckedChange={(checked) => setDisplay((d) => ({ ...d, boardSide: checked }))} />
                  </label>
                ) : null}
              </PopoverContent>
            </Popover>
          </>
        ) : null}
        {canEdit && harnessDoc && shown ? <WireMenu record={record} harness={harnessDoc} shown={shown} onApply={onApply} /> : null}
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="sm" title="Findings" aria-label="Findings" disabled={!tabs.findings.length}
              className={errors ? "text-destructive" : undefined}>
              <CircleAlert className="h-4 w-4" />
              {tabs.findings.length}
            </Button>
          </PopoverTrigger>
          {shown ? (
            <PopoverContent align="end" side="top" className="max-h-80 w-[28rem] overflow-y-auto p-2">
              <FindingsList findings={tabs.findings} canEdit={canEdit} showHeading={false}
                itemOf={(f) => findingItem(f, shown.id)} onSelect={select} onApply={onApply} />
            </PopoverContent>
          ) : null}
        </Popover>
      </div>
    </div>
  );

  return (
    <div ref={container} className="flex min-h-0 min-w-0 flex-1 overflow-hidden bg-muted/40" data-testid="harness-designer">
      {shown && table && !activeSplit ? (
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <div className="shrink-0 p-3 pb-2">{topBar}</div>
          <DesignerTable view={table} shown={shown} harness={harnessDoc} item={item} canEdit={canEdit} onSelect={select} onApply={onApply}
            className="min-h-0 flex-1 overflow-auto border-y bg-card" />
          <div className="shrink-0 px-3 py-2">{bottomBar}</div>
        </div>
      ) : (
        <div className="relative min-h-0 min-w-0 flex-1 overflow-hidden">
          {shown && onCanvas ? (
            <div className="absolute inset-0 flex">
              <SchematicCanvas ref={canvas} record={record} shown={shown} harnessId={id} item={item} canEdit={canEdit}
                findings={tabs.findings} display={display} onSelect={select} onApply={onApply} onEscape={escape} />
            </div>
          ) : null}
          <div className="pointer-events-none absolute inset-x-3 top-3 z-10 *:pointer-events-auto">{topBar}</div>
          <div className="pointer-events-none absolute inset-x-3 bottom-2.5 z-10 *:pointer-events-auto">{bottomBar}</div>
        </div>
      )}
      {shown && table && activeSplit ? (
        <ResizablePanel side="right" storageKey="prism.systems.splitWidth" defaultWidth={420} minWidth={300} maxWidth={splitMaxWidth}
          className="bg-card" aria-label="Split view">
          <div className="flex h-12 shrink-0 items-center border-b px-2">
            <ViewTabs views={VIEWS.filter((v) => v.view !== "schematic")} value={table} compact={false} className="h-9 p-1" onChange={pick} />
          </div>
          <DesignerTable view={table} shown={shown} harness={harnessDoc} item={item} canEdit={canEdit} onSelect={select} onApply={onApply}
            className="min-h-0 flex-1 overflow-auto" />
        </ResizablePanel>
      ) : null}
    </div>
  );
}
