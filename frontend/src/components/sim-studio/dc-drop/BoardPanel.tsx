import { useState } from "react";
import { ChevronRight, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import { ModelEditor } from "../pi/model-editor";
import { modelLabel } from "../pi/site-models";
import type { ComponentSink, FaceBoundary, LibraryPart, SimSetup, ThermalEnvironment, ThermalMount } from "../types";

import { BOARD_ID } from "./board-index";
import { useFacts } from "./fact-context";
import { Choice, DraftNumber, FactNumber, FactSection, MissingDot, MoreFacts, NumberInput, Row, SourceTag } from "./fact-fields";
import { slug } from "./power-tree-model";
import {
    AXES, convectionOf, COOLINGS, draftOf, newEnvironment, putEnvironment, regionOf, regionText, withEnvironment,
    type Cooling, type CoolingDraft,
} from "./thermal-model";
import { withoutFacts } from "./tree-facts";

/** What belongs to the whole board: its limits, the capacitors a proposal may use, and how it loses heat. */
export function BoardPanel() {
    return (
        <div className="space-y-4 p-4">
            <FactSection title="Limits">
                <FactNumber label="Current density" keys={["limits/current_density_a_per_mm2"]} unit="A/mm²" min={0} />
                <FactNumber label="Via current" keys={["limits/via_current_a"]} unit="A" min={0} />
                <FactNumber label="Board temperature" keys={["limits/board_c"]} unit="°C" />
            </FactSection>
            <Surroundings />
            <CapacitorLibrary />
        </div>
    );
}

// --- surroundings ----------------------------------------------------------------

const MEDIA: [ThermalEnvironment["medium"], string][] = [["air", "Air"], ["vacuum", "Vacuum"]];
const ENVIRONMENT = "thermal_environment";

function Surroundings() {
    const { setup, missing } = useFacts();
    const environment = setup.thermal_environment;
    return (
        <div data-fact={ENVIRONMENT}>
            <FactSection title="Surroundings" aside={missing.has(ENVIRONMENT) ? <MissingDot /> : environment && <SourceTag keys={[ENVIRONMENT]} />}>
                {environment ? <EnvironmentFields environment={environment} /> : <NewEnvironment />}
            </FactSection>
        </div>
    );
}

/** The first answer needs all three facts, so nothing is ever filled in for the user. */
function NewEnvironment() {
    const { canEdit, onSetup } = useFacts();
    const [medium, setMedium] = useState<ThermalEnvironment["medium"]>();
    const [ambient, setAmbient] = useState<number>();
    const [cooling, setCooling] = useState<CoolingDraft>({});
    const convection = medium === "vacuum" ? { kind: "none" as const } : convectionOf(cooling);
    const complete = medium && ambient !== undefined && convection;
    return (
        <form className="space-y-2" onSubmit={(event) => {
            event.preventDefault();
            if (complete) onSetup((setup) => putEnvironment(setup, newEnvironment(medium, ambient, convection)));
        }}>
            <Row label="Around the board"><Choice label="Around the board" value={medium} options={MEDIA} disabled={!canEdit} onChange={setMedium} /></Row>
            <Row label={medium === "vacuum" ? "Surfaces around" : "Ambient"}>
                <DraftNumber label="Ambient" value={ambient} unit="°C" disabled={!canEdit} onChange={setAmbient} />
            </Row>
            {medium === "air" && <CoolingFields label="Cooling" draft={cooling} onChange={setCooling} />}
            <Button type="submit" size="xs" disabled={!canEdit || !complete}>Save</Button>
        </form>
    );
}

function EnvironmentFields({ environment }: { environment: ThermalEnvironment }) {
    const { canEdit, onSetup } = useFacts();
    const change = (edit: (value: ThermalEnvironment) => ThermalEnvironment) => onSetup((setup) => withEnvironment(setup, edit));
    return (
        <>
            <Row label="Around the board">
                <Choice label="Around the board" value={environment.medium} options={MEDIA} disabled={!canEdit} onChange={(medium) => change((value) => ({ ...value, medium }))} />
            </Row>
            <Row label="Ambient">
                <NumberInput label="Ambient" value={environment.ambient_c} optional={false} unit="°C" disabled={!canEdit}
                    onCommit={(ambient_c) => change((value) => ({ ...value, ambient_c: ambient_c! }))} />
            </Row>
            <Face name="top" label="Top" face={environment.top} vacuum={environment.medium === "vacuum"} />
            <Face name="bottom" label="Bottom" face={environment.bottom} vacuum={environment.medium === "vacuum"} />
            <Mounts mounts={environment.mounts ?? []} />
            <MoreFacts title="Heatsinks, edges and radiation" facts={[`${ENVIRONMENT}/top/emissivity`, `${ENVIRONMENT}/bottom/emissivity`, `${ENVIRONMENT}/edges`]}>
                <FactNumber label="Emissivity, top" keys={[`${ENVIRONMENT}/top/emissivity`]} unit="" min={0} max={1} />
                <FactNumber label="Emissivity, bottom" keys={[`${ENVIRONMENT}/bottom/emissivity`]} unit="" min={0} max={1} />
                <Row label="Radiates to">
                    <NumberInput label="Temperature of the surfaces around" value={environment.surroundings_c} unit="°C" disabled={!canEdit} placeholder={String(environment.ambient_c)}
                        onCommit={(surroundings_c) => change(({ surroundings_c: _old, ...value }) => (surroundings_c === undefined ? value : { ...value, surroundings_c }))} />
                </Row>
                <Face name="edges" label="Edges" face={environment.edges} vacuum={environment.medium === "vacuum"} />
                {environment.edges && <FactNumber label="Emissivity, edges" keys={[`${ENVIRONMENT}/edges/emissivity`]} unit="" min={0} max={1} />}
                <Heatsinks sinks={environment.attachments ?? []} />
            </MoreFacts>
        </>
    );
}

/** One face's cooling: saved as soon as it is complete. */
function Face({ name, label, face, vacuum }: { name: "top" | "bottom" | "edges"; label: string; face: FaceBoundary | undefined; vacuum: boolean }) {
    const { canEdit, onSetup } = useFacts();
    const [draft, setDraft] = useState(() => draftOf(face?.convection));
    const saved = JSON.stringify(face?.convection);
    const [seen, setSeen] = useState(saved);
    if (seen !== saved) {
        setSeen(saved);
        setDraft(draftOf(face?.convection));
    }
    const change = (next: CoolingDraft) => {
        setDraft(next);
        const convection = convectionOf(next);
        if (convection) onSetup((setup) => withEnvironment(setup, (value) => ({ ...value, [name]: { ...value[name], convection } })));
    };
    if (vacuum) return null;
    return (
        <>
            <CoolingFields label={label} draft={draft} onChange={change} />
            {/* The edges may be left out; the two faces may not. */}
            {name === "edges" && face && canEdit && (
                <Button variant="ghost" size="xs" onClick={() => onSetup((setup) => withoutFacts(withEnvironment(setup, ({ edges: _old, ...value }) => value), `${ENVIRONMENT}/edges/`))}>
                    <Trash2 aria-hidden /> Remove edge cooling
                </Button>
            )}
        </>
    );
}

function CoolingFields({ label, draft, onChange }: { label: string; draft: CoolingDraft; onChange: (draft: CoolingDraft) => void }) {
    const { canEdit } = useFacts();
    const { cooling } = draft;
    return (
        <>
            <Row label={label}>
                <Choice label={`${label} cooling`} value={cooling} options={Object.entries(COOLINGS) as [Cooling, string][]} disabled={!canEdit}
                    onChange={(next) => onChange({ cooling: next })} />
            </Row>
            {(cooling === "forced" || cooling === "fixed") && (
                <Row label={cooling === "forced" ? "Air speed" : "Coefficient"}>
                    <NumberInput label={`${label} ${cooling === "forced" ? "air speed" : "coefficient"}`} value={draft.amount} min={0} optional={false} placeholder="Not set"
                        unit={cooling === "forced" ? "m/s" : "W/m²K"} disabled={!canEdit} onCommit={(amount) => onChange({ ...draft, amount })} />
                </Row>
            )}
            {(cooling === "forced" || cooling === "upright") && (
                <Row label={cooling === "forced" ? "Air flows to" : "Edge facing up"}>
                    <Choice label={`${label} direction`} value={draft.axis} options={AXES.map((axis) => [axis, axis])} disabled={!canEdit} onChange={(axis) => onChange({ ...draft, axis })} />
                </Row>
            )}
        </>
    );
}

const editMounts = (setup: SimSetup, change: (mounts: ThermalMount[]) => ThermalMount[]) => withEnvironment(setup, ({ mounts, ...value }) => {
    const next = change(mounts ?? []);
    return next.length ? { ...value, mounts: next } : value;
});
const editSinks = (setup: SimSetup, change: (sinks: ComponentSink[]) => ComponentSink[]) => withEnvironment(setup, ({ attachments, ...value }) => {
    const next = change(attachments ?? []);
    return next.length ? { ...value, attachments: next } : value;
});

function Mounts({ mounts }: { mounts: ThermalMount[] }) {
    const { board, onSetup } = useFacts();
    return (
        <Contacts title="Mounts" add="Add mount" where="Parts or pads: H1, J3.1"
            items={mounts.map((mount) => ({ key: mount.id, where: regionText(mount.region), celsius: mount.temperature_c, resistance: mount.resistance_k_per_w }))}
            onAdd={(where, temperature_c, resistance_k_per_w) => {
                const region = regionOf(where, board);
                onSetup((setup) => editMounts(setup, (list) => [...list, { id: slug("mount", list.map((item) => item.id)), region, temperature_c, resistance_k_per_w }]));
            }}
            onChange={(id, change) => onSetup((setup) => editMounts(setup, (list) => list.map((item) => (item.id === id ? {
                ...item, temperature_c: change.celsius ?? item.temperature_c, resistance_k_per_w: change.resistance ?? item.resistance_k_per_w,
            } : item))))}
            onRemove={(id) => onSetup((setup) => editMounts(setup, (list) => list.filter((item) => item.id !== id)))} />
    );
}

function Heatsinks({ sinks }: { sinks: ComponentSink[] }) {
    const { board, onSetup } = useFacts();
    return (
        <Contacts title="Heatsinks" add="Add heatsink" where="Part: U5"
            items={sinks.map((sink) => ({ key: sink.component, where: sink.component.slice(sink.component.indexOf(":") + 1), celsius: sink.sink_c, resistance: sink.resistance_k_per_w }))}
            onAdd={(where, sink_c, resistance_k_per_w) => {
                const part = where.trim();
                if (!board?.parts.has(part)) throw new Error(`${part} is not a part on the board.`);
                const component = `${BOARD_ID}:${part}`;
                onSetup((setup) => editSinks(setup, (list) => [...list.filter((item) => item.component !== component), { component, resistance_k_per_w, sink_c }]));
            }}
            onChange={(component, change) => onSetup((setup) => editSinks(setup, (list) => list.map((item) => (item.component === component ? {
                ...item, sink_c: change.celsius ?? item.sink_c, resistance_k_per_w: change.resistance ?? item.resistance_k_per_w,
            } : item))))}
            onRemove={(component) => onSetup((setup) => editSinks(setup, (list) => list.filter((item) => item.component !== component)))} />
    );
}

/** Places held at a temperature through a resistance: mounts and heatsinks. */
function Contacts({ title, add, where, items, onAdd, onChange, onRemove }: {
    title: string;
    add: string;
    where: string;
    items: { key: string; where: string; celsius: number; resistance: number }[];
    /** Throws with the reason when `where` does not name anything on the board. */
    onAdd: (where: string, celsius: number, resistance: number) => void;
    onChange: (key: string, change: { celsius?: number; resistance?: number }) => void;
    onRemove: (key: string) => void;
}) {
    const { canEdit } = useFacts();
    const [adding, setAdding] = useState(false);
    const [text, setText] = useState("");
    const [celsius, setCelsius] = useState<number>();
    const [resistance, setResistance] = useState<number>();
    const complete = text.trim() && celsius !== undefined && resistance !== undefined && resistance >= 0;
    const close = () => { setAdding(false); setText(""); setCelsius(undefined); setResistance(undefined); };
    const save = () => {
        try {
            onAdd(text, celsius!, resistance!);
            close();
        } catch (error) {
            toast.error(error instanceof Error ? error.message : String(error));
        }
    };
    return (
        <div className="space-y-1.5">
            <div className="flex h-6 items-center text-xs text-muted-foreground">
                <span className="flex-1">{title}</span>
                {canEdit && !adding && <Button variant="ghost" size="xs" onClick={() => setAdding(true)}><Plus aria-hidden /> {add}</Button>}
            </div>
            {items.map((item) => (
                <div key={item.key} className="flex items-center gap-1">
                    <span className="min-w-0 flex-1 truncate font-mono text-xs" title={item.where}>{item.where}</span>
                    <NumberInput label={`${item.where} temperature`} value={item.celsius} optional={false} unit="°C" disabled={!canEdit} onCommit={(value) => onChange(item.key, { celsius: value })} />
                    <NumberInput label={`${item.where} resistance`} value={item.resistance} min={0} optional={false} unit="K/W" disabled={!canEdit} onCommit={(value) => onChange(item.key, { resistance: value })} />
                    <Button variant="ghost" size="icon-xs" title="Remove" aria-label={`Remove ${item.where}`} disabled={!canEdit} onClick={() => onRemove(item.key)}><Trash2 aria-hidden /></Button>
                </div>
            ))}
            {adding && (
                <form className="space-y-2 rounded-md border p-2" onSubmit={(event) => { event.preventDefault(); if (complete) save(); }}>
                    <Input className="h-7 font-mono text-xs" aria-label="Where" placeholder={where} value={text} onChange={(event) => setText(event.target.value)} />
                    <div className="flex gap-1">
                        <DraftNumber label="Temperature" unit="°C" disabled={false} placeholder="Held at" onChange={setCelsius} />
                        <DraftNumber label="Resistance" unit="K/W" disabled={false} placeholder="Through" onChange={setResistance} />
                    </div>
                    <div className="flex gap-2">
                        <Button type="submit" size="xs" disabled={!complete}>{add}</Button>
                        <Button type="button" variant="ghost" size="xs" onClick={close}>Cancel</Button>
                    </div>
                </form>
            )}
        </div>
    );
}

// --- the capacitor library ---------------------------------------------------------

function editLibrary(setup: SimSetup, change: (library: LibraryPart[]) => LibraryPart[]): SimSetup {
    const { library, ...rest } = setup;
    const next = change(library ?? []);
    return next.length ? { ...rest, library: next } : rest;
}

function CapacitorLibrary() {
    const { projectId, setup, canEdit, onSetup, missing } = useFacts();
    const [adding, setAdding] = useState(false);
    const [name, setName] = useState("");
    const library = setup.library ?? [];
    return (
        <div data-fact="library">
            <FactSection title="Capacitor library" aside={(
                <>
                    {missing.has("library") && <MissingDot />}
                    {canEdit && !adding && <Button variant="ghost" size="xs" onClick={() => setAdding(true)}><Plus aria-hidden /> Add part</Button>}
                </>
            )}>
                {library.length > 0 && (
                    <ul className="divide-y rounded-md border">{library.map((part) => <LibraryRow key={part.id} part={part} />)}</ul>
                )}
                {!library.length && !adding && <p className="text-xs text-muted-foreground">No parts yet</p>}
                {adding && (
                    <div className="space-y-2 rounded-md border p-2">
                        <Row label="Part number">
                            <Input className="h-7 text-xs" aria-label="Part number" value={name} onChange={(event) => setName(event.target.value)} />
                        </Row>
                        <ModelEditor projectId={projectId} model={null} value="" canEdit={canEdit && !!name.trim()} onModel={(model) => {
                            if (!model) return;
                            onSetup((current) => editLibrary(current, (list) => [...list, { id: slug(name, list.map((item) => item.id)), part: name.trim(), model }]));
                            setName("");
                            setAdding(false);
                        }} />
                        <Button variant="ghost" size="xs" onClick={() => { setName(""); setAdding(false); }}>Cancel</Button>
                    </div>
                )}
            </FactSection>
        </div>
    );
}

function LibraryRow({ part }: { part: LibraryPart }) {
    const { projectId, canEdit, onSetup, focus, missing } = useFacts();
    const prefix = `library/${part.id}/`;
    const wanted = focus?.key.startsWith(prefix) ? focus.seq : null;
    const [open, setOpen] = useState(wanted !== null);
    const [seen, setSeen] = useState(wanted);
    if (wanted !== null && wanted !== seen) {
        setSeen(wanted);
        setOpen(true);
    }
    const change = (edit: (item: LibraryPart) => LibraryPart) =>
        onSetup((setup) => editLibrary(setup, (list) => list.map((item) => (item.id === part.id ? edit(item) : item))));
    return (
        <li>
            <Collapsible open={open} onOpenChange={setOpen}>
                <CollapsibleTrigger asChild>
                    <button type="button" className="flex w-full items-center gap-2 px-2 py-1.5 text-left text-xs hover:bg-muted">
                        <ChevronRight className={cn("size-3 shrink-0 text-muted-foreground transition-transform", open && "rotate-90")} aria-hidden />
                        <span className="min-w-0 flex-1 truncate font-medium">{part.part}</span>
                        <span className="truncate text-muted-foreground">{modelLabel(part.model)}</span>
                        {[...missing].some((key) => key.startsWith(prefix)) && <MissingDot />}
                    </button>
                </CollapsibleTrigger>
                <CollapsibleContent className="space-y-2 border-t bg-muted/30 p-2">
                    <TextRow label="Part number" value={part.part} onCommit={(text) => text && change((item) => ({ ...item, part: text }))} />
                    <FactNumber label="Voltage rating" keys={[`${prefix}max_voltage_v`]} unit="V" min={0} />
                    <ModelEditor key={JSON.stringify(part.model.ac)} projectId={projectId} model={part.model} value="" canEdit={canEdit} removable={false}
                        onModel={(model) => model && change((item) => ({ ...item, model: { ...model, ...(item.model.derating ? { derating: item.model.derating } : {}) } }))} />
                    <MoreFacts title="Footprints, cost and area" facts={[`${prefix}cost`, `${prefix}area_mm2`]}>
                        <TextRow label="Footprints" value={(part.footprints ?? []).join(", ")} onCommit={(text) => change(({ footprints: _old, ...item }) => {
                            const footprints = text.split(",").map((name) => name.trim()).filter(Boolean);
                            return footprints.length ? { ...item, footprints } : item;
                        })} />
                        <FactNumber label="Cost" keys={[`${prefix}cost`]} unit="each" min={0} />
                        <FactNumber label="Board area" keys={[`${prefix}area_mm2`]} unit="mm²" min={0} />
                    </MoreFacts>
                    {canEdit && (
                        <Button variant="ghost" size="xs" onClick={() => onSetup((setup) => withoutFacts(editLibrary(setup, (list) => list.filter((item) => item.id !== part.id)), prefix))}>
                            <Trash2 aria-hidden /> Remove part
                        </Button>
                    )}
                </CollapsibleContent>
            </Collapsible>
        </li>
    );
}

function TextRow({ label, value, onCommit }: { label: string; value: string; onCommit: (text: string) => void }) {
    const { canEdit } = useFacts();
    return (
        <Row label={label}>
            <Input key={value} className="h-7 text-xs" aria-label={label} defaultValue={value} disabled={!canEdit} placeholder="Not set"
                onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }}
                onBlur={(event) => { const text = event.target.value.trim(); if (text !== value) onCommit(text); }} />
        </Row>
    );
}
