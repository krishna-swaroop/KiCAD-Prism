import { lazy, Suspense, useState } from "react";
import { Box, Loader2, Plug, Plus, Save, Undo2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ChoiceField, NumberField, PartField, PartList, TextField } from "@/features/systems/harness/fields";
import { PinListDialog } from "@/features/systems/pin-list-dialog";
import { Head, Item, Row, Section, State } from "@/features/systems/rail-parts";
import { PlaceRow } from "@/features/systems/section-rail";
import { useServerState } from "@/lib/server-state";
import type { CatalogComponent } from "@/types/catalog";

import { convertModels, listModels, writeDevice } from "./catalog-client";
import { EmptyState } from "./library-component-chrome";
import { DEVICE, FACES, asDocument, connectorsOf, faceOf, hasShape, missing, newConnector, placed, withOps, type DeviceConnector, type Vector } from "./library-device-record";

const DeviceShape = lazy(() => import("./library-device-shape").then((module) => ({ default: module.DeviceShape })));

/** Connectors changed and not saved. `base` is what they were, so that a new model or description does not lose them. */
export interface DeviceDraft { base: string; connectors: DeviceConnector[] }

const AXES = ["X", "Y", "Z"] as const;

/** What a device's ICD says about its connectors, beside its shape. */
export function DeviceConnectors({ component, canMutate, draft, onDraft, onSaved, onAttachModel }: {
  component: CatalogComponent; canMutate: boolean; draft: DeviceDraft | null; onDraft: (draft: DeviceDraft | null) => void;
  onSaved: () => void; onAttachModel: () => void;
}) {
  const base = JSON.stringify(connectorsOf(component));
  const changed = canMutate && draft?.base === base ? draft.connectors : null;
  const connectors = changed ?? connectorsOf(component);
  const [picked, setPicked] = useState<string | null>(null);
  const [pointing, setPointing] = useState<string | null>(null);
  const [listing, setListing] = useState(false);
  const [saving, setSaving] = useState(false);
  const at = Math.max(0, connectors.findIndex((c) => c.name === picked));
  const current: DeviceConnector | undefined = connectors[at];
  const hasModel = component.assets.some((a) => a.asset_type === "3dmodel");

  const [waiting, setWaiting] = useState(true);
  const models = useServerState(hasModel ? ["catalog", "device-model", component.id, component.revision_id] : null, async (signal) => {
    const found = await listModels(component.id, signal, component.revision_id);
    // Only an editor may ask for the conversion; the job is the same one however often it is asked for.
    if (canMutate && found.items[0] && !found.items[0].glb) await convertModels(component.id, component.revision_id);
    return found.items[0] ?? null;
  }, { keepPrevious: true, pollMs: waiting ? 2000 : undefined, whileVisible: true, onData: (found) => setWaiting(Boolean(found && !found.glb)) });

  const put = (next: DeviceConnector[]) => onDraft(JSON.stringify(next) === base ? null : { base, connectors: next });
  const set = (patch: Partial<DeviceConnector>) => put(connectors.map((c, i) => (i === at ? { ...c, ...patch } : c)));
  const add = () => { const made = newConnector(connectors); put([...connectors, made]); setPicked(made.name); };
  const rename = (name: string | null) => {
    if (!name) return;
    if (name.includes("/") || connectors.some((c, i) => i !== at && c.name === name)) { toast.warning(name.includes("/") ? "A connector's name has no /" : `${name} is taken`); return; }
    set({ name });
    setPicked(name);
  };
  const save = async () => {
    setSaving(true);
    try {
      await writeDevice(component.id, connectors, component.revision_id);
      onDraft(null);
      toast.success("Connectors saved in a new revision");
      onSaved();
    } catch (failure) {
      toast.error(failure instanceof Error ? failure.message : "Could not save the connectors");
    } finally {
      setSaving(false);
    }
  };

  const face = current?.at ? faceOf(current.at.normal) : null;
  const model = models.data;
  const drawn = Boolean(model?.glb && hasShape(model.glb.bounds));
  return (
    <div className="flex min-h-0 flex-1">
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-10 shrink-0 items-center gap-1 border-b px-2">
          {canMutate ? (
            <>
              <Button size="sm" variant={pointing === "" ? "secondary" : "ghost"} aria-pressed={pointing === ""} disabled={!drawn} onClick={() => setPointing(pointing === "" ? null : "")}><Plug /> Connector</Button>
              {hasModel ? <Button size="sm" variant="ghost" onClick={onAttachModel}><Box /> Replace model</Button> : null}
            </>
          ) : null}
          <span className="ml-auto flex items-center gap-1.5">
            {changed ? <Button size="sm" variant="ghost" disabled={saving} onClick={() => onDraft(null)}><Undo2 /> Discard</Button> : null}
            {canMutate ? <Button size="sm" disabled={!changed || saving} onClick={() => void save()}>{saving ? <Loader2 className="animate-spin" /> : <Save />} Save</Button> : null}
          </span>
        </div>
        <div className="min-h-0 flex-1">
          {!hasModel ? (
            <div className="flex h-full flex-col items-center justify-center gap-2">
              <EmptyState icon={Box} title="No 3D model" />
              {canMutate ? <Button size="sm" variant="outline" onClick={onAttachModel}><Plus /> Attach model</Button> : null}
            </div>
          ) : models.error && !model ? (
            <div className="flex h-full items-center justify-center text-sm text-destructive">{models.error.message}</div>
          ) : model?.glb && !drawn ? (
            <div className="flex h-full items-center justify-center"><EmptyState icon={Box} title="The STEP file has no shape" /></div>
          ) : models.data === null ? (
            <div className="flex h-full flex-col items-center justify-center gap-2">
              <EmptyState icon={Box} title="Its 3D model is not a STEP file" />
            </div>
          ) : model && !model.glb && !canMutate ? (
            <div className="flex h-full items-center justify-center"><EmptyState icon={Box} title="Its 3D model is not converted yet" /></div>
          ) : (
            <Suspense fallback={null}>
              {model ? (
                <DeviceShape name={component.name} model={model} connectors={connectors} selected={current?.name ?? null} pointing={canMutate ? pointing : null}
                  onPlaced={(next, name) => { put(next); setPicked(name); setPointing(null); }} onStop={() => setPointing(null)} onSelect={setPicked} />
              ) : <div className="flex h-full items-center justify-center text-muted-foreground"><Loader2 className="size-5 animate-spin" aria-label="Loading" /></div>}
            </Suspense>
          )}
        </div>
      </div>

      <aside className="w-96 shrink-0 overflow-y-auto border-l bg-card" aria-label="Connectors">
        <Section title="Connectors" action={canMutate ? <Button size="icon-xs" variant="ghost" title="Add connector" aria-label="Add connector" onClick={add}><Plus /></Button> : null}>
          {connectors.length ? connectors.map((c) => (
            <div key={c.name} className={c === current ? "-mx-2 rounded bg-accent px-2" : undefined}>
              <Item code={c.name} detail={<State>{missing(c)[0]}</State>} onClick={() => setPicked(c.name)}>{`${c.pins.length} ${c.pins.length === 1 ? "pin" : "pins"}`}</Item>
            </div>
          )) : <p className="text-xs text-warning-text">No connectors</p>}
        </Section>
        {current ? (
          <div key={current.name}>
            <Head name={current.name} kind="Connector" onDelete={canMutate ? () => { put(connectors.filter((_, i) => i !== at)); setPicked(null); } : undefined} />
            <Section title="On the device">
              <div data-fields>
                <TextField label="Name" mono value={current.name} disabled={!canMutate} onSave={rename} />
                <PartField label="Part" missing="No part" value={current.part || undefined} disabled={!canMutate} onSave={(part) => set({ part: part ?? "" })} />
                <Row label="Pins">
                  <Button size="xs" variant="outline" disabled={!canMutate} className={current.pins.length ? "h-7 font-normal" : "h-7 font-normal text-warning-text"} aria-label={`Pins of ${current.name}`} onClick={() => setListing(true)}>
                    {current.pins.length ? `${current.pins.length} · ${current.pins.filter((p) => p.name).length} named` : "No pins"}
                  </Button>
                </Row>
              </div>
            </Section>
            <Section title="Position">
              <div data-fields>
                {canMutate && drawn ? <PlaceRow label="In 3D" placed={current.at !== null} pointing={pointing === current.name} onPoint={(on) => setPointing(on ? current.name : null)} /> : null}
                {AXES.map((axis, i) => (
                  <NumberField key={axis} label={axis} unit="mm" min={-1e6} missing="Not placed" value={current.at?.pointMm[i]} disabled={!canMutate}
                    onSave={(value) => { if (value !== null) set({ at: placed(current.at, { pointMm: (current.at?.pointMm ?? [0, 0, 0]).map((v, j) => (j === i ? value : v)) as Vector }) }); }} />
                ))}
                <ChoiceField label="Facing" value={current.at ? face ?? "other" : ""} disabled={!canMutate}
                  choices={{ ...Object.fromEntries(Object.keys(FACES).map((f) => [f, f])), ...(current.at && !face ? { other: current.at.normal.map((v) => v.toFixed(2)).join(", ") } : {}) } as Record<string, string>}
                  onSave={(to) => { if (FACES[to]) set({ at: placed(current.at, { normal: FACES[to] }) }); }} />
              </div>
            </Section>
            <Section title="On the harness">
              <div data-fields>
                <PartList label="Mating parts" missing="No mating part" values={current.matingParts} disabled={!canMutate} onSave={(matingParts) => set({ matingParts })} />
                <PartList label="Contacts" values={current.contacts} disabled={!canMutate} onSave={(contacts) => set({ contacts })} />
                <PartField label="Backshell" value={current.backshell || undefined} disabled={!canMutate} onSave={(backshell) => set({ backshell: backshell ?? "" })} />
              </div>
            </Section>
          </div>
        ) : null}
      </aside>
      {listing && current ? (
        <PinListDialog id={DEVICE} document={asDocument(component.name, connectors)} start={current.name} onOpenChange={() => setListing(false)} onApply={(ops) => put(withOps(connectors, ops))} />
      ) : null}
    </div>
  );
}
