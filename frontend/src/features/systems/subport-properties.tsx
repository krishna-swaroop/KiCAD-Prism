import { DefinitionRows } from "@/components/workspace/library-component-chrome";
import { Button } from "@/components/ui/button";

import { connectorKey, type DocumentSubport, type SystemDocument, type ViewConnector } from "./api";
import { Heading, LinkList, NameField, PinTable, type Apply } from "./port-parts";

/** A sub-port (D33): its name, connector and pins with their nets; Ungroup deletes it. */
export function SubportProperties({ subport, connector, occName, document, canEdit, onApply, onSelect }: {
  subport: DocumentSubport; connector: ViewConnector | undefined; occName: string; document: SystemDocument; canEdit: boolean;
  onApply: Apply; onSelect: (id: string | null) => void;
}) {
  const exports = (document.exports ?? []).filter((x) => x.end.subport === subport.id);
  const used = exports.length > 0
    || (document.connections ?? []).some((c) => c.a.subport === subport.id || c.b.subport === subport.id);
  const pins = subport.pins.map((n) => connector?.pins.find((p) => p.number === n) ?? { number: n, name: null, type: null, net: null });
  return (
    <div className="space-y-4">
      <NameField key={subport.name} value={subport.name} disabled={!canEdit}
        onSave={(name) => void onApply([{ op: "rename-subport", id: subport.id, name }])} />
      <DefinitionRows rows={[
        { label: "Id", value: <span className="font-mono">{subport.id}</span> },
        { label: "Connector", value: (
          <button type="button" className="hover:underline" onClick={() => onSelect(connectorKey(subport.occ, subport.conn))}>
            {`${occName} / ${subport.conn}`}
          </button>
        ) },
        { label: "Pins", value: String(subport.pins.length) },
      ]} />
      {exports.length > 0 ? (
        <section className="space-y-1.5">
          <Heading>Exports</Heading>
          <LinkList items={exports.map((x) => ({ id: x.id, label: x.name }))} onSelect={onSelect} />
        </section>
      ) : null}
      <PinTable pins={pins} />
      <Button variant="outline" size="xs" disabled={!canEdit || used}
        onClick={() => void onApply([{ op: "delete-subport", id: subport.id }]).then((done) => done && onSelect(null))}>
        Ungroup
      </Button>
    </div>
  );
}
