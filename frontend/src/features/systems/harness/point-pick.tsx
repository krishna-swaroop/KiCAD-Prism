import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import type { ViewHarness, WireEnd } from "../api";
import { focusSoon } from "../focus";
import { Row } from "../rail-parts";
import { pinOptions, pinsOf, placeOptions } from "./destinations";
import { designator, pinText, refusal, type Refusal } from "./model";
import { PickList } from "./pick-list";

/** Where wires finish: what they are on, by its designator, then its pin, each from a list that narrows as one types. */
export function PointPick({ label, bare, harness, from, value, wires, disabled, onMove }: {
  label: string; /** Without the label beside it. */ bare?: boolean; harness: ViewHarness; /** Their other end, which the lists are put in order for. */ from: WireEnd; value: WireEnd; wires: string[]; disabled: boolean; onMove: (to: WireEnd, extra?: { shared?: true; note?: string }) => void;
}) {
  const [open, setOpen] = useState<"place" | "pin" | null>(null);
  const [place, setPlace] = useState(value.at);
  const at = open === "pin" ? place : value.at;
  const [refused, setRefused] = useState<{ to: WireEnd; why: Refusal } | null>(null);
  const [note, setNote] = useState("");
  const move = (to: WireEnd) => {
    const why = refusal(harness, from, to, wires);
    if (why && !why.fix) { toast.warning(why.message); return; }
    setOpen(null);
    setNote("");
    setRefused(why && { to, why });
    if (!why) onMove(to);
  };
  const override = (extra: { shared?: true; note?: string }) => { setRefused(null); onMove(refused!.to, extra); };
  const button = (what: "place" | "pin", text: string, className: string) => {
    const own = (
      <Button type="button" size="xs" variant="ghost" disabled={disabled} aria-label={what === "place" ? label : `${label} pin`} aria-haspopup="listbox"
        className={`h-7 justify-between bg-input/30 font-mono font-normal disabled:bg-transparent disabled:opacity-100 ${className}`} onClick={() => { setPlace(value.at); setOpen(what); }}>
        <span className="truncate">{text}</span>{disabled ? null : <ChevronDown className="text-muted-foreground" />}
      </Button>
    );
    if (open !== what) return own;
    return (
      <PickList key={what} label={what === "place" ? label : `${label} pin`} value={what === "place" ? value.at : at === value.at ? value.cavity : undefined}
        options={what === "place" ? placeOptions(harness, from) : pinOptions(harness, from, at)} onClose={() => setOpen(null)}
        onPick={(to) => {
          if (what === "pin") move({ at, cavity: to });
          else if (pinsOf(harness, to) === null) move({ at: to });
          else { setPlace(to); setOpen("pin"); }
        }}>{own}</PickList>
    );
  };
  const both = <>{button("place", designator(at), "min-w-0 flex-1")}{pinsOf(harness, at) || value.cavity ? button("pin", at === value.at ? pinText(value.cavity ?? "—") : "—", "w-16 shrink-0") : null}</>;
  const row = bare ? <span className="flex items-center gap-1">{both}</span> : <Row label={label}>{both}</Row>;
  if (!refused) return row;
  return (
    <>
      {row}
      <span role="alert" className="flex flex-wrap items-center gap-1.5 py-1 text-xs" onKeyDown={(event) => { if (event.key === "Escape") { event.stopPropagation(); setRefused(null); } }}>
        {refused.why.message}
        {refused.why.fix === "share" ? <Button ref={focusSoon} size="xs" variant="outline" onClick={() => override({ shared: true })}>Share pin</Button> : (
          <Input ref={focusSoon} className="h-6 w-full" aria-label="Reason" placeholder="Reason" value={note} maxLength={500} onChange={(event) => setNote(event.target.value)}
            onKeyDown={(event) => { if (event.key === "Enter" && note.trim()) override({ note: note.trim() }); }} />
        )}
        <Button size="xs" variant="ghost" onClick={() => setRefused(null)}>Cancel</Button>
      </span>
    </>
  );
}
