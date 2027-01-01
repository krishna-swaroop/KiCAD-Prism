import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useDesignCompareJob } from "./use-design-compare-job";

const api = vi.hoisted(() => ({
    fetchApi: vi.fn(),
    readApiError: vi.fn(async (_res: Response, fallback: string) => fallback),
}));
const jobs = vi.hoisted(() => ({
    isAbortError: (err: unknown) => err instanceof DOMException && err.name === "AbortError",
    watchPrismJob: vi.fn(),
}));
const loader = vi.hoisted(() => ({
    hydrateDesignComparePayload: vi.fn(),
}));

vi.mock("@/lib/api", () => api);
vi.mock("@/lib/jobs", () => jobs);
vi.mock("./comparison-result-loader", () => loader);

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

describe("useDesignCompareJob", () => {
    it("stops polling locally on unmount without sending DELETE to cancel a shared job", async () => {
        api.fetchApi.mockResolvedValueOnce({
            ok: true,
            json: async () => ({ job_id: "job-shared-1" }),
        } as Response);

        let pollSignal: AbortSignal | undefined;
        jobs.watchPrismJob.mockImplementation((_jobId: string, opts: { signal?: AbortSignal }) => {
            pollSignal = opts.signal;
            return new Promise(() => {});
        });

        const { unmount } = renderHook(() => useDesignCompareJob("p1", "aaa", "bbb"));

        await waitFor(() => expect(jobs.watchPrismJob).toHaveBeenCalledWith(
            "job-shared-1",
            expect.objectContaining({ signal: expect.any(AbortSignal) }),
        ));
        expect(pollSignal?.aborted).toBe(false);

        unmount();

        expect(pollSignal?.aborted).toBe(true);
        const deleteCalls = api.fetchApi.mock.calls.filter(
            ([, init]) => (init as RequestInit | undefined)?.method === "DELETE",
        );
        expect(deleteCalls).toHaveLength(0);
    });
});
