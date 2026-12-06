/** A wire's cable in the harness rail (F7): which cable and core, and the cable's own fields. */
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";

import type { DocumentHarness } from "../api";
import { coreOptions, innerId } from "./ops";
import { Choice, Field, Heading, LengthField, NONE, ROW_CLASS, RailSelect, Toggle } from "./rail-fields";

const NEW = "__new";

export function CableFields({ harness, wire, canEdit, apply }: {
  harness: DocumentHarness;
  wire: DocumentHarness["wires"][number];
  canEdit: boolean;
  apply: (op: Record<string, unknown>) => void;
}) {
  const cables = harness.cables ?? [];
  const cable = cables.find((c) => c.id === wire.cable?.cable);
  const choose = (value: string) => {
    if (value === NEW) {
      const id = innerId(harness, "cb");
      apply({ op: "make-cable", id, name: id.toUpperCase(), wires: [wire.id], jacket: true });
    } else {
      apply({ op: "set-wire-cable", wire: wire.id, cable: value === NONE ? null : value });
    }
  };
  const setCable = (fields: Record<string, unknown>) => cable && apply({ op: "set-cable", cable: cable.id, ...fields });
  return (
    <>
      <label className={ROW_CLASS}>
        <span className="text-muted-foreground">Cable</span>
        <RailSelect label="Cable" value={cable?.id ?? NONE} disabled={!canEdit} onChange={choose} options={[
          { value: NONE, label: <span className="text-muted-foreground">—</span> },
          ...cables.map((c) => ({ value: c.id, label: c.name })),
          { value: NEW, label: <><Plus className="size-3.5" />New cable</>, divide: true },
        ]} />
      </label>
      {cable && wire.cable ? (
        <>
          <Choice label="Core" value={wire.cable.core} options={coreOptions(harness, cable.id, wire.id)} disabled={!canEdit}
            onChange={(core) => core && apply({ op: "set-wire-cable", wire: wire.id, cable: cable.id, core })} />
          <Heading>{cable.name}</Heading>
          <Field label="Name" value={cable.name} disabled={!canEdit} onCommit={(name) => name && setCable({ name })} />
          <Toggle label="Jacket" checked={cable.jacket} disabled={!canEdit} onChange={(jacket) => setCable({ jacket })} />
          <Toggle label="Shield" checked={cable.shield} disabled={!canEdit} onChange={(shield) => setCable({ shield })} />
          <Field label="MPN" value={cable.mpn} disabled={!canEdit} onCommit={(mpn) => setCable({ mpn })} />
          {cable.jacket ? null : (
            <LengthField label="Lay (mm)" value={cable.layMm} disabled={!canEdit} onCommit={(layMm) => setCable({ layMm })} />
          )}
          <Button variant="ghost" size="sm" className="h-7 w-full text-xs" disabled={!canEdit}
            onClick={() => apply({ op: "remove-cable", cable: cable.id })}>Remove cable</Button>
        </>
      ) : null}
    </>
  );
}
