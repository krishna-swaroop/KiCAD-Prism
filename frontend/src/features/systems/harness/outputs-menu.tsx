import { useState } from "react";
import { ChevronDown, Download, FileArchive, FileText, Loader2, Printer, QrCode, Table2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import { WIDE } from "./harness-bar";
import { downloadHarnessOutput, type FormboardPaper, type HarnessOutput, type LabelKind } from "../api";

const FILES: { file: HarnessOutput; name: string; kind: string }[] = [
  { file: "drawing.pdf", name: "Drawing", kind: "PDF" }, { file: "wires.csv", name: "Wire list", kind: "CSV" },
  { file: "connectors.csv", name: "Connector tables", kind: "CSV" }, { file: "bom.csv", name: "BOM", kind: "CSV" },
  { file: "matings.csv", name: "Mating list", kind: "CSV" }, { file: "continuity.pdf", name: "Continuity checklist", kind: "PDF" },
  { file: "continuity.csv", name: "Continuity checklist", kind: "CSV" },
];
const MACHINE_FILES: typeof FILES = [{ file: "cut-list.csv", name: "Cut and strip list", kind: "CSV" }, { file: "tester.csv", name: "Tester wire list", kind: "CSV" }];

export interface OutputSource {
  systemId: string;
  /** The last exported revision. */
  revision: number | null;
  /** The working copy differs from it. */
  edited: boolean;
  /** What is on screen is not all saved. */
  unsaved: boolean;
}

/** A harness's files, or without one the system's BOM, from the last revision and from the working copy when that differs. */
export function OutputsMenu({ harness, source, toScale = false }: { harness: string | null; source: OutputSource; /** Draw the harness as it is on screen, to scale. */ toScale?: boolean }) {
  const [busy, setBusy] = useState(false);
  /** What to print labels from; undefined while nobody is. */
  const [labelling, setLabelling] = useState<number | null>();
  const { systemId, revision, edited, unsaved } = source;
  const get = async (file: HarnessOutput, from: number | null) => {
    setBusy(true);
    try {
      const without = await downloadHarnessOutput(systemId, harness, file, from, toScale && (file === "drawing.pdf" || file === "all.zip") ? { to_scale: true } : {});
      if (without.length) toast.warning(`Downloaded without ${without.join(", ")}`);
    } catch (error) { toast.error((error as Error).message); } finally { setBusy(false); }
  };
  const group = (label: string, from: number | null, disabled = false) => {
    const row = ({ file, name, kind }: (typeof FILES)[number]) => (
      <DropdownMenuItem key={file} disabled={disabled} onSelect={() => void get(file, from)}>
        {kind === "ZIP" ? <FileArchive /> : kind === "PDF" ? <FileText /> : <Table2 />} {file === "drawing.pdf" && toScale ? "Drawing, to scale" : name} <span className="ml-auto pl-6 text-xs text-muted-foreground">{kind}</span>
      </DropdownMenuItem>
    );
    return (
      <DropdownMenuGroup aria-label={label}>
        <DropdownMenuLabel>{label}</DropdownMenuLabel>
        {harness === null ? FILES.filter((f) => f.file === "bom.csv").map(row) : (
          <>
            {row({ file: "all.zip", name: "All files", kind: "ZIP" })}
            <DropdownMenuSeparator />
            {FILES.map(row)}
            <DropdownMenuItem disabled={disabled} onSelect={() => setLabelling(from)}><QrCode /> Labels <span className="ml-auto pl-6 text-xs text-muted-foreground">PDF, CSV</span></DropdownMenuItem>
            <DropdownMenuSeparator />
            {MACHINE_FILES.map(row)}
          </>
        )}
      </DropdownMenuGroup>
    );
  };
  return (
    <>
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="sm" variant="outline" title="Download" disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <Download />} <span className={WIDE}>Download</span> <ChevronDown /></Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {revision !== null ? group(`Revision ${revision}`, revision) : null}
        {revision !== null && (edited || unsaved) ? <DropdownMenuSeparator /> : null}
        {revision === null || edited || unsaved ? group("Draft", null, unsaved) : null}
      </DropdownMenuContent>
    </DropdownMenu>
    {labelling !== undefined ? <LabelsDialog systemId={systemId} harness={harness!} revision={labelling} onClose={() => setLabelling(undefined)} /> : null}
    </>
  );
}

