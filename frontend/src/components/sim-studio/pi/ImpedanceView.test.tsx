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
    readResult: vi.fn(async () => result),
    listChildren: vi.fn(async () => []),
    submitField: vi.fn(async () => ({})),
}));
vi.mock("./field-board", () => ({ FieldBoard: () => null }));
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
        expect(screen.getByText("rlc · derated")).toBeTruthy();
        expect(screen.getByText("−0.2 dB")).toBeTruthy();
        expect(screen.getByText("−1.1 dB")).toBeTruthy();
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
