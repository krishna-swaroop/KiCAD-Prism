import type { ReactNode } from "react";
import { Check, ChevronDown, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { StudioTabsList, StudioTabsTrigger } from "@/components/ui/studio-tabs";
import { Tabs } from "@/components/ui/tabs";

import type { ViewHarness } from "../api";
import { designator } from "./model";

export type HarnessTab = "wiring" | "layout" | "parts" | "notes";
/** For a button's label that a narrow bar has no room for; its icon and title stay. */
export const WIDE = "[@container(max-width:1200px)]:sr-only";
/** The same for the tools that lie on the drawing, which a small window has less room for. */
export const ROOMY = "max-[640px]:sr-only";
export const harnessTab = (value: string | null): HarnessTab => (value === "formboard" ? "layout" : value === "layout" || value === "parts" || value === "notes" ? value : "wiring");

const Named = ({ harness }: { harness: ViewHarness }) => <><span className="font-mono font-normal text-muted-foreground">{designator(harness.id)}</span><span className="max-w-48 truncate">{harness.name}</span></>;

const Shown = () => <Check aria-label="Shown" className="ml-auto" />;

/** The top of the Harness tab: which harness, which view of it, and what can be done there. */
export function HarnessBar({ harness, harnesses, tab, canEdit, onOpen, onAll, onNew, onTab, children }: {
  /** Null when every harness is shown. */
  harness: ViewHarness | null;
  harnesses: ViewHarness[];
  tab: HarnessTab;
  canEdit: boolean;
  onOpen: (id: string) => void;
  onAll?: () => void;
  onNew: () => void;
  onTab: (tab: HarnessTab) => void;
  children: ReactNode;
}) {
  return (
    <div className="shrink-0 [container-type:inline-size]">
      <div className="flex min-h-11 flex-wrap items-center gap-1.5 border-b px-3 py-1 [&>*]:shrink-0">
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button variant="ghost" size="sm" className="font-semibold">{harness ? <Named harness={harness} /> : "All harnesses"}<ChevronDown /></Button></DropdownMenuTrigger>
          <DropdownMenuContent align="start" collisionPadding={{ top: 8, left: 12, right: 12, bottom: 48 }}>
            {onAll ? <><DropdownMenuItem onSelect={onAll}>All harnesses{harness ? null : <Shown />}</DropdownMenuItem><DropdownMenuSeparator /></> : null}
            {harnesses.map((h) => <DropdownMenuItem key={h.id} onSelect={() => onOpen(h.id)}><Named harness={h} />{h.id === harness?.id ? <Shown /> : null}</DropdownMenuItem>)}
          </DropdownMenuContent>
        </DropdownMenu>
        {canEdit ? <Button size="sm" variant="outline" className="mr-2" title="New harness" onClick={onNew}><Plus /> <span className="[@container(max-width:900px)]:sr-only">New harness</span></Button> : null}
        <Tabs value={tab} onValueChange={(v) => onTab(harnessTab(v))}>
          <StudioTabsList aria-label="Harness view">
            <StudioTabsTrigger value="wiring">Wiring</StudioTabsTrigger>
            <StudioTabsTrigger value="layout" disabled={!harnesses.length}>Layout</StudioTabsTrigger>
            <StudioTabsTrigger value="parts">Parts</StudioTabsTrigger>
            <StudioTabsTrigger value="notes" disabled={!harnesses.length}>Notes</StudioTabsTrigger>
          </StudioTabsList>
        </Tabs>
        {children}
      </div>
    </div>
  );
}
