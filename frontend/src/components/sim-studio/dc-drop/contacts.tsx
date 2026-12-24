import { useState, type ReactNode } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import type { ComponentSink, SimSetup, ThermalMount } from "../types";

import { BOARD_ID } from "./board-index";
import { useFacts } from "./fact-context";
import { AddForm, Choice, DraftNumber, DraftText, FACT_LIST, FactItem, ListSection, NumberInput, Row } from "./fact-fields";
import { slug } from "./power-tree-model";
import { regionOf, regionText, screwRegion, withEnvironment } from "./thermal-model";

/** Places held at a temperature: the board's mounts and the parts' heatsinks. */

const MM = 1e3;
/** Of a contact by area: K·cm²/W, as gap pads are sold, for the contract's K·m²/W. */
const CM2 = 1e4;

const editMounts = (setup: SimSetup, change: (mounts: ThermalMount[]) => ThermalMount[]) => withEnvironment(setup, ({ mounts, ...value }) => {
    const next = change(mounts ?? []);
    return next.length ? { ...value, mounts: next } : value;
});
const editSinks = (setup: SimSetup, change: (sinks: ComponentSink[]) => ComponentSink[]) => withEnvironment(setup, ({ attachments, ...value }) => {
    const next = change(attachments ?? []);
    return next.length ? { ...value, attachments: next } : value;
});

type MountKind = "screws" | "area";
const MOUNT_KINDS: [MountKind, string][] = [["screws", "Screws"], ["area", "Parts or pads"]];

export function Mounts({ mounts }: { mounts: ThermalMount[] }) {
    const { onSetup } = useFacts();
    return (
        <ListSection title="Mounts" noun="mount" empty={!mounts.length} form={(close) => <NewMount onClose={close} />}>
            <ul className={FACT_LIST}>
                {mounts.map((mount) => (
                    <MountItem key={mount.id} mount={mount}
                        onChange={(edit) => onSetup((setup) => editMounts(setup, (list) => list.map((item) => (item.id === mount.id ? edit(item) : item))))}
                        onRemove={() => onSetup((setup) => editMounts(setup, (list) => list.filter((item) => item.id !== mount.id)))} />
                ))}
            </ul>
        </ListSection>
    );
}

function MountItem({ mount, onChange, onRemove }: { mount: ThermalMount; onChange: (edit: (mount: ThermalMount) => ThermalMount) => void; onRemove: () => void }) {
    const { canEdit } = useFacts();
    const { holes } = mount.region;
    return (
        <Held where={regionText(mount.region)} noun="mount" celsius={mount.temperature_c} resistance={mount.resistance_k_per_w} onRemove={onRemove}
            onCelsius={(temperature_c) => onChange((item) => ({ ...item, temperature_c }))} onResistance={(resistance_k_per_w) => onChange((item) => ({ ...item, resistance_k_per_w }))}>
            {holes && (
                <Row label="Head diameter" wide>
                    <NumberInput label="Screw head or standoff diameter" value={holes[0].contact_diameter_m} scale={MM} min={0} optional={false} unit="mm" disabled={!canEdit}
                        onCommit={(contact_diameter_m) => onChange((item) => ({ ...item, region: { ...item.region, holes: item.region.holes?.map((hole) => ({ ...hole, contact_diameter_m: contact_diameter_m! })) } }))} />
                </Row>
            )}
            <Row label="Gap pad" wide>
                <NumberInput label="Contact resistance by area" value={mount.contact_k_m2_per_w} scale={CM2} min={0} unit="K·cm²/W" disabled={!canEdit} placeholder="None"
                    onCommit={(contact_k_m2_per_w) => onChange(({ contact_k_m2_per_w: _old, ...item }) => (contact_k_m2_per_w === undefined ? item : { ...item, contact_k_m2_per_w }))} />
            </Row>
        </Held>
    );
}

export function Heatsinks({ sinks }: { sinks: ComponentSink[] }) {
    const { onSetup } = useFacts();
    const change = (component: string, next: Partial<ComponentSink>) => onSetup((setup) => editSinks(setup, (list) => list.map((item) => (item.component === component ? { ...item, ...next } : item))));
    return (
        <ListSection title="Heatsinks" noun="heatsink" empty={!sinks.length} form={(close) => <NewHeatsink onClose={close} />}>
            <ul className={FACT_LIST}>
                {sinks.map(({ component, sink_c, resistance_k_per_w }) => (
                    <Held key={component} where={component.slice(component.indexOf(":") + 1)} noun="heatsink" celsius={sink_c} resistance={resistance_k_per_w}
                        onCelsius={(value) => change(component, { sink_c: value })} onResistance={(value) => change(component, { resistance_k_per_w: value })}
                        onRemove={() => onSetup((setup) => editSinks(setup, (list) => list.filter((item) => item.component !== component)))} />
                ))}
            </ul>
        </ListSection>
    );
}

