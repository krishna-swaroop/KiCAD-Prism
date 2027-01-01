import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DocumentationBrowser } from "./documentation-browser";

const api = vi.hoisted(() => ({ fetchJson: vi.fn() }));
vi.mock("@/lib/api", () => api);

const docFile = (path: string) => ({
    name: path.split("/").pop() ?? path,
    path,
    size: 42,
    is_dir: false,
    type: "md",
    modified_date: "",
});

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

describe("DocumentationBrowser", () => {
    it("renders an error state instead of 'No documentation found' when fetchJson fails", async () => {
        api.fetchJson.mockRejectedValueOnce(new Error("Docs endpoint failed"));

        render(<DocumentationBrowser projectId="p1" commit={"a".repeat(40)} />);

        const alert = await screen.findByRole("alert");
        expect(alert.textContent).toContain("Docs endpoint failed");
        expect(screen.queryByText("No documentation found")).toBeNull();
    });

    it("clears the prior commit's tree when switching to a commit whose fetch fails", async () => {
        const commitA = "a".repeat(40);
        const commitB = "b".repeat(40);
        api.fetchJson
            .mockResolvedValueOnce([docFile("guide.md")])
            .mockRejectedValueOnce(new Error("Commit B unreadable"));

        const { rerender } = render(<DocumentationBrowser projectId="p1" commit={commitA} />);
        expect(await screen.findByText("guide.md")).toBeTruthy();

        rerender(<DocumentationBrowser projectId="p1" commit={commitB} />);

        const alert = await screen.findByRole("alert");
        expect(alert.textContent).toContain("Commit B unreadable");
        expect(screen.queryByText("guide.md")).toBeNull();
        expect(screen.queryByText("No documentation found")).toBeNull();
    });
});
