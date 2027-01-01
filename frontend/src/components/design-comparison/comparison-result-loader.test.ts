import { beforeEach, describe, expect, it, vi } from "vitest";
import { fetchApi } from "@/lib/api";
import { hydrateDesignComparePayload } from "./comparison-result-loader";
import type { DesignCompareResultA1 } from "./design-compare-result";
import type { DesignCompareBundleV2, DesignCompareReadiness } from "./types";

vi.mock("@/lib/api", () => ({
    fetchApi: vi.fn(),
    readApiError: vi.fn(async () => "request failed"),
}));

const response = (payload: unknown): Response =>
    new Response(JSON.stringify(payload), {
        status: 200,
        headers: { "Content-Type": "application/json" },
    });

const KEY = "a".repeat(64);

const result: DesignCompareResultA1 = {
    schema: "prism.design_compare.result.a1",
    base: { revisionKey: KEY, bundleKey: KEY, projectFile: "p.kicad_pro" },
    head: { revisionKey: KEY, projectFile: "p.kicad_pro" },
    files: { base: [], head: [{ path: "p.kicad_sch", filename: "p.kicad_sch" }] },
    schematic: { changes: [] },
    pcb: { changes: [] },
    bom: { fields: [], changes: [], summary: { added: 0, removed: 0, changed: 0 } },
    stackup: {
        present: false, changed: false, base: [], head: [], baseSettings: {}, headSettings: {},
    },
    routeMetrics: { base: {}, head: {} },
    projectDiff: {
        schema: "prism.kicad_project_diff_v1",
        provider: "prism-semantic",
        project: { documents: [] },
        navigation: {},
        diagnostics: [],
    },
    counts: {
        schematic: { added: 0, removed: 0, changed: 0 },
        pcb: { added: 0, removed: 0, changed: 0 },
        bom: { added: 0, removed: 0, changed: 0 },
    },
};

const readiness: DesignCompareReadiness = {
    stage: "complete",
    domains: { schematic: "ready", bom: "ready", pcb: "ready", stackup: "ready", fabrication: "ready" },
};

const TABS = ["files", "schematic", "pcb", "bom", "stackup", "routeMetrics", "projectDiff"] as const;

function manifest(names: readonly string[]): DesignCompareBundleV2 {
    return {
        schema: "prism.design_compare_bundle_v2",
        resultSchema: "prism.design_compare.result.a1",
        base: "base-commit",
        head: "head-commit",
        revisions: { base: result.base, head: result.head },
        readiness,
        counts: result.counts,
        modes: { base: "bundle", head: "source-tree" },
        sidecars: Object.fromEntries(names.map((name) => [name, {
            digest: name.padEnd(64, "0"),
            sizeBytes: 1,
            mediaType: "application/json",
            url: `/sidecars/${name}`,
        }])),
    };
}

describe("comparison result loader", () => {
    beforeEach(() => {
        vi.mocked(fetchApi).mockReset();
    });

    it("loads every v2 manifest sidecar and reconstructs the result", async () => {
        const fabrication = { present: true, layers: [], warnings: [] };
        const values: Record<string, unknown> = {
            ...Object.fromEntries(TABS.map((tab) => [tab, result[tab]])),
            fabrication,
        };
        vi.mocked(fetchApi).mockImplementation(async (url) =>
            response(values[String(url).split("/").pop() ?? ""]));

        const loaded = (await hydrateDesignComparePayload(
            manifest([...TABS, "fabrication"]),
        ))!;

        expect(vi.mocked(fetchApi).mock.calls.map(([url]) => url).sort()).toEqual(
            [...TABS, "fabrication"].map((name) => `/sidecars/${name}`).sort(),
        );
        expect(loaded).toEqual({
            ...result,
            readiness,
            fabrication,
            sidecarUrls: Object.fromEntries(
                [...TABS, "fabrication"].map((name) => [name, `/sidecars/${name}`]),
            ),
        });
    });

    it("loads a v2 manifest that has no fabrication sidecar", async () => {
        const values: Record<string, unknown> = Object.fromEntries(
            TABS.map((tab) => [tab, result[tab]]),
        );
        vi.mocked(fetchApi).mockImplementation(async (url) =>
            response(values[String(url).split("/").pop() ?? ""]));

        const loaded = (await hydrateDesignComparePayload(manifest(TABS)))!;

        expect(fetchApi).toHaveBeenCalledTimes(TABS.length);
        expect(loaded.fabrication).toBeUndefined();
        expect(loaded.stackup.present).toBe(false);
    });

    it("rejects the removed legacy v1 and v3 schemas", async () => {
        const v1Manifest = {
            schema: "prism.design_compare_bundle_v1",
            base: "base",
            head: "head",
            domains: {},
            sidecars: {},
        } as never;
        const v3Result = {
            schema: "prism.semantic_comparison_v3",
            schematic: { changes: [] },
            pcb: { changes: [] },
            document_diff: {},
        } as never;

        await expect(hydrateDesignComparePayload(v1Manifest))
            .rejects.toThrow("Unknown comparison result schema");
        await expect(hydrateDesignComparePayload(v3Result))
            .rejects.toThrow("Unknown comparison result schema");
        expect(fetchApi).not.toHaveBeenCalled();
    });
});
