import { useMemo, useState } from "react";
import { FileSpreadsheet, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FileInput } from "@/components/ui/file-input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { parseTable } from "@/features/supply/bom-file-model";
import { useVirtualViewport } from "@/hooks/use-virtual-viewport";
import { cn } from "@/lib/utils";

import { readSpreadsheet, type Op, type Sheet, type ViewHarness, type Wire } from "../api";
import { designator } from "./model";
import { WireSwatch } from "./wire-table";
import { FIELDS, findHeader, guessMapping, importOps, readRows, squared, usable, type Field, type Mapping, type Row, type Shown, type Status } from "./wire-import";

const MOST_BYTES = 2 * 2 ** 20;
const MOST_ROWS = 5000;
const COLUMNS: [Shown, string][] = [["from", "From"], ["to", "To"], ["size", "Size"], ["color", "Colour"], ["part", "Part"], ["length", "Cut length"], ["label", "Label"], ["markers", "Markers"], ["note", "Note"]];
const STATUSES = [
  { status: "refused", name: "Not possible", badge: "destructive" }, { status: "changed", name: "Changed", badge: "info" },
  { status: "new", name: "New", badge: "success" }, { status: "same", name: "Unchanged", badge: "outline" },
] as const satisfies readonly { status: Status; name: string; badge: string }[];
const ROW = 32;

interface Source { name: string; sheets: Sheet[]; at: number; /** -1 when the list has no headings. */ header: number; mapping: Mapping }

function opened(name: string, sheets: Sheet[], at: number): Source {
  const rows = sheets[at].rows;
  const header = findHeader(rows);
  return { name, sheets, at, header, mapping: header < 0 ? (rows[0] ?? []).map(() => null) : guessMapping(rows[header], rows.slice(header + 1)) };
}

/** A picture or any other file is text too, of a kind. */
function listText(text: string, name: string): string {
  if (/[\0\uFFFD]/.test(text.slice(0, 4096))) throw new Error(`${name} is not an Excel or CSV file`);
  return text;
}

async function read(file: File): Promise<Sheet[]> {
  if (file.size > MOST_BYTES) throw new Error("The file is over 2 MB");
  const sheets = /\.xls[xm]$/i.test(file.name) ? await readSpreadsheet(file) : [{ name: file.name, rows: parseTable(listText(await file.text(), file.name)) }];
  return usableSheets(sheets);
}

/** Whether one import takes the sheet. */
const fits = (sheet: Sheet) => sheet.rows.length <= MOST_ROWS;

/** Those with rows. */
function usableSheets(sheets: Sheet[]): Sheet[] {
  const found = sheets.flatMap((s) => (s.rows.length < 2 ? [] : fits(s) ? { ...s, rows: squared(s.rows) } : s));
  if (!found.length) throw new Error(`No wires in ${sheets[0]?.name ?? "it"}`);
  if (!found.some(fits)) throw new Error(`${found[0].name} has ${found[0].rows.length.toLocaleString()} rows; one import takes ${MOST_ROWS.toLocaleString()}`);
  return found;
}

