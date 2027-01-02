/** What a wire's cut length is made of: its bundles, and what each end takes. A length typed here wins over the one shown in
 *  grey; taken away, that one counts again. */
import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import type { EndLengths, LengthTerm, Op, OwnLengths, ViewEnd, ViewHarness, ViewWire } from "../api";
import { AddMenu, Section } from "../rail-parts";
import { NumberField, useAdded } from "./fields";
import { common, designator, endOf, lacksLength, mm, pointName, setItems } from "./model";

type Term = keyof EndLengths;
const NAMES: Record<Term, string> = { strip: "Strip", insertion: "Insertion depth", entry: "Entry length", extra: "Extra" };
/** The strip lies within the insertion depth, so it adds nothing. */
const ADDED: Term[] = ["insertion", "entry", "extra"];
const TERMS: Term[] = ["strip", ...ADDED];
const key = (term: Term) => `${term}Mm` as keyof OwnLengths;
const SIDES = ["a", "b"] as const;

/** `own` with one length changed; null when none is left. */
export function withLength(own: OwnLengths | undefined, term: Term, value: number | null): OwnLengths | null {
  const next = Object.fromEntries(Object.entries({ ...own, [key(term)]: value }).filter(([, v]) => v !== null));
  return Object.keys(next).length ? next : null;
}

/** The ops that give the wires at one end a length of their own there. */
export function wireLengthOps(harness: ViewHarness, wires: { wire: ViewWire; side: "a" | "b" }[], term: Term, value: number | null): Op[] {
  return wires.map(({ wire, side }) => {
    const { lengths, ...point } = wire[side];
    const next = withLength(lengths, term, value);
    return setItems(harness, "wires", [wire.id], { [side]: { ...point, ...(next ? { lengths: next } : {}) } });
  });
}

/** Where a length is from, when it was not typed in the field beside it. */
function source(term: LengthTerm | undefined, at: string): string {
  if (term?.basis === "end") return designator(at);
  if (term?.basis === "harness") return "Harness";
  return term?.from ?? "";
}

function Line({ label, children, field, strong }: { label: ReactNode; children?: ReactNode; field: ReactNode; strong?: boolean }) {
  return (
    <div className={cn("grid min-h-8 py-0.5 grid-cols-[minmax(0,1fr)_6.25rem] items-center gap-x-2 text-xs", strong && "mt-1 border-t pt-1 font-medium")}>
      {/* What it is from goes under the name where there is no room beside it. */}
      <span className="flex min-w-0 flex-wrap gap-x-2">
        <span className={cn("w-24 shrink-0 truncate", !strong && "text-muted-foreground")}>{label}</span>
        {children ? <span className="min-w-0 max-w-full truncate">{children}</span> : null}
      </span>
      {field}
    </div>
  );
}

const Reset = ({ of, to, onReset }: { of: string; to?: number; onReset: () => void }) => (
  <Button size="xs" variant="ghost" className="-my-1 px-0 font-normal text-muted-foreground hover:bg-transparent hover:underline" aria-label={`Reset ${of}`} onClick={onReset}>{to === undefined ? "Reset" : `Reset to ${mm(to)}`}</Button>
);

/** One length: its name, what it is from, and the field that replaces it. */
function TermLine({ term, name = NAMES[term], of, at, own, said, differs = false, canEdit, onSave }: {
  term: Term; name?: ReactNode; /** Said with the name to those who cannot see where it stands. */ of: string; at: string; own: OwnLengths | undefined; said: LengthTerm | undefined; /** The wires it is for have different ones. */ differs?: boolean; canEdit: boolean; onSave: (value: number | null) => void;
}) {
  const value = differs ? undefined : own?.[key(term)];
  const from = value === undefined && !differs ? source(said, at) : "";
  const mixed = value === undefined && !differs && said?.basis === "part" && !said.from;
  return (
    <Line label={name} field={(
      <NumberField bare label={`${NAMES[term]} ${of}`} unit="mm" value={value} mixed={differs} disabled={!canEdit} onSave={onSave}
        inherited={mixed ? "Mixed" : value === undefined && said?.mm != null && !said.missing ? mm(said.mm) : undefined} missing={said?.missing && !differs ? mm(said.mm ?? 0) : undefined} />
    )}>
      {(value !== undefined || differs) && canEdit ? <Reset of={`${NAMES[term].toLowerCase()} ${of}`} to={differs ? undefined : said?.given} onReset={() => onSave(null)} /> : value !== undefined ? <span className="text-muted-foreground">Own</span> : null}
      {from ? <span className={cn("font-mono", said?.missing ? "text-warning-text" : "text-muted-foreground", said?.basis === "harness" && "font-sans")} title={from}>{from}</span> : null}
    </Line>
  );
}

/** Whether its wires come out of it, so that nobody strips or seats one. */
const made = (harness: ViewHarness, at: string) => { const end = endOf(harness, at); return !!end && (end.finish === "prewired" || !!end.comesWith); };

/** The lengths every wire at a connector takes unless it has its own. */
export function EndLengthsSection({ harness, end, canEdit, onApply }: { harness: ViewHarness; end: ViewEnd; canEdit: boolean; onApply: (ops: Op[]) => void }) {
  if (made(harness, end.id)) return null;
  const shown = TERMS.filter((t) => end.wireLengths[t] || end.lengths?.[key(t)] !== undefined);
  if (!shown.length) return null;
  return (
    <Section title="Wire ends">
      <div data-fields>
        {shown.map((t) => (
          <TermLine key={t} term={t} of={`at ${end.designator}`} at={end.id} own={end.lengths} said={end.wireLengths[t]} canEdit={canEdit}
            onSave={(value) => onApply([setItems(harness, "ends", [end.id], { lengths: withLength(end.lengths, t, value) })])} />
        ))}
      </div>
    </Section>
  );
}

