import type { FactSource, Provenance, SimSetup } from "../types";

/**
 * The power tree's facts by name. A fact's key is its provenance key,
 * `<collection>/<id>/<field>` (`rails/3v3/limits/ripple_pct`, `loads/u7/step`,
 * `part_facts/main:U5/dissipation_w`), or `limits/<field>` and
 * `thermal_environment` for the board, so a value and where it came from are
 * read and written together.
 */

const LISTS = ["rails", "sources", "loads", "converters", "library"] as const;
type ListName = (typeof LISTS)[number];
const isList = (name: string): name is ListName => (LISTS as readonly string[]).includes(name);

export const FACT_SOURCES: Record<FactSource, string> = {
    user: "User", datasheet: "Datasheet", measurement: "Measured", "vendor-tool": "Vendor tool", project: "Project", assumed: "Assumed",
};

type Json = Record<string, unknown>;

/** The object that holds a fact and the path to it from there. */
function locate(setup: SimSetup, key: string): { owner: Json | undefined; path: string[] } {
    const [collection, id, ...rest] = key.split("/");
    if (isList(collection) && rest.length) {
        const item = (setup[collection] as { id: string }[] | undefined)?.find((entry) => entry.id === id);
        return { owner: item as unknown as Json | undefined, path: rest };
    }
    return { owner: setup as unknown as Json, path: key.split("/") };
}

export function factAt(setup: SimSetup, key: string): unknown {
    const { owner, path } = locate(setup, key);
    return path.reduce<unknown>((value, name) => (value as Json | undefined)?.[name], owner);
}

/** Write a fact in place; an object left empty by a removal goes too. */
function assign(owner: Json, path: string[], value: unknown) {
    const [name, ...rest] = path;
    if (!rest.length) {
        if (value === undefined) delete owner[name];
        else owner[name] = value;
        return;
    }
    const inner = (owner[name] ?? {}) as Json;
    assign(inner, rest, value);
    if (Object.keys(inner).length) owner[name] = inner;
    else delete owner[name];
}

/** Set a fact on a setup being edited, with where it came from (`undefined` removes both). */
export function putFact(setup: SimSetup, key: string, value: unknown, provenance: Provenance = { source: "user" }): void {
    const { owner, path } = locate(setup, key);
    if (!owner) throw new Error(`Nothing called ${key.split("/").slice(0, 2).join("/")} in this setup.`);
    assign(owner, path, value);
    putProvenance(setup, key, value === undefined ? undefined : provenance);
}

export function putProvenance(setup: SimSetup, key: string, provenance: Provenance | undefined): void {
    const next = { ...setup.provenance };
    if (provenance) next[key] = provenance;
    else delete next[key];
    if (Object.keys(next).length) setup.provenance = next;
    else delete setup.provenance;
}

/** The setup with one fact set. */
export function withFact(setup: SimSetup, key: string, value: unknown, provenance?: Provenance): SimSetup {
    const next = structuredClone(setup);
    putFact(next, key, value, provenance);
    return next;
}

/** The setup with a current said not to change: no step, and who said so. */
export function withSteadyCurrent(setup: SimSetup, key: string): SimSetup {
    const next = withFact(setup, key, undefined);
    putProvenance(next, key, { source: "user" });
    return next;
}

/** Whether someone said a current does not change, instead of nobody having said how it does. */
export const isSteady = (setup: SimSetup, key: string): boolean => factAt(setup, key) === undefined && setup.provenance?.[key] !== undefined;

/** The setup with the same fact set at several keys (like parts share a datasheet). */
export function withFacts(setup: SimSetup, keys: string[], value: unknown, provenance?: Provenance): SimSetup {
    const next = structuredClone(setup);
    for (const key of keys) putFact(next, key, value, provenance);
    return next;
}

/** The setup with where the values at `keys` came from; keys nobody answered are left alone. */
export function withSourceOf(setup: SimSetup, keys: string[], provenance: Provenance): SimSetup {
    const next = structuredClone(setup);
    for (const key of keys) if (factAt(next, key) !== undefined || isSteady(next, key)) putProvenance(next, key, provenance);
    return next;
}

/** The setup without the provenance of anything under `prefix` (`loads/u7/`). */
export function withoutFacts(setup: SimSetup, prefix: string): SimSetup {
    if (!setup.provenance) return setup;
    const { provenance, ...rest } = setup;
    const kept = Object.fromEntries(Object.entries(provenance).filter(([key]) => !key.startsWith(prefix)));
    return Object.keys(kept).length ? { ...rest, provenance: kept } : rest;
}

/** Provenance of everything under `prefix`, by the rest of its key. */
export function provenanceUnder(setup: SimSetup, prefix: string): Record<string, Provenance> {
    return Object.fromEntries(Object.entries(setup.provenance ?? {}).flatMap(([key, value]) =>
        (key.startsWith(prefix) ? [[key.slice(prefix.length), value]] : [])));
}
