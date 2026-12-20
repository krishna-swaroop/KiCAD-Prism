import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { CommentPanel } from "./comment-panel";
import type { Comment } from "@/types/comments";

vi.mock("@/features/rich-comments/unread", () => ({
    useUnreadThreads: () => ({ isUnread: () => false, markSeen: () => undefined }),
}));
vi.mock("@/features/rich-comments/thread-message", () => ({ ThreadMessage: () => null }));
// A textarea standing in for the editor: it opens on `initialMarkdown` and reports each change.
vi.mock("@/features/rich-comments/rich-composer", () => ({
    RichComposer: ({ initialMarkdown, onChange, ariaLabel }: {
        initialMarkdown?: string;
        onChange: (state: { markdown: string; uploading: boolean }) => void;
        ariaLabel: string;
    }) => (
        <textarea
            aria-label={ariaLabel}
            defaultValue={initialMarkdown ?? ""}
            onChange={(event) => onChange({ markdown: event.target.value, uploading: false })}
        />
    ),
}));
vi.mock("@/features/rich-comments/snip-gallery", () => ({ SnipGallery: () => null }));
vi.mock("@/features/tracker-integration/reply-tracker-state", () => ({ ReplyTrackerState: () => null }));
vi.mock("@/features/tracker-integration/tracker-issue-action", () => ({ TrackerIssueAction: () => null }));

// jsdom applies no stylesheet of ours: give the panel's scroller the overflow the app's CSS gives it.
beforeAll(() => {
    const style = document.createElement("style");
    style.textContent = ".overflow-auto { overflow-y: auto; }";
    document.head.appendChild(style);
});

function comments(count: number): Comment[] {
    return Array.from({ length: count }, (_, index) => ({
        id: `c${index}`,
        context: index % 2 ? "PCB" : "SCH",
        status: "OPEN",
        content: `thread ${index}`,
        author: "a",
        createdAt: "2026-01-01T00:00:00Z",
        replies: [],
    })) as unknown as Comment[];
}

function renderPanel(count: number, canModify = false) {
    return render(
        <MemoryRouter>
            <CommentPanel
                projectId="p1"
                comments={comments(count)}
                onClose={() => undefined}
                onResolve={() => undefined}
                onReply={async () => undefined}
                onDelete={async () => undefined}
                onCommentClick={() => undefined}
                canModify={canModify}
                embedded
            />
        </MemoryRouter>,
    );
}

describe("CommentPanel windowing", () => {
    it("renders every thread of a short list", () => {
        const { container } = renderPanel(40);
        expect(container.querySelectorAll("[data-row]")).toHaveLength(40 + 2);
        expect(screen.getByText("Schematic")).toBeTruthy();
        expect(screen.getByText("PCB Layout")).toBeTruthy();
    });

    it("mounts only the threads near the viewport of a long list", () => {
        const { container } = renderPanel(1000);
        const rows = container.querySelectorAll("[data-row]").length;
        expect(rows).toBeGreaterThan(0);
        expect(rows).toBeLessThan(120);
    });
});

describe("CommentPanel row state across windowing", () => {
    it("keeps an open reply and its draft when its thread scrolls out of view and back", async () => {
        vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) =>
            window.setTimeout(() => callback(0), 0));
        vi.stubGlobal("cancelAnimationFrame", (handle: number) => window.clearTimeout(handle));
        const scrollerOf = (node: Element) => node.closest(".overflow-auto") as HTMLElement;
        const rect = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
            const make = (top: number, height: number) => ({ top, height, bottom: top + height, left: 0, right: 0, width: 0, x: 0, y: top, toJSON: () => ({}) });
            if (this.classList.contains("overflow-auto")) return make(0, 600);
            if (this.hasAttribute("data-row")) return make(0, 100);
            const scroller = scrollerOf(this);
            return make(scroller ? -scroller.scrollTop : 0, 0);
        });
        const client = vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockImplementation(function (this: HTMLElement) {
            return this.classList.contains("overflow-auto") ? 600 : 0;
        });
        try {
            const { container } = renderPanel(400, true);
            const scroller = container.querySelector(".overflow-auto") as HTMLElement;
            const scrollTo = async (top: number) => {
                scroller.scrollTop = top;
                await act(async () => {
                    scroller.dispatchEvent(new Event("scroll"));
                    await new Promise((resolve) => window.setTimeout(resolve, 5));
                });
            };
            await waitFor(() => expect(screen.getAllByRole("button", { name: /reply/i }).length).toBeGreaterThan(0));

            fireEvent.click(screen.getAllByRole("button", { name: /^reply$/i })[0]);
            fireEvent.change(screen.getByLabelText("Reply"), { target: { value: "half-written answer" } });

            await scrollTo(100 * 300);
            await waitFor(() => expect(screen.queryByLabelText("Reply")).toBeNull());

            await scrollTo(0);
            await waitFor(() => expect(screen.getByLabelText("Reply")).toBeTruthy());
            expect((screen.getByLabelText("Reply") as HTMLTextAreaElement).value).toBe("half-written answer");
        } finally {
            rect.mockRestore();
            client.mockRestore();
            vi.unstubAllGlobals();
        }
    });
});
