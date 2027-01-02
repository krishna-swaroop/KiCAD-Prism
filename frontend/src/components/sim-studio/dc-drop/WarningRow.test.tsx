import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { RunResult } from "../run-overlay";
import type { ConfirmedWarning, SetupReadiness, SetupWarning, SimSetup } from "../types";

import { NO_CANDIDATES } from "./candidates";
import { ElementInspector } from "./ElementInspector";
import { FactProvider, type FactEditing } from "./fact-context";
import { MissingPanel } from "./MissingPanel";
import { treeOf } from "./power-tree-model";
import { LoadPanel } from "./results/load-panel";
import { buildResultsModel } from "./results/results-model";
import { SetupPanel } from "./SetupPanel";

const toastSpy = vi.fn();
vi.mock("sonner", () => ({
    toast: (...args: unknown[]) => toastSpy(...args),
}));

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
    severity: "warning",
    node: "load:j2-5v",
    nodes: ["load:j2-5v"],
    fact_key: "part_facts/main:J2/dissipation_w",
    message: "J2 connector: 125 W counted as heat in Thermal",
    fix: { label: "Set J2 heat to 0 W", fact_key: "part_facts/main:J2/dissipation_w", value: 0, source: "user" },
    confirmable: true,
    confirm_key: "confirmed/connector-heat/J2@deadbeef",
    questions: ["thermal", "sign-off"],
};

const copperWarning: SetupWarning = {
    key: "disconnected-copper/board",
    code: "disconnected-copper",
    severity: "error",
    node: "board",
    nodes: ["load:j2-5v"],
    fact_key: "analyses",
    message: "1 of 1 loads not joined by copper (J2)",
    confirmable: false,
    confirm_key: null,
    questions: ["dc-drop", "sign-off"],
};

const ratingWarning: SetupWarning = {
    key: "rail-voltage-rating/5v/U5",
    code: "rail-voltage-rating",
    severity: "warning",
    node: "rail:5v",
    nodes: ["rail:5v", "load:u5-5v"],
    fact_key: "rails/5v/voltage_v",
    message: "+5V: 5 V exceeds U5 rating (1.5 V)",
    secondary: { label: "U5 rating", node: "load:u5-5v", fact_key: "part_facts/main:U5/max_voltage_v" },
    confirmable: true,
    confirm_key: "confirmed/rail-voltage-rating/5v/U5@abcd1234",
    questions: ["dc-drop", "sign-off"],
};

const confirmedItem: ConfirmedWarning = {
    key: "outlier-heat/U1",
    code: "outlier-heat",
    node: "load:u1-0v9",
    nodes: ["load:u1-0v9"],
    fact_key: "part_facts/main:U1/dissipation_w",
    message: "U1: 15.2 W, no heatsink",
    confirm_key: "confirmed/outlier-heat/U1@99887766",
    note: "External heatsink fitted",
    source: "user",
    questions: ["thermal", "sign-off"],
};

const report: SetupReadiness = {
    setup_id: "s1", revision: 1, etag: '"e"',
    questions: [
        { question: "dc-drop", title: "DC drop", status: "ready", subjects: [], problems: [] },
        { question: "thermal", title: "Thermal", status: "ready", subjects: [], problems: [] },
    ],
    missing: [], parts: {}, prepare: [], unconfirmed: [], overloads: [], warnings: [warning], confirmed_warnings: [],
};

function wrap(canEdit: boolean, onSetup = vi.fn(), currentSetup: SimSetup = setup) {
    const value: FactEditing = {
        projectId: "p1", setup: currentSetup, board: null, canEdit, onSetup, focus: null, missing: new Set(),
    };
    return (node: React.ReactNode) => <FactProvider value={value}>{node}</FactProvider>;
}

