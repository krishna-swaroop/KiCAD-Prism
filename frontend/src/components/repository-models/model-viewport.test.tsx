import { cleanup, render, waitFor, screen, fireEvent } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ModelViewport } from "./model-viewport";

vi.mock("@/lib/viewer-scripts", () => ({ ensureSemanticViewerLoaded: async () => undefined }));
const scene = vi.fn();
class FakeViewer extends HTMLElement {
    setSystemScene = scene;
    setLabelsVisible = vi.fn();
    frameAll = vi.fn();
}
if (!customElements.get("prism-semantic-viewer")) customElements.define("prism-semantic-viewer", FakeViewer);
Object.defineProperty(URL, "createObjectURL", { configurable: true, value: vi.fn(() => "blob:http://localhost/model") });
Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: vi.fn() });
afterEach(() => { cleanup(); vi.clearAllMocks(); });
it("uses the existing read-only renderer and revokes its object URL on close", async () => {
    const view = render(<ModelViewport blob={new Blob(["glTF"])} name="core.step" />);
    await waitFor(() => expect(scene).toHaveBeenCalledOnce());
    expect(scene.mock.calls[0][0].occurrences[0].model.url).toBe("blob:http://localhost/model");
    expect(view.container.querySelector("prism-semantic-viewer")?.getAttribute("move-allowed")).toBe("false");
    view.unmount();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:http://localhost/model");
});

it("reports asynchronous model load errors", async () => {
    const view = render(<ModelViewport blob={new Blob(["glTF"])} name="empty.step" />);
    await waitFor(() => expect(scene).toHaveBeenCalledOnce());
    fireEvent(view.container.querySelector("prism-semantic-viewer")!, new CustomEvent("prism-semantic-viewer:error"));
    expect(await screen.findByRole("alert")).toHaveTextContent("could not display");
});
