import { useMemo, useRef, useState, type ClipboardEvent } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import type { Pinout, PinoutWire } from "@/features/systems/api";
import { ChoiceField, ColourField, NumberField, TextField } from "@/features/systems/harness/fields";
import { readNumber, readSize, sizeText } from "@/features/systems/harness/model";
import { pinoutText } from "@/features/systems/harness/pinout";
import { WireSwatch } from "@/features/systems/harness/wire-table";
import { cn } from "@/lib/utils";
import { invalidateServerState, useServerState } from "@/lib/server-state";
import { readPinout, savePinout, type PinoutPage } from "./catalog-client";
import { formatDate, PanelCard } from "./library-component-chrome";

const coloured = ({ color, stripe }: PinoutWire) => ({ color: color ?? undefined, stripe: stripe ?? undefined });
const colours = ({ color, stripe }: PinoutWire) => [color, stripe].filter(Boolean).join("/");

/** The wires of a pasted block: pin, the other end's pin for a cable, color, size. */
export function pastedWires(text: string, cable: boolean): PinoutWire[] | { error: string } {
  const rows = text.split(/\r?\n/).map((line) => line.split("\t").map((cell) => cell.trim())).filter((cells) => cells.some(Boolean));
  const out: PinoutWire[] = [];
  for (const [n, cells] of rows.entries()) {
    const [pin, ...rest] = cells;
    const to = cable ? rest.shift() : undefined;
    const [colour, size] = rest;
    const read = size ? readSize(size) : { awg: null, mm2: null };
    if (!pin || (cable && !to)) return { error: `Row ${n + 1} has no pin` };
    if (!read) return { error: `Row ${n + 1}: ${size} is not a wire size` };
    const [color, stripe] = (colour ?? "").toLowerCase().split("/").map((c) => c.trim()).filter(Boolean);
    out.push({ pin, ...(to ? { to } : {}), ...(color ? { color } : {}), ...(stripe ? { stripe } : {}), ...(read.awg !== null ? { awg: read.awg } : {}), ...(read.mm2 !== null ? { mm2: read.mm2 } : {}) });
  }
  return out;
}

/** What keeps a pinout from being saved, and the wires it is about. */
function problem(wires: readonly PinoutWire[], cable: boolean): { text: string; at: ReadonlySet<PinoutWire> } | null {
  const bare = wires.filter((w) => !w.pin || (cable && !w.to));
  if (bare.length) return { text: "Every wire needs its pin", at: new Set() };
  const byRun = new Map<string, PinoutWire[]>();
  for (const w of wires) {
    const run = cable ? `${w.pin} to ${w.to}` : w.pin;
    const same = byRun.get(run);
    if (same) same.push(w); else byRun.set(run, [w]);
  }
  const twice = [...byRun].find(([, all]) => all.length > 1);
  return twice ? { text: `Pin ${twice[0]} is there twice`, at: new Set(twice[1]) } : null;
}

/** The pin after the last one, where pins are numbers. */
const after = (pin: string | null | undefined) => { const n = pin ? readNumber(pin) : 0; return n !== null && Number.isInteger(n) ? String(n + 1) : ""; };

/** A wire being edited. Nothing in it names it for good, so it has a key. */
type Draft = PinoutWire & { key: number };
let made = 0;
const keyed = (w: PinoutWire): Draft => ({ ...w, key: made += 1 });

type PinoutKind = "connector" | "cable";

