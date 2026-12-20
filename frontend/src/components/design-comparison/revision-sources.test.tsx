import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useRevisionSources } from "./revision-sources";

const SHEETS = Array.from({ length: 12 }, (_, index) => `Subsheets/s${index}.kicad_sch`);
const FILES = [
    { filename: "main.kicad_sch", path: "main.kicad_sch" },
    ...SHEETS.map((path) => ({ filename: path.split("/").pop()!, path })),
];

function serve(subsheets: (url: URL) => Response) {
    const paths: string[] = [];
    vi.stubGlobal("fetch", vi.fn(async (input: string | URL | Request) => {
        const url = new URL(String(input), "http://prism.test");
        paths.push(url.pathname);
        if (url.pathname.endsWith("/viewer/support-files")) {
            return new Response(JSON.stringify({ files: [] }), { status: 200 });
        }
        if (url.pathname.endsWith("/schematic/subsheets")) return subsheets(url);
        return new Response(`(asset ${decodeURIComponent(url.pathname.split("/asset/")[1] ?? "")})`, { status: 200 });
    }));
    return paths;
}

afterEach(() => vi.unstubAllGlobals());

describe("useRevisionSources sheet loading", () => {
    it("reads every sheet below the root from one subsheets request", async () => {
        const paths = serve(() => new Response(JSON.stringify({
            files: SHEETS.map((name) => ({ name, url: `/asset/${name}`, content: `(inline ${name})` })),
        }), { status: 200 }));
        const { result } = renderHook(() => useRevisionSources("p-batch", "schematic", "c1", FILES));
        await waitFor(() => expect(result.current.loading).toBe(false));

        expect(paths.filter((path) => path.includes("/asset/"))).toHaveLength(1);
        expect(paths.filter((path) => path.endsWith("/schematic/subsheets"))).toHaveLength(1);
        expect(result.current.sources.map((source) => source.filename)).toEqual(["main.kicad_sch", ...SHEETS]);
        expect(result.current.sources[3].content).toBe(`(inline ${SHEETS[2]})`);
    });

    it("reads a sheet the subsheets answer left out on its own", async () => {
        const paths = serve(() => new Response(JSON.stringify({
            files: SHEETS.slice(1).map((name) => ({ name, url: `/asset/${name}`, content: "(inline)" })),
        }), { status: 200 }));
        const { result } = renderHook(() => useRevisionSources("p-gap", "schematic", "c1", FILES));
        await waitFor(() => expect(result.current.loading).toBe(false));

        expect(paths.filter((path) => path.includes("/asset/"))).toHaveLength(2);
        expect(result.current.sources.find((source) => source.filename === SHEETS[0])?.content)
            .toBe(`(asset ${SHEETS[0]})`);
    });

    it("falls back to one request per sheet when the subsheets request fails", async () => {
        const paths = serve(() => new Response("down", { status: 503 }));
        const { result } = renderHook(() => useRevisionSources("p-down", "schematic", "c1", FILES));
        await waitFor(() => expect(result.current.loading).toBe(false));

        expect(paths.filter((path) => path.includes("/asset/"))).toHaveLength(FILES.length);
        expect(result.current.sources).toHaveLength(FILES.length);
    });

    it("never asks for subsheets for a board", async () => {
        const paths = serve(() => new Response("{}", { status: 200 }));
        const { result } = renderHook(() => useRevisionSources("p-pcb", "pcb", "c1", [
            { filename: "board.kicad_pcb", path: "board.kicad_pcb" },
        ]));
        await waitFor(() => expect(result.current.loading).toBe(false));
        expect(paths.some((path) => path.endsWith("/schematic/subsheets"))).toBe(false);
    });
});