const LABELS: { kind: LabelKind; name: string }[] = [{ kind: "connectors", name: "Connectors" }, { kind: "bundles", name: "Bundles" }, { kind: "wires", name: "Wires, both ends" }];

/** Labels with a QR code, on A4 label sheets or as rows for a label printer. */
function LabelsDialog({ systemId, harness, revision, onClose }: { systemId: string; harness: string; revision: number | null; onClose: () => void }) {
  const [kinds, setKinds] = useState<LabelKind[]>(["connectors", "bundles"]);
  const [size, setSize] = useState<"small" | "large">("small");
  const [busy, setBusy] = useState(false);
  const get = async (file: HarnessOutput) => {
    setBusy(true);
    try { await downloadHarnessOutput(systemId, harness, file, revision, { label: kinds, ...(file === "labels.pdf" ? { label_size: size } : {}) }); } catch (error) { toast.error((error as Error).message); } finally { setBusy(false); }
  };
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="sm:max-w-sm" aria-describedby={undefined}>
        <DialogHeader><DialogTitle>{`Labels · ${revision === null ? "Draft" : `Revision ${revision}`}`}</DialogTitle></DialogHeader>
        <div className="space-y-1">
          {LABELS.map(({ kind, name }) => (
            <label key={kind} className="flex items-center gap-2 rounded-md px-1 py-1 text-sm hover:bg-accent">
              <Checkbox checked={kinds.includes(kind)} onCheckedChange={(on) => setKinds(on ? [...kinds, kind] : kinds.filter((k) => k !== kind))} /> {name}
            </label>
          ))}
        </div>
        <Select value={size} onValueChange={(v) => setSize(v as "small" | "large")}>
          <SelectTrigger className="w-full" aria-label="Label size of the PDF"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="small">38 × 21 mm, 65 per A4</SelectItem>
            <SelectItem value="large">63.5 × 38 mm, 21 per A4</SelectItem>
          </SelectContent>
        </Select>
        <DialogFooter>
          <Button variant="outline" disabled={busy || !kinds.length} onClick={() => void get("labels.csv")}><Table2 /> Download CSV</Button>
          <Button disabled={busy || !kinds.length} onClick={() => void get("labels.pdf")}>{busy ? <Loader2 className="animate-spin" /> : <FileText />} Download PDF</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const PAPERS: { paper: FormboardPaper; name: string }[] = [{ paper: "a4", name: "A4 sheets" }, { paper: "a3", name: "A3 sheets" }, { paper: "single", name: "One sheet" }];

/** The layout at 1:1, on sheets to join or one as large as the harness. */
export function PrintMenu({ harness, source, blocked }: { harness: string; source: OutputSource; /** The working copy has a bundle of unknown length. */ blocked: boolean }) {
  const [busy, setBusy] = useState(false);
  const { systemId, revision, edited, unsaved } = source;
  const get = async (paper: FormboardPaper, from: number | null) => {
    setBusy(true);
    try { await downloadHarnessOutput(systemId, harness, "formboard.pdf", from, { paper }); } catch (error) { toast.error((error as Error).message); } finally { setBusy(false); }
  };
  const group = (label: string, from: number | null, disabled = false) => (
    <DropdownMenuGroup aria-label={label}>
      <DropdownMenuLabel>{label}</DropdownMenuLabel>
      {PAPERS.map(({ paper, name }) => <DropdownMenuItem key={paper} disabled={disabled} onSelect={() => void get(paper, from)}><FileText /> {name}</DropdownMenuItem>)}
    </DropdownMenuGroup>
  );
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="sm" variant="outline" disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <Printer />} Print 1:1 <ChevronDown /></Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {revision !== null ? group(`Revision ${revision}`, revision) : null}
        {revision === null || edited || unsaved ? group("Draft", null, unsaved || blocked) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