/** Wires from a spreadsheet or pasted rows: which column is what, then what would change. */
export function ImportWiresDialog({ harness, stored, onOpenChange, onApply }: {
  harness: ViewHarness;
  /** Its wires as the document has them. */
  stored: readonly Wire[];
  onOpenChange: (open: boolean) => void;
  onApply: (ops: Op[]) => void;
}) {
  const [source, setSource] = useState<Source | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);

  const take = async (name: string, sheets: () => Sheet[] | Promise<Sheet[]>) => {
    setBusy(true);
    setError(null);
    try {
      const found = await sheets();
      // The sheet that reads as a wire list, wherever it is in the file.
      const list = found.findIndex((s) => fits(s) && findHeader(s.rows) >= 0);
      setSource(opened(name, found, list < 0 ? found.findIndex(fits) : list));
    } catch (problem) { setError((problem as Error).message); } finally { setBusy(false); }
  };
  const choose = (file: File | null) => { if (file) void take(file.name, () => read(file)); };

  const rows = useMemo(() => (source && checking ? readRows(harness, source.sheets[source.at].rows.slice(source.header + 1), source.mapping) : []), [harness, source, checking]);
  const wanted = rows.filter((r) => r.status === "new" || r.status === "changed").length;
  const finish = () => {
    const count = (status: Status) => rows.filter((r) => r.status === status).length;
    onApply(importOps(harness, rows, stored));
    toast.success([count("new") && `${count("new")} added`, count("changed") && `${count("changed")} changed`, count("refused") && `${count("refused")} left out`].filter(Boolean).join(", "));
    onOpenChange(false);
  };

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className={cn("flex max-h-[100dvh] flex-col outline-none sm:max-h-[90dvh]", checking ? "sm:max-w-5xl" : "sm:max-w-3xl")} aria-describedby={undefined}
        onInteractOutside={(event) => { if (source) event.preventDefault(); }}
        onPaste={(event) => {
          const text = event.clipboardData.getData("text/plain");
          if (source || !text.trim()) return;
          event.preventDefault();
          void take("Pasted rows", () => usableSheets([{ name: "Pasted rows", rows: parseTable(text) }]));
        }}>
        <DialogHeader className="text-left"><DialogTitle>Import wires</DialogTitle></DialogHeader>
        {!source ? (
          <div className="flex flex-col items-center gap-3 rounded-md border border-dashed px-4 py-8 text-center"
            onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); choose(event.dataTransfer.files[0] ?? null); }}>
            {busy ? <Loader2 className="size-8 animate-spin text-muted-foreground" role="status" aria-label="Reading" /> : <FileSpreadsheet className="size-8 text-muted-foreground" />}
            <p className="text-sm font-medium">Drop a file or paste rows</p>
            <FileInput className="max-w-sm overflow-hidden rounded-md text-left" aria-label="Wire list" accept=".csv,.tsv,.txt,.xlsx,.xlsm" placeholder="Excel or CSV" value={null} disabled={busy} onValueChange={choose} />
          </div>
        ) : checking ? <Changes rows={rows} kept={harness.wires.filter((w) => !rows.some((r) => r.wire === w)).length} /> : <Columns source={source} onChange={setSource} />}
        {error ? <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert> : null}
        {source ? (
          <DialogFooter className="flex-row justify-end space-x-2">
            <Button variant="outline" onClick={() => { if (checking) setChecking(false); else setSource(null); }}>Back</Button>
            {checking ? <Button disabled={!wanted} onClick={finish}>{wanted ? `Import ${wanted} ${wanted === 1 ? "wire" : "wires"}` : "Import"}</Button>
              : <Button disabled={!usable(source.mapping)} onClick={() => setChecking(true)}>Next</Button>}
          </DialogFooter>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

const capital = (text: string) => text && text[0].toUpperCase() + text.slice(1);

const NONE = "none";
/** What can be read from a list, in the order a wire is written. A cut length has its unit beside it. */
const READ: (Field | "length")[] = ["wire", "from", "fromPin", "to", "toPin", "awg", "mm2", "color", "stripe", "part", "length", "label", "markers", "note"];
/** A file's own heading as Prism writes its own: `from_pin` is `From pin`. */
function heading(name: string, at: number): string {
  const words = name.replace(/_+/g, " ").trim().replace(/\bawg\b/gi, "AWG").replace(/\bmm(2|\^2)(?!\w)/gi, "mm²");
  return !words ? `Column ${at + 1}` : words.startsWith("mm²") ? words : capital(words);
}

function Columns({ source, onChange }: { source: Source; onChange: (source: Source) => void }) {
  const { rows } = source.sheets[source.at];
  const body = rows.slice(source.header + 1);
  const columns = (rows[0] ?? []).map((_, at) => ({ at: `${at}`, name: heading(source.header < 0 ? "" : rows[source.header][at], at) }));
  const inches = source.mapping.includes("lengthIn");
  /** A field that loses its column to another takes that one's. */
  const pick = (field: Field, at: number) => onChange({ ...source, mapping: source.mapping.map((now, i) => (i === at ? field : now === field ? (at < 0 ? null : source.mapping[at]) : now)) });
  const unit = (to: Field) => onChange({ ...source, mapping: source.mapping.map((now) => (now === "lengthMm" || now === "lengthIn" ? to : now)) });
  return (
    <>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="min-w-0 flex-1 truncate" title={source.name}>{source.name}<span className="ml-2 text-xs text-muted-foreground">{`${body.length.toLocaleString()} ${body.length === 1 ? "row" : "rows"}`}</span></span>
        {source.sheets.length > 1 ? (
          <Select value={`${source.at}`} onValueChange={(v) => onChange(opened(source.name, source.sheets, Number(v)))}>
            <SelectTrigger size="sm" aria-label="Sheet"><SelectValue /></SelectTrigger>
            <SelectContent>{source.sheets.map((sheet, at) => <SelectItem key={sheet.name} value={`${at}`} disabled={!fits(sheet)}>{fits(sheet) ? sheet.name : `${sheet.name} · over ${MOST_ROWS.toLocaleString()} rows`}</SelectItem>)}</SelectContent>
          </Select>
        ) : null}
        <Select value={`${source.header}`} onValueChange={(v) => { const header = Number(v); onChange({ ...source, header, mapping: header < 0 ? source.mapping : guessMapping(rows[header], rows.slice(header + 1)) }); }}>
          <SelectTrigger size="sm" aria-label="Header"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="-1">No header</SelectItem>
            {Array.from({ length: Math.min(rows.length, 20) }, (_, at) => `${at}`).map((at) => <SelectItem key={at} value={at}>{`Header in row ${Number(at) + 1}`}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto rounded-md border">
        <table className="w-full table-fixed text-xs" aria-label="Columns">
          <thead className="sticky top-0 z-sticky bg-card text-left text-muted-foreground">
            <tr className="border-b [&>th]:h-8 [&>th]:px-3 [&>th]:font-medium"><th className="w-28 sm:w-36">Field</th><th className="w-44 sm:w-64">Column</th><th className="max-sm:hidden">Values</th></tr>
          </thead>
          <tbody>
            {READ.map((what) => {
              const field: Field = what === "length" ? (inches ? "lengthIn" : "lengthMm") : what;
              const at = source.mapping.indexOf(field);
              const name = what === "length" ? "Cut length" : FIELDS[field];
              const first = at < 0 ? [] : [...new Set(body.slice(0, 50).map((row) => row[at].trim()).filter(Boolean))].slice(0, 4);
              return (
                <tr key={what} className="h-9 border-b last:border-b-0 [&>td]:px-3">
                  <td className={cn("font-medium", at < 0 && "text-muted-foreground")}>{name}</td>
                  <td>
                    <div className="flex items-center gap-1.5">
                      <Select value={at < 0 ? NONE : `${at}`} onValueChange={(v) => pick(field, v === NONE ? -1 : Number(v))}>
                        <SelectTrigger size="sm" aria-label={name} className={cn("min-w-0 flex-1 data-[size=sm]:h-7", at < 0 && "text-muted-foreground")}><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value={NONE}>None</SelectItem>
                          {columns.map((c) => <SelectItem key={c.at} value={c.at}>{c.name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      {what === "length" ? (
                        <Select value={field} disabled={at < 0} onValueChange={(v) => unit(v as Field)}>
                          <SelectTrigger size="sm" aria-label="Unit" className="w-16 data-[size=sm]:h-7"><SelectValue /></SelectTrigger>
                          <SelectContent><SelectItem value="lengthMm">mm</SelectItem><SelectItem value="lengthIn">in</SelectItem></SelectContent>
                        </Select>
                      ) : null}
                    </div>
                  </td>
                  <td className="truncate text-muted-foreground max-sm:hidden" title={first.join(", ")}>{first.join(", ")}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

/** A cell as the rest of the harness shows it: a colour with its swatch. */
function Value({ cell, text }: { cell: Shown; text: string }) {
  if (cell !== "color") return text;
  const [color, stripe] = text.split("/");
  return <span className="inline-flex items-center gap-1.5 align-middle"><WireSwatch wire={{ color, stripe }} />{capital(text)}</span>;
}

function Changes({ rows, kept }: { rows: Row[]; /** Wires the list does not have, which stay. */ kept: number }) {
  const [only, setOnly] = useState<Status | null>(null);
  const counts = new Map(STATUSES.map(({ status }) => [status, rows.filter((r) => r.status === status).length]));
  // What needs a look comes first.
  const shown = useMemo(() => STATUSES.flatMap(({ status }) => (only && only !== status ? [] : rows.filter((r) => r.status === status))), [rows, only]);
  const columns = COLUMNS.filter(([cell]) => rows.some((r) => r.cells[cell]));
  const { viewportRef, onScroll, height, scrollTop } = useVirtualViewport({ rowHeight: ROW });
  const first = Math.max(0, Math.min(Math.floor(scrollTop / ROW) - 10, shown.length - 1));
  const last = Math.min(shown.length, Math.ceil((scrollTop + height) / ROW) + 10);
  return (
    <>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Show">
        {[{ status: null, name: "All" }, ...STATUSES].map(({ status, name }) => {
          const count = status ? counts.get(status) : rows.length;
          return count ? (
            <Button key={name} size="sm" variant={only === status ? "secondary" : "outline"} aria-pressed={only === status} onClick={() => setOnly(status)}>
              {name} <span className="tabular-nums text-muted-foreground">{count}</span>
            </Button>
          ) : null;
        })}
        {kept ? <span className="ml-auto self-center text-xs text-muted-foreground">{`${kept} other ${kept === 1 ? "wire" : "wires"} kept`}</span> : null}
      </div>
      {/* As tall for every filter, so that they stay where they are. */}
      <div ref={viewportRef} onScroll={onScroll} className="min-h-0 overflow-auto rounded-md border" style={{ height: (rows.length + 1) * ROW + 2 }}>
        <table className="w-full min-w-max text-xs" aria-label="Changes">
          <thead className="sticky top-0 z-sticky bg-card text-left text-muted-foreground">
            <tr className="border-b [&>th]:h-8 [&>th]:px-3 [&>th]:font-medium"><th>Wire</th><th>Change</th>{columns.map(([cell, name]) => <th key={cell}>{name}</th>)}</tr>
          </thead>
          <tbody>
            {first > 0 ? <tr aria-hidden><td colSpan={columns.length + 2} style={{ height: first * ROW, padding: 0 }} /></tr> : null}
            {shown.slice(first, last).map((row) => {
              const { name, badge } = STATUSES.find(({ status }) => status === row.status)!;
              return (
                <tr key={row.key} className="h-8 border-b last:border-b-0 [&>td]:px-3">
                  <td className={cn("max-w-32 truncate font-mono", !row.wire && "text-muted-foreground")} title={row.wire ? undefined : row.name}>{row.wire ? designator(row.wire.id) : row.name}</td>
                  <td><span className="flex items-center gap-2"><Badge variant={badge} className={cn(row.status === "same" && "border-transparent px-0 font-normal text-muted-foreground")}>{name}</Badge>{row.why ? <span className="max-w-64 truncate text-destructive-text" title={row.why}>{row.why}</span> : null}</span></td>
                  {columns.map(([cell]) => {
                    const value = row.cells[cell];
                    return (
                      <td key={cell} title={value?.text} className={cn("max-w-56 truncate", (cell === "from" || cell === "to") && "font-mono", (row.status === "same" || (row.status === "changed" && !value?.changed)) && "text-muted-foreground")}>
                        {value?.was ? <><del className="text-muted-foreground"><Value cell={cell} text={value.was} /></del> </> : null}{value ? <Value cell={cell} text={value.text} /> : null}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
            {last < shown.length ? <tr aria-hidden><td colSpan={columns.length + 2} style={{ height: (shown.length - last) * ROW, padding: 0 }} /></tr> : null}
          </tbody>
        </table>
      </div>
    </>
  );
}
