import { useState } from "react";
import { Box, Cable, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import type { SystemRecord, SystemView } from "../api";
import { HarnessOutputs } from "./harness-outputs";
import { harnessNets } from "./drawing-dialog";


/**
 * The page tabs: the sheet, the 3D scene (D58) and the harness tabs (PHASE2-DESIGN §6). `active` is the open
 * harness, null on the sheet and in 3D; `harness` is the rail's: the active one, or in 3D the picked one.
 * `scene` is true in 3D. The page's selection is shared: inside a harness it is `harness/item`.
 */
export function useHarnessTabs(record: SystemRecord | undefined, view: SystemView | undefined,
  selected: string | null, setSelected: (id: string | null) => void) {
  const [tabs, setTabs] = useState<string[]>([]);
  const [tab, setTab] = useState<string | null>(null);
  const [scene, setScene] = useState(false);
  const [sceneOpened, setSceneOpened] = useState(false);
  const harnesses = record?.document.harnesses ?? [];
  const open = tabs.filter((id) => harnesses.some((h) => h.id === id));
  const active = !scene && tab && open.includes(tab) ? tab : null;
  // A selected harness, or a part of one (`harness/item`: a port on the sheet, a tube or breakout in 3D), opens it in the rail.
  const picked = selected?.includes("/") ? selected.slice(0, selected.indexOf("/")) : selected;
  const focus = active ?? (harnesses.some((h) => h.id === picked) ? picked : null);
  return {
    open,
    active,
    scene,
    sceneOpened,
    harness: harnesses.find((h) => h.id === focus),
    shown: view?.harnesses?.find((h) => h.id === focus),
    item: focus && selected?.startsWith(`${focus}/`) ? selected.slice(focus.length + 1) : null,
    findings: (view?.findings ?? []).filter((f) => focus && f.items.includes(focus)),
    names: new Map((view?.occurrences ?? []).map((o) => [o.id, o.name])),
    show: (id: string | null) => {
      setScene(false);
      setTab(id);
    },
    showScene: () => {
      setScene(true);
      setSceneOpened(true);
    },
    openHarness: (id: string) => {
      setScene(false);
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


/** The page tab strip: the sheet, the 3D scene, then each open harness, then the open harness's outputs. */

export function PageTabs({ record, tabs }: { record: SystemRecord; tabs: HarnessTabs }) {
  const names = new Map((record.document.harnesses ?? []).map((h) => [h.id, h.name]));
  const sheet = tabs.active === null && !tabs.scene;
  return (
    <div className="flex h-9 shrink-0 items-center gap-1 border-b bg-card px-2" role="tablist" aria-label="Pages">
      <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto no-scrollbar">
        <Button variant={sheet ? "secondary" : "ghost"} size="sm" role="tab" aria-selected={sheet}
          className="shrink-0" onClick={() => tabs.show(null)}>Sheet</Button>
        <Button variant={tabs.scene ? "secondary" : "ghost"} size="sm" role="tab" aria-selected={tabs.scene}
          className="shrink-0 gap-1.5" onClick={tabs.showScene}>
          <Box className="h-3.5 w-3.5" />
          3D
        </Button>
        {tabs.open.map((id) => {
          const label = names.get(id) ?? id;
          return (
            <div key={id} className={cn("flex shrink-0 items-center rounded-md", tabs.active === id ? "bg-secondary text-secondary-foreground" : "hover:bg-accent")}>
              <Button variant="ghost" size="sm" role="tab" aria-selected={tabs.active === id} title={label}
                className="max-w-44 gap-1.5 pr-1 hover:bg-transparent" onClick={() => tabs.show(id)}>
                <Cable className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{label}</span>
              </Button>
              <Button variant="ghost" size="icon-sm" title="Close" aria-label="Close"
                className="mr-1 size-5 shrink-0 rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground" onClick={() => tabs.close(id)}>
                <X className="h-3 w-3" />
              </Button>
            </div>
          );
        })}
      </div>
      {tabs.harness ? (
        <div className="shrink-0 pl-2">
          <HarnessOutputs record={record} harness={tabs.harness} nets={harnessNets(tabs.shown)} />
        </div>
      ) : null}
    </div>
  );
}
