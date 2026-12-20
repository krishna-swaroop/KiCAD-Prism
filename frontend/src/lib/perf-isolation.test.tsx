// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DifferencesPane } from "@/components/design-comparison/differences-pane";
import { createComparisonPreviewStore } from "@/components/design-comparison/comparison-preview-store";
import { useRevisionSources } from "@/components/design-comparison/revision-sources";
import type { ChangeGroup } from "@/components/design-comparison/comparison-review-groups";
import { ASSET_TEXT_CACHE_MAX_ENTRIES, loadAssetText } from "@/lib/ecad-renderer";
import { EcadViewer, useEcadViewer } from "@/lib/ecad-viewer";
import { forgetModuleCaches } from "@/lib/module-caches";
import { ServerStateStore, usePoll, useServerState } from "@/lib/server-state";
import { ProjectSectionPanel } from "@/pages/project-section-cache";
import { fakeEcadViewer } from "@/test/fake-ecad-viewer";

function setVisibility(state: "visible" | "hidden") {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => state });
    document.dispatchEvent(new Event("visibilitychange"));
}

afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    setVisibility("visible");
    forgetModuleCaches();
});

describe("useEcadViewer selector render isolation", () => {
    it("does not re-render lifecycle subscribers during 60fps measureState pointer moves or layer visibility toggles", () => {
        const viewer = new EcadViewer("pcb", { whenDefined: () => Promise.resolve() });
        const pcbState = (frontVisible: boolean) => ({
            layers: [
                { name: "F.Cu", visible: frontVisible, color: "#c83434", highlighted: false },
                { name: "B.Cu", visible: true, color: "#3b82f6", highlighted: false },
            ],
            objectOpacity: { tracks: 1, vias: 1, pads: 1, zones: 1 },
            objectVisibility: {
                references: true,
                values: true,
                footprintText: true,
                hiddenText: false,
                padNumbers: true,
                padNetNames: true,
                trackNetNames: true,
            },
            highlightTracks: false,
        });
        const element = fakeEcadViewer({
            measure: true,
            pcb: pcbState(true),
        });
        viewer.attach(element);

        let shellRenders = 0;
        let readoutRenders = 0;

        function ShellProbe() {
            shellRenders += 1;
            const generation = useEcadViewer(viewer, (state) => state.generation);
            const colors = useEcadViewer(
                viewer,
                (state) => Object.fromEntries((state.pcbViewState?.layers ?? []).map((layer) => [layer.name, layer.color])),
                (a, b) => Object.keys(a).length === Object.keys(b).length
                    && Object.keys(a).every((key) => a[key] === b[key]),
            );
            return <div data-testid="shell">{generation}:{Object.keys(colors).length}</div>;
        }

        function MeasureReadoutProbe() {
            readoutRenders += 1;
            const measureState = useEcadViewer(viewer, (state) => state.measureState);
            return <div data-testid="readout">{measureState?.measurement?.distance ?? 0}</div>;
        }

        render(
            <>
                <ShellProbe />
                <MeasureReadoutProbe />
            </>,
        );

        const shellBaseline = shellRenders;
        const readoutBaseline = readoutRenders;

        // Simulate 10 separate animation frames of measure mousemove events.
        for (let frame = 1; frame <= 10; frame += 1) {
            act(() => {
                element.dispatchEvent(new CustomEvent("ecad-viewer:measure", {
                    detail: {
                        active: true,
                        measurement: {
                            distance: frame * 1.25,
                            dx: frame,
                            dy: 0.5,
                            angle: 15,
                            a: { x: 0, y: 0, label: "U1" },
                            b: { x: frame, y: 0.5, label: "R1" },
                        },
                    },
                }));
            });
        }

        expect(readoutRenders).toBe(readoutBaseline + 10);
        expect(shellRenders).toBe(shellBaseline);

        // Toggle layer visibility (colors unchanged): shell must still not re-render.
        element.getPcbViewState = vi.fn(() => pcbState(false));
        act(() => {
            element.dispatchEvent(new CustomEvent("ecad-viewer:view-state-change"));
        });
        expect(shellRenders).toBe(shellBaseline);

        viewer.dispose();
    });

    it("re-evaluates closure selectors immediately when captured props change on an unchanged snapshot", () => {
        const viewer = new EcadViewer("pcb", { whenDefined: () => Promise.resolve() });
        const element = fakeEcadViewer({
            pcb: {
                layers: [
                    { name: "F.Cu", visible: true, color: "#c83434", highlighted: false },
                    { name: "B.Cu", visible: false, color: "#3b82f6", highlighted: false },
                ],
                objectOpacity: { tracks: 1, vias: 1, pads: 1, zones: 1 },
                objectVisibility: {
                    references: true,
                    values: true,
                    footprintText: true,
                    hiddenText: false,
                    padNumbers: true,
                    padNetNames: true,
                    trackNetNames: true,
                },
                highlightTracks: false,
            },
        });
        viewer.attach(element);

        function LayerVisibility({ layerName }: { layerName: string }) {
            const visible = useEcadViewer(
                viewer,
                (state) => state.pcbViewState?.layers.find((layer) => layer.name === layerName)?.visible ?? null,
            );
            return <div data-testid="layer-visible">{String(visible)}</div>;
        }

        const view = render(<LayerVisibility layerName="F.Cu" />);
        expect(screen.getByTestId("layer-visible")).toHaveTextContent("true");

        // Snapshot has not changed, only the closure selector's captured prop changed.
        view.rerender(<LayerVisibility layerName="B.Cu" />);
        expect(screen.getByTestId("layer-visible")).toHaveTextContent("false");

        viewer.dispose();
    });
});

