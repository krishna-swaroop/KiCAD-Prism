import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { toast } from "sonner";

import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { useVirtualViewport } from "@/hooks/use-virtual-viewport";
import { cn } from "@/lib/utils";

import type { Op, ViewHarness, ViewWire } from "../api";
import { WIRE_COLOURS, designator, items, lacksLength, refusal } from "./model";
import { COLUMNS, cellText, inherited, parseCell, pasteRows, type Column } from "./table-edits";

export function WireSwatch({ wire }: { wire: { color?: string; stripe?: string } }) {
  const fill = (name: string) => WIRE_COLOURS[name.toLowerCase()] ?? name;
  return (
    <span aria-hidden className={cn("relative inline-block h-2.5 w-4 shrink-0 overflow-hidden rounded-sm border border-foreground/50")}
      style={wire.color ? { background: fill(wire.color) } : undefined}>
      {wire.stripe ? <span className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2" style={{ background: fill(wire.stripe) }} /> : null}
    </span>
  );
}

const CELL = "h-6 w-full rounded-none border-transparent bg-transparent px-1.5 text-xs shadow-none hover:border-input disabled:opacity-100 dark:bg-transparent";
const WIRE_ROW_HEIGHT = 28;
const WIRE_OVERSCAN = 10;

/** The harness as a table, one wire a row; the last row makes a new one. Cells take a block from a spreadsheet. */
export function WireTable({ harness, selected, canEdit, onSelect, onApply }: {
  harness: ViewHarness; selected: string[]; canEdit: boolean; onSelect: (ids: string[]) => void; onApply: (ops: Op[]) => void;
}) {
  const table = useRef<HTMLTableElement>(null);
  const [draft, setDraft] = useState<{ row: string; column: Column; text: string } | null>(null);
  // What was typed stays in its cell until it is put right.
  const [errors, setErrors] = useState<ReadonlyMap<string, { message: string; text?: string }>>(new Map());
  const setError = (row: string, column: Column, value: { message: string; text?: string } | null) => {
    if (!value && !errors.has(`${row}:${column}`)) return;
    const next = new Map(errors);
    if (value) next.set(`${row}:${column}`, value); else next.delete(`${row}:${column}`);
    setErrors(next);
  };
  const [blank, setBlank] = useState({ from: "", to: "" });
  const picked = new Set(selected);
  const wires = harness.wires;

  const focus = (row: number, column: Column): boolean => {
    const input = table.current?.querySelector<HTMLInputElement>(`[data-cell="${row}:${column}"]`);
    input?.focus();
    input?.select();
    return !!input;
  };
  const commit = (wire: ViewWire, column: Column, text: string): boolean => {
    if (text.trim() === cellText(wire, column)) return true;
    const parsed = parseCell(harness, wire, column, text);
    if ("error" in parsed) { setError(wire.id, column, { message: parsed.error, text }); return false; }
    onApply([{ op: "set-harness-items", harness: harness.id, list: "wires", ids: [wire.id], set: parsed.set }]);
    return true;
  };
  // Escape leaves a cell too, before what was typed in it is forgotten.
  const dropped = useRef(false);
  const leave = (wire: ViewWire, column: Column): boolean => {
    if (dropped.current || draft?.row !== wire.id || draft.column !== column) return true;
    const saved = commit(wire, column, draft.text);
    if (saved) setError(wire.id, column, null);
    setDraft(null);
    return saved;
  };
  const add = (): boolean => {
    const [a, b] = [parseCell(harness, null, "from", blank.from), parseCell(harness, null, "to", blank.to)];
    if ("error" in a) { setError("new", "from", { message: a.error }); focus(wires.length, "from"); return false; }
    if ("error" in b) { setError("new", "to", { message: b.error }); focus(wires.length, "to"); return false; }
    const ends = { a: a.set.a, b: b.set.b } as Pick<ViewWire, "a" | "b">;
    const [first, second] = [refusal(harness, ends.b, ends.a), refusal(harness, ends.a, ends.b)];
    if (first || second) { setError("new", first ? "from" : "to", { message: (first ?? second)!.message }); return false; }
    onApply([items(harness, "wires", [ends])]);
    setBlank({ from: "", to: "" });
    setErrors(new Map([...errors].filter(([key]) => !key.startsWith("new:"))));
    return true;
  };
  const keys = (event: KeyboardEvent<HTMLInputElement>, row: number, column: Column, wire: ViewWire | null) => {
    const step = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
    if (step) { event.preventDefault(); focus(row + step, column); }
    if (event.key === "Escape") { event.stopPropagation(); setDraft(null); setError(wire?.id ?? "new", column, null); dropped.current = true; event.currentTarget.blur(); dropped.current = false; }
    if (event.key !== "Enter") return;
    event.preventDefault();
    if (row === wires.length) { if (add()) requestAnimationFrame(() => focus(row + 1, "from")); return; }
    if (wire && !leave(wire, column)) return;
    if (!focus(row + 1, column)) event.currentTarget.blur();
  };
  const paste = (text: string, row: number, column: Column) => {
    const result = pasteRows(harness, wires, text, row, column);
    if (result.ops.length) onApply(result.ops);
    setDraft(null);
    if (result.refused.length) {
      toast.error(`${result.refused.length} of ${result.refused.length + result.added + result.changed} rows not used`, { description: result.refused.slice(0, 5).join("\n"), descriptionClassName: "whitespace-pre-line" });
    }
  };
  const cell = (row: number, id: string, column: Column, wire: ViewWire | null) => {
    const refused = errors.get(`${id}:${column}`);
    const wrong = refused?.message;
    const own = wire ? cellText(wire, column) : column === "from" || column === "to" ? blank[column] : "";
    const text = wire && draft?.row === id && draft.column === column ? draft.text : refused?.text ?? own;
    return (
      <Input data-cell={`${row}:${column}`} className={cn(CELL, (column === "from" || column === "to" || column === "size" || column === "lengthMm") && "font-mono", (column === "color" || column === "stripe") && "capitalize", column === "lengthMm" && wire && lacksLength(wire) && "placeholder:text-warning-text", wrong && "border-destructive")}
        aria-label={`${wire ? wire.designator : "New wire"} ${COLUMNS.find((c) => c.key === column)!.title}`} aria-invalid={wrong ? true : undefined} title={wrong}
        list={column === "color" || column === "stripe" ? "wire-colours" : undefined}
        placeholder={wire ? inherited(wire, column, harness.defaults) : column === "from" ? "C1-1" : "C2-1"} disabled={!canEdit} value={text}
        onChange={(event) => {
          if (wire) setDraft({ row: id, column, text: event.target.value }); else setBlank({ ...blank, [column]: event.target.value });
          if (wrong) setError(id, column, null);
        }}
        onBlur={() => { if (wire) leave(wire, column); }}
        onKeyDown={(event) => keys(event, row, column, wire)}
        onPaste={(event) => {
          const block = event.clipboardData.getData("text/plain");
          if (!/[\t\n]/.test(block.trimEnd())) return;
          event.preventDefault();
          paste(block, row, column);
        }} />
    );
  };
  const all = wires.length > 0 && wires.every((w) => picked.has(w.id));
  const { viewportRef, onScroll, height, scrollTop } = useVirtualViewport({ rowHeight: WIRE_ROW_HEIGHT });
  const virtualize = wires.length > 100;
  // A wire picked in the drawing comes into view.
  const first = wires.findIndex((w) => picked.has(w.id));
  useEffect(() => {
    const view = table.current?.parentElement;
    if (!view || first < 0 || view.contains(window.document.activeElement)) return;
    const [top, room] = [first * WIRE_ROW_HEIGHT, view.clientHeight - 2 * WIRE_ROW_HEIGHT];
    if (top < view.scrollTop || top > view.scrollTop + room) view.scrollTop = Math.max(0, top - room / 2);
  }, [first]);
  const startRow = virtualize ? Math.max(0, Math.floor(scrollTop / WIRE_ROW_HEIGHT) - WIRE_OVERSCAN) : 0;
  const endRow = virtualize ? Math.min(wires.length, Math.ceil((scrollTop + height) / WIRE_ROW_HEIGHT) + WIRE_OVERSCAN) : wires.length;
  const visibleRows = useMemo(() => wires.slice(startRow, endRow), [wires, startRow, endRow]);
  const topPad = virtualize ? startRow * WIRE_ROW_HEIGHT : 0;
  const bottomPad = virtualize ? Math.max(0, (wires.length - endRow) * WIRE_ROW_HEIGHT) : 0;
  return (
    <div ref={viewportRef} onScroll={onScroll} className="h-full overflow-auto">
      <table ref={table} className="w-full min-w-max border-collapse text-xs" aria-label="Wires">
        <thead className="sticky top-0 z-sticky bg-card text-left text-muted-foreground">
          <tr className="border-b [&>th]:px-1.5 [&>th]:py-1 [&>th]:font-medium">
            <th className="w-8"><Checkbox aria-label="Select all wires" checked={all} onCheckedChange={() => onSelect(all ? [] : wires.map((w) => w.id))} /></th>
            <th className="w-20">Wire</th>
            {COLUMNS.map((c) => <th key={c.key} className={c.width}>{c.title}</th>)}
            <th className="w-20">Group</th>
            <th className="w-full"><div className="min-w-40">Net</div></th>
          </tr>
        </thead>
        <tbody>
          {topPad > 0 ? <tr aria-hidden><td colSpan={COLUMNS.length + 4} style={{ height: topPad, padding: 0 }} /></tr> : null}
          {visibleRows.map((wire, offset) => {
            const row = startRow + offset;
            return (
            <tr key={wire.id} aria-selected={picked.has(wire.id)} className="border-b hover:bg-accent/50 aria-selected:bg-primary/10 [&>td]:p-0">
              <td className="!px-1.5"><Checkbox aria-label={`Select ${wire.designator}`} checked={picked.has(wire.id)}
                onCheckedChange={() => onSelect(picked.has(wire.id) ? selected.filter((x) => x !== wire.id) : [...selected, wire.id])} /></td>
              <td><button type="button" className="flex items-center gap-1.5 px-1.5 font-mono hover:underline" onClick={() => onSelect([wire.id])}><WireSwatch wire={wire} />{wire.designator}</button></td>
              {COLUMNS.map((c) => <td key={c.key}>{cell(row, wire.id, c.key, wire)}</td>)}
              <td className="!px-1.5 font-mono text-muted-foreground">{[wire.cable && `${designator(wire.cable)}-${wire.core}`, wire.twist && designator(wire.twist)].filter(Boolean).join(" ")}</td>
              <td className="max-w-0 truncate !px-1.5" title={wire.signal ?? undefined}>{wire.signal}</td>
            </tr>
            );
          })}
          {bottomPad > 0 ? <tr aria-hidden><td colSpan={COLUMNS.length + 4} style={{ height: bottomPad, padding: 0 }} /></tr> : null}
          {canEdit ? (
            <tr className="[&>td]:p-0">
              <td /><td className="!px-1.5 text-muted-foreground">New</td>
              <td>{cell(wires.length, "new", "from", null)}</td><td>{cell(wires.length, "new", "to", null)}</td>
              <td colSpan={8} />
            </tr>
          ) : null}
        </tbody>
      </table>
      {errors.size ? <p role="alert" className="sticky bottom-0 border-t bg-card px-3 py-1 text-xs text-destructive-text">{[...errors.values()].at(-1)!.message}</p> : null}
      <datalist id="wire-colours">{Object.keys(WIRE_COLOURS).map((c) => <option key={c} value={c} />)}</datalist>
    </div>
  );
}
