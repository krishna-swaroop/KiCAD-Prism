import { useRef, useState, type ReactNode } from "react";
import {
  ChevronLeft, CircleAlert, CircleDot, FlipHorizontal2, Group, Hash, Highlighter, Maximize, Minus, Network, Package, Plus, Search, SeparatorHorizontal, Share2,
  TableProperties, TriangleAlert, Redo2, Undo2, Waypoints,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useHotkeys } from "@/hooks/use-hotkeys";

import type { SystemRecord, ViewHarness } from "../api";
import { SchematicCanvas, type CanvasHandle } from "./schematic-canvas";
import type { SchematicDisplay } from "./schematic-svg";
import type { HarnessTabs } from "./harness-tabs";
import type { HarnessHistory } from "./history";
import { BomTable } from "./bom-table";
import { FindingsList } from "./harness-tables";
import { WiresTable } from "./wires-table";
import { useNarrow } from "./use-narrow";

type DesignerView = "schematic" | "layout" | "parts" | "connections";

const VIEWS: { view: DesignerView; label: string; icon: typeof Network; tint: string }[] = [
  { view: "schematic", label: "Schematic", icon: Network, tint: "text-amber-500" },
  { view: "layout", label: "Layout", icon: Share2, tint: "text-green-500" },
  { view: "parts", label: "Parts", icon: Package, tint: "text-sky-500" },
  { view: "connections", label: "Connections", icon: Waypoints, tint: "text-violet-500" },
];

const TOGGLES: { key: keyof SchematicDisplay; title: string; icon: typeof Network }[] = [
  { key: "highlight", title: "Highlight nets", icon: Highlighter },
  { key: "dashUnrouted", title: "Dash unrouted", icon: SeparatorHorizontal },
  { key: "parts", title: "Show parts", icon: Package },
  { key: "destinations", title: "Destinations", icon: TableProperties },
  { key: "ids", title: "Show IDs", icon: Hash },
  { key: "warnings", title: "Show warnings", icon: TriangleAlert },
  { key: "pinouts", title: "Pinouts", icon: CircleDot },
  { key: "groups", title: "Groups", icon: Group },
];

const PANEL = "rounded-lg border bg-card shadow-sm";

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
  return [
    ...shown.ends.map((e) => ({ id: e.id, label: e.id, detail: `${e.occurrence} ${e.conn}` })),
    ...shown.nodes.map((n) => ({ id: n.id, label: n.name || n.id, detail: n.kind })),
    ...shown.bundles.map((b) => ({ id: b.id, label: b.id, detail: `${b.a} – ${b.b}` })),
    ...shown.wires.map((w) => ({ id: w.id, label: w.id, detail: w.signal })),
  ];
}

/** The facts of what is selected, for the bottom-left of the designer. */
function selectionInfo(shown: ViewHarness, item: string | null): string[] {
  const where = (e: { end: string; cavity: string; termination?: string | null }) =>
    (e.termination ? `${e.end} ${e.termination}` : e.cavity ? `${e.end}.${e.cavity}` : e.end);
  const wire = shown.wires.find((w) => w.id === item);
  if (wire) {
    return [wire.id, wire.signal, `${where(wire.a)} → ${where(wire.b)}`, wire.awg ? `${wire.awg} AWG` : "", mm(wire.lengthMm)].filter(Boolean);
  }
  const end = shown.ends.find((e) => e.id === item);
  if (end) return [end.id, `${end.occurrence} ${end.conn}`, end.subport ?? "", `${end.cavities.length} ${end.cavities.length === 1 ? "cavity" : "cavities"}`, end.status].filter(Boolean);
  const node = shown.nodes.find((n) => n.id === item);
  if (node) return [node.name || node.id, node.kind, node.ways ? `${node.used}/${node.ways}` : ""].filter(Boolean);
  const bundle = shown.bundles.find((b) => b.id === item);
  if (bundle) return [bundle.id, `${bundle.a} – ${bundle.b}`, count(bundle.wires.length, "wire"), mm(bundle.lengthMm)];
  return [count(shown.ends.length, "port"), count(shown.wires.length, "wire"), count(shown.bundles.length, "bundle")];
}

