import { CircleAlert, Edit3, ExternalLink, PackageCheck, TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useServerState } from "@/lib/server-state";
import type { CatalogComponent } from "@/types/catalog";

import { getDeviceInterface } from "./catalog-client";
import { DefinitionRows, EmptyState, humanize, PanelCard } from "./library-component-chrome";
import { connectorsOf } from "./library-device-record";

/** A device at a glance: what it is, its connectors, and what is still wrong with it. */
export function DeviceOverview({ component, canMutate, onEdit, onConnectors }: { component: CatalogComponent; canMutate: boolean; onEdit: () => void; onConnectors: () => void }) {
  const read = useServerState(["catalog", "device-interface", component.id, component.revision_id], (signal) => getDeviceInterface(component.id, component.revision_id, signal));
  const connectors = connectorsOf(component);
  const model = component.assets.find((a) => a.asset_type === "3dmodel");
  const range = component.temp_min_c || component.temp_max_c ? `${component.temp_min_c || "—"} to ${component.temp_max_c || "—"} °C` : "";
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <PanelCard title="Device" action={canMutate ? <Button size="sm" variant="outline" onClick={onEdit}><Edit3 /> Edit</Button> : undefined}>
        <DefinitionRows rows={[
          { label: "Manufacturer", value: component.manufacturer },
          { label: "Part number", value: component.mpn },
          { label: "Description", value: component.description },
          { label: "ICD", value: component.datasheet_url ? <a className="inline-flex items-center gap-1 text-primary hover:underline" href={component.datasheet_url} target="_blank" rel="noreferrer">Open <ExternalLink className="h-3 w-3" /></a> : "" },
          { label: "3D model", value: model?.name ?? "" },
          { label: "Mass", value: component.mass_g ? `${component.mass_g} g` : "" },
          { label: "Power", value: component.power_dissipation_w ? `${component.power_dissipation_w} W` : "" },
          { label: "Temperature range", value: range },
          { label: "Last change", value: [component.change_summary || humanize(component.change_kind), component.created_by].filter(Boolean).join(" · ") },
        ]} />
      </PanelCard>
      <div className="space-y-4">
        <PanelCard title="Problems">
          {read.error ? <p className="text-xs text-destructive">{read.error.message}</p> : read.data?.findings.length ? (
            <ul className="space-y-1.5 text-xs">
              {read.data.findings.map((f) => (
                <li key={`${f.code}/${f.connector}`} className="flex items-start gap-2">
                  {f.severity === "error" ? <CircleAlert className="mt-0.5 size-3.5 shrink-0 text-destructive" aria-label="Error" /> : <TriangleAlert className="mt-0.5 size-3.5 shrink-0 text-warning-text" aria-label="Warning" />}
                  <span>{f.connector ? <span className="mr-1.5 font-mono font-medium">{f.connector}</span> : null}{f.message}</span>
                </li>
              ))}
            </ul>
          ) : read.data ? <EmptyState icon={PackageCheck} title="No problems" /> : null}
        </PanelCard>
        <PanelCard title="Connectors" action={<Button size="sm" variant="outline" onClick={onConnectors}>Open</Button>}>
          {connectors.length ? (
            <table className="w-full text-xs">
              <thead className="text-left text-muted-foreground"><tr><th className="py-1.5 pr-3 font-medium">Name</th><th className="py-1.5 pr-3 font-medium">Pins</th><th className="py-1.5 pr-3 font-medium">Part</th><th className="py-1.5 font-medium">Mating part</th></tr></thead>
              <tbody>
                {connectors.map((c) => (
                  <tr key={c.name} className="border-t"><td className="py-1.5 pr-3 font-mono font-medium">{c.name}</td><td className="py-1.5 pr-3 tabular-nums">{c.pins.length}</td><td className="py-1.5 pr-3 font-mono">{c.part || "—"}</td><td className="py-1.5 font-mono">{c.matingParts[0] ?? "—"}{c.matingParts.length > 1 ? <span className="text-muted-foreground">{` +${c.matingParts.length - 1}`}</span> : null}</td></tr>
                ))}
              </tbody>
            </table>
          ) : <EmptyState icon={TriangleAlert} title="No connectors" />}
        </PanelCard>
      </div>
    </div>
  );
}