/** The lengths of the wires on one pin. */
export function PinLengthsSection({ harness, at, wires, canEdit, onApply }: { harness: ViewHarness; at: { at: string; cavity: string }; wires: ViewWire[]; canEdit: boolean; onApply: (ops: Op[]) => void }) {
  const here = wires.map((wire) => ({ wire, side: wire.a.at === at.at && wire.a.cavity === at.cavity ? "a" as const : "b" as const }));
  const [first] = here;
  if (!first) return null;
  const { lengths: own } = first.wire[first.side];
  const typed = (t: Term) => common(here.map(({ wire, side }) => wire[side].lengths?.[key(t)]));
  const said = first.wire.lengths[first.side];
  const shown = TERMS.filter((t) => said[t] || typed(t).mixed || own?.[key(t)] !== undefined);
  if (!shown.length || made(harness, at.at)) return null;
  return (
    <Section title={wires.length === 1 ? "Wire end" : "Wire ends"}>
      <div data-fields>
        {shown.map((t) => (
          <TermLine key={t} term={t} of={`at ${pointName(at)}`} at={at.at} own={own} said={said[t]} differs={typed(t).mixed} canEdit={canEdit} onSave={(value) => onApply(wireLengthOps(harness, here, t, value))} />
        ))}
      </div>
    </Section>
  );
}

/** A wire's cut length as a sum, or as it was typed. */
export function CutLengthSection({ harness, wire, canEdit, onApply }: { harness: ViewHarness; wire: ViewWire; canEdit: boolean; onApply: (ops: Op[]) => void }) {
  const [added, add] = useAdded();
  const typed = wire.lengthMm !== undefined;
  const cutTo = (lengthMm: number | null) => onApply([setItems(harness, "wires", [wire.id], { lengthMm })]);
  const has = (side: "a" | "b", t: Term) => {
    const said = wire.lengths[side][t];
    return wire[side].lengths?.[key(t)] !== undefined || (said !== undefined && (said.mm !== null || said.missing !== undefined)) || added(`${side}/${t}`);
  };
  const offered = (typed ? ["strip" as const] : TERMS).flatMap((t) => SIDES.filter((side) => !has(side, t) && !made(harness, wire[side].at)).map((side) => ({ key: `${side}/${t}`, name: `${NAMES[t]} at ${pointName(wire[side])}` })));
  const line = (side: "a" | "b", t: Term, name?: ReactNode) => (has(side, t) ? (
    <TermLine key={`${side}/${t}`} term={t} name={name} of={`at ${pointName(wire[side])}`} at={wire[side].at} own={wire[side].lengths} said={wire.lengths[side][t]} canEdit={canEdit}
      onSave={(value) => onApply(wireLengthOps(harness, [{ wire, side }], t, value))} />
  ) : null);
  if (wire.lengthBasis === "bought") return <Section title="Cut length"><Line label="Bought" field={<span className="pl-2.5 tabular-nums">{`${mm(wire.cutMm ?? 0)} mm`}</span>}><span className="font-mono text-muted-foreground">{designator(wire.comesWith ?? "")}</span></Line></Section>;
  const lacks = lacksLength(wire);
  const sum = !typed && wire.route.length > 0;
  return (
    <Section title="Cut length" action={(
      <span className="flex items-center gap-1">
        {lacks ? <Badge variant="warning">Not in the catalog</Badge> : null}
        {canEdit && offered.length ? <AddMenu label="Add a length" choices={offered} onAdd={add} /> : null}
      </span>
    )}>
      <div data-fields>
        {sum ? <Line label="Bundles" field={<span className="pl-2.5 tabular-nums">{wire.lengths.bundlesMm === null ? "—" : `${mm(wire.lengths.bundlesMm)} mm`}</span>}><span className="font-mono text-muted-foreground">{wire.route.map(designator).join(" ")}</span></Line> : null}
        {typed ? null : SIDES.map((side) => (ADDED.some((t) => has(side, t)) ? (
          <div key={side}>
            <div className="flex h-7 items-end pb-1 text-xs font-medium">At&nbsp;<span className="font-mono">{pointName(wire[side])}</span></div>
            {ADDED.map((t) => line(side, t))}
          </div>
        ) : null))}
        <Line strong={!typed} label="Cut to" field={(
          <NumberField bare label="Cut length" unit="mm" value={wire.lengthMm} missing="No length" inherited={wire.cutMm === null ? undefined : mm(wire.cutMm)} disabled={!canEdit}
            onSave={cutTo} />
        )}>
          {typed && canEdit ? <Reset of="cut length" onReset={() => cutTo(null)} /> : typed ? <span className="font-normal text-muted-foreground">Own</span> : null}
        </Line>
        {SIDES.some((side) => has(side, "strip")) ? <div className="flex h-9 items-end pb-1 text-xs font-medium">Strip</div> : null}
        {SIDES.map((side) => line(side, "strip", <span className="font-mono">{pointName(wire[side])}</span>))}
      </div>
    </Section>
  );
}
