import { render } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";

import type { PrismSemanticViewerElement } from "@/types/prism-semantic-viewer";
import type { Pose, SystemDocument, SystemModel } from "../api";
import { Kept } from "../kept";
import { ConnectorMarks } from "./connector-marks";

describe("ConnectorMarks", () => {
  it("tracks camera moves such as Fit even without pointer, wheel, or key events", () => {
    const frames: FrameRequestCallback[] = [];
    const origRaf = globalThis.requestAnimationFrame;
    const origCancel = globalThis.cancelAnimationFrame;
    globalThis.requestAnimationFrame = vi.fn((cb: FrameRequestCallback) => {
      frames.push(cb);
      return frames.length;
    });
    globalThis.cancelAnimationFrame = vi.fn();

    try {
      let projected = { x: 100, y: 120 };
      const viewer = {
        projectPoint: vi.fn(() => projected),
        pickSurfaceAt: vi.fn(() => null),
      } as unknown as PrismSemanticViewerElement;
      const host = createRef<HTMLDivElement>();
      const doc = {
        occurrences: [{ id: "d1", name: "Radio", connectors: [{ name: "J1", pinCount: 1, at: { pointMm: [1, 2, 3], normal: [0, 0, 1] } }] }],
        patches: [],
      } as unknown as SystemDocument;
      const poses = new Map<string, Pose>();
      const models = new Map<string, SystemModel>([["d1", { key: "m1", name: "M", kind: "glb", up: "z", boundsMm: { minMm: [0, 0, 0], maxMm: [1, 1, 1] }, url: "/m.glb" }]]);

      const { getByRole, unmount } = render(
        <div ref={host}>
          <Kept shown>
            {() => (
              <ConnectorMarks
                viewer={viewer}
                host={host}
                document={doc}
                poses={poses}
                models={models}
                selected={null}
                pointing={null}
                onPlaced={vi.fn()}
                onStop={vi.fn()}
                onSelect={vi.fn()}
              />
            )}
          </Kept>
        </div>,
      );

      const dot = getByRole("button", { name: "J1 of Radio" });
      expect(dot.style.transform).toBe("translate(100px, 120px)");

      // Simulate Fit moving the camera without any DOM pointer/wheel/key event.
      projected = { x: 260, y: 310 };
      const next = frames.shift();
      expect(next).toBeDefined();
      next!(16);
      expect(dot.style.transform).toBe("translate(260px, 310px)");
      unmount();
    } finally {
      globalThis.requestAnimationFrame = origRaf;
      globalThis.cancelAnimationFrame = origCancel;
    }
  });
});
