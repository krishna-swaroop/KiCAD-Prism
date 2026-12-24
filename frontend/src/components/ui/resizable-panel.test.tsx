import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

import { ResizablePanel } from "./resizable-panel";

beforeEach(() => window.localStorage.clear());

function panelOf(container: HTMLElement): HTMLElement {
    return container.querySelector("aside")!;
}

describe("resizable panel", () => {
    it("clamps a stored width into the allowed range", () => {
        window.localStorage.setItem("test.width", "5000");
        const { container } = render(
            <ResizablePanel
                side="right"
                storageKey="test.width"
                defaultWidth={400}
                minWidth={280}
                // Under what jsdom's 1024 px window allows, so this limit is the one that applies.
                maxWidth={450}
            >
                <span>content</span>
            </ResizablePanel>,
        );

        expect(panelOf(container).style.width).toBe("450px");
    });

    it("resizes from the keyboard, not only by dragging", () => {
        const { container } = render(
            <ResizablePanel
                side="right"
                storageKey="test.width"
                defaultWidth={400}
                aria-label="Selected change"
            >
                <span>content</span>
            </ResizablePanel>,
        );
        const handle = screen.getByRole("separator");

        // A right-hand panel grows when its edge moves left.
        fireEvent.keyDown(handle, { key: "ArrowLeft" });
        expect(panelOf(container).style.width).toBe("416px");

        fireEvent.keyDown(handle, { key: "ArrowRight" });
        expect(panelOf(container).style.width).toBe("400px");
    });

    it("grows a left panel in the opposite direction from a right one", () => {
        const { container } = render(
            <ResizablePanel
                side="left"
                storageKey="test.left"
                defaultWidth={360}
            >
                <span>content</span>
            </ResizablePanel>,
        );

        fireEvent.keyDown(screen.getByRole("separator"), { key: "ArrowRight" });
        expect(panelOf(container).style.width).toBe("376px");
    });

    it("returns to its default width on double click", () => {
        window.localStorage.setItem("test.width", "600");
        const { container } = render(
            <ResizablePanel
                side="right"
                storageKey="test.width"
                defaultWidth={400}
            >
                <span>content</span>
            </ResizablePanel>,
        );

        fireEvent.doubleClick(screen.getByRole("separator"));
        expect(panelOf(container).style.width).toBe("400px");
    });

    it("describes its range to assistive technology", () => {
        render(
            <ResizablePanel
                side="right"
                storageKey="test.width"
                defaultWidth={400}
                minWidth={280}
                maxWidth={720}
                aria-label="Selected change"
            >
                <span>content</span>
            </ResizablePanel>,
        );
        const handle = screen.getByRole("separator");

        expect(handle.getAttribute("aria-valuenow")).toBe("400");
        expect(handle.getAttribute("aria-valuemin")).toBe("280");
        expect(handle.getAttribute("aria-valuemax")).toBe("720");
        expect(handle.getAttribute("aria-label")).toBe("Resize Selected change");
    });

    it("does not persist a viewport emergency shrink as the preferred width", () => {
        window.localStorage.setItem("test.width", "512");
        const { container } = render(
            <ResizablePanel
                side="right"
                storageKey="test.width"
                defaultWidth={400}
                minWidth={240}
            >
                <span>content</span>
            </ResizablePanel>,
        );

        expect(panelOf(container).style.width).toBe("512px");

        // A narrow window forces the panel to yield, but the stored preference
        // must survive so widening the window restores what the reviewer chose.
        Object.defineProperty(window, "innerWidth", {
            configurable: true,
            value: 600,
        });
        fireEvent(window, new Event("resize"));

        expect(Number(panelOf(container).style.width.replace("px", "")))
            .toBeLessThan(512);
        expect(window.localStorage.getItem("test.width")).toBe("512");
    });
});