describe("server-state structural equality & visibility-gated polling", () => {
    it("skips re-renders when background polls return structurally identical JSON", async () => {
        vi.useFakeTimers();
        const store = new ServerStateStore();
        const load = vi.fn(async () => ({
            branches: [{ name: "main", ref: "main", commit: "abc123", is_current: true }],
        }));

        let renders = 0;
        function BranchConsumer() {
            renders += 1;
            const read = useServerState(["project", "p1", "branches"], load, { pollMs: 30_000, whileVisible: true }, store);
            return <div data-testid="branch">{read.data?.branches[0]?.commit ?? "none"}</div>;
        }

        render(<BranchConsumer />);
        await act(async () => {
            await Promise.resolve();
            await Promise.resolve();
        });
        expect(screen.getByTestId("branch")).toHaveTextContent("abc123");
        const baseline = renders;

        // Three 30s polls returning fresh but structurally identical payloads.
        await act(async () => {
            await vi.advanceTimersByTimeAsync(90_000);
        });
        expect(load).toHaveBeenCalledTimes(4);
        expect(renders).toBe(baseline);

        // A poll that actually moves the commit triggers one re-render.
        load.mockResolvedValueOnce({
            branches: [{ name: "main", ref: "main", commit: "def456", is_current: true }],
        });
        await act(async () => {
            await vi.advanceTimersByTimeAsync(30_000);
        });
        expect(screen.getByTestId("branch")).toHaveTextContent("def456");
        expect(renders).toBe(baseline + 1);
    });

    it("usePoll suspends by default while the document is hidden and resumes on visibilitychange", async () => {
        vi.useFakeTimers();
        const tick = vi.fn(async () => undefined);
        renderHook(() => usePoll(true, tick, { intervalMs: 1000, onError: vi.fn() }));

        setVisibility("hidden");
        await act(async () => {
            await vi.advanceTimersByTimeAsync(5000);
        });
        expect(tick).not.toHaveBeenCalled();

        await act(async () => {
            setVisibility("visible");
        });
        expect(tick).toHaveBeenCalledTimes(1);
    });
});

describe("ProjectSectionPanel memoization", () => {
    it("does not re-render hidden panels while they remain inactive", () => {
        let hiddenRenders = 0;
        let activeRenders = 0;

        function HiddenTab({ tick }: { tick: number }) {
            hiddenRenders += 1;
            return <div>hidden {tick}</div>;
        }

        function ActiveTab({ tick }: { tick: number }) {
            activeRenders += 1;
            return <div>active {tick}</div>;
        }

        function Host({ tick, active }: { tick: number; active: "a" | "b" }) {
            return (
                <>
                    <ProjectSectionPanel active={active === "a"}>
                        <ActiveTab tick={tick} />
                    </ProjectSectionPanel>
                    <ProjectSectionPanel active={active === "b"}>
                        <HiddenTab tick={tick} />
                    </ProjectSectionPanel>
                </>
            );
        }

        const view = render(<Host tick={1} active="a" />);
        expect(activeRenders).toBe(1);
        expect(hiddenRenders).toBe(1);

        view.rerender(<Host tick={2} active="a" />);
        view.rerender(<Host tick={3} active="a" />);
        expect(activeRenders).toBe(3);
        expect(hiddenRenders).toBe(1);

        // Switching to the hidden tab renders it immediately with the latest props.
        view.rerender(<Host tick={3} active="b" />);
        expect(hiddenRenders).toBe(2);
    });
});

