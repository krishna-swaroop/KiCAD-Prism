import { useState } from "react";
import { ChevronDown, Download, FileText, Loader2, Table2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

import { downloadHarnessOutput, type HarnessOutput } from "../api";

const FILES: { file: HarnessOutput; name: string; kind: string }[] = [
  { file: "drawing.pdf", name: "Drawing", kind: "PDF" }, { file: "wires.csv", name: "Wire list", kind: "CSV" },
  { file: "connectors.csv", name: "Connector tables", kind: "CSV" }, { file: "bom.csv", name: "BOM", kind: "CSV" },
];

export interface OutputSource {
  systemId: string;
  /** The last exported revision. */
  revision: number | null;
  /** The working copy differs from it. */
  edited: boolean;
  /** What is on screen is not all saved. */
  unsaved: boolean;
}

/** A harness's files, from the last revision and from the working copy when that differs. */
export function OutputsMenu({ harness, source }: { harness: string; source: OutputSource }) {
  const [busy, setBusy] = useState(false);
  const { systemId, revision, edited, unsaved } = source;
  const get = async (file: HarnessOutput, from: number | null) => {
    setBusy(true);
    try { await downloadHarnessOutput(systemId, harness, file, from); } catch (error) { toast.error((error as Error).message); } finally { setBusy(false); }
  };
  const group = (label: string, from: number | null, disabled = false) => (
    <DropdownMenuGroup aria-label={label}>
      <DropdownMenuLabel>{label}</DropdownMenuLabel>
      {FILES.map(({ file, name, kind }) => (
        <DropdownMenuItem key={file} disabled={disabled} onSelect={() => void get(file, from)}>
          {kind === "PDF" ? <FileText /> : <Table2 />} {name} <span className="ml-auto pl-6 text-xs text-muted-foreground">{kind}</span>
        </DropdownMenuItem>
      ))}
    </DropdownMenuGroup>
  );
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="sm" variant="outline" disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <Download />} Download <ChevronDown /></Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {revision !== null ? group(`Revision ${revision}`, revision) : null}
        {revision === null || edited ? group("Draft", null, unsaved) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
