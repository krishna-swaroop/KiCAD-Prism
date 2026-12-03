import { useState } from "react";
import { Cable, X } from "lucide-react";

import { Button } from "@/components/ui/button";

import type { SystemRecord, SystemView } from "../api";
import { HarnessEditor } from "./harness-editor";
import { HarnessOutputs } from "./harness-outputs";
import { HarnessTables } from "./harness-tables";

type Op = Record<string, unknown>;

/**
 * The harness tabs beside the sheet (PHASE2-DESIGN §6) and what the open one shows; `active` null is the
 * sheet. The page's selection is shared: inside a harness it is `harness/item`.
 */
export function useHarnessTabs(record: SystemRecord | undefined, view: SystemView | undefined,
  selected: string | null, setSelected: (id: string | null) => void) {
  const [tabs, setTabs] = useState<string[]>([]);
  const [tab, setTab] = useState<string | null>(null);
  const harnesses = record?.document.harnesses ?? [];
  const open = tabs.filter((id) => harnesses.some((h) => h.id === id));
  const active = tab && open.includes(tab) ? tab : null;
  return {
    open,
    active,
    harness: harnesses.find((h) => h.id === active),
    shown: view?.harnesses?.find((h) => h.id === active),
    item: active && selected?.startsWith(`${active}/`) ? selected.slice(active.length + 1) : null,
    findings: (view?.findings ?? []).filter((f) => active && f.items.includes(active)),
    names: new Map((view?.occurrences ?? []).map((o) => [o.id, o.name])),
    show: setTab,
    openHarness: (id: string) => {
      setTabs((current) => (current.includes(id) ? current : [...current, id]));
      setTab(id);
      setSelected(id);
    },
    close: (id: string) => {
      setTabs((current) => current.filter((t) => t !== id));
      if (tab === id) setTab(null);
    },
  };
}

export type HarnessTabs = ReturnType<typeof useHarnessTabs>;

/** The page tab strip: the sheet, then each open harness, then the open harness's outputs. */
export function PageTabs({ record, tabs }: { record: SystemRecord; tabs: HarnessTabs }) {
  if (tabs.open.length === 0) return null;
  const names = new Map((record.document.harnesses ?? []).map((h) => [h.id, h.name]));
  return (
    <div className="flex h-9 shrink-0 items-center gap-1 border-b bg-card px-2" role="tablist" aria-label="Pages">
      <Button variant={tabs.active === null ? "secondary" : "ghost"} size="sm" role="tab" aria-selected={tabs.active === null}
        onClick={() => tabs.show(null)}>Sheet</Button>
      {tabs.open.map((id) => (
        <div key={id} className="flex items-center">
          <Button variant={tabs.active === id ? "secondary" : "ghost"} size="sm" role="tab" aria-selected={tabs.active === id}
            className="gap-1.5 pr-1" onClick={() => tabs.show(id)}>
            <Cable className="h-3.5 w-3.5" />
            {names.get(id) ?? id}
          </Button>
          <Button variant="ghost" size="icon-sm" title="Close" aria-label="Close" onClick={() => tabs.close(id)}>
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      ))}
      <span className="flex-1" />
      {tabs.harness ? <HarnessOutputs record={record} harness={tabs.harness} /> : null}
    </div>
  );
}

/** The open harness: its formboard over its Wires, BOM and Findings tables. */
export function HarnessPage({ record, view, tabs, canEdit, selected, onSelect, onApply }: {
  record: SystemRecord; view: SystemView | undefined; tabs: HarnessTabs; canEdit: boolean; selected: string | null;
  onSelect: (id: string | null) => void; onApply: (ops: Op[]) => Promise<boolean>;
}) {
  const id = tabs.active;
  if (!id) return null;
  return (
    <>
      <HarnessEditor record={record} view={view} harnessId={id} canEdit={canEdit} selected={selected}
        onSelect={onSelect} onApply={onApply} />
      <HarnessTables shown={tabs.shown} findings={tabs.findings} selected={tabs.item} canEdit={canEdit}
        names={tabs.names} onSelect={(item) => onSelect(item ? `${id}/${item}` : id)} onApply={onApply} />
    </>
  );
}
