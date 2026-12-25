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
});
