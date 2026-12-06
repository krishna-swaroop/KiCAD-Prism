/** The harness drawing's options (F21): pages, sheet size, title-block fields and the nets whose wires are listed, by signal. */
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import type { DrawingOptions, ViewHarness } from "../api";

export const PAGES: [NonNullable<DrawingOptions["pages"]>[number], string][] = [
  ["formboard", "Formboard"], ["connectors", "Connector tables"], ["wires", "Wire list"], ["bom", "BOM"],
];
const SIZES = ["A4", "A3", "A2"] as const;

const TITLE_FIELDS = [
  ["title", "Title", 80], ["drawing_number", "Drawing no", 80], ["drawing_revision", "Drawing rev", 16],
  ["author", "Drawn", 80], ["approver", "Approved", 80],
] as const;
type TitleKey = (typeof TITLE_FIELDS)[number][0];

/** A net the drawing can list: its full name and the signal its wires carry. */
export interface DrawingNet { net: string; label: string }

/** The nets a harness's wires carry, each with its signal name, sorted by signal. */
export function harnessNets(shown: ViewHarness | undefined): DrawingNet[] {
  const nets = new Map<string, string>();
  for (const w of shown?.wires ?? []) if (w.net && !nets.has(w.net)) nets.set(w.net, w.signal || w.net.replace(/^.*[#/]/, ""));
  return [...nets].map(([net, label]) => ({ net, label })).sort((a, b) => a.label.localeCompare(b.label) || a.net.localeCompare(b.net));
}

/** The request body for the chosen options: everything at its default left out. */
export function drawingOptions(pages: Set<string>, size: string, title: Record<TitleKey, string>,
  nets: Set<string>, allNets: string[]): DrawingOptions {
  const options: DrawingOptions = {};
  if (pages.size < PAGES.length) options.pages = PAGES.flatMap(([p]) => (pages.has(p) ? [p] : []));
  if (size !== "A3") options.size = size as DrawingOptions["size"];
  for (const [key, value] of Object.entries(title) as [keyof typeof title, string][]) {
    if (value.trim()) options[key] = value.trim();
  }
  if (nets.size < allNets.length) options.nets = allNets.filter((n) => nets.has(n));
  return options;
}

function toggled(set: Set<string>, item: string, on: boolean): Set<string> {
  const next = new Set(set);
  if (on) next.add(item);
  else next.delete(item);
  return next;
}

export function DrawingDialog({ open, nets: listedNets, onOpenChange, onMake }: {
  open: boolean; nets: DrawingNet[]; onOpenChange: (open: boolean) => void; onMake: (options: DrawingOptions) => void;
}) {
  const [pages, setPages] = useState(() => new Set<string>(PAGES.map(([p]) => p)));
  const [size, setSize] = useState("A3");
  const nets = listedNets.map((n) => n.net);
  const [title, setTitle] = useState<Record<TitleKey, string>>(
    { title: "", drawing_number: "", drawing_revision: "", author: "", approver: "" });
  const [chosen, setChosen] = useState(() => new Set(nets));
  const listed = pages.has("connectors") || pages.has("wires");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>Drawing PDF</DialogTitle></DialogHeader>
        <div className="grid gap-4 text-sm">
          <fieldset className="grid grid-cols-2 gap-2">
            {PAGES.map(([page, label]) => (
              <label key={page} className="flex items-center gap-2">
                <Checkbox checked={pages.has(page)} onCheckedChange={(on) => setPages((s) => toggled(s, page, on === true))} />
                {label}
              </label>
            ))}
          </fieldset>
          <label className="grid grid-cols-3 items-center gap-2">
            <span className="text-muted-foreground">Size</span>
            <Select value={size} onValueChange={setSize}>
              <SelectTrigger size="sm" className="col-span-2 w-full" aria-label="Size"><SelectValue /></SelectTrigger>
              <SelectContent>{SIZES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
            </Select>
          </label>
          {TITLE_FIELDS.map(([key, label, maxLength]) => (
            <label key={key} className="grid grid-cols-3 items-center gap-2">
              <span className="text-muted-foreground">{label}</span>
              <Input className="col-span-2 h-8" aria-label={label} maxLength={maxLength} value={title[key]}
                onChange={(event) => { const value = event.currentTarget.value; setTitle((t) => ({ ...t, [key]: value })); }} />
            </label>
          ))}
          {listed && nets.length ? (
            <div className="grid gap-1.5">
              <label className="flex items-center gap-2 font-medium">
                <Checkbox checked={chosen.size === nets.length ? true : chosen.size ? "indeterminate" : false}
                  onCheckedChange={(on) => setChosen(on === true ? new Set(nets) : new Set())} />
                {`Nets · ${chosen.size} / ${nets.length}`}
              </label>
              <div className="grid max-h-40 grid-cols-2 gap-1 overflow-y-auto rounded border p-2">
                {listedNets.map(({ net, label }) => (
                  <label key={net} className="flex min-w-0 items-center gap-2 font-mono text-xs">
                    <Checkbox checked={chosen.has(net)} onCheckedChange={(on) => setChosen((s) => toggled(s, net, on === true))} />
                    <span className="truncate" title={net}>{label}</span>
                  </label>
                ))}
              </div>
            </div>
          ) : null}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button disabled={!pages.size || (listed && nets.length > 0 && !chosen.size)}
            onClick={() => onMake(drawingOptions(pages, size, title, chosen, nets))}>Make PDF</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
