import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, useLocation } from "react-router-dom";
import { forgetServerState } from "@/lib/server-state";
import { RepositoryModels, modelSource, outputModelPath } from "./repository-models";

const api = vi.hoisted(() => ({ fetchJson: vi.fn(), fetchApi: vi.fn(), readApiError: vi.fn() }));
vi.mock("@/lib/api", () => api);
vi.mock("./model-viewport", () => ({ ModelViewport: ({ name }: { name: string }) => <div data-testid="model">{name}</div> }));
function Location() { return <output data-testid="location">{useLocation().search}</output>; }
function show(search = "?section=assets", commit: string | null = "a".repeat(40)) {
    return render(<MemoryRouter initialEntries={[search]}><RepositoryModels projectId="p1" commit={commit} /><Location /></MemoryRouter>);
}
afterEach(() => { cleanup(); forgetServerState([]); vi.resetAllMocks(); });

describe("3D models", () => {
    it("opens a sibling STEP at the listing's immutable commit and keeps unrelated URL state", async () => {
        const sha = "b".repeat(40);
        api.fetchJson.mockResolvedValue({ commit: sha, items: [{ path: "core/body.STP", name: "body.STP", sizeBytes: 123 }] });
        api.fetchApi.mockResolvedValue({ ok: true, blob: async () => new Blob(["glTF"]) });
        show("?section=assets&branch=feature", null);
        fireEvent.click(await screen.findByRole("button", { name: "Preview core/body.STP" }));
        expect(await screen.findByTestId("model")).toHaveTextContent("body.STP");
        expect(api.fetchApi.mock.calls[0][0]).toContain(`commit=${sha}&path=core%2Fbody.STP`);
        expect(screen.getByTestId("location").textContent).toContain("branch=feature");
        expect(screen.getByTestId("location").textContent).toContain("model=core%2Fbody.STP");
        fireEvent.click(screen.getByRole("button", { name: "Close" }));
        await waitFor(() => expect(screen.queryByTestId("model")).toBeNull());
        expect(screen.getByTestId("location").textContent).not.toContain("model=");
    });
    it("shows empty repositories and read failures", async () => {
        api.fetchJson.mockResolvedValue({ commit: "a".repeat(40), items: [] });
        show();
        expect(await screen.findByText(/No 3D models/)).toBeTruthy();
        cleanup(); forgetServerState([]);
        api.fetchJson.mockRejectedValue(new Error("Access denied"));
        show();
        expect(await screen.findByRole("alert")).toHaveTextContent("Access denied");
    });
    it("shows conversion failure instead of an empty viewer", async () => {
        api.fetchJson.mockResolvedValue({ commit: "a".repeat(40), items: [{ path: "bad.step", name: "bad.step", sizeBytes: 1 }] });
        api.fetchApi.mockResolvedValue({ ok: false });
        api.readApiError.mockResolvedValue("This STEP file could not be converted for preview");
        show("?section=assets&model=bad.step");
        expect(await screen.findByRole("alert")).toHaveTextContent("could not be converted");
        expect(screen.queryByTestId("model")).toBeNull();
    });
    it("sorts by path and filters by name or folder once the list is long", async () => {
        const paths = ["z/last.step", "Design-Outputs/3DModel/board.step", "packages3D/a.stp", "packages3D/b.step", "lib/c.step", "lib/d.step"];
        api.fetchJson.mockResolvedValue({ commit: "a".repeat(40), items: paths.map((path) => ({ path, name: path.split("/").pop(), sizeBytes: 1 })) });
        show();
        const rows = await screen.findAllByRole("button", { name: /^Preview / });
        expect(rows[0]).toHaveAccessibleName("Preview Design-Outputs/3DModel/board.step");
        expect(rows.at(-1)).toHaveAccessibleName("Preview z/last.step");
        fireEvent.change(screen.getByRole("textbox", { name: "Filter 3D models" }), { target: { value: "PACKAGES3d" } });
        expect(screen.getAllByRole("button", { name: /^Preview / })).toHaveLength(2);
        fireEvent.change(screen.getByRole("textbox", { name: "Filter 3D models" }), { target: { value: "nothing" } });
        expect(screen.getByText("No matches")).toBeTruthy();
    });
    it("hides the filter for short lists", async () => {
        api.fetchJson.mockResolvedValue({ commit: "a".repeat(40), items: [{ path: "a.step", name: "a.step", sizeBytes: 1 }] });
        show();
        await screen.findByRole("button", { name: "Preview a.step" });
        expect(screen.queryByRole("textbox", { name: "Filter 3D models" })).toBeNull();
    });
});

describe("outputModelPath", () => {
    const models = { commit: "a", outputFolders: { design: "sub/Design-Outputs", manufacturing: "" },
        items: [{ path: "sub/Design-Outputs/3D/board.step", name: "board.step", sizeBytes: 1 }, { path: "case.step", name: "case.step", sizeBytes: 1 }] };
    it("maps an output path to the listed repository path", () => {
        expect(outputModelPath(models, "design", "3D/board.step")).toBe("sub/Design-Outputs/3D/board.step");
        expect(outputModelPath(models, "manufacturing", "case.step")).toBe("case.step");
    });
    it("has no preview for unlisted files or unknown folders", () => {
        expect(outputModelPath(models, "design", "missing.step")).toBeNull();
        expect(outputModelPath({ ...models, outputFolders: {} }, "design", "3D/board.step")).toBeNull();
        expect(outputModelPath(undefined, "design", "3D/board.step")).toBeNull();
    });
});

describe("GLB models", () => {
    const sha = "f".repeat(40);
    const models = { commit: sha, outputFolders: { design: "sub/Design-Outputs" },
        items: [{ path: "sub/Design-Outputs/3D/board.glb", name: "board.glb", sizeBytes: 1 }] };
    it("previews a listed GLB through the same endpoint as STEP files", () => {
        expect(outputModelPath(models, "design", "3D/board.glb")).toBe("sub/Design-Outputs/3D/board.glb");
        expect(modelSource("p1", models, "sub/Design-Outputs/3D/board.glb")?.url)
            .toBe(`/api/projects/p1/repository-models/preview?commit=${sha}&path=sub%2FDesign-Outputs%2F3D%2Fboard.glb`);
    });
    it("has no source for unlisted models", () => {
        expect(outputModelPath(models, "design", "other.glb")).toBeNull();
        expect(modelSource("p1", models, "elsewhere/board.glb")).toBeNull();
        expect(modelSource("p1", models, null)).toBeNull();
    });
    it("opens a GLB named in the URL", async () => {
        api.fetchJson.mockResolvedValue(models);
        api.fetchApi.mockResolvedValue({ ok: true, blob: async () => new Blob(["glTF"]) });
        show("?section=assets&model=sub%2FDesign-Outputs%2F3D%2Fboard.glb");
        expect(await screen.findByTestId("model")).toHaveTextContent("board.glb");
        expect(api.fetchApi.mock.calls[0][0]).toContain("/repository-models/preview?");
    });
});