/** One place held at a temperature through a resistance. */
function Held({ where, noun, celsius, resistance, children, onCelsius, onResistance, onRemove }: {
    where: string;
    noun: string;
    celsius: number;
    resistance: number;
    children?: ReactNode;
    onCelsius: (value: number) => void;
    onResistance: (value: number) => void;
    onRemove: () => void;
}) {
    const { canEdit } = useFacts();
    return (
        <FactItem name={where} title={where} summary={`${celsius} °C · ${resistance} K/W`}>
            <Row label="Held at" wide><NumberInput label={`${where} temperature`} value={celsius} optional={false} unit="°C" disabled={!canEdit} onCommit={(value) => onCelsius(value!)} /></Row>
            <Row label="Resistance" wide><NumberInput label={`${where} resistance`} value={resistance} min={0} optional={false} unit="K/W" disabled={!canEdit} onCommit={(value) => onResistance(value!)} /></Row>
            {children}
            {canEdit && <Button variant="ghost" size="xs" className="-ml-2" onClick={onRemove}><Trash2 aria-hidden /> Remove {noun}</Button>}
        </FactItem>
    );
}

function NewMount({ onClose }: { onClose: () => void }) {
    const { board, onSetup } = useFacts();
    const [kind, setKind] = useState<MountKind>("screws");
    const [head, setHead] = useState<number>();
    const screws = kind === "screws";
    return (
        <NewHeld noun="mount" label={screws ? "Holes" : "Parts or pads"} example={screws ? "H1, H2" : "U5, J3.1"} ready={!screws || !!head} onClose={onClose}
            before={<Row label="Held by" wide><Choice label="Held by" value={kind} options={MOUNT_KINDS} disabled={false} onChange={setKind} /></Row>}
            after={screws && <Row label="Head diameter" wide><DraftNumber label="Screw head or standoff diameter" scale={MM} unit="mm" disabled={false} onChange={setHead} /></Row>}
            onAdd={(where, temperature_c, resistance_k_per_w) => {
                const region = screws ? screwRegion(where, board, head!) : regionOf(where, board);
                onSetup((setup) => editMounts(setup, (list) => [...list, { id: slug("mount", list.map((item) => item.id)), region, temperature_c, resistance_k_per_w }]));
            }} />
    );
}

function NewHeatsink({ onClose }: { onClose: () => void }) {
    const { board, onSetup } = useFacts();
    return (
        <NewHeld noun="heatsink" label="Part" example="U5" onClose={onClose} onAdd={(where, sink_c, resistance_k_per_w) => {
            if (!board?.parts.has(where)) throw new Error(`${where} is not a part on the board.`);
            const component = `${BOARD_ID}:${where}`;
            onSetup((setup) => editSinks(setup, (list) => [...list.filter((item) => item.component !== component), { component, resistance_k_per_w, sink_c }]));
        }} />
    );
}

function NewHeld({ noun, label, example, before, after, ready = true, onAdd, onClose }: {
    noun: string;
    label: string;
    example: string;
    /** Further fields round the place's name, and whether they are filled in. */
    before?: ReactNode;
    after?: ReactNode;
    ready?: boolean;
    /** Throws with the reason when `where` does not name anything on the board. */
    onAdd: (where: string, celsius: number, resistance: number) => void;
    onClose: () => void;
}) {
    const [where, setWhere] = useState("");
    const [celsius, setCelsius] = useState<number>();
    const [resistance, setResistance] = useState<number>();
    const complete = ready && !!where.trim() && celsius !== undefined && resistance !== undefined && resistance >= 0;
    return (
        <AddForm noun={noun} complete={complete} onClose={onClose} onAdd={() => {
            try {
                onAdd(where.trim(), celsius!, resistance!);
                onClose();
            } catch (error) {
                toast.error(error instanceof Error ? error.message : String(error));
            }
        }}>
            {before}
            <Row label={label} wide><DraftText label={label} placeholder={example} value={where} mono onChange={setWhere} /></Row>
            {after}
            <Row label="Held at" wide><DraftNumber label="Temperature" unit="°C" disabled={false} onChange={setCelsius} /></Row>
            <Row label="Resistance" wide><DraftNumber label="Resistance" unit="K/W" disabled={false} onChange={setResistance} /></Row>
        </AddForm>
    );
}
