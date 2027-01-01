import { useMemo, useState } from "react";
import { FileSpreadsheet } from "lucide-react";
import { toast } from "sonner";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FileInput } from "@/components/ui/file-input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { parseTable } from "@/features/supply/bom-file-model";
import { useVirtualViewport } from "@/hooks/use-virtual-viewport";
import { cn } from "@/lib/utils";

import { readSpreadsheet, type Op, type Sheet, type ViewHarness, type Wire } from "../api";
import { designator } from "./model";
import { FIELDS, findHeader, guessMapping, importOps, readRows, squared, usable, type Field, type Mapping, type Row, type Shown, type Status } from "./wire-import";

const MOST_BYTES = 2 * 2 ** 20;
const MOST_ROWS = 5000;
const COLUMNS: [Shown, string][] = [["from", "From"], ["to", "To"], ["size", "Size"], ["color", "Colour"], ["part", "Part"], ["length", "Cut length"], ["label", "Label"], ["markers", "Markers"], ["note", "Note"]];
const STATUSES: [Status, string][] = [["refused", "Not possible"], ["changed", "Changed"], ["new", "New"], ["same", "Unchanged"]];
const ROW = 28;

interface Source { name: string; sheets: Sheet[]; at: number; /** -1 when the list has no headings. */ header: number; mapping: Mapping }

function opened(name: string, sheets: Sheet[], at: number): Source {
  const rows = sheets[at].rows;
  const header = findHeader(rows);
  return { name, sheets, at, header, mapping: header < 0 ? (rows[0] ?? []).map(() => null) : guessMapping(rows[header]) };
}

async function read(file: File): Promise<Sheet[]> {
  if (file.size > MOST_BYTES) throw new Error("The file is over 2 MB");
  const sheets = /\.xls[xm]$/i.test(file.name) ? await readSpreadsheet(file) : [{ name: file.name, rows: parseTable(await file.text()) }];
  return usableSheets(sheets);
}

