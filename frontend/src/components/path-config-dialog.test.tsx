import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PathConfigDialog } from "./path-config-dialog";

const api = vi.hoisted(() => ({
    fetchApi: vi.fn(),
    fetchJson: vi.fn(),
    readApiError: vi.fn(async (_res: Response, fallback: string) => fallback),
}));
const toastMock = vi.hoisted(() => ({
    error: vi.fn(),
    success: vi.fn(),
}));

vi.mock("@/lib/api", () => api);
vi.mock("sonner", () => ({ toast: toastMock }));
vi.mock("@/components/design-data-section", () => ({ DesignDataSection: () => null }));

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

describe("PathConfigDialog", () => {
    it("shows a load error and keeps Save disabled when GET /config fails", async () => {
        api.fetchJson.mockRejectedValueOnce(new Error("Config endpoint unavailable"));

        render(<PathConfigDialog projectId="p1" open onOpenChange={vi.fn()} />);

        const alert = await screen.findByRole("alert");
        expect(alert.textContent).toContain("Config endpoint unavailable");
        expect(toastMock.error).toHaveBeenCalledWith("Config endpoint unavailable");

        // Editing a field after a failed load must NOT enable Save (prevents clobbering workflows with []).
        fireEvent.change(screen.getByLabelText("Project Description"), {
            target: { value: "Edited description" },
        });
        const saveButton = screen.getByRole("button", { name: /save configuration/i }) as HTMLButtonElement;
        expect(saveButton.disabled).toBe(true);
        expect(api.fetchApi).not.toHaveBeenCalled();
    });

    it("awaits PUT /config before PUT /name and skips /name when /config fails", async () => {
        api.fetchJson.mockResolvedValueOnce({
            config: {
                project_name: "Old Name",
                description: "Old desc",
                workflows: [{ id: "design", name: "Design" }],
            },
            resolved: {},
            source: "explicit",
        });

        render(<PathConfigDialog projectId="p1" open onOpenChange={vi.fn()} />);

        await waitFor(() =>
            expect((screen.getByLabelText("Project Name") as HTMLInputElement).value).toBe("Old Name"),
        );

        fireEvent.change(screen.getByLabelText("Project Name"), { target: { value: "New Name" } });
        fireEvent.change(screen.getByLabelText("Project Description"), { target: { value: "New desc" } });

        api.fetchApi.mockResolvedValueOnce({ ok: false, status: 500 } as Response);
        api.readApiError.mockResolvedValueOnce("Disk full");

        fireEvent.click(screen.getByRole("button", { name: /save configuration/i }));

        const alert = await screen.findByRole("alert");
        expect(alert.textContent).toContain("Disk full");
        expect(toastMock.error).toHaveBeenCalledWith("Disk full");
        // Only /config was called; /name was not sent because /config failed.
        expect(api.fetchApi).toHaveBeenCalledTimes(1);
        expect(api.fetchApi.mock.calls[0][0]).toBe("/api/projects/p1/config");
    });

    it("reports partial failure cleanly when PUT /config succeeds but PUT /name fails", async () => {
        api.fetchJson.mockResolvedValueOnce({
            config: {
                project_name: "Old Name",
                description: "Old desc",
                workflows: [{ id: "design" }],
            },
            resolved: {},
            source: "explicit",
        });

        render(<PathConfigDialog projectId="p1" open onOpenChange={vi.fn()} />);

        await waitFor(() =>
            expect((screen.getByLabelText("Project Name") as HTMLInputElement).value).toBe("Old Name"),
        );

        fireEvent.change(screen.getByLabelText("Project Name"), { target: { value: "New Name" } });

        const callOrder: string[] = [];
        api.fetchApi
            .mockImplementationOnce(async (url: string) => {
                callOrder.push(url);
                return {
                    ok: true,
                    json: async () => ({ config: { description: "Old desc" }, resolved: {} }),
                } as Response;
            })
            .mockImplementationOnce(async (url: string) => {
                callOrder.push(url);
                return { ok: false, status: 400 } as Response;
            });
        api.readApiError.mockResolvedValueOnce("Name already in use");

        fireEvent.click(screen.getByRole("button", { name: /save configuration/i }));

        const alert = await screen.findByRole("alert");
        expect(alert.textContent).toContain("Name already in use");
        expect(callOrder).toEqual(["/api/projects/p1/config", "/api/projects/p1/name"]);
        // Project name remains dirty so the user can fix or retry it.
        const saveButton = screen.getByRole("button", { name: /save configuration/i }) as HTMLButtonElement;
        expect(saveButton.disabled).toBe(false);
    });

    it("aborts an in-flight Retry on project switch so it neither overwrites newer config nor fires a stale error toast", async () => {
        type Deferred<T> = {
            promise: Promise<T>;
            resolve: (value: T) => void;
            reject: (reason?: unknown) => void;
        };
        const defer = <T,>(): Deferred<T> => {
            let resolve!: (value: T) => void;
            let reject!: (reason?: unknown) => void;
            const promise = new Promise<T>((res, rej) => {
                resolve = res;
                reject = rej;
            });
            return { promise, resolve, reject };
        };

        const retryDeferred = defer<{ config: { project_name: string }; resolved: Record<string, string | null>; source: string }>();
        let retrySignal: AbortSignal | undefined;

        api.fetchJson
            .mockRejectedValueOnce(new Error("Initial load failed"))
            .mockImplementationOnce((_url: string, init?: RequestInit) => {
                retrySignal = init?.signal ?? undefined;
                return retryDeferred.promise;
            })
            .mockResolvedValueOnce({
                config: { project_name: "Project Two", description: "Fresh config", workflows: [] },
                resolved: {},
                source: "explicit",
            });

        const { rerender } = render(<PathConfigDialog projectId="p1" open onOpenChange={vi.fn()} />);

        await screen.findByRole("alert");
        expect(toastMock.error).toHaveBeenCalledTimes(1);

        fireEvent.click(screen.getByRole("button", { name: "Retry" }));
        expect(retrySignal).toBeDefined();
        expect(retrySignal?.aborted).toBe(false);

        // Switch project while Retry for p1 is still in flight.
        rerender(<PathConfigDialog projectId="p2" open onOpenChange={vi.fn()} />);
        expect(retrySignal?.aborted).toBe(true);

        await waitFor(() =>
            expect((screen.getByLabelText("Project Name") as HTMLInputElement).value).toBe("Project Two"),
        );

        // Even if the stale Retry resolves late, it must not overwrite Project Two.
        retryDeferred.resolve({
            config: { project_name: "Stale Project One" },
            resolved: {},
            source: "explicit",
        });
        await Promise.resolve();
        expect((screen.getByLabelText("Project Name") as HTMLInputElement).value).toBe("Project Two");
        expect(toastMock.error).toHaveBeenCalledTimes(1);
    });

    it("aborts an in-flight Retry on dialog close and suppresses stale error toasts", async () => {
        let rejectRetry!: (reason?: unknown) => void;
        let retrySignal: AbortSignal | undefined;

        api.fetchJson
            .mockRejectedValueOnce(new Error("Initial load failed"))
            .mockImplementationOnce((_url: string, init?: RequestInit) => {
                retrySignal = init?.signal ?? undefined;
                return new Promise((_resolve, reject) => {
                    rejectRetry = reject;
                });
            });

        const { rerender } = render(<PathConfigDialog projectId="p1" open onOpenChange={vi.fn()} />);

        await screen.findByRole("alert");
        expect(toastMock.error).toHaveBeenCalledTimes(1);

        fireEvent.click(screen.getByRole("button", { name: "Retry" }));
        expect(retrySignal?.aborted).toBe(false);

        rerender(<PathConfigDialog projectId="p1" open={false} onOpenChange={vi.fn()} />);
        expect(retrySignal?.aborted).toBe(true);

        // Even a non-AbortError rejection after close must be ignored.
        rejectRetry(new Error("Late network failure"));
        await Promise.resolve();
        expect(toastMock.error).toHaveBeenCalledTimes(1);
    });
});
