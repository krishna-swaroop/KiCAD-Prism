/** The designer's table views (Layout, Parts, Connections), full-size or beside the canvas (F3). */
import { useEffect, useRef } from "react";
import { Network, Package, Share2, Waypoints } from "lucide-react";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { designator, type DocumentHarness, type ViewHarness } from "../api";
import { BomTable } from "./bom-table";
import { WiresTable } from "./wires-table";

type Op = Record<string, unknown>;

export type DesignerView = "schematic" | "layout" | "parts" | "connections";

export const VIEWS: { view: DesignerView; label: string; icon: typeof Network; tint: string }[] = [
  { view: "schematic", label: "Schematic", icon: Network, tint: "text-amber-500" },
  { view: "layout", label: "Layout", icon: Share2, tint: "text-green-500" },
  { view: "parts", label: "Parts", icon: Package, tint: "text-sky-500" },
  { view: "connections", label: "Connections", icon: Waypoints, tint: "text-violet-500" },
];

/** The view tabs; `compact` keeps the icons only, with native titles. */
export function ViewTabs({ views, value, compact, className, onChange }: {
  views: typeof VIEWS; value: DesignerView; compact: boolean; className: string; onChange: (view: DesignerView) => void;
}) {
  return (
    <Tabs value={value} onValueChange={(v) => onChange(v as DesignerView)}>
      <TabsList className={className} aria-label="Views">
        {views.map(({ view: v, label, icon: Icon, tint }) => (
          <TabsTrigger key={v} value={v} className={`h-full gap-1.5 ${compact ? "px-2" : "px-3"}`}
            title={compact ? label : undefined} aria-label={label}>
            <Icon className={`h-4 w-4 ${tint}`} />
            {compact ? null : label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}

export type TableViewName = Exclude<DesignerView, "schematic">;

function mm(value: number | null | undefined): string {
  return value === null || value === undefined ? "—" : `${Math.round(value)} mm`;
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
              <button type="button" className="hover:underline" onClick={() => onSelect(b.id)}>{designator(shown, b.id)}</button>
            </td>
            <td className={`${TD} font-mono`}>{designator(shown, b.a)}</td>
            <td className={`${TD} font-mono`}>{designator(shown, b.b)}</td>
            <td className={`${TD} text-right font-mono`}>{b.wires.length}</td>
            <td className={`${TD} text-right font-mono`}>{b.section ? `${b.section.packedMm.toFixed(2)} mm` : "—"}</td>
            <td className={`${TD} text-right font-mono`}>{mm(b.usedMm ?? b.lengthMm)}</td>
            <td className={TD}>{b.lengthSource ?? "—"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** The table for `view`, keeping the selected row in sight as the selection moves. */
export function DesignerTable({ view, shown, harness, item, canEdit, onSelect, onApply, className }: {
  view: TableViewName; shown: ViewHarness; harness: DocumentHarness | undefined; item: string | null; canEdit: boolean;
  onSelect: (id: string | null) => void; onApply: (ops: Op[]) => Promise<boolean>; className: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    host.current?.querySelector('[aria-selected="true"]')?.scrollIntoView?.({ block: "nearest" });
  }, [item, view]);
  return (
    <div ref={host} className={className}>
      {view === "layout" ? <BundlesTable shown={shown} selected={item} onSelect={onSelect} /> : null}
      {view === "parts" ? <BomTable harness={harness} shown={shown} canEdit={canEdit} onApply={onApply} /> : null}
      {view === "connections" ? <WiresTable shown={shown} selected={item} onSelect={onSelect} /> : null}
    </div>
  );
}
