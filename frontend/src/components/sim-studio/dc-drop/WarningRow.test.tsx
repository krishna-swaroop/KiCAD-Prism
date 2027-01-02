import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { RunResult } from "../run-overlay";
import type { SetupReadiness, SetupWarning, SimSetup } from "../types";

import { FactProvider, type FactEditing } from "./fact-context";
import { MissingPanel } from "./MissingPanel";
import { LoadPanel } from "./results/load-panel";
import { buildResultsModel } from "./results/results-model";

const setup: SimSetup = {
    schema: "prism.sim.setup", version: "a0", name: "demo", bundle: { board_id: "main" }, materials: { slices: {} }, components: {},
    rails: [{ id: "5v", net: "main:+5V", voltage_v: 5 }],
    terminals: [{ id: "j1-t", positive: ["main:J1.1"], reference: ["main:J1.2"] }, { id: "j2-t", positive: ["main:J2.1"], reference: ["main:J2.2"] }],
    sources: [{ id: "j1", rail: "5v", terminal: "j1-t", component: "main:J1" }],
    loads: [{ id: "j2-5v", rail: "5v", terminal: "j2-t", current_a: 25, distribution: "uniform", component: "main:J2" }],
    converters: [],
    probes: [],
    analyses: [{ id: "dc", kind: "dc-drop", rails: ["5v"] }],
};

const warning: SetupWarning = {
    key: "connector-heat/J2",
    code: "connector-heat",
    node: "load:j2-5v",
    fact_key: "part_facts/main:J2/dissipation_w",
    message: "J2 is a connector drawing 125 W, which thermal treats as heat on the board until its Heat is set to 0 W.",
    fix: { label: "Set heat to 0 W", fact_key: "part_facts/main:J2/dissipation_w", value: 0, source: "user" },
    confirmable: true,
    confirm_key: "confirmed/connector-heat/J2@deadbeef",
};

const copperWarning: SetupWarning = {
    key: "disconnected-copper/load:j2-5v/supply",
    code: "disconnected-copper",
    node: "load:j2-5v",
    fact_key: "terminals/j2-t/reference",
    message: "J2's supply pad on +5V is not joined by copper to any source.",
    confirmable: false,
    confirm_key: null,
};

const report: SetupReadiness = {
    setup_id: "s1", revision: 1, etag: '"e"',
    questions: [{ question: "dc-drop", title: "DC drop", status: "ready", subjects: [], problems: [] }],
    missing: [], parts: {}, prepare: [], unconfirmed: [], overloads: [], warnings: [warning],
};

function wrap(canEdit: boolean, onSetup = vi.fn()) {
    const value: FactEditing = {
        projectId: "p1", setup, board: null, canEdit, onSetup, focus: null, missing: new Set(),
    };
    return (node: React.ReactNode) => <FactProvider value={value}>{node}</FactProvider>;
}

describe("setup warnings UI", () => {
    it("shows warnings in MissingPanel, offers fix and confirmation with note, and hides edits for viewers", () => {
        const updates: SimSetup[] = [];
        const onSetup = vi.fn((fn: (s: SimSetup) => SimSetup) => { updates.push(fn(setup)); });
        const onWarning = vi.fn();

        const { unmount } = render(wrap(true, onSetup)(
            <MissingPanel report={report} error={null} stale={false} onRetry={vi.fn()} onOpen={vi.fn()} onAccept={vi.fn()} onIssue={vi.fn()} onWarning={onWarning} />,
        ));

        // Clicking warning message jumps to where it is edited.
        fireEvent.click(screen.getByRole("button", { name: warning.message }));
        expect(onWarning).toHaveBeenCalledWith(warning);

        // Clicking offered fix sets dissipation_w to 0.
        fireEvent.click(screen.getByRole("button", { name: "Set heat to 0 W" }));
        expect(updates[0].part_facts?.["main:J2"]?.dissipation_w).toBe(0);

        // Confirm requires a note, then writes provenance["confirmed/<key>"].
        fireEvent.click(screen.getByRole("button", { name: "Confirm" }));
        const input = screen.getByLabelText("Note");
        const submit = screen.getAllByRole("button", { name: "Confirm" }).at(-1)!;
        expect((submit as HTMLButtonElement).disabled).toBe(true);
        fireEvent.change(input, { target: { value: "Heater plug" } });
        expect((submit as HTMLButtonElement).disabled).toBe(false);
        fireEvent.click(submit);
        expect(updates[1].provenance?.["confirmed/connector-heat/J2@deadbeef"]).toEqual({ source: "user", note: "Heater plug" });
        unmount();

        // Non-confirmable warning (e.g. disconnected-copper) never offers Confirm even for editors.
        const copperReport: SetupReadiness = { ...report, warnings: [copperWarning] };
        const { unmount: unmountCopper } = render(wrap(true, onSetup)(
            <MissingPanel report={copperReport} error={null} stale={false} onRetry={vi.fn()} onOpen={vi.fn()} onAccept={vi.fn()} onIssue={vi.fn()} onWarning={onWarning} />,
        ));
        expect(screen.getByText(copperWarning.message)).toBeTruthy();
        expect(screen.queryByRole("button", { name: "Confirm" })).toBeNull();
        unmountCopper();

        // Viewer sees the warning but no fix or confirm controls.
        render(wrap(false)(
            <MissingPanel report={report} error={null} stale={false} onRetry={vi.fn()} onOpen={vi.fn()} onAccept={vi.fn()} onIssue={vi.fn()} onWarning={vi.fn()} />,
        ));
        expect(screen.getByText(warning.message)).toBeTruthy();
        expect(screen.queryByRole("button", { name: "Set heat to 0 W" })).toBeNull();
        expect(screen.queryByRole("button", { name: "Confirm" })).toBeNull();
    });

    it("shows a large-drop hint in DC drop LoadPanel with a jump to currents", () => {
        const result = {
            status: "succeeded",
            engine: { id: "dc-drop-grid", engine_version: "0" },
            artifacts: [],
            summary: {
                loads: [{ load: "j2-5v", rail: "5v", min_voltage_v: 2.5, max_voltage_v: 2.5, max_drop_v: 2.5 }],
                sources: [{ source: "j1", current_a: 25 }],
                checks: {
                    loads: [{ load: "j2-5v", rail: "5v", voltage_v: 2.5, drop_v: 2.5, limit_drop_v: 0.25, margin_v: -2.25, verdict: "fail" }],
                    budgets: [], hot_spots: [], vias: [], findings: [],
                },
                probes: [], nets: [],
            },
        } as RunResult;
        const model = buildResultsModel(result, setup, "dc");
        const onEditCurrent = vi.fn();
        render(
            <LoadPanel model={model} setup={setup} load={model.rails[0].loads[0]} onLoad={vi.fn()} report={null} mark={null}
                onMark={vi.fn()} onFact={vi.fn()} onFocus={vi.fn()} onShow={vi.fn()} onEditCurrent={onEditCurrent} />,
        );
        expect(screen.getByRole("alert").textContent).toContain("50 %");
        fireEvent.click(screen.getByRole("button", { name: /Check currents/i }));
        expect(onEditCurrent).toHaveBeenCalledWith(model.rails[0].loads[0]);
    });
});
