import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { PiResult } from "./pi-result";
import type { SimRun, SimSetup } from "../types";

const result: PiResult = {
    status: "succeeded",
    summary: {
        kind: "pi-ac", band: { f_min_hz: 3e4, f_max_hz: 2e9 }, extraction: { key: "k", cached: true, ports: 3 },
        loads: [{ id: "ic1", part: "IC1", rail: "1v1", target: "ic1-z", worst_margin_db: -6.93, worst_f_hz: 9.8e7, verdict: "fail" }],
        parts: [
            { part: "C1", site: "C1", derates: true, if_removed: [{ load: "ic1", worst_margin_db: -7.16 }] },
            { part: "C13", site: "C13", if_removed: [{ load: "ic1", worst_margin_db: -8.02 }] },
        ],
        modes: [{ f_hz: 6.1e7, q: 11, port: "IC1", z_ohm: 0.2, antinodes: ["IC1", "C13"] }],
        couplings: [{ a: "IC1", b: "C13", f_hz: 6.1e7, z_ohm: 0.0024 }],
        findings: [
            { check: "impedance", kind: "over_target", severity: "fail", load: "ic1", at_hz: 9.8e7, value_ohm: 0.11, objects: ["ic1"], margin_db: -6.93 },
            { check: "impedance", kind: "anti_resonance", severity: "warn", load: "ic1", at_hz: 3.3e6, value_ohm: 0.015, objects: ["C15", "C29"] },
        ],
    },
    fields: [{ id: "z-ic1", axes: [{ name: "frequency", values: [1e6, 1e8] }], values: { type: "complex", re: [0.01, 0.1], im: [0, 0.03] } }],
};

vi.mock("../api", () => ({
    readPiSites: vi.fn(async () => [{ analysis_id: "z-1v1", rails: ["1v1"], reference: "GND", sites: [
        { part: "C1", rail: "1v1", value: "4.7uF", library_ref: "Device:C", source: "override",
          model: { kind: "capacitor", ac: { kind: "rlc", capacitance_f: 1e-7, esr_ohm: 0.02, esl_h: 4e-10 } } },
        { part: "C13", rail: "1v1", value: "10uF", library_ref: "Device:C", source: null, model: null },
    ], regulator: { part: "U4", value: "LDO", library_ref: "Reg:LDO", source: null, model: null, kind: "converter" } }]),
    readResult: vi.fn(async () => result),
    listChildren: vi.fn(async () => []),
    submitField: vi.fn(async () => ({})),
    uploadModelFile: vi.fn(async (_p: string, _f: Blob, name: string) => ({ name, sha256: "a".repeat(64), size: 10 })),
}));
vi.mock("./field-board", () => ({ FieldBoard: ({ empty }: { empty?: import("react").ReactNode }) => <div>{empty}</div> }));
let lastOption: { series: { name: string }[] } | null = null;
vi.mock("../dc-drop/results/echart", () => ({
    baseOption: () => ({}),
    EChart: ({ option }: { option: (theme: unknown) => { series: { name: string }[] } }) => {
        lastOption = option({ primary: "#00f", warning: "#fa0", success: "#0a0", destructive: "#f00", muted: "#888" });
        return <div data-testid="chart">{lastOption.series.map((item) => item.name).join(",")}</div>;
    },
}));

import { ImpedanceView } from "./ImpedanceView";
import { NoiseView } from "./NoiseView";

const setup: SimSetup = {
    schema: "prism.sim.setup", version: "a0", name: "cynthion", bundle: { board_id: "main" }, materials: { slices: {} },
    components: { "main:C1": { source: "override", model: { kind: "capacitor", ac: { kind: "rlc" } } } },
    rails: [{ id: "1v1", net: "main:+1V1", voltage_v: 1.1 } as SimSetup["rails"][number]],
    terminals: [], sources: [], loads: [], converters: [], probes: [],
    targets: [{ id: "ic1-z", port: "ic1", kind: "flat", z_ohm: 0.05 }],
    analyses: [{ id: "dc", kind: "dc-drop", rails: ["1v1"] },
        { id: "z-1v1", kind: "pi-ac", rails: ["1v1"], loads: [{ id: "ic1", part: "IC1", rail: "1v1", target: "ic1-z" }] }],
};
const run = { run_id: "run_1", setup_id: "sup", analysis_id: "z-1v1", status: "succeeded", commit: "c" } as SimRun;

function props(overrides: Partial<Parameters<typeof ImpedanceView>[0]> = {}) {
    return {
        projectId: "p", setupId: "sup", setup, runs: [run], commit: "c", canMutate: true, visible: true,
        onSetup: vi.fn(async () => undefined), onRefresh: vi.fn(async () => undefined), onRun: vi.fn(async () => undefined), running: false, rail: null, onRail: vi.fn(),
        ...overrides,
    };
}

