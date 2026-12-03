import { DefinitionRows } from "@/components/workspace/library-component-chrome";
import { Badge } from "@/components/ui/badge";

import type { SystemRecord, SystemView, ViewFinding, ViewOccurrence } from "./api";

function sourceText(occurrence: ViewOccurrence): string {
  const source = occurrence.source as Record<string, unknown>;
  if (occurrence.kind === "board") return `${source.projectId} @ ${String(source.commit ?? "").slice(0, 12)}`;
  if (occurrence.kind === "device") return `${source.componentId} · ${source.revisionId}`;
  return `${source.systemId} · release ${source.release}`;
}

const SEVERITY_VARIANT = { error: "destructive", warning: "warning", info: "info" } as const;

function Findings({ findings }: { findings: ViewFinding[] }) {
  if (findings.length === 0) return null;
  return (
    <section className="space-y-1.5">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Findings</h3>
      <ul className="space-y-1.5">
        {findings.map((finding) => (
          <li key={finding.key} className="flex items-start gap-2 text-xs">
            <Badge variant={SEVERITY_VARIANT[finding.severity]} className="shrink-0">{finding.severity}</Badge>
            <span className="min-w-0 break-words">{finding.message}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function OccurrenceProperties({ occurrence, findings }: { occurrence: ViewOccurrence; findings: ViewFinding[] }) {
  return (
    <div className="space-y-4">
      <DefinitionRows rows={[
        { label: "Name", value: occurrence.name },
        { label: "Id", value: <span className="font-mono">{occurrence.id}</span> },
        { label: "Kind", value: occurrence.kind },
        { label: "Source", value: <span className="font-mono">{sourceText(occurrence)}</span> },
        { label: "Status", value: occurrence.status },
      ]} />
      {occurrence.connectors.length > 0 ? (
        <section className="space-y-1.5">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Connectors</h3>
          <ul className="divide-y text-xs">
            {occurrence.connectors.map((connector) => (
              <li key={connector.name} className="grid grid-cols-[4rem_minmax(0,1fr)_2.5rem] gap-2 py-1.5">
                <span className="font-medium">{connector.name}</span>
                <span className="truncate text-muted-foreground">{connector.part?.mpn ?? connector.mpn ?? "—"}</span>
                <span className="text-right tabular-nums">{connector.pinCount}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <Findings findings={findings} />
    </div>
  );
}

interface SystemPropertiesProps {
  system: SystemRecord;
  view: SystemView | undefined;
  selected: string | null;
}

/** The properties rail: the selection, or the system when nothing is selected. */
export function SystemProperties({ system, view, selected }: SystemPropertiesProps) {
  const occurrence = view?.occurrences.find((o) => o.id === selected);
  const findings = (view?.findings ?? []).filter((f) => (selected ? f.items.includes(selected) : true));
  return (
    <aside className="flex w-80 shrink-0 flex-col border-l bg-card" aria-label="Properties">
      <div className="flex h-10 items-center border-b px-3 text-sm font-semibold">
        <span className="truncate">{occurrence ? occurrence.name : system.name}</span>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {occurrence ? (
          <OccurrenceProperties occurrence={occurrence} findings={findings} />
        ) : (
          <div className="space-y-4">
            <DefinitionRows rows={[
              { label: "Id", value: <span className="font-mono">{system.id}</span> },
              { label: "Revision", value: String(system.revision) },
              { label: "Occurrences", value: view ? String(view.occurrences.length) : "—" },
              { label: "Connections", value: view ? String(view.connections.length) : "—" },
            ]} />
            <Findings findings={findings} />
          </div>
        )}
      </div>
    </aside>
  );
}
