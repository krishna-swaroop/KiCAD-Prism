import type { SchematicNetclassMembers } from "@/types/ecad-viewer";
import type { PrismSemanticIndex, SemanticSchematicRef } from "@/types/prism-selection";

/**
 * Which schematic items are in which netclass, per sheet instance, for the
 * schematic viewer's netclass styling (ADR amendment S). Wires, bus entries,
 * labels, flags, junctions and sheet entries of every net (with or without
 * pins) and every bus wire, grouped by the net's effective class. Default and
 * unclassed items are left out: the viewer puts them in Default itself.
 */
export function schematicNetClasses(index: PrismSemanticIndex | null): SchematicNetclassMembers[] {
    if (!index) return [];
    const byClass = new Map<string, Map<string, string[]>>();
    const add = (netClass: string | undefined, sheetPath: string | undefined, uuids: readonly string[]) => {
        if (!netClass || netClass === "Default" || !sheetPath || !uuids.length) return;
        let pages = byClass.get(netClass);
        if (!pages) byClass.set(netClass, (pages = new Map()));
        let items = pages.get(sheetPath);
        if (!items) pages.set(sheetPath, (items = []));
        items.push(...uuids);
    };
    const addRefs = (netClass: string | undefined, refs: readonly SemanticSchematicRef[] | undefined) => {
        for (const ref of refs ?? []) add(netClass, ref.sheetInstancePath, styledItems(ref));
    };

    for (const net of index.nets) addRefs(net.netClass, net.schematicRefs);
    for (const net of index.pinlessNets ?? []) addRefs(net.netClass, net.schematicRefs);
    for (const bus of index.buses ?? []) {
        if (bus.kind === "bus" && bus.sourceUuid) add(bus.netClass, bus.sheetInstancePath, [bus.sourceUuid]);
    }

    return [...byClass].map(([netClass, pages]) => ({
        netClass,
        pages: [...pages].map(([sheetPath, uuids]) => ({ sheetPath, uuids })),
    }));
}

/** The items a netclass styles; pins draw in their symbol's colours. */
function styledItems(ref: SemanticSchematicRef): string[] {
    return [
        ...(ref.wireUuids ?? []),
        ...(ref.busEntryUuids ?? []),
        ...(ref.labelUuids ?? []),
        ...(ref.flagUuids ?? []),
        ...(ref.junctionUuids ?? []),
    ];
}
