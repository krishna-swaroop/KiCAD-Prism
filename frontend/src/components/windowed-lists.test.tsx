import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { CommentPanel } from "./comment-panel";
import type { Comment } from "@/types/comments";

vi.mock("@/features/rich-comments/unread", () => ({
    useUnreadThreads: () => ({ isUnread: () => false, markSeen: () => undefined }),
}));
vi.mock("@/features/rich-comments/thread-message", () => ({ ThreadMessage: () => null }));
vi.mock("@/features/rich-comments/rich-composer", () => ({ RichComposer: () => null }));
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

function renderPanel(count: number) {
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
                canModify={false}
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