describe("ImpedanceView", () => {
    it("shows the rail's margin, its curves with the target, and what each part does", async () => {
        render(<ImpedanceView {...props()} />);
        expect(await screen.findByText("−6.9 dB")).toBeTruthy();
        await waitFor(() => expect(screen.getByTestId("chart").textContent).toBe("With parts,Target"));
        const model = await screen.findByText("100 nF · 20 mΩ · 400 pH");
        expect(model.getAttribute("title")).toBe("Capacitance differs from the part's value");
        expect(screen.getAllByText("open").length).toBe(2);
        expect(screen.getByText("−0.2 dB")).toBeTruthy();
        expect(screen.getByText("−1.1 dB")).toBeTruthy();
    });

    it("gives an open site an RLC model from its value and the ESR and ESL entered", async () => {
        const onSetup = vi.fn(async () => undefined);
        render(<ImpedanceView {...props({ onSetup })} />);
        fireEvent.click(await screen.findByText("C13"));
        fireEvent.change(screen.getByLabelText("ESR, mΩ"), { target: { value: "5" } });
        fireEvent.change(screen.getByLabelText("ESL, pH"), { target: { value: "500" } });
        fireEvent.click(screen.getByRole("button", { name: "Save" }));
        await waitFor(() => expect(onSetup).toHaveBeenCalled());
        const change = (onSetup.mock.calls[0] as unknown as [(s: SimSetup) => SimSetup])[0];
        const next = change(setup).components["main:C13"] as { model: { ac: Record<string, number> } };
        expect(next.model.ac.capacitance_f).toBeCloseTo(1e-5);
        expect(next.model.ac.esr_ohm).toBeCloseTo(0.005);
        expect(next.model.ac.esl_h).toBeCloseTo(5e-10);
    });

    it("gives a site a model from a vendor file, its hash pinned", async () => {
        const onSetup = vi.fn(async () => undefined);
        render(<ImpedanceView {...props({ onSetup })} />);
        fireEvent.click(await screen.findByText("C13"));
        fireEvent.mouseDown(screen.getByRole("tab", { name: "File" }));
        fireEvent.click(screen.getByRole("tab", { name: "File" }));
        const file = new File([".SUBCKT X a b\nC1 a b 1u\n.ENDS"], "GRM033.cir", { type: "text/plain" });
        fireEvent.change(await screen.findByLabelText("File"), { target: { files: [file] } });
        fireEvent.click(screen.getByRole("button", { name: "Save" }));
        await waitFor(() => expect(onSetup).toHaveBeenCalled());
        const change = (onSetup.mock.calls[0] as unknown as [(s: SimSetup) => SimSetup])[0];
        const next = change(setup).components["main:C13"] as { model: { file_sha256: Record<string, string>; ac: Record<string, string> } };
        expect(next.model.ac).toEqual({ kind: "spice", file: "GRM033.cir" });
        expect(next.model.file_sha256).toEqual({ "GRM033.cir": "a".repeat(64) });
    });

    it("gives the regulator a network model from the values entered", async () => {
        const onSetup = vi.fn(async () => undefined);
        render(<ImpedanceView {...props({ onSetup })} />);
        fireEvent.click(await screen.findByText("U4"));
        expect(screen.getByText("regulator")).toBeTruthy();
        for (const [label, value] of [["R0, mΩ", "2"], ["L out, nH", "5"], ["R flat, mΩ", "1"], ["L skew, nH", "1"]]) {
            fireEvent.change(screen.getByLabelText(label), { target: { value } });
        }
        fireEvent.click(screen.getByRole("button", { name: "Save" }));
        await waitFor(() => expect(onSetup).toHaveBeenCalled());
        const change = (onSetup.mock.calls[0] as unknown as [(s: SimSetup) => SimSetup])[0];
        const next = change(setup).components["main:U4"] as { model: { kind: string; ac: { kind: string; phases: Record<string, number>[] } } };
        expect(next.model.kind).toBe("regulator");
        expect(next.model.ac.phases[0].r0_ohm).toBeCloseTo(0.002);
        expect(next.model.ac.phases[0].l_out_h).toBeCloseTo(5e-9);
    });

    it("offers the board at the worst finding before any field", async () => {
        const api = await import("../api");
        render(<ImpedanceView {...props()} />);
        fireEvent.click(await screen.findByRole("button", { name: "Board at 98 MHz" }));
        await waitFor(() => expect(api.submitField).toHaveBeenCalledWith("p", "run_1", 9.8e7, "IC1"));
    });

    it("offers the checks from the tree when the setup has none", () => {
        const onRefresh = vi.fn(async () => undefined);
        render(<ImpedanceView {...props({ setup: { ...setup, analyses: [setup.analyses[0]] }, runs: [], onRefresh })} />);
        fireEvent.click(screen.getByText("Impedance checks from the tree"));
        expect(onRefresh).toHaveBeenCalled();
    });

    it("runs the rail it shows", async () => {
        const onRun = vi.fn(async () => undefined);
        render(<ImpedanceView {...props({ onRun })} />);
        fireEvent.click(await screen.findByRole("button", { name: /Run/ }));
        expect(onRun).toHaveBeenCalledWith("z-1v1");
    });
});

describe("NoiseView", () => {
    it("lists the rail's modes and the coupling between its loads", async () => {
        render(<NoiseView {...props()} />);
        expect(await screen.findByText("1 modes")).toBeTruthy();
        expect(screen.getAllByText(/61 MHz/).length).toBe(2);
        expect(screen.getByText("2.4 mΩ")).toBeTruthy();
    });
});