describe("Design comparison hover & search render isolation", () => {
    it("routes row hover through previewStore without re-rendering the parent workspace", () => {
        const previewStore = createComparisonPreviewStore();
        const observed: unknown[] = [];
        previewStore.subscribe((selection) => observed.push(selection));

        const groups: ChangeGroup[] = [
            {
                id: "g1",
                kind: "changed",
                category: "components",
                classification: "primary",
                label: "R1",
                references: ["R1"],
                changes: [{
                    id: "c1",
                    kind: "changed",
                    domain: "schematic",
                    category: "components",
                    label: "R1",
                    objectKind: "symbol",
                    reference: "R1",
                    classification: "primary",
                    reasons: [],
                    fields: {},
                    details: {},
                }],
                unresolvedCount: 0,
            },
        ];

        let hostRenders = 0;
        function Host() {
            hostRenders += 1;
            return (
                <DifferencesPane
                    title="Schematic compare"
                    groups={groups}
                    totalGroups={1}
                    secondaryGroupCount={0}
                    statusCounts={{ added: 0, changed: 1, removed: 0 }}
                    impactCounts={[]}
                    impacts={new Set()}
                    onToggleImpact={vi.fn()}
                    onExport={vi.fn()}
                    statuses={new Set(["added", "changed", "removed"])}
                    onToggleStatus={vi.fn()}
                    showSecondary={false}
                    onShowSecondaryChange={vi.fn()}
                    selectedChangeId={null}
                    selectedGroupId={null}
                    onSelectChange={vi.fn()}
                    onSelectGroup={vi.fn()}
                    onSelectInstance={vi.fn()}
                    onPreviewChange={previewStore.set}
                />
            );
        }

        render(<Host />);
        expect(hostRenders).toBe(1);

        const rowButton = screen.getByRole("button", { name: /R1/ });
        fireEvent.mouseEnter(rowButton.parentElement!);
        fireEvent.mouseLeave(rowButton.parentElement!);
        expect(observed).toEqual([{ kind: "group", id: "g1" }, null]);
        expect(hostRenders).toBe(1);

        // Opening and typing in search stays isolated inside DifferencesPane.
        fireEvent.click(screen.getByRole("button", { name: "Search changes" }));
        fireEvent.change(screen.getByPlaceholderText(/Search changes/), { target: { value: "R1" } });
        expect(hostRenders).toBe(1);
    });

    it("clears stale hover previews on filter shrink, container mouseleave, and unmount", () => {
        const previewStore = createComparisonPreviewStore();
        const groups: ChangeGroup[] = [
            {
                id: "g1",
                kind: "changed",
                category: "components",
                classification: "primary",
                label: "R1",
                references: ["R1"],
                changes: [{
                    id: "c1",
                    kind: "changed",
                    domain: "schematic",
                    category: "components",
                    label: "R1",
                    objectKind: "symbol",
                    reference: "R1",
                    classification: "primary",
                    reasons: [],
                    fields: {},
                    details: {},
                }],
                unresolvedCount: 0,
            },
        ];

        const view = render(
            <DifferencesPane
                title="Schematic compare"
                groups={groups}
                totalGroups={1}
                secondaryGroupCount={0}
                statusCounts={{ added: 0, changed: 1, removed: 0 }}
                impactCounts={[]}
                impacts={new Set()}
                onToggleImpact={vi.fn()}
                onExport={vi.fn()}
                statuses={new Set(["added", "changed", "removed"])}
                onToggleStatus={vi.fn()}
                showSecondary={false}
                onShowSecondaryChange={vi.fn()}
                selectedChangeId={null}
                selectedGroupId={null}
                onSelectChange={vi.fn()}
                onSelectGroup={vi.fn()}
                onSelectInstance={vi.fn()}
                onPreviewChange={previewStore.set}
            />,
        );

        const rowButton = screen.getByRole("button", { name: /R1/ });
        fireEvent.mouseEnter(rowButton.parentElement!);
        expect(previewStore.get()).toEqual({ kind: "group", id: "g1" });

        // Filtering out the hovered row must clear the preview even without mouseleave.
        fireEvent.click(screen.getByRole("button", { name: "Search changes" }));
        fireEvent.change(screen.getByPlaceholderText(/Search changes/), { target: { value: "NOMATCH" } });
        expect(previewStore.get()).toBeNull();

        // Unmounting while hovering must also clear the preview.
        fireEvent.change(screen.getByPlaceholderText(/Search changes/), { target: { value: "" } });
        fireEvent.mouseEnter(screen.getByRole("button", { name: /R1/ }).parentElement!);
        expect(previewStore.get()).toEqual({ kind: "group", id: "g1" });
        view.unmount();
        expect(previewStore.get()).toBeNull();
    });

    it("scrolls off-screen selections into view when DifferencesPane is virtualized (>= 200 rows)", async () => {
        const groups: ChangeGroup[] = Array.from({ length: 240 }, (_, index) => ({
            id: `g-${index}`,
            kind: "changed",
            category: "components",
            classification: "primary",
            label: `R${index}`,
            references: [`R${index}`],
            changes: [{
                id: `c-${index}`,
                kind: "changed",
                domain: "schematic",
                category: "components",
                label: `R${index}`,
                objectKind: "symbol",
                reference: `R${index}`,
                classification: "primary",
                reasons: [],
                fields: {},
                details: {},
            }],
            unresolvedCount: 0,
        }));
        const scrollIntoView = vi.fn();
        HTMLElement.prototype.scrollIntoView = scrollIntoView;

        const { container } = render(
            <DifferencesPane
                title="Schematic compare"
                groups={groups}
                totalGroups={groups.length}
                secondaryGroupCount={0}
                statusCounts={{ added: 0, changed: groups.length, removed: 0 }}
                impactCounts={[]}
                impacts={new Set()}
                onToggleImpact={vi.fn()}
                onExport={vi.fn()}
                statuses={new Set(["added", "changed", "removed"])}
                onToggleStatus={vi.fn()}
                showSecondary={false}
                onShowSecondaryChange={vi.fn()}
                selectedChangeId="c-220"
                selectedGroupId="g-220"
                onSelectChange={vi.fn()}
                onSelectGroup={vi.fn()}
                onSelectInstance={vi.fn()}
                onPreviewChange={vi.fn()}
            />,
        );

        const scroller = container.querySelector(".overflow-auto") as HTMLElement;
        await waitFor(() => {
            expect(scroller.scrollTop).toBeGreaterThan(0);
        });
    });
});

