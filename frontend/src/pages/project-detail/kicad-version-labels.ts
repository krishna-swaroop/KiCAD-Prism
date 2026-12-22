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

type FormatReleases = Readonly<Record<number, string>>;

/**
 * The KiCad release that writes each `(version N)`: every patch release of a
 * major version writes the same one (`SEXPR_BOARD_FILE_VERSION` and
 * `SEXPR_SCHEMATIC_FILE_VERSION` in KiCad's release tags). A number not listed
 * here is a development build's.
 */
const PCB_FORMATS: FormatReleases = {
    20171130: "5",
    20211014: "6",
    20221018: "7",
    20240108: "8",
    20241229: "9",
    20260206: "10",
};
const SCHEMATIC_FORMATS: FormatReleases = {
    20211123: "6",
    20230121: "7",
    20231120: "8",
    20250114: "9",
    20260306: "10",
};

function formatText(format: number, releases: FormatReleases): string {
    return releases[format] ? `KiCad ${releases[format]} file format` : `file format ${format}`;
}

/** `KiCad 9.0, 10.0`; a file format is named as one, never as the version that saved the file. */
function savedWithText({ versions, formats }: SavedWith, releases: FormatReleases): string {
    return [
        versions.length ? `KiCad ${versions.join(", ")}` : "",
        ...formats.map((format) => formatText(format, releases)),
    ].filter(Boolean).join(" + ") || "KiCad version unknown";
}

/** One label when the PCB and the schematic say the same, else one for each. */
export function kicadVersionLabels({ pcb, schematic }: ProjectKicadVersions): string[] {
    const pcbText = pcb && savedWithText(pcb, PCB_FORMATS);
    const schematicText = schematic && savedWithText(schematic, SCHEMATIC_FORMATS);
    if (pcbText && pcbText === schematicText) return [pcbText];
    return [
        pcbText && `PCB: ${pcbText}`,
        schematicText && `Schematic: ${schematicText}`,
    ].filter((label): label is string => Boolean(label));
}
