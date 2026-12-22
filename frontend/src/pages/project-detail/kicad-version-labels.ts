interface SavedWith {
    /** Distinct KiCad versions, oldest first. */
    versions: string[];
    /** Committed file formats of the documents whose KiCad version is not known. */
    formats: number[];
}

export interface ProjectKicadVersions {
    pcb: SavedWith | null;
    schematic: SavedWith | null;
}

/** `KiCad 9.0, 10.0`; a file format is named as one, never as a version. */
function savedWithText({ versions, formats }: SavedWith): string {
    return [
        versions.length ? `KiCad ${versions.join(", ")}` : "",
        formats.length ? `file format ${formats.join(", ")}` : "",
    ].filter(Boolean).join(" + ") || "KiCad version unknown";
}

/** One label when the PCB and the schematic were saved by the same KiCad version, else one for each. */
export function kicadVersionLabels({ pcb, schematic }: ProjectKicadVersions): string[] {
    if (pcb && schematic && !pcb.formats.length && !schematic.formats.length && pcb.versions.length
        && pcb.versions.join() === schematic.versions.join()) {
        return [savedWithText(pcb)];
    }
    return [
        pcb && `PCB: ${savedWithText(pcb)}`,
        schematic && `Schematic: ${savedWithText(schematic)}`,
    ].filter((label): label is string => Boolean(label));
}