function SearchBox({ shown, onPick }: { shown: ViewHarness; onPick: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const hits = needle
    ? targetsOf(shown).filter((t) => t.label.toLowerCase().includes(needle) || t.detail.toLowerCase().includes(needle)).slice(0, 12)
    : [];
  const pick = (id: string) => {
    onPick(id);
    setOpen(false);
    setQuery("");
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" title="Search" aria-label="Search" className={`h-10 w-10 ${PANEL}`}>
          <Search className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-2">
        <Input autoFocus aria-label="Search" placeholder="Search" value={query} onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && hits[0]) pick(hits[0].id);
          }} />
        {hits.length ? (
          <ul className="mt-1 max-h-64 overflow-y-auto" aria-label="Matches">
            {hits.map((hit) => (
              <li key={hit.id}>
                <button type="button" onClick={() => pick(hit.id)}
                  className="flex w-full items-center gap-2 rounded px-2 py-1 text-left text-sm hover:bg-accent">
                  <span className="shrink-0 font-mono">{hit.label}</span>
                  <span className="min-w-0 flex-1 truncate text-right text-xs text-muted-foreground">{hit.detail}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}

/** The Layout view until the NX import lands (D-H13): each bundle and its length. */
function BundlesTable({ shown, selected, onSelect }: { shown: ViewHarness; selected: string | null; onSelect: (id: string) => void }) {
  const TH = "px-2 py-1.5 text-left font-medium text-muted-foreground";
  const TD = "px-2 py-1.5 whitespace-nowrap";
  return (
    <table className="w-full text-sm">
      <thead className="sticky top-0 z-10 bg-card"><tr className="border-b">
        <th className={TH}>Bundle</th><th className={TH}>From</th><th className={TH}>To</th>
        <th className={`${TH} text-right`}>Wires</th><th className={`${TH} text-right`}>Ø</th><th className={`${TH} text-right`}>Length</th><th className={TH}>Source</th>
      </tr></thead>
      <tbody>
        {shown.bundles.map((b) => (
          <tr key={b.id} aria-selected={selected === b.id} className="border-b hover:bg-accent/60 aria-selected:bg-accent">
            <td className={`${TD} font-mono`}>
              <button type="button" className="hover:underline" onClick={() => onSelect(b.id)}>{b.id}</button>
            </td>
            <td className={`${TD} font-mono`}>{b.a}</td>
            <td className={`${TD} font-mono`}>{b.b}</td>
            <td className={`${TD} text-right font-mono`}>{b.wires.length}</td>
            <td className={`${TD} text-right font-mono`}>{b.section ? `${b.section.packedMm.toFixed(2)} mm` : "—"}</td>
            <td className={`${TD} text-right font-mono`}>{mm(b.lengthMm)}</td>
            <td className={TD}>{b.lengthSource ?? "—"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function TableView({ children }: { children: ReactNode }) {
  return <div className="absolute inset-x-0 bottom-14 top-16 overflow-auto border-y bg-card">{children}</div>;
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
  const [display, setDisplay] = useState<SchematicDisplay>({
    pinouts: false, boardSide: false, groups: false, highlight: true, dashUnrouted: false, parts: false, destinations: false, ids: false, warnings: true,
  });
  const canvas = useRef<CanvasHandle>(null);
  const root = useRef<HTMLDivElement>(null);
  const compact = useNarrow(root, 820);
  const id = tabs.active;
  const shown = tabs.shown;
  const item = tabs.item;
  const select = (inner: string | null) => onSelect(inner && id ? `${id}/${inner}` : id);
  // Esc steps back: an item to the harness, the harness to the sheet. The Schematic canvas runs it after its own tools.
  const escape = () => (item ? select(null) : onBack());
  useHotkeys([{ combo: "escape", handler: escape }], { enabled: shownView !== "schematic" });
  useHotkeys([
    { combo: "mod+z", handler: history.undo },
    { combo: "mod+shift+z", handler: history.redo },
    { combo: "mod+y", handler: history.redo },
  ], { enabled: canEdit });

  if (!id) return null;
  const errors = tabs.findings.filter((f) => f.severity === "error").length;

  return (
    <div ref={root} className="relative min-h-0 min-w-0 flex-1 overflow-hidden bg-muted/40" data-testid="harness-designer">
      {shown && shownView === "schematic" ? (
        <div className="absolute inset-0 flex">
          <SchematicCanvas ref={canvas} record={record} shown={shown} harnessId={id} item={item} canEdit={canEdit}
            findings={tabs.findings} display={display} onSelect={select} onApply={onApply} onEscape={escape} />
        </div>
      ) : null}
      {shown && shownView === "layout" ? <TableView><BundlesTable shown={shown} selected={item} onSelect={select} /></TableView> : null}
      {shown && shownView === "parts" ? <TableView><BomTable harness={record.document.harnesses?.find((x) => x.id === id)} shown={shown} canEdit={canEdit} onApply={onApply} /></TableView> : null}
      {shown && shownView === "connections" ? (
        <TableView><WiresTable shown={shown} selected={item} onSelect={select} /></TableView>
      ) : null}

      <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex items-center gap-2 *:pointer-events-auto">
      <div className={`flex h-10 min-w-24 items-center gap-2 px-2 pr-3 ${PANEL}`}>
        <Button variant="ghost" size="icon-sm" title="Sheet (Esc)" aria-label="Sheet" onClick={onBack}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="truncate font-medium" title={tabs.harness?.name ?? id}>{tabs.harness?.name ?? id}</span>
        {shown ? <span className="shrink-0 text-xs text-muted-foreground">{count(shown.ends.length, "port")}</span> : null}
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-2">
        {shown ? <SearchBox shown={shown} onPick={select} /> : null}
        <Tabs value={shownView} onValueChange={(v) => setView(v as DesignerView)}>
          <TabsList className={`h-10 ${PANEL} p-1`} aria-label="Views">
            {VIEWS.map(({ view: v, label, icon: Icon, tint }) => (
              <TabsTrigger key={v} value={v} className={`h-full gap-1.5 ${compact ? "px-2" : "px-3"}`}
                title={compact ? label : undefined} aria-label={label}>
                <Icon className={`h-4 w-4 ${tint}`} />
                {compact ? null : label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>
      </div>

      <div className="pointer-events-none absolute inset-x-3 bottom-2.5 z-10 flex items-center gap-2 *:pointer-events-auto">
      {shown ? (
        <div className={`flex h-9 min-w-0 items-center gap-4 overflow-hidden px-3 text-xs text-muted-foreground ${PANEL}`}
          aria-label="Selection">
          {selectionInfo(shown, item).slice(0, compact ? 1 : undefined).map((fact, i) => (
            <span key={`${i}-${fact}`} className={i === 0 ? "truncate font-mono text-foreground" : "shrink-0 whitespace-nowrap"}>{fact}</span>
          ))}
        </div>
      ) : null}
      <div className={`ml-auto flex shrink-0 items-center gap-0.5 p-0.5 ${PANEL}`} aria-label="Canvas">
        {canEdit ? (
          <>
            <Button variant="ghost" size="icon-sm" title="Undo (⌘Z)" aria-label="Undo" disabled={!history.canUndo} onClick={history.undo}>
              <Undo2 className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon-sm" title="Redo (⇧⌘Z)" aria-label="Redo" disabled={!history.canRedo} onClick={history.redo}>
              <Redo2 className="h-4 w-4" />
            </Button>
          </>
        ) : null}
        {shownView === "schematic" ? (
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
            {TOGGLES.map(({ key, title, icon: Icon }) => (
              <Button key={key} variant={display[key] ? "secondary" : "ghost"} size="icon-sm" title={title} aria-label={title}
                aria-pressed={display[key]} onClick={() => setDisplay((d) => ({ ...d, [key]: !d[key] }))}>
                <Icon className="h-4 w-4" />
              </Button>
            ))}
            {display.pinouts ? (
              <Button variant={display.boardSide ? "secondary" : "ghost"} size="icon-sm" title="Board side" aria-label="Board side"
                aria-pressed={display.boardSide} onClick={() => setDisplay((d) => ({ ...d, boardSide: !d.boardSide }))}>
                <FlipHorizontal2 className="h-4 w-4" />
              </Button>
            ) : null}
          </>
        ) : null}
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="sm" title="Findings" aria-label="Findings" disabled={!tabs.findings.length}
              className={errors ? "text-destructive" : undefined}>
              <CircleAlert className="h-4 w-4" />
              {tabs.findings.length}
            </Button>
          </PopoverTrigger>
          {shown ? (
            <PopoverContent align="end" side="top" className="max-h-80 w-[28rem] overflow-y-auto p-0">
              <FindingsList shown={shown} findings={tabs.findings} canEdit={canEdit} onSelect={select} onApply={onApply} />
            </PopoverContent>
          ) : null}
        </Popover>
      </div>
      </div>
    </div>
  );
}