/** Those with rows, each cut to what one import takes. */
function usableSheets(sheets: Sheet[]): Sheet[] {
  const found = sheets.filter((s) => s.rows.length > 1).map((s) => ({ ...s, rows: squared(s.rows) }));
  if (!found.length) throw new Error("There are no rows in it");
  const long = found.find((s) => s.rows.length > MOST_ROWS);
  if (long) throw new Error(`${long.name} has ${long.rows.length.toLocaleString()} rows; one import takes ${MOST_ROWS.toLocaleString()}`);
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
      setSource(opened(name, found, Math.max(0, found.findIndex((s) => findHeader(s.rows) >= 0))));
    } catch (problem) { setError((problem as Error).message); } finally { setBusy(false); }
  };
  const choose = (file: File | null) => { if (file) void take(file.name, () => read(file)); };

  const rows = useMemo(() => (source && checking ? readRows(harness, source.sheets[source.at].rows.slice(source.header + 1), source.mapping) : []), [harness, source, checking]);
  const wanted = rows.filter((r) => r.status === "new" || r.status === "changed").length;
  const finish = () => {
    const count = (status: Status) => rows.filter((r) => r.status === status).length;
    onApply(importOps(harness, rows, stored));
    toast.success([count("new") && `${count("new")} added`, count("changed") && `${count("changed")} changed`].filter(Boolean).join(", "));
    onOpenChange(false);
  };

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[100dvh] flex-col sm:max-h-[85vh] sm:max-w-5xl" aria-describedby={undefined}
        onPaste={(event) => {
          const text = event.clipboardData.getData("text/plain");
          if (source || !text.trim()) return;
          event.preventDefault();
          void take("Pasted rows", () => usableSheets([{ name: "Pasted rows", rows: parseTable(text) }]));
        }}>
        <DialogHeader><DialogTitle>Import wires</DialogTitle></DialogHeader>
        {!source ? (
          <div className="flex flex-col items-center gap-3 rounded-md border border-dashed px-4 py-8 text-center"
            onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); choose(event.dataTransfer.files[0] ?? null); }}>
            <FileSpreadsheet className="size-8 text-muted-foreground" />
            <p className="text-sm font-medium">Drop a file or paste rows</p>
            <FileInput className="max-w-sm" aria-label="Wire list" accept=".csv,.tsv,.txt,.xlsx,.xlsm" placeholder="Excel or CSV" value={null} disabled={busy} onValueChange={choose} />
          </div>
        ) : checking ? <Changes rows={rows} /> : <Columns source={source} onChange={setSource} />}
        {error ? <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert> : null}
        {source ? (
          <DialogFooter>
            <Button variant="outline" onClick={() => { if (checking) setChecking(false); else setSource(null); }}>Back</Button>
            {checking ? <Button disabled={!wanted} onClick={finish}>{`Import ${wanted} ${wanted === 1 ? "wire" : "wires"}`}</Button>
              : <Button disabled={!usable(source.mapping)} onClick={() => setChecking(true)}>Next</Button>}
          </DialogFooter>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

const UNUSED = "unused";

function Columns({ source, onChange }: { source: Source; onChange: (source: Source) => void }) {
  const { rows } = source.sheets[source.at];
  const body = rows.slice(source.header + 1, source.header + 7);
  const columns = (rows[0] ?? []).map((_, at) => ({ at, id: `column-${at}`, name: (source.header < 0 ? "" : rows[source.header][at].trim()) || `Column ${at + 1}` }));
  const pick = (at: number, field: Field | null) => onChange({ ...source, mapping: source.mapping.map((now, i) => (i === at ? field : now === field ? null : now)) });
  return (
    <>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="min-w-0 flex-1 truncate text-muted-foreground">{source.name}</span>
        {source.sheets.length > 1 ? (
          <Select value={`${source.at}`} onValueChange={(v) => onChange(opened(source.name, source.sheets, Number(v)))}>
            <SelectTrigger size="sm" aria-label="Sheet"><SelectValue /></SelectTrigger>
            <SelectContent>{source.sheets.map((sheet, at) => <SelectItem key={sheet.name} value={`${at}`}>{sheet.name}</SelectItem>)}</SelectContent>
          </Select>
        ) : null}
        <Select value={`${source.header}`} onValueChange={(v) => { const header = Number(v); onChange({ ...source, header, mapping: header < 0 ? source.mapping : guessMapping(rows[header]) }); }}>
          <SelectTrigger size="sm" aria-label="Header"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="-1">No header</SelectItem>
            {rows.slice(0, 20).map((row, at) => ({ id: `${at}`, first: row.find((c) => c.trim()) })).map(({ id, first }) => <SelectItem key={id} value={id}>{`Header in row ${Number(id) + 1}`}<span className="sr-only">{first}</span></SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="min-h-0 flex-1 overflow-auto rounded-md border">
        <table className="w-full min-w-max text-xs" aria-label="Columns">
          <thead className="text-left">
            <tr className="border-b bg-muted/50 [&>th]:px-2 [&>th]:py-1.5 [&>th]:font-medium">
              {columns.map(({ at, id, name }) => (
                <th key={id}>
                  <span className="mb-1 block max-w-40 truncate" title={name}>{name}</span>
                  <Select value={source.mapping[at] ?? UNUSED} onValueChange={(v) => pick(at, v === UNUSED ? null : v as Field)}>
                    <SelectTrigger size="sm" aria-label={`${name} is`} className={cn("h-7 w-36 text-xs", !source.mapping[at] && "text-muted-foreground")}><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value={UNUSED}>Not used</SelectItem>
                      {Object.entries(FIELDS).map(([field, label]) => <SelectItem key={field} value={field}>{label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {body.map((row, line) => ({ row, id: `row-${line}` })).map(({ row, id }) => (
              <tr key={id} className="border-b last:border-b-0">
                {columns.map(({ at, id: column }) => <td key={column} className={cn("max-w-40 truncate px-2 py-1 font-mono", !source.mapping[at] && "text-muted-foreground")} title={row[at]}>{row[at]}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function Changes({ rows }: { rows: Row[] }) {
  const [only, setOnly] = useState<Status | null>(null);
  const counts = new Map(STATUSES.map(([status]) => [status, rows.filter((r) => r.status === status).length]));
  // What needs a look comes first.
  const shown = useMemo(() => STATUSES.flatMap(([status]) => (only && only !== status ? [] : rows.filter((r) => r.status === status))), [rows, only]);
  const columns = COLUMNS.filter(([cell]) => rows.some((r) => r.cells[cell]));
  const { viewportRef, onScroll, height, scrollTop } = useVirtualViewport({ rowHeight: ROW });
  const first = Math.max(0, Math.min(Math.floor(scrollTop / ROW) - 10, shown.length - 1));
  const last = Math.min(shown.length, Math.ceil((scrollTop + height) / ROW) + 10);
  return (
    <>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Show">
        <Button size="sm" variant={only ? "outline" : "secondary"} aria-pressed={!only} onClick={() => setOnly(null)}>{`All ${rows.length}`}</Button>
        {STATUSES.filter(([status]) => counts.get(status)).map(([status, name]) => (
          <Button key={status} size="sm" variant={only === status ? "secondary" : "outline"} aria-pressed={only === status} className={cn(status === "refused" && "text-destructive-text")}
            onClick={() => setOnly(only === status ? null : status)}>{`${name} ${counts.get(status)}`}</Button>
        ))}
      </div>
      <div ref={viewportRef} onScroll={onScroll} className="min-h-0 flex-1 overflow-auto rounded-md border">
        <table className="w-full min-w-max text-xs" aria-label="Changes">
          <thead className="sticky top-0 z-10 bg-card text-left text-muted-foreground">
            <tr className="border-b [&>th]:px-2 [&>th]:py-1.5 [&>th]:font-medium"><th>Wire</th><th>Change</th>{columns.map(([cell, name]) => <th key={cell}>{name}</th>)}</tr>
          </thead>
          <tbody>
            {first > 0 ? <tr aria-hidden><td colSpan={columns.length + 2} style={{ height: first * ROW, padding: 0 }} /></tr> : null}
            {shown.slice(first, last).map((row) => (
              <tr key={row.key} className="h-7 border-b last:border-b-0 [&>td]:px-2">
                <td className="font-mono">{row.wire ? designator(row.wire.id) : ""}</td>
                <td className={cn("max-w-64 truncate", row.status === "refused" ? "text-destructive-text" : row.status === "new" ? "text-success" : row.status === "same" && "text-muted-foreground")} title={row.why}>
                  {row.why ?? STATUSES.find(([status]) => status === row.status)![1]}
                </td>
                {columns.map(([cell]) => {
                  const value = row.cells[cell];
                  return (
                    <td key={cell} className={cn("max-w-48 truncate", (cell === "from" || cell === "to") && "font-mono", row.status === "same" && "text-muted-foreground")}>
                      {value?.was ? <><del className="text-muted-foreground">{value.was}</del> </> : null}{value?.text}
                    </td>
                  );
                })}
              </tr>
            ))}
            {last < shown.length ? <tr aria-hidden><td colSpan={columns.length + 2} style={{ height: (shown.length - last) * ROW, padding: 0 }} /></tr> : null}
          </tbody>
        </table>
      </div>
    </>
  );
}
