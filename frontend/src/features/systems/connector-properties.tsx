import { ExternalLink } from "lucide-react";

import { DefinitionRows } from "@/components/workspace/library-component-chrome";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import { newBlockOps } from "./harness/ops";
import {
  boardViewerUrl, nextId, traceId, unfoldOps, usedIds,
  type SubportSuggestion, type SystemDocument, type ViewConnector,
} from "./api";
import { Heading, LinkList, PinTable, type Apply } from "./port-parts";

interface ConnectorPropertiesProps {
  occ: string;
  occName: string;
  connector: ViewConnector;
  document: SystemDocument;
  suggestions: SubportSuggestion[];
  canEdit: boolean;
  onApply: Apply;
  onSelect: (id: string) => void;
}

/** A connector: part, mount and pins; its sub-ports and the suggested ones; its exports. */
export function ConnectorProperties(props: ConnectorPropertiesProps) {
  const { occ, occName, connector, document, suggestions, canEdit, onApply, onSelect } = props;
  const subports = (document.subports ?? []).filter((s) => s.occ === occ && s.conn === connector.name);
  const exports = (document.exports ?? []).filter((x) => x.end.occ === occ && x.end.conn === connector.name);
  const unfolded = (document.layout?.[occ]?.unfolded ?? []).includes(connector.name);
  const exportIt = async () => {
    const id = nextId("x", usedIds(document));
    const taken = new Set((document.exports ?? []).map((x) => x.name));
    const name = taken.has(connector.name) ? `${occName}_${connector.name}` : connector.name;
    if (await onApply([{ op: "export", id, name, end: { occ, conn: connector.name } }])) onSelect(id);
  };
  const harness = async () => {
    const at = document.layout?.[occ];
    const made = newBlockOps(document, { x: (at?.x ?? 0) + 60, y: at?.y ?? 0 });
    const bind = { op: "bind-harness-end", harness: made.id, end: "e1", occ, conn: connector.name };
    if (await onApply([...made.ops, bind])) onSelect(made.id);
  };
  const accept = async (suggestion: SubportSuggestion) => {
    const id = nextId("sp", usedIds(document));
    if (await onApply([{ ...suggestion.accept, id }])) onSelect(id);
  };
  const occRecord = (document.occurrences ?? []).find((o) => o.id === occ);
  const schUrl = boardViewerUrl(occRecord, "sch", connector.name);
  const pcbUrl = boardViewerUrl(occRecord, "pcb", connector.name);
  return (
    <div className="space-y-4">
      <DefinitionRows rows={[
        { label: "Occurrence", value: occName },
        { label: "Part", value: connector.part?.mpn ?? connector.mpn ?? "—" },
        { label: "Mount", value: connector.mount ?? "—" },
        { label: "Pins", value: String(connector.pinCount) },
      ]} />
      <div className="flex flex-wrap gap-1.5">
        <Button variant="outline" size="xs" disabled={!canEdit}
          onClick={() => void onApply(unfoldOps(document, occ, connector.name))}>
          {unfolded ? "Fold" : "Unfold"}
        </Button>
        <Button variant="outline" size="xs" disabled={!canEdit} onClick={() => void exportIt()}>Export</Button>
        <Button variant="outline" size="xs" disabled={!canEdit} onClick={() => void harness()}>New harness</Button>
        {schUrl ? (
          <Button variant="outline" size="xs" className="gap-1" asChild>
            <a href={schUrl} target="_blank" rel="noreferrer"><ExternalLink className="h-3 w-3" />Schematic</a>
          </Button>
        ) : null}
        {pcbUrl ? (
          <Button variant="outline" size="xs" className="gap-1" asChild>
            <a href={pcbUrl} target="_blank" rel="noreferrer"><ExternalLink className="h-3 w-3" />PCB</a>
          </Button>
        ) : null}
      </div>
      {exports.length > 0 ? (
        <section className="space-y-1.5">
          <Heading>Exports</Heading>
          <LinkList items={exports.map((x) => ({ id: x.id, label: x.name, detail: x.end.subport ?? undefined }))} onSelect={onSelect} />
        </section>
      ) : null}
      {subports.length > 0 ? (
        <section className="space-y-1.5">
          <Heading>{`Sub-ports · ${subports.length}`}</Heading>
          <LinkList items={subports.map((s) => ({ id: s.id, label: s.name, detail: s.pins.join(" ") }))} onSelect={onSelect} />
        </section>
      ) : null}
      {suggestions.length > 0 ? (
        <section className="space-y-1.5" aria-label="Suggested sub-ports">
          <Heading>{`Suggested · ${suggestions.length}`}</Heading>
          <ul className="space-y-1.5">
            {suggestions.map((s) => (
              <li key={s.key} className="space-y-1 rounded border px-2 py-1.5 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-medium">{s.name}</span>
                  <Badge variant="outline">{s.basis}</Badge>
                  <span className="ml-auto flex gap-1">
                    <Button variant="ghost" size="xs" disabled={!canEdit}
                      onClick={() => void onApply([{ op: "dismiss-subport-suggestion", key: s.key }])}>
                      Dismiss
                    </Button>
                    <Button size="xs" disabled={!canEdit} onClick={() => void accept(s)}>Accept</Button>
                  </span>
                </div>
                <div className="truncate font-mono text-muted-foreground" title={s.nets.join(" ")}>{s.pins.join(" ")}</div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <section className="space-y-1.5">
        <Heading>Pins</Heading>
        <PinTable pins={connector.pins} onTrace={(n) => onSelect(traceId(occ, connector.name, n))} />
      </section>
    </div>
  );
}
