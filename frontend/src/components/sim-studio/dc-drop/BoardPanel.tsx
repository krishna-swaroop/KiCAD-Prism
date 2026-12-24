import { useState } from "react";
import { Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";

import { ModelEditor } from "../pi/model-editor";
import { modelLabel } from "../pi/site-models";
import type { FaceBoundary, LibraryPart, SimSetup, ThermalEnvironment } from "../types";

import { Heatsinks, Mounts } from "./contacts";
import { useFacts } from "./fact-context";
import { Choice, DraftNumber, DraftText, FACT_LIST, FactItem, FactNumber, FactSection, ListSection, MissingDot, MoreFacts, NumberInput, Row, SourceTag, TextInput } from "./fact-fields";
import { PhasesSection } from "./phases";
import { slug } from "./power-tree-model";
import { AXES, convectionOf, COOLINGS, draftOf, newEnvironment, putEnvironment, withEnvironment, type Cooling, type CoolingDraft } from "./thermal-model";
import { withoutFacts } from "./tree-facts";

/** What belongs to the whole board: its limits, the capacitors a proposal may use, and how it loses heat. */
export function BoardPanel() {
    const environment = useFacts().setup.thermal_environment;
    return (
        <div className="space-y-3 p-3">
            <FactSection title="Limits">
                <FactNumber label="Current density" keys={["limits/current_density_a_per_mm2"]} unit="A/mm²" min={0} />
                <FactNumber label="Via current" keys={["limits/via_current_a"]} unit="A" min={0} />
                <FactNumber label="Board temperature" keys={["limits/board_c"]} unit="°C" />
            </FactSection>
            <Surroundings />
            {environment && <Mounts mounts={environment.mounts ?? []} />}
            {environment && <Heatsinks sinks={environment.attachments ?? []} />}
            <PhasesSection />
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
        <FactSection title="Surroundings" fact={ENVIRONMENT} aside={missing.has(ENVIRONMENT) ? <MissingDot /> : environment && <SourceTag keys={[ENVIRONMENT]} />}>
            {environment ? <EnvironmentFields environment={environment} /> : <NewEnvironment />}
        </FactSection>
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
            <MoreFacts title="Edges and radiation" facts={[`${ENVIRONMENT}/top/emissivity`, `${ENVIRONMENT}/bottom/emissivity`, `${ENVIRONMENT}/edges`]}>
                <FactNumber label="Emissivity, top" keys={[`${ENVIRONMENT}/top/emissivity`]} unit="0–1" min={0} max={1} />
                <FactNumber label="Emissivity, bottom" keys={[`${ENVIRONMENT}/bottom/emissivity`]} unit="0–1" min={0} max={1} />
                <Row label="Radiates to">
                    <NumberInput label="Temperature of the surfaces around" value={environment.surroundings_c} unit="°C" disabled={!canEdit} placeholder={String(environment.ambient_c)}
                        onCommit={(surroundings_c) => change(({ surroundings_c: _old, ...value }) => (surroundings_c === undefined ? value : { ...value, surroundings_c }))} />
                </Row>
                <Face name="edges" label="Edges" face={environment.edges} vacuum={environment.medium === "vacuum"} />
                {environment.edges && <FactNumber label="Emissivity, edges" keys={[`${ENVIRONMENT}/edges/emissivity`]} unit="0–1" min={0} max={1} />}
            </MoreFacts>
        </>
    );
}

/** One face's cooling: saved as soon as it is complete. */
function Face({ name, label, face, vacuum }: { name: "top" | "bottom" | "edges"; label: string; face: FaceBoundary | undefined; vacuum: boolean }) {
    const { onSetup } = useFacts();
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
    // The edges may be left out; the two faces may not.
    const follow = name === "edges" ? () => {
        setDraft({});
        onSetup((setup) => withoutFacts(withEnvironment(setup, ({ edges: _old, ...value }) => value), `${ENVIRONMENT}/edges/`));
    } : undefined;
    return <CoolingFields label={label} draft={draft} onFollow={follow} onChange={change} />;
}

const FOLLOW = "follow";
const COOLING_OPTIONS = Object.entries(COOLINGS) as [Cooling, string][];

/** `onFollow` cools it as the top. */
function CoolingFields({ label, draft, onFollow, onChange }: { label: string; draft: CoolingDraft; onFollow?: () => void; onChange: (draft: CoolingDraft) => void }) {
    const { canEdit } = useFacts();
    const { cooling } = draft;
    return (
        <>
            <Row label={label}>
                <Choice<Cooling | typeof FOLLOW> label={`${label} cooling`} value={cooling ?? (onFollow && FOLLOW)} options={onFollow ? [[FOLLOW, "As the top"], ...COOLING_OPTIONS] : COOLING_OPTIONS} disabled={!canEdit}
                    onChange={(next) => (next === FOLLOW ? onFollow?.() : onChange({ cooling: next }))} />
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

// --- the capacitor library ---------------------------------------------------------

function editLibrary(setup: SimSetup, change: (library: LibraryPart[]) => LibraryPart[]): SimSetup {
    const { library, ...rest } = setup;
    const next = change(library ?? []);
    return next.length ? { ...rest, library: next } : rest;
}

function CapacitorLibrary() {
    const library = useFacts().setup.library ?? [];
    return (
        <ListSection title="Capacitor library" noun="part" fact="library" empty={!library.length} form={(close) => <NewPart onClose={close} />}>
            <ul className={FACT_LIST}>{library.map((part) => <LibraryItem key={part.id} part={part} />)}</ul>
        </ListSection>
    );
}

function NewPart({ onClose }: { onClose: () => void }) {
    const { projectId, canEdit, onSetup } = useFacts();
    const [name, setName] = useState("");
    return (
        <div className="space-y-2 rounded-md border p-2">
            <Row label="Part number" wide><DraftText label="Part number" value={name} onChange={setName} /></Row>
            <ModelEditor projectId={projectId} model={null} value="" canEdit={canEdit && !!name.trim()} onModel={(model) => {
                if (!model) return;
                onSetup((current) => editLibrary(current, (list) => [...list, { id: slug(name, list.map((item) => item.id)), part: name.trim(), model }]));
                onClose();
            }} />
            <Button variant="ghost" size="xs" onClick={onClose}>Cancel</Button>
        </div>
    );
}

function LibraryItem({ part }: { part: LibraryPart }) {
    const { projectId, canEdit, onSetup } = useFacts();
    const prefix = `library/${part.id}/`;
    const change = (edit: (item: LibraryPart) => LibraryPart) =>
        onSetup((setup) => editLibrary(setup, (list) => list.map((item) => (item.id === part.id ? edit(item) : item))));
    return (
        <FactItem name={part.part} summary={modelLabel(part.model)} holds={(key) => key.startsWith(prefix)}>
            <Row label="Part number"><TextInput label="Part number" value={part.part} disabled={!canEdit} onCommit={(text) => text && change((item) => ({ ...item, part: text }))} /></Row>
            <FactNumber label="Voltage rating" keys={[`${prefix}max_voltage_v`]} unit="V" min={0} />
            <ModelEditor key={JSON.stringify(part.model.ac)} projectId={projectId} model={part.model} value="" canEdit={canEdit} removable={false}
                onModel={(model) => model && change((item) => ({ ...item, model: { ...model, ...(item.model.derating ? { derating: item.model.derating } : {}) } }))} />
            <MoreFacts title="Footprints, cost and area" facts={[`${prefix}cost`, `${prefix}area_mm2`]}>
                <Row label="Footprints">
                    <TextInput label="Footprints" value={(part.footprints ?? []).join(", ")} disabled={!canEdit} onCommit={(text) => change(({ footprints: _old, ...item }) => {
                        const footprints = text.split(",").map((name) => name.trim()).filter(Boolean);
                        return footprints.length ? { ...item, footprints } : item;
                    })} />
                </Row>
                <FactNumber label="Cost" keys={[`${prefix}cost`]} unit="each" min={0} />
                <FactNumber label="Board area" keys={[`${prefix}area_mm2`]} unit="mm²" min={0} />
            </MoreFacts>
            {canEdit && (
                <Button variant="ghost" size="xs" className="-ml-2" onClick={() => onSetup((setup) => withoutFacts(editLibrary(setup, (list) => list.filter((item) => item.id !== part.id)), prefix))}>
                    <Trash2 aria-hidden /> Remove part
                </Button>
            )}
        </FactItem>
    );
}
