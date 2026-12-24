import { useState, type ReactNode } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import type { ComponentSink, SimSetup, ThermalMount } from "../types";

import { BOARD_ID } from "./board-index";
import { useFacts } from "./fact-context";
import { Choice, DraftNumber, NumberInput } from "./fact-fields";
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
    const { board, canEdit, onSetup } = useFacts();
    const [kind, setKind] = useState<MountKind>("screws");
    const [head, setHead] = useState<number>();
    const change = (id: string, edit: (mount: ThermalMount) => ThermalMount) =>
        onSetup((setup) => editMounts(setup, (list) => list.map((item) => (item.id === id ? edit(item) : item))));
    return (
        <Contacts title="Mounts" add="Add mount" where={kind === "screws" ? "Holes: H1, H2" : "Parts or pads: U5, J3.1"}
            items={mounts.map((mount) => ({
                key: mount.id, where: regionText(mount.region), celsius: mount.temperature_c, resistance: mount.resistance_k_per_w,
                more: <MountMore mount={mount} disabled={!canEdit} onChange={(edit) => change(mount.id, edit)} />,
            }))}
            ready={kind === "area" || !!head}
            form={(
                <>
                    <Choice label="Held by" value={kind} options={MOUNT_KINDS} disabled={false} onChange={setKind} />
                    {kind === "screws" && <DraftNumber label="Screw head or standoff diameter" scale={MM} unit="mm" disabled={false} placeholder="Head diameter" onChange={setHead} />}
                </>
            )}
            onAdd={(where, temperature_c, resistance_k_per_w) => {
                const region = kind === "screws" ? screwRegion(where, board, head!) : regionOf(where, board);
                onSetup((setup) => editMounts(setup, (list) => [...list, { id: slug("mount", list.map((item) => item.id)), region, temperature_c, resistance_k_per_w }]));
                setHead(undefined);
            }}
            onChange={(id, next) => change(id, (item) => ({
                ...item, temperature_c: next.celsius ?? item.temperature_c, resistance_k_per_w: next.resistance ?? item.resistance_k_per_w,
            }))}
            onRemove={(id) => onSetup((setup) => editMounts(setup, (list) => list.filter((item) => item.id !== id)))} />
    );
}

/** The contact itself: what presses on the board, and what lies between. */
function MountMore({ mount, disabled, onChange }: { mount: ThermalMount; disabled: boolean; onChange: (edit: (mount: ThermalMount) => ThermalMount) => void }) {
    const { holes } = mount.region;
    const field = "grid grid-cols-[1fr_7rem] items-center gap-2 pl-3 text-xs text-muted-foreground";
    return (
        <>
            {holes && (
                <div className={field}>
                    Head diameter
                    <NumberInput label="Screw head or standoff diameter" value={holes[0].contact_diameter_m} scale={MM} min={0} optional={false} unit="mm" disabled={disabled}
                        onCommit={(contact_diameter_m) => onChange((item) => ({ ...item, region: { ...item.region, holes: item.region.holes?.map((hole) => ({ ...hole, contact_diameter_m: contact_diameter_m! })) } }))} />
                </div>
            )}
            <div className={field}>
                Gap pad, K·cm²/W
                <NumberInput label="Contact resistance by area" value={mount.contact_k_m2_per_w} scale={CM2} min={0} unit="" disabled={disabled} placeholder="None"
                    onCommit={(contact_k_m2_per_w) => onChange(({ contact_k_m2_per_w: _old, ...item }) => (contact_k_m2_per_w === undefined ? item : { ...item, contact_k_m2_per_w }))} />
            </div>
        </>
    );
}

export function Heatsinks({ sinks }: { sinks: ComponentSink[] }) {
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

function Contacts({ title, add, where, items, form, ready = true, onAdd, onChange, onRemove }: {
    title: string;
    add: string;
    where: string;
    items: { key: string; where: string; celsius: number; resistance: number; more?: ReactNode }[];
    /** Further fields of the form that adds one, and whether they are filled in. */
    form?: ReactNode;
    ready?: boolean;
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
    const complete = ready && text.trim() && celsius !== undefined && resistance !== undefined && resistance >= 0;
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
                <div key={item.key} className="space-y-1">
                    <div className="flex items-center gap-1">
                        <span className="min-w-0 flex-1 truncate font-mono text-xs" title={item.where}>{item.where}</span>
                        <NumberInput label={`${item.where} temperature`} value={item.celsius} optional={false} unit="°C" disabled={!canEdit} onCommit={(value) => onChange(item.key, { celsius: value })} />
                        <NumberInput label={`${item.where} resistance`} value={item.resistance} min={0} optional={false} unit="K/W" disabled={!canEdit} onCommit={(value) => onChange(item.key, { resistance: value })} />
                        <Button variant="ghost" size="icon-xs" title="Remove" aria-label={`Remove ${item.where}`} disabled={!canEdit} onClick={() => onRemove(item.key)}><Trash2 aria-hidden /></Button>
                    </div>
                    {item.more}
                </div>
            ))}
            {adding && (
                <form className="space-y-2 rounded-md border p-2" onSubmit={(event) => { event.preventDefault(); if (complete) save(); }}>
                    {form}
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
