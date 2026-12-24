import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { AssemblyAssistantFrame } from "./assembly-assistant-frame";

const KEY = "KiCad_HTML_BOM__board__A__#checkboxStorage_Placed";

function renderFrame(): HTMLIFrameElement {
    render(<AssemblyAssistantFrame url="/api/projects/p/ibom" />);
    return screen.getByTitle<HTMLIFrameElement>("Assembly Assistant");
}

function post(source: Window | null, data: unknown): void {
    fireEvent(window, new MessageEvent("message", { source, data }));
}

describe("AssemblyAssistantFrame", () => {
    beforeEach(() => localStorage.clear());

    it("keeps the page out of this origin and hands it only its own entries", () => {
        localStorage.setItem(KEY, "1,2");
        localStorage.setItem("prism-other", "private");
        const frame = renderFrame();
        expect(frame.getAttribute("sandbox")).not.toContain("allow-same-origin");
        expect(JSON.parse(frame.name)).toEqual({ [KEY]: "1,2" });
    });

    it("saves and clears the marks the page reports", () => {
        const frame = renderFrame();
        post(frame.contentWindow, { type: "prism-ibom-storage", key: KEY, value: "3" });
        expect(localStorage.getItem(KEY)).toBe("3");
        post(frame.contentWindow, { type: "prism-ibom-storage", key: KEY, value: null });
        expect(localStorage.getItem(KEY)).toBeNull();
    });

    it("ignores other windows and keys that are not the page's", () => {
        const frame = renderFrame();
        post(window, { type: "prism-ibom-storage", key: KEY, value: "3" });
        post(frame.contentWindow, { type: "prism-ibom-storage", key: "prism-other", value: "3" });
        expect(localStorage).toHaveLength(0);
    });
});
