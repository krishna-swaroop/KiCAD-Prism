import { useMemo, useState, type ClipboardEvent } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import type { Pinout, PinoutWire } from "@/features/systems/api";
import { ChoiceField, ColourField, NumberField, TextField } from "@/features/systems/harness/fields";
import { readNumber, readSize, sizeText } from "@/features/systems/harness/model";
import { pinoutText } from "@/features/systems/harness/pinout";
import { WireSwatch } from "@/features/systems/harness/wire-table";
import { invalidateServerState, useServerState } from "@/lib/server-state";
import { readPinout, savePinout, type PinoutPage } from "./catalog-client";
import { PanelCard } from "./library-component-chrome";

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
    const [color, stripe] = (colour ?? "").toLowerCase().split("/").map((c) => c.trim());
    out.push({ pin, ...(to ? { to } : {}), ...(color ? { color } : {}), ...(stripe ? { stripe } : {}), ...(read.awg !== null ? { awg: read.awg } : {}), ...(read.mm2 !== null ? { mm2: read.mm2 } : {}) });
  }
  return out;
}

/** What keeps a pinout from being saved. */
function problem(wires: readonly PinoutWire[], cable: boolean): string | null {
  if (wires.some((w) => !w.pin || (cable && !w.to))) return "Every wire needs its pin";
  const runs = wires.map((w) => (cable ? `${w.pin} to ${w.to}` : w.pin));
  const twice = runs.find((run, i) => runs.indexOf(run) !== i);
  return twice ? `Pin ${twice} is there twice` : null;
}

/** The pin after the last one, where pins are numbers. */
const after = (pin: string | null | undefined) => { const n = pin ? readNumber(pin) : 0; return n !== null && Number.isInteger(n) ? String(n + 1) : ""; };

/** A wire being edited. Nothing in it names it for good, so it has a key. */
type Draft = PinoutWire & { key: number };
let made = 0;
const keyed = (w: PinoutWire): Draft => ({ ...w, key: made += 1 });

function Editor({ page, onSave, onCancel }: { page: PinoutPage; onSave: (pinout: Pinout) => Promise<void>; onCancel: () => void }) {
  const [cable, setCable] = useState(() => page.wires.some((w) => w.to));
  const [lengthMm, setLength] = useState(page.lengthMm ?? null);
  const [wires, setWires] = useState<readonly Draft[]>(() => (page.wires.length ? page.wires : [{ pin: "1" }]).map(keyed));
  const [saving, setSaving] = useState(false);
  const put = (i: number, patch: Partial<PinoutWire>) => setWires((all) => all.map((w, j) => (j === i ? { ...w, ...patch } : w)));
  const wrong = problem(wires, cable);
  const paste = (event: ClipboardEvent, i: number) => {
    const text = event.clipboardData.getData("text");
    if (!/[\t\n]/.test(text.trim())) return;
    event.preventDefault();
    const found = pastedWires(text, cable);
    if ("error" in found) toast.error(found.error); else setWires((all) => [...all.slice(0, i), ...found.map(keyed), ...all.slice(i + found.length)]);
  };
  const add = () => setWires((all) => {
    const last = all.at(-1);
    return [...all, keyed({ ...(last ? { awg: last.awg, mm2: last.mm2 } : {}), pin: after(last?.pin), ...(cable ? { to: after(last?.to) } : {}) })];
  });
  const save = async () => {
    setSaving(true);
    try { await onSave({ lengthMm, wires: wires.map(({ to, key: _, ...w }) => (cable ? { ...w, to } : w)) }); } finally { setSaving(false); }
  };
  return (
    <div data-fields className="space-y-1">
      <ChoiceField label="Kind" value={cable ? "cable" : "connector"} choices={{ connector: "Pre-wired connector", cable: "Ready-made cable" }} disabled={false} onSave={(kind) => setCable(kind === "cable")} />
      <NumberField label="Length" unit="mm" min={0.1} value={lengthMm ?? undefined} missing="Unknown" disabled={false} onSave={setLength} />
      <ul className="divide-y border-y">
        {wires.map((w, i) => (
          <li key={w.key} className="flex items-start gap-1 py-1" onPaste={(event) => paste(event, i)}>
            <div className="grid min-w-0 flex-1 grid-cols-2 gap-x-3 sm:grid-cols-3 lg:grid-cols-5">
              <TextField label="Pin" value={w.pin || undefined} missing="No pin" disabled={false} onSave={(pin) => put(i, { pin: pin ?? "" })} />
              {cable ? <TextField label="To pin" value={w.to || undefined} missing="No pin" disabled={false} onSave={(to) => put(i, { to: to ?? "" })} /> : null}
              <ColourField label="Color" value={w.color ?? undefined} disabled={false} onSave={(color) => put(i, { color, ...(color ? {} : { stripe: null }) })} />
              {w.color ? <ColourField label="Stripe" value={w.stripe ?? undefined} disabled={false} onSave={(stripe) => put(i, { stripe })} /> : null}
              <TextField label="Size" value={sizeText(w.awg, w.mm2)} disabled={false} refusal="Not a wire size"
                parse={(text) => { const size = readSize(text); return size ? sizeText(size.awg, size.mm2)! : null; }} onSave={(text) => put(i, (text && readSize(text)) || { awg: null, mm2: null })} />
            </div>
            <Button size="icon-xs" variant="ghost" className="mt-1" title="Delete" aria-label={`Delete wire ${i + 1}`} onClick={() => setWires((all) => all.filter((_, j) => j !== i))}><Trash2 /></Button>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-2 pt-2">
        <Button size="xs" variant="outline" onClick={add}><Plus /> Add a wire</Button>
        {wrong ? <span role="status" className="text-xs text-muted-foreground">{wrong}</span> : null}
        <span className="ml-auto flex gap-2">
          <Button size="xs" variant="ghost" disabled={saving} onClick={onCancel}>Cancel</Button>
          <Button size="xs" disabled={saving || wrong !== null} onClick={() => void save()}>Save</Button>
        </span>
      </div>
    </div>
  );
}

/** The wires a connector or cable is bought with. System Builder checks the harnesses that use it against them. */
export function PinoutPanel({ componentId, canMutate }: { componentId: string; canMutate: boolean }) {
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
      <Button size="icon-xs" variant="ghost" title={data.wires.length ? "Edit the pinout" : "Add a pinout"} aria-label={data.wires.length ? "Edit the pinout" : "Add a pinout"} onClick={() => setEditing(data)}>{data.wires.length ? <Pencil /> : <Plus />}</Button>
    ) : null}>
      {editing ? <Editor page={editing} onSave={save} onCancel={() => setEditing(null)} /> : data.wires.length ? (
        <>
          <p className="pb-2 text-xs">{`${data.wires[0].to ? "Ready-made cable" : "Pre-wired connector"}, ${pinoutText(data)}`}</p>
          <ul className="max-h-80 overflow-y-auto text-xs">
            {data.wires.map((w) => (
              <li key={`${w.pin}/${w.to ?? ""}`} className="flex min-h-7 items-center gap-2 border-t">
                <span className="w-20 shrink-0 truncate font-mono">{w.to ? `${w.pin} – ${w.to}` : w.pin}</span>
                <WireSwatch wire={coloured(w)} /><span className="min-w-0 flex-1 truncate capitalize">{colours(w)}</span>
                <span className="text-muted-foreground">{sizeText(w.awg, w.mm2)}</span>
              </li>
            ))}
          </ul>
        </>
      ) : <p className="text-xs text-muted-foreground">None</p>}
    </PanelCard>
  );
}