describe("setup warnings UI", () => {
    beforeEach(() => {
        toastSpy.mockReset();
    });

    it("shows Warnings heading, applies fix with Undo toast, confirms inline with Reason label, and hides edits for viewers", () => {
        let current = setup;
        const onSetup = vi.fn((fn: (s: SimSetup) => SimSetup) => { current = fn(current); });
        const onWarning = vi.fn();

        const { unmount } = render(wrap(true, onSetup)(
            <MissingPanel report={report} error={null} stale={false} onRetry={vi.fn()} onOpen={vi.fn()} onAccept={vi.fn()} onIssue={vi.fn()} onWarning={onWarning} />,
        ));

        // Has a Warnings heading, and Thermal readiness row shows warning state instead of Ready.
        expect(screen.getByRole("heading", { name: "Warnings" })).toBeTruthy();
        expect(screen.getByText("Warning")).toBeTruthy();

        // Clicking warning message jumps to where it is edited.
        fireEvent.click(screen.getByRole("button", { name: warning.message }));
        expect(onWarning).toHaveBeenCalledWith(warning);

        // Clicking offered fix sets dissipation_w to 0 and shows a toast with Undo that reverts it.
        fireEvent.click(screen.getByRole("button", { name: "Set J2 heat to 0 W" }));
        expect(current.part_facts?.["main:J2"]?.dissipation_w).toBe(0);
        expect(toastSpy).toHaveBeenCalledWith("Set J2 heat to 0 W", expect.objectContaining({ action: expect.objectContaining({ label: "Undo" }) }));
        const undoAction = (toastSpy.mock.calls[0][1] as { action: { onClick: () => void } }).action;
        undoAction.onClick();
        expect(current.part_facts?.["main:J2"]?.dissipation_w).toBeUndefined();
        expect(current.provenance?.["part_facts/main:J2/dissipation_w"]).toBeUndefined();

        // Inline confirm requires a Reason, then writes confirm_key into provenance.
        fireEvent.click(screen.getByRole("button", { name: "Confirm" }));
        const input = screen.getByLabelText("Reason");
        const submit = screen.getByRole("button", { name: "Confirm" });
        expect((submit as HTMLButtonElement).disabled).toBe(true);
        fireEvent.change(input, { target: { value: "Heater plug" } });
        expect((submit as HTMLButtonElement).disabled).toBe(false);
        fireEvent.click(submit);
        expect(current.provenance?.["confirmed/connector-heat/J2@deadbeef"]).toEqual({ source: "user", note: "Heater plug" });
        unmount();

        // Non-confirmable copper error shows Blocked on DC drop and never offers Confirm even for editors.
        const copperReport: SetupReadiness = {
            ...report,
            questions: [{
                question: "dc-drop", title: "DC drop", status: "blocked", subjects: [],
                problems: [{ severity: "error", code: "disconnected-copper", path: "/analyses/0/rails", message: copperWarning.message }],
            }],
            warnings: [copperWarning],
        };
        const { unmount: unmountCopper } = render(wrap(true, onSetup)(
            <MissingPanel report={copperReport} error={null} stale={false} onRetry={vi.fn()} onOpen={vi.fn()} onAccept={vi.fn()} onIssue={vi.fn()} onWarning={onWarning} />,
        ));
        expect(screen.getByText("Blocked")).toBeTruthy();
        expect(screen.getByText(copperWarning.message)).toBeTruthy();
        expect(screen.queryByRole("button", { name: "Confirm" })).toBeNull();
        unmountCopper();

        // Viewer sees the warning but no fix or confirm controls.
        render(wrap(false)(
            <MissingPanel report={report} error={null} stale={false} onRetry={vi.fn()} onOpen={vi.fn()} onAccept={vi.fn()} onIssue={vi.fn()} onWarning={vi.fn()} />,
        ));
        expect(screen.getByText(warning.message)).toBeTruthy();
        expect(screen.queryByRole("button", { name: "Set J2 heat to 0 W" })).toBeNull();
        expect(screen.queryByRole("button", { name: "Confirm" })).toBeNull();
    });

    it("renders collapsed Confirmed warnings with Reason and Withdraw action, plus secondary rating link", () => {
        let current: SimSetup = {
            ...setup,
            provenance: { "confirmed/outlier-heat/U1@99887766": { source: "user", note: "External heatsink fitted" } },
        };
        const onSetup = vi.fn((fn: (s: SimSetup) => SimSetup) => { current = fn(current); });
        const onSecondary = vi.fn();
        const withConfirmed: SetupReadiness = { ...report, warnings: [ratingWarning], confirmed_warnings: [confirmedItem] };

        render(wrap(true, onSetup, current)(
            <MissingPanel
                report={withConfirmed} error={null} stale={false} onRetry={vi.fn()} onOpen={vi.fn()}
                onAccept={vi.fn()} onIssue={vi.fn()} onWarning={vi.fn()} onSecondary={onSecondary}
            />,
        ));

        // Secondary rating jump works.
        fireEvent.click(screen.getByRole("button", { name: "U5 rating" }));
        expect(onSecondary).toHaveBeenCalledWith(ratingWarning.secondary);

        // Confirmed section starts collapsed; expanding reveals Reason and Withdraw.
        expect(screen.queryByText(/External heatsink fitted/)).toBeNull();
        fireEvent.click(screen.getByRole("button", { name: /Confirmed/i }));
        expect(screen.getByText("Reason: External heatsink fitted")).toBeTruthy();
        fireEvent.click(screen.getByRole("button", { name: "Withdraw" }));
        expect(current.provenance?.["confirmed/outlier-heat/U1@99887766"]).toBeUndefined();
    });

    it("closes only the Reason form when pressing Escape with focus on Cancel", () => {
        const parentEscape = vi.fn();
        const onWindowKeyDown = (event: KeyboardEvent) => {
            if (!event.defaultPrevented && event.key === "Escape") parentEscape();
        };
        window.addEventListener("keydown", onWindowKeyDown);
        try {
            render(wrap(true)(
                <MissingPanel
                    report={report} error={null} stale={false} onRetry={vi.fn()} onOpen={vi.fn()}
                    onAccept={vi.fn()} onIssue={vi.fn()} onWarning={vi.fn()}
                />,
            ));
            fireEvent.click(screen.getByRole("button", { name: "Confirm" }));
            const cancel = screen.getByRole("button", { name: "Cancel" });
            cancel.focus();
            fireEvent.keyDown(cancel, { key: "Escape" });
            expect(screen.queryByLabelText("Reason")).toBeNull();
            expect(parentEscape).not.toHaveBeenCalled();
        } finally {
            window.removeEventListener("keydown", onWindowKeyDown);
        }
    });

    it("labels multi-load Heat Power with part total and hides self-targeting secondary link in ElementInspector", () => {
        const multiSetup: SimSetup = {
            ...setup,
            rails: [{ id: "5v", net: "main:+5V", voltage_v: 5 }, { id: "3v3", net: "main:+3V3", voltage_v: 3.3 }],
            terminals: [
                ...setup.terminals,
                { id: "u5-5v-t", positive: ["main:U5.1"], reference: ["main:U5.3"] },
                { id: "u5-3v3-t", positive: ["main:U5.2"], reference: ["main:U5.3"] },
            ],
            loads: [
                { id: "u5-5v", rail: "5v", terminal: "u5-5v-t", current_a: 0.2, distribution: "uniform", component: "main:U5" },
                { id: "u5-3v3", rail: "3v3", terminal: "u5-3v3-t", current_a: 0.1, distribution: "uniform", component: "main:U5" },
            ],
        };
        const u5Element = treeOf({ setup: multiSetup, layout: { version: 1, positions: {}, pending: [] } })
            .elements.find((item) => item.node === "load:u5-5v")!;
        render(wrap(true, vi.fn(), multiSetup)(
            <ElementInspector
                element={u5Element} setup={multiSetup} board={null} candidates={NO_CANDIDATES} canEdit
                checks={[]} warnings={[ratingWarning]} onSecondary={vi.fn()}
                onCheck={vi.fn()} onPatch={vi.fn()} onSolved={vi.fn()} onRemove={vi.fn()} onClose={vi.fn()}
            />,
        ));
        expect(screen.getByText("Power, U5 total")).toBeTruthy();
        expect(screen.queryByRole("button", { name: "U5 rating" })).toBeNull();
    });

    it("shows warning count separately from missing count on the SetupPanel tab from any active tab", () => {
        const panelReport: SetupReadiness = { ...report, missing: [], warnings: [warning, ratingWarning] };
        render(wrap(true)(
            <SetupPanel
                tab="board" onTab={vi.fn()} setup={setup} canEdit
                readiness={{ report: panelReport, error: null, retry: vi.fn() }} stale={false}
                onOpen={vi.fn()} onAccept={vi.fn()} onIssue={vi.fn()} onWarning={vi.fn()} onChange={vi.fn()}
                signoff={{ projectId: "p1", signoff: { report: null, error: null, retry: vi.fn() }, canRun: true, starting: false, skipped: [], onRunAll: vi.fn(), onCheck: vi.fn(), onFinding: vi.fn(), onAssumption: vi.fn() }}
            />,
        ));
        // Even while on the Board tab, the Missing tab shows the separate 2-warning badge (and does not show Missing 2).
        const missingTab = screen.getByRole("tab", { name: /Missing/i });
        expect(missingTab.textContent).toContain("2");
        expect(screen.getByLabelText("2 warnings")).toBeTruthy();
    });

    it("shows a concise large-drop alert in DC drop LoadPanel with Check currents", () => {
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
        const alertText = screen.getByRole("alert").textContent ?? "";
        expect(alertText).toContain("50 %");
        expect(alertText).not.toContain("—");
        expect(alertText).not.toContain("check the rail's load currents");
        fireEvent.click(screen.getByRole("button", { name: /Check currents/i }));
        expect(onEditCurrent).toHaveBeenCalledWith(model.rails[0].loads[0]);
    });
});
