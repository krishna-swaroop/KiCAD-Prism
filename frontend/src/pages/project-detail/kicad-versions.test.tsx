import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { forgetServerState } from "@/lib/server-state";
import { kicadVersionLabels } from "./kicad-version-labels";
import { KicadVersions } from "./kicad-versions";

const saved = (versions: string[], formats: number[] = []) => ({ versions, formats });
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
    status, headers: { "Content-Type": "application/json" },
});

afterEach(() => {
    forgetServerState(["project"]);
    vi.unstubAllGlobals();
});

describe("kicadVersionLabels", () => {
    it("gives one value when the PCB and the schematic agree", () => {
        expect(kicadVersionLabels({ pcb: saved(["10.0"]), schematic: saved(["10.0"]) })).toEqual(["KiCad 10.0"]);
    });

    it("gives both when they differ, and lists the versions of mixed sheets", () => {
        expect(kicadVersionLabels({ pcb: saved(["10.0"]), schematic: saved(["9.0", "10.0"]) }))
            .toEqual(["PCB: KiCad 10.0", "Schematic: KiCad 9.0, 10.0"]);
    });

    it("names the KiCad release a file format belongs to, and still calls it a format", () => {
        expect(kicadVersionLabels({ pcb: saved([], [20241229]), schematic: saved([], [20250114]) }))
            .toEqual(["KiCad 9 file format"]);
        expect(kicadVersionLabels({ pcb: saved([], [20240108]), schematic: saved(["10.0"], [20211123, 20230121]) }))
            .toEqual(["PCB: KiCad 8 file format", "Schematic: KiCad 10.0 + KiCad 6 file format + KiCad 7 file format"]);
    });

    it("shows the number of a format no release writes", () => {
        // A schematic's number says nothing about a board's.
        expect(kicadVersionLabels({ pcb: saved([], [20250114]), schematic: null })).toEqual(["PCB: file format 20250114"]);
    });

    it("covers a missing document and a file without a header", () => {
        expect(kicadVersionLabels({ pcb: saved(["9.0"]), schematic: null })).toEqual(["PCB: KiCad 9.0"]);
        expect(kicadVersionLabels({ pcb: null, schematic: saved([]) })).toEqual(["Schematic: KiCad version unknown"]);
        expect(kicadVersionLabels({ pcb: null, schematic: null })).toEqual([]);
    });
});

describe("KicadVersions", () => {
    it("follows the revision", async () => {
        vi.stubGlobal("fetch", vi.fn(async (url: string) => {
            const version = String(url).endsWith("?commit=old") ? "8.0" : "10.0";
            return json({ pcb: saved([version]), schematic: saved([version]) });
        }));
        const page = render(<KicadVersions projectId="p1" commit="new" />);
        expect(await screen.findByText("KiCad 10.0")).toBeInTheDocument();

        page.rerender(<KicadVersions projectId="p1" commit="old" />);
        expect(screen.queryByText("KiCad 10.0")).not.toBeInTheDocument();
        expect(await screen.findByText("KiCad 8.0")).toBeInTheDocument();
    });

    it("waits for a bundle that is still building", async () => {
        vi.stubGlobal("fetch", vi.fn()
            .mockResolvedValueOnce(json({ status: "pending", members: [], retryAfterSeconds: 0.01 }, 202))
            .mockResolvedValueOnce(json({ pcb: saved(["9.0"]), schematic: saved(["9.0"]) })));
        render(<KicadVersions projectId="p1" commit="a1" />);
        expect(screen.getByRole("status", { name: "Loading KiCad version" })).toBeInTheDocument();
        expect(await screen.findByText("KiCad 9.0")).toBeInTheDocument();
    });

    it("offers a retry when the bundle failed", async () => {
        vi.stubGlobal("fetch", vi.fn()
            .mockResolvedValueOnce(json({ status: "failed", members: [], detail: "unreadable" }, 422))
            .mockResolvedValueOnce(json({ pcb: saved(["9.0"]), schematic: null })));
        render(<KicadVersions projectId="p1" commit="a1" />);
        fireEvent.click(await screen.findByRole("button", { name: "Retry" }));
        expect(await screen.findByText("PCB: KiCad 9.0")).toBeInTheDocument();
    });
});
