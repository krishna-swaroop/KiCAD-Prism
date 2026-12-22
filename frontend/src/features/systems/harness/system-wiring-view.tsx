import { useState } from "react";
import { ChevronDown, CircleDashed, LayoutGrid, Plug, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { StudioTabsList, StudioTabsTrigger } from "@/components/ui/studio-tabs";
import { Tabs } from "@/components/ui/tabs";
import { useHotkeys } from "@/hooks/use-hotkeys";
import { cn } from "@/lib/utils";

import type { Op, SystemDocument, ViewHarness } from "../api";
import { WIDE, harnessTab, type HarnessTab } from "./harness-view";
import type { LinkPins } from "./route";
import { SystemWiring } from "./system-wiring";
import { arranged, placeCards, type WiringModel } from "./system-wiring-geometry";

/** The wiring of every harness at once, with how much of the system is wired. */
export function SystemWiringView({ document, model, pins, harnesses, selected, lit, canEdit, fitRequest, cancelled, onSelect, onOpen, onTab, onNew, onApply, onFit }: {
  document: SystemDocument; model: WiringModel; pins: LinkPins; harnesses: ViewHarness[]; selected: string[]; lit: ReadonlyMap<string, ReadonlySet<string>> | null; canEdit: boolean;
  fitRequest: number; cancelled: number; onSelect: (ids: string[]) => void; onOpen: (harness: string) => void; onTab: (tab: HarnessTab) => void; onNew: () => void; onApply: (ops: Op[]) => void; onFit: () => void;
}) {
  const [missing, setMissing] = useState(false);
  // Escape puts it down.
  const [held, setHeld] = useState<number | null>(null);
  const patching = held === cancelled;
  useHotkeys([{ combo: "p", handler: () => { if (canEdit) setHeld(patching ? null : cancelled); } }]);
  let [done, all] = [0, 0];
  const free = new Set<string>();
  const unmapped = new Set<string>();
  for (const link of pins.keys()) {
    const runs = model.runs.filter((r) => r.link === link);
    if (!runs.length || runs[0].testOnly) continue;
    all += runs[0].strands.length;
    done += runs[0].strands.filter((_, i) => runs.every((r) => r.strands[i].done)).length;
    if (runs.some((r) => !r.harness)) free.add(link);
    if (!runs[0].strands.length && !runs[0].unread) unmapped.add(link);
  }
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex h-11 shrink-0 items-center gap-1.5 border-b px-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button variant="ghost" size="sm" className="font-semibold">All harnesses<ChevronDown /></Button></DropdownMenuTrigger>
          <DropdownMenuContent align="start">{harnesses.map((h) => <DropdownMenuItem key={h.id} onSelect={() => onOpen(h.id)}>{h.name}</DropdownMenuItem>)}</DropdownMenuContent>
        </DropdownMenu>
        {canEdit ? <Button size="sm" variant="outline" className="mr-2" onClick={onNew}><Plus /> New harness</Button> : null}
        <Tabs value="wiring" onValueChange={(v) => onTab(harnessTab(v))}>
          <StudioTabsList aria-label="Harness view">
            <StudioTabsTrigger value="wiring">Wiring</StudioTabsTrigger>
            <StudioTabsTrigger value="layout" disabled={!harnesses.length}>Layout</StudioTabsTrigger>
            <StudioTabsTrigger value="formboard" disabled={!harnesses.length}>Formboard</StudioTabsTrigger>
            <StudioTabsTrigger value="parts" disabled={!harnesses.length}>Parts</StudioTabsTrigger>
          </StudioTabsList>
        </Tabs>
        {all ? <span className={cn("ml-3 shrink-0 whitespace-nowrap text-xs", done === all && !unmapped.size ? "text-success" : "text-muted-foreground")}>{`${done}/${all} wired`}</span> : null}
        {free.size ? <Button size="xs" variant="ghost" className="text-warning-text max-[1400px]:hidden" onClick={() => onSelect([...free])}>{`${free.size} without a harness`}</Button> : null}
        {unmapped.size ? <Button size="xs" variant="ghost" className="text-warning-text max-[1240px]:hidden" onClick={() => onSelect([...unmapped])}>{`${unmapped.size} not mapped`}</Button> : null}
        <div className="ml-auto flex items-center gap-1.5">
          <Button size="sm" variant={missing ? "secondary" : "outline"} aria-pressed={missing} title="Missing only" onClick={() => setMissing(!missing)}><CircleDashed /> <span className={WIDE}>Missing only</span></Button>
          {canEdit ? (
            <>
              <Button size="sm" variant={patching ? "secondary" : "outline"} aria-pressed={patching} title="Patch connector (P)" onClick={() => setHeld(patching ? null : cancelled)}><Plug /> <span className={WIDE}>Patch connector</span></Button>
              <Button size="sm" variant="outline" title="Arrange" disabled={!model.cards.length} onClick={() => { onApply(placeCards(document, arranged(model))); onFit(); }}><LayoutGrid /> <span className={WIDE}>Arrange</span></Button>
            </>
          ) : null}
        </div>
      </div>
      <SystemWiring document={document} model={model} pins={pins} selected={selected} lit={lit} missing={missing} patching={patching} canEdit={canEdit} fitRequest={fitRequest} cancelled={cancelled}
        onSelect={onSelect} onOpen={onOpen} onPatched={() => setHeld(null)} onApply={onApply} onFit={onFit} />
    </div>
  );
}