function Editor({ page, kind, pins, onSave, onCancel }: { page: PinoutPage; kind?: PinoutKind; pins: number; onSave: (pinout: Pinout) => Promise<void>; onCancel: () => void }) {
  const [cable, setCable] = useState(() => (page.wires.length ? page.wires.some((w) => w.to) : kind === "cable"));
  const [lengthMm, setLength] = useState(page.lengthMm ?? null);
  const [wires, setWires] = useState<readonly Draft[]>(() => (page.wires.length ? page.wires : Array.from({ length: Math.min(pins, 500) }, (_, i) => ({ pin: String(i + 1), ...(kind === "cable" ? { to: String(i + 1) } : {}) }))).map(keyed));
  const [saving, setSaving] = useState(false);
  const touched = useRef(false);
  const edit = (change: (all: readonly Draft[]) => readonly Draft[]) => { touched.current = true; setWires(change); };
  const put = (i: number, patch: Partial<PinoutWire>) => edit((all) => all.map((w, j) => (j === i ? { ...w, ...patch } : w)));
  const wrong = problem(wires, cable);
  const paste = (event: ClipboardEvent, i: number) => {
    const text = event.clipboardData.getData("text");
    if (!/[\t\n]/.test(text.trim())) return;
    event.preventDefault();
    const found = pastedWires(text, cable);
    if ("error" in found) toast.error(found.error); else edit((all) => [...all.slice(0, i), ...found.map(keyed), ...all.slice(i + found.length)]);
  };
  const add = () => edit((all) => {
    const last = all.at(-1);
    return [...all, keyed({ ...(last ? { awg: last.awg, mm2: last.mm2 } : {}), pin: after(last?.pin), ...(cable ? { to: after(last?.to) } : {}) })];
  });
  const form = useRef<HTMLDivElement>(null);
  const [leaving, setLeaving] = useState(false);
  const plain = (): PinoutWire[] => wires.map(({ to, key: _, ...w }) => (cable ? { ...w, to } : w));
  const save = async () => {
    // A field that refused what was typed still holds it, and the value from before is not what is meant.
    const refused = form.current?.querySelector<HTMLElement>("[aria-invalid=true]");
    if (refused || wrong) { refused?.focus(); return; }
    setSaving(true);
    try { await onSave({ lengthMm, wires: plain() }); } finally { setSaving(false); }
  };
  const cancel = () => { if (touched.current || form.current?.querySelector("[aria-invalid=true]")) setLeaving(true); else onCancel(); };
  return (
    <div ref={form} data-fields className="space-y-1">
      {kind ? null : <ChoiceField label="Kind" value={cable ? "cable" : "connector"} choices={{ connector: "Pre-wired connector", cable: "Ready-made cable" }} disabled={false} onSave={(next) => { touched.current = true; setCable(next === "cable"); }} />}
      <NumberField label="Length" unit="mm" min={0.1} value={lengthMm ?? undefined} missing="Unknown" disabled={false} onSave={(mm) => { touched.current = true; setLength(mm); }} />
      <div className="overflow-x-auto">
        <table className={cn("w-full table-fixed border-separate border-spacing-x-1 border-spacing-y-1 text-xs", cable ? "min-w-[29rem]" : "min-w-[22rem]")} aria-label="Wires">
          <thead className="text-left text-muted-foreground">
            <tr className="[&>th]:px-2.5 [&>th]:font-medium">
              <th className="w-[4.5rem]">Pin</th>{cable ? <th className="w-[4.5rem]">To pin</th> : null}<th>Color</th><th>Stripe</th><th className="w-24">Size</th><th className="w-8 !px-0"><span className="sr-only">Delete</span></th>
            </tr>
          </thead>
          <tbody>
            {wires.map((w, i) => (
              <tr key={w.key} onPaste={(event) => paste(event, i)}>
                <td><TextField bare label={`Pin of wire ${i + 1}`} invalid={wrong?.at.has(w)} value={w.pin || undefined} missing="No pin" disabled={false} onSave={(pin) => put(i, { pin: pin ?? "" })} /></td>
                {cable ? <td><TextField bare label={`To pin of wire ${i + 1}`} invalid={wrong?.at.has(w)} value={w.to || undefined} missing="No pin" disabled={false} onSave={(to) => put(i, { to: to ?? "" })} /></td> : null}
                <td><ColourField bare label={`Color of wire ${i + 1}`} value={w.color ?? undefined} disabled={false} onSave={(color) => put(i, { color, ...(color ? {} : { stripe: null }) })} /></td>
                <td><ColourField bare label={`Stripe of wire ${i + 1}`} value={w.stripe ?? undefined} disabled={!w.color} onSave={(stripe) => put(i, { stripe })} /></td>
                <td><TextField bare label={`Size of wire ${i + 1}`} value={sizeText(w.awg, w.mm2)} disabled={false} refusal="Not a wire size"
                  parse={(text) => { const size = readSize(text); return size ? sizeText(size.awg, size.mm2)! : null; }} onSave={(text) => put(i, (text && readSize(text)) || { awg: null, mm2: null })} /></td>
                <td><Button size="icon-xs" variant="ghost" title="Delete" aria-label={`Delete wire ${i + 1}`} onClick={() => edit((all) => all.filter((_, j) => j !== i))}><Trash2 /></Button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center gap-2 pt-2">
        <Button size="xs" variant="outline" onClick={add}><Plus /> Add a wire</Button>
        {wrong ? <span role="status" className="text-xs text-destructive-text">{wrong.text}</span> : null}
        <span className="ml-auto flex gap-2">
          <Button size="xs" variant="ghost" disabled={saving} onClick={cancel}>Cancel</Button>
          <Button size="xs" disabled={saving || Boolean(wrong)} onClick={() => void save()}>Save</Button>
        </span>
      </div>
      <ConfirmDialog open={leaving} onOpenChange={setLeaving} title="Discard the changes?" description="The pinout stays as it was saved." confirmLabel="Discard" onConfirm={onCancel} />
    </div>
  );
}

/** The wires a connector or cable is bought with. System Builder checks the harnesses that use it against them. */
export function PinoutPanel({ componentId, canMutate, kind, pins = 1, onSaved }: {
  componentId: string;
  canMutate: boolean;
  /** What the part is, where its type says so; the pinout says it elsewhere. */
  kind?: PinoutKind;
  /** How many pins it has, for a new pinout. */
  pins?: number;
  /** A pinout can change what the part is. */
  onSaved?: () => void;
}) {
  const key = useMemo(() => ["catalog", "component", componentId, "pinout"] as const, [componentId]);
  const { data: read, error: unread } = useServerState<PinoutPage>(key, (signal) => readPinout(componentId, signal));
  // What the last save gave back, until a read brings it too.
  const [saved, setSaved] = useState<{ page: PinoutPage; over: PinoutPage | undefined } | null>(null);
  const data = saved && (unread || read === saved.over) ? saved.page : read;
  // What is being edited, as it was read: a later read does not change it under the author.
  const [editing, setEditing] = useState<PinoutPage | null>(null);
  if (!data || (!canMutate && !data.wires.length)) return null;
  const save = async (pinout: Pinout) => {
    try {
      setSaved({ page: await savePinout(componentId, pinout, editing!.updatedAt), over: read });
      setEditing(null);
      void invalidateServerState(key);
      onSaved?.();
    } catch (error) {
      const there = await readPinout(componentId).catch(() => null);
      if (there && there.updatedAt !== editing!.updatedAt) {
        // What was typed stays, and the next save is over what is there now.
        setEditing({ ...editing!, updatedAt: there.updatedAt });
        toast.error(`${there.updatedBy ?? "Someone else"} changed this pinout. Save again to replace it.`);
      } else toast.error(error instanceof Error ? error.message : "Could not save the pinout");
    }
  };
  return (
    <PanelCard title="Pinout" action={canMutate && !editing ? (
      <Button size="sm" variant="outline" aria-label={data.wires.length ? "Edit the pinout" : "Add a pinout"} onClick={() => setEditing(data)}>{data.wires.length ? <><Pencil /> Edit</> : <><Plus /> Add</>}</Button>
    ) : null}>
      {editing ? <Editor page={editing} kind={kind} pins={pins} onSave={save} onCancel={() => setEditing(null)} /> : data.wires.length ? (
        <>
          <p className="pb-2 text-xs">{kind ? pinoutText(data) : `${data.wires[0].to ? "Ready-made cable" : "Pre-wired connector"}, ${pinoutText(data)}`}</p>
          <ul className="max-h-80 overflow-y-auto text-xs">
            {data.wires.map((w) => (
              <li key={`${w.pin}/${w.to ?? ""}`} className="flex min-h-7 items-center gap-2 border-t">
                <span className={cn("shrink-0 truncate font-mono", w.to ? "w-20" : "w-10")}>{w.to ? `${w.pin} – ${w.to}` : w.pin}</span>
                <WireSwatch wire={coloured(w)} /><span className="min-w-0 flex-1 truncate capitalize">{colours(w)}</span>
                <span className="text-muted-foreground">{sizeText(w.awg, w.mm2)}</span>
              </li>
            ))}
          </ul>
          {data.updatedAt ? <p className="border-t pt-2 text-xs text-muted-foreground">{[formatDate(data.updatedAt), data.updatedBy].filter(Boolean).join(" · ")}</p> : null}
        </>
      ) : <p className="text-xs text-muted-foreground">No pinout</p>}
    </PanelCard>
  );
}
