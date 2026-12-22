import { useState } from "react";
import { ChevronDown, Download, FileText, Loader2, Printer, Table2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

import { downloadHarnessOutput, type FormboardPaper, type HarnessOutput } from "../api";

const FILES: { file: HarnessOutput; name: string; kind: string }[] = [
  { file: "drawing.pdf", name: "Drawing", kind: "PDF" }, { file: "wires.csv", name: "Wire list", kind: "CSV" },
  { file: "connectors.csv", name: "Connector tables", kind: "CSV" }, { file: "bom.csv", name: "BOM", kind: "CSV" },
  { file: "matings.csv", name: "Mating list", kind: "CSV" },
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

/** What patch connectors cut the harness into. */
export interface Piece {
  /** One of its ends. */
  id: string;
  name: string;
  /** A bundle in it has no length. */
  blocked: boolean;
}

/** The whole harness or one piece of it; the menu stays open for what to do with that. */
function PieceChoice({ pieces, value, onChange }: { pieces: Piece[]; value: string; onChange: (id: string) => void }) {
  if (pieces.length < 2) return null;
  return (
    <>
      <DropdownMenuRadioGroup aria-label="Piece" value={value} onValueChange={onChange}>
        {[{ id: "", name: "Whole harness" }, ...pieces].map((p) => (
          <DropdownMenuRadioItem key={p.id} value={p.id} onSelect={(event) => event.preventDefault()}>{p.name}</DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
      <DropdownMenuSeparator />
    </>
  );
}

function usePiece(pieces: Piece[]) {
  const [picked, setPiece] = useState("");
  // The piece may be gone since, its patch connector deleted.
  const piece = pieces.length > 1 ? pieces.find((p) => p.id === picked) : undefined;
  return { piece, choice: <PieceChoice pieces={pieces} value={piece?.id ?? ""} onChange={setPiece} /> };
}

/** A harness's files, from the last revision and from the working copy when that differs. */
export function OutputsMenu({ harness, source, pieces = [] }: { harness: string; source: OutputSource; pieces?: Piece[] }) {
  const { piece, choice } = usePiece(pieces);
  const [busy, setBusy] = useState(false);
  const { systemId, revision, edited, unsaved } = source;
  const get = async (file: HarnessOutput, from: number | null) => {
    setBusy(true);
    try { await downloadHarnessOutput(systemId, harness, file, from, piece?.id ?? null); } catch (error) { toast.error((error as Error).message); } finally { setBusy(false); }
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
        {choice}
        {revision !== null ? group(`Revision ${revision}`, revision) : null}
        {revision === null || edited ? group("Draft", null, unsaved) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const PAPERS: { paper: FormboardPaper; name: string }[] = [{ paper: "a4", name: "A4 sheets" }, { paper: "a3", name: "A3 sheets" }, { paper: "single", name: "One sheet" }];

/** The formboard at 1:1, on sheets to join or one as large as the harness. */
export function PrintMenu({ harness, source, pieces = [], blocked }: { harness: string; source: OutputSource; pieces?: Piece[]; /** The working copy has a bundle of unknown length. */ blocked: boolean }) {
  const { piece, choice } = usePiece(pieces);
  const [busy, setBusy] = useState(false);
  const { systemId, revision, edited, unsaved } = source;
  const get = async (paper: FormboardPaper, from: number | null) => {
    setBusy(true);
    try { await downloadHarnessOutput(systemId, harness, "formboard.pdf", from, piece?.id ?? null, paper); } catch (error) { toast.error((error as Error).message); } finally { setBusy(false); }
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
        {choice}
        {revision !== null ? group(`Revision ${revision}`, revision) : null}
        {revision === null || edited ? group("Draft", null, unsaved || (piece?.blocked ?? blocked)) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
