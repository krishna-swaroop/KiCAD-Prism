/** A wire's cable in the harness rail (F7): which cable and core, and the cable's own fields. */
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import type { DocumentHarness } from "../api";
import { coreOptions, innerId } from "./ops";
import { Choice, Field, Heading, NONE, Toggle } from "./rail-fields";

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
      <label className="grid grid-cols-3 items-center gap-2 text-xs">
        <span className="text-muted-foreground">Cable</span>
        <Select value={cable?.id ?? NONE} disabled={!canEdit} onValueChange={choose}>
          <SelectTrigger className="col-span-2 h-7 w-full text-xs" aria-label="Cable"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={NONE}>—</SelectItem>
            {cables.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
            <SelectItem value={NEW}>New cable</SelectItem>
          </SelectContent>
        </Select>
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
          <Button variant="ghost" size="sm" className="h-7 w-full text-xs" disabled={!canEdit}
            onClick={() => apply({ op: "remove-cable", cable: cable.id })}>Remove cable</Button>
        </>
      ) : null}
    </>
  );
}
