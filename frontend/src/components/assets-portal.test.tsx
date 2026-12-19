import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { MemoryRouter, useLocation } from "react-router-dom";
import { forgetServerState } from "@/lib/server-state";
import { AssetsPortal } from "./assets-portal";

const api = vi.hoisted(() => ({ fetchJson: vi.fn(), fetchApi: vi.fn(), readApiError: vi.fn() }));
vi.mock("@/lib/api", () => api);
vi.mock("@/components/repository-models/model-viewport", () => ({ ModelViewport: () => null }));
function Location() { return <output data-testid="location">{useLocation().search}</output>; }
const file = (path: string) => ({ name: path.split("/").pop(), path, size: 10, is_dir: false, type: path.split(".").pop(), modified_date: "" });
afterEach(() => { cleanup(); forgetServerState([]); vi.resetAllMocks(); });

it("previews STEP and GLB files in an output folder through the repository model list", async () => {
    const sha = "c".repeat(40);
    api.fetchApi.mockImplementation(async (url: string) => ({
        ok: true,
        json: async () => url.includes("type=design") ? [file("board.step"), file("board.glb"), file("board.pdf"), file("other.stp")] : [],
    }));
    api.fetchJson.mockResolvedValue({
        commit: sha, outputFolders: { design: "sub/Design-Outputs" },
        items: [{ path: "sub/Design-Outputs/board.step", name: "board.step", sizeBytes: 10 }, { path: "sub/Design-Outputs/board.glb", name: "board.glb", sizeBytes: 10 }],
    });
    render(<MemoryRouter initialEntries={["/?section=assets"]}><AssetsPortal projectId="p1" commit={sha} /><Location /></MemoryRouter>);
    const step = await screen.findByRole("button", { name: "Preview board.step" });
    const glb = screen.getByRole("button", { name: "Preview board.glb" });
    expect(screen.queryByRole("button", { name: "Preview board.pdf" })).toBeNull();
    // Not in the listing at this commit, so nothing to open.
    expect(screen.queryByRole("button", { name: "Preview other.stp" })).toBeNull();
    fireEvent.click(step);
    expect(screen.getByTestId("location").textContent).toContain("model=sub%2FDesign-Outputs%2Fboard.step");
    fireEvent.click(glb);
    expect(screen.getByTestId("location").textContent).toContain("model=sub%2FDesign-Outputs%2Fboard.glb");
});
