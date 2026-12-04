import { DefinitionRows } from "@/components/workspace/library-component-chrome";
import { Button } from "@/components/ui/button";

import { connectorKey, type DocumentExport, type ViewPin } from "./api";
import { NameField, PinTable, type Apply } from "./port-parts";

/** An export (D31): its name, the connector or sub-port it names, the pins it exposes. */
export function ExportProperties({ exported, pins, names, canEdit, onApply, onSelect }: {
  exported: DocumentExport; pins: ViewPin[] | undefined; names: Map<string, string>; canEdit: boolean; onApply: Apply;
  onSelect: (id: string | null) => void;
}) {
  const end = exported.end;
  return (
    <div className="space-y-4">
      <NameField key={exported.name} value={exported.name} disabled={!canEdit}
        onSave={(name) => void onApply([{ op: "rename-export", id: exported.id, name }])} />
      <DefinitionRows rows={[
        { label: "Id", value: <span className="font-mono">{exported.id}</span> },
        { label: "End", value: (
          <button type="button" className="hover:underline"
            onClick={() => onSelect(end.subport ?? connectorKey(end.occ, end.conn))}>
            {[names.get(end.occ) ?? end.occ, end.conn, end.subport && (names.get(end.subport) ?? end.subport)].filter(Boolean).join(" / ")}
          </button>
        ) },
        { label: "Pins", value: pins ? String(pins.length) : "—" },
      ]} />
      <PinTable pins={pins ?? []} />
      <Button variant="outline" size="xs" disabled={!canEdit}
        onClick={() => void onApply([{ op: "unexport", id: exported.id }]).then((done) => done && onSelect(null))}>
        Unexport
      </Button>
    </div>
  );
}
