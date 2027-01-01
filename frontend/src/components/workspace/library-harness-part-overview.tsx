import { useState } from "react";
import { ExternalLink, Pencil, Upload } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useServerState } from "@/lib/server-state";
import type { CatalogComponent } from "@/types/catalog";

import { readHarnessPart, readPinout } from "./catalog-client";
import { DefinitionRows, humanize, PanelCard } from "./library-component-chrome";
import { MatesWithPanel } from "./library-component-mates";
import { ModelsPanel } from "./library-component-models";
import { PinoutPanel } from "./library-component-pinout";
import { HarnessPartDialog } from "./library-harness-part-dialog";
import { factsOf, harnessTypeLabel, hasWires, listCells, rowsOf, rowText } from "./library-harness-part-facts";

const plugs = (type: string) => type === "housing" || hasWires(type);

/** A harness part: the fields its type has, the wires it is bought with, and what goes with it. */
export function HarnessPartOverview({ component, canMutate, onSaved, onAttachModel, onOpenPart }: {
  component: CatalogComponent;
  canMutate: boolean;
  onSaved: () => void;
  onAttachModel: () => void;
  onOpenPart: (componentId: string) => void;
}) {
  const type = component.harness_type ?? "other";
  const facts = factsOf(component.extra_fields);
  const rows = rowsOf(type);
  const [editing, setEditing] = useState(false);
  const related = useServerState(["catalog", "component", component.id, "harness-part"], (signal) => readHarnessPart(component.id, signal));
  const pinout = useServerState(["catalog", "component", component.id, "pinout"], (signal) => readPinout(component.id, signal));
  const model = component.assets.find((asset) => asset.asset_type === "3dmodel");
  const goesWith = related.data?.goesWith ?? [];
  const edit = canMutate ? <Button size="sm" variant="outline" onClick={() => setEditing(true)}><Pencil /> Edit</Button> : undefined;
  return (
    <div className="space-y-4">
      <div className="grid items-start gap-4 xl:grid-cols-2">
        {hasWires(type) ? <PinoutPanel componentId={component.id} canMutate={canMutate} kind={type === "ready-made-cable" ? "cable" : "connector"} onSaved={onSaved} /> : null}
        {rows.length ? (
          <PanelCard title={harnessTypeLabel(type)} action={edit}>
            <DefinitionRows rows={rows.map((row) => ({
              label: row.label,
              value: rowText(facts, row) || (row.needed ? <span className="text-warning-text">Not set</span> : ""),
            }))} />
          </PanelCard>
        ) : null}
        <PanelCard title="Part" action={edit}>
          <DefinitionRows rows={[
            { label: "Manufacturer", value: component.manufacturer },
            { label: "Part number", value: <span className="font-mono">{component.mpn}</span> },
            { label: "Description", value: component.description },
            { label: "Datasheet", value: component.datasheet_url ? <a className="inline-flex items-center gap-1 text-primary hover:underline" href={component.datasheet_url} target="_blank" rel="noreferrer">Open <ExternalLink className="h-3 w-3" /></a> : "" },
            ...(component.stock_known ? [{ label: "Stock", value: `${component.stock_quantity} ${component.stock_uom}`.trim() }] : []),
            { label: "Last change", value: [component.change_summary || humanize(component.change_kind), component.created_by].filter(Boolean).join(" · ") },
          ]} />
        </PanelCard>
        {goesWith.length ? (
          <PanelCard title={type === "housing" ? "Takes" : "Goes in"}>
            <ul className="max-h-80 divide-y overflow-y-auto text-xs">
              {goesWith.map((part) => {
                const { wire, details } = listCells(part);
                return (
                  <li key={part.componentId} className="flex min-h-8 items-center gap-3">
                    <Button variant="link" size="sm" className="h-auto min-w-0 flex-1 justify-start px-0 font-mono text-xs" onClick={() => onOpenPart(part.componentId)}><span className="truncate">{part.mpn}</span></Button>
                    {type === "housing" ? <span className="text-muted-foreground">{harnessTypeLabel(part.type)}</span> : null}
                    <span className="w-28 truncate text-right tabular-nums">{(type === "housing" && wire.text) || details.text}</span>
                    {part.workflowStage === "released" ? null : <Badge variant="outline">Not released</Badge>}
                  </li>
                );
              })}
            </ul>
          </PanelCard>
        ) : null}
        <PanelCard title="3D model" action={canMutate && !model ? <Button size="sm" variant="outline" onClick={onAttachModel}><Upload /> Attach</Button> : undefined}>
          <p className="truncate text-xs">{model ? <span className="font-mono">{model.name}</span> : <span className="text-muted-foreground">No model</span>}</p>
        </PanelCard>
      </div>
      {plugs(type) ? <MatesWithPanel componentId={component.id} canMutate={canMutate} /> : null}
      <ModelsPanel componentId={component.id} canMutate={canMutate} />
      {editing ? <HarnessPartDialog part={component} wired={Boolean(pinout.data?.wires.length)} onOpenChange={setEditing} onSaved={() => { setEditing(false); onSaved(); }} /> : null}
    </div>
  );
}