describe("revision-sources support-files cache", () => {
    it("evicts transient non-OK support-files responses so subsequent loads retry", async () => {
        let supportCalls = 0;
        const fetchMock = vi.fn(async (input: string | URL | Request) => {
            const url = String(input);
            if (url.includes("/viewer/support-files")) {
                supportCalls += 1;
                if (supportCalls === 1) {
                    return new Response("Service Unavailable", { status: 503 });
                }
                return new Response(
                    JSON.stringify({ files: [{ filename: "board.kicad_pro", content: "{}" }] }),
                    { status: 200, headers: { "Content-Type": "application/json" } },
                );
            }
            return new Response("(kicad_sch)", { status: 200 });
        });
        vi.stubGlobal("fetch", fetchMock);

        const files = [{ filename: "main.kicad_sch", path: "main.kicad_sch" }];
        const first = renderHook(() => useRevisionSources("p-retry", "schematic", "sha1", files));
        await waitFor(() => expect(first.result.current.loading).toBe(false));
        expect(first.result.current.sources.map((s) => s.filename)).toEqual(["main.kicad_sch"]);
        expect(supportCalls).toBe(1);
        first.unmount();

        // A second domain load retries support-files and receives the 200 payload.
        const second = renderHook(() => useRevisionSources("p-retry", "pcb", "sha1", [{ filename: "board.kicad_pcb", path: "board.kicad_pcb" }]));
        await waitFor(() => expect(second.result.current.loading).toBe(false));
        expect(supportCalls).toBe(2);
        expect(second.result.current.sources.map((s) => s.filename)).toContain("board.kicad_pro");
    });
});

describe("ecad-renderer assetText LRU & reset", () => {
    it("evicts least-recently-used entries past the cache cap and clears on module cache reset", async () => {
        const fetchMock = vi.fn(async (url: string) => ({
            ok: true,
            text: () => Promise.resolve(`body:${url}`),
        }));
        vi.stubGlobal("fetch", fetchMock);

        // Fill cache to capacity.
        for (let i = 0; i < ASSET_TEXT_CACHE_MAX_ENTRIES; i += 1) {
            await loadAssetText(`/api/catalog/assets/lru-${i}/content`);
        }
        // Touch entry 0 so entry 1 becomes the least recently used.
        await loadAssetText("/api/catalog/assets/lru-0/content");
        expect(fetchMock).toHaveBeenCalledTimes(ASSET_TEXT_CACHE_MAX_ENTRIES);

        // Insert one more entry -> evicts entry 1, keeps entry 0.
        await loadAssetText("/api/catalog/assets/lru-overflow/content");
        expect(fetchMock).toHaveBeenCalledTimes(ASSET_TEXT_CACHE_MAX_ENTRIES + 1);

        await loadAssetText("/api/catalog/assets/lru-0/content");
        expect(fetchMock).toHaveBeenCalledTimes(ASSET_TEXT_CACHE_MAX_ENTRIES + 1);

        await loadAssetText("/api/catalog/assets/lru-1/content");
        expect(fetchMock).toHaveBeenCalledTimes(ASSET_TEXT_CACHE_MAX_ENTRIES + 2);

        // Clearing module caches drops everything.
        forgetModuleCaches();
        await loadAssetText("/api/catalog/assets/lru-0/content");
        expect(fetchMock).toHaveBeenCalledTimes(ASSET_TEXT_CACHE_MAX_ENTRIES + 3);
    });
});
