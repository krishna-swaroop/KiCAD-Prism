// @vitest-environment jsdom
import { cleanup, createEvent, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { SystemDocument, SystemView, ViewConnector, ViewOccurrence } from "../api";
import { SystemSheet } from "../system-sheet";
import { fitView } from "../use-system";

const pin = (n: number) => ({ number: String(n), name: `P${n}`, net: `NET_${n}` });
const connector = (name: string, count = 4) =>
  ({ name, mpn: null, part: null, mount: null, hasDatum: false, pinCount: count, pins: Array.from({ length: count }, (_, i) => pin(i + 1)) }) as unknown as ViewConnector;
const board = (id: string, ...connectors: ViewConnector[]) =>
  ({ id, kind: "board", name: id.toUpperCase(), source: {}, status: "ready", connectors }) as unknown as ViewOccurrence;

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", class {
    constructor(private readonly tell: (entries: object[]) => void) {}
    observe() { this.tell([{ contentRect: { width: 800, height: 600 } }]); }
    disconnect() {}
  });
  Element.prototype.setPointerCapture = () => {};
  Element.prototype.getBoundingClientRect = () => ({ left: 0, top: 0, right: 800, bottom: 600, width: 800, height: 600, x: 0, y: 0, toJSON: () => ({}) });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const noop = () => {};
const sendPointer = (el: Element, type: "pointerDown" | "pointerMove" | "pointerUp" | "pointerCancel", x: number, y: number, button = 0) => {
  const event = createEvent[type](el, { bubbles: true });
  for (const [k, v] of Object.entries({ clientX: x, clientY: y, button, pointerId: 1 })) Object.defineProperty(event, k, { value: v });
  fireEvent(el, event);
};

function makeSheetProps(document: SystemDocument, view: SystemView) {
  return {
    systemId: "s-test",
    name: "Test",
    revision: "r1",
    document,
    view,
    selected: null,
    several: [] as string[],
    onSelectSeveral: noop,
    trace: null,
    onSelect: noop,
    tool: "select" as const,
    onTool: noop,
    canEdit: true,
    placing: null,
    onPlace: noop,
    onAdd: noop,
    onMove: noop,
    onConnect: noop,
    onUnfold: noop,
    onGroup: noop,
    onSetSubportPins: noop,
    onExport: noop,
    onOpen: noop,
    onDelete: noop,
    onSuggestion: noop,
    onResetRoutes: noop,
    onNewHarness: noop,
    cancelled: 0,
    fitRequest: 0,
    zoomRequest: 0,
    onFit: noop,
  };
}

describe("SystemSheet interactions", () => {
  it("clears sub-port pin drag on Escape (cancelled) and pointercancel so later moves do not re-pick pins", () => {
    const boards = [board("a", connector("J1", 6))];
    const document = {
      occurrences: boards.map(({ id, name, kind, source }) => ({ id, name, kind, source })),
      connections: [],
      layout: { a: { x: 0, y: 0, unfolded: ["J1"] } },
    } as unknown as SystemDocument;
    const view = fitView({ occurrences: boards, connections: [], suggestions: [], subportSuggestions: [], findings: [] } as unknown as SystemView, document);
    const props = makeSheetProps(document, view);
    const { rerender, container } = render(<SystemSheet {...props} />);
    const host = screen.getByTestId("system-sheet");
    const svg = container.querySelector("svg")!;
    const [vx, vy, vw, vh] = svg.getAttribute("viewBox")!.split(" ").map(Number);
    const toScreen = (wx: number, wy: number) => ({
      x: ((wx - vx) / vw) * 800,
      y: ((wy - vy) / vh) * 600,
    });

    // Pin 1 entry of right-side J1 on board `a` (w=15.24, pin end at x=17.78, y=2.54; trunk at 20.32; entry 1 at y=5.08, entry 3 at y=10.16).
    const row1 = toScreen(24, 5.08);
    const row3 = toScreen(24, 10.16);

    // Start dragging on row 1, then cancel via Escape (`cancelled` bump).
    sendPointer(host, "pointerDown", row1.x, row1.y, 0);
    rerender(<SystemSheet {...props} cancelled={1} />);
    expect(screen.queryByRole("button", { name: /^Group/ })).toBeNull();

    // Moving over row 3 after Escape must NOT re-pick pins.
    sendPointer(host, "pointerMove", row3.x, row3.y, 0);
    expect(screen.queryByRole("button", { name: /^Group/ })).toBeNull();

    // Start dragging again, then abort via pointercancel.
    sendPointer(host, "pointerDown", row1.x, row1.y, 0);
    sendPointer(host, "pointerCancel", row1.x, row1.y, 0);
    const groupAfterCancel = screen.queryByRole("button", { name: /^Group/ })?.textContent;
    sendPointer(host, "pointerMove", row3.x, row3.y, 0);
    // Count must stay at 1 (not grow to 3) because drag ended on pointercancel.
    expect(screen.queryByRole("button", { name: /^Group/ })?.textContent).toBe(groupAfterCancel);
  });

  it("recomputes draft wire endpoint under the pointer after wheel zoom", () => {
    const boards = [board("a", connector("J1", 2)), board("b", connector("J1", 2))];
    const document = {
      occurrences: boards.map(({ id, name, kind, source }) => ({ id, name, kind, source })),
      connections: [],
      layout: { a: { x: 0, y: 0 }, b: { x: 101.6, y: 0 } },
    } as unknown as SystemDocument;
    const view = fitView({ occurrences: boards, connections: [], suggestions: [], subportSuggestions: [], findings: [] } as unknown as SystemView, document);
    const props = { ...makeSheetProps(document, view), tool: "link" as const };
    const { container } = render(<SystemSheet {...props} />);
    const host = screen.getByTestId("system-sheet");
    const svg = container.querySelector("svg")!;
    const [vx, vy, vw, vh] = svg.getAttribute("viewBox")!.split(" ").map(Number);
    const toScreen = (wx: number, wy: number) => ({
      x: ((wx - vx) / vw) * 800,
      y: ((wy - vy) / vh) * 600,
    });

    // Click pin `a/J1` (right side: x=17.78, y=2.54) to start a link draft.
    const pinA = toScreen(17.78, 2.54);
    sendPointer(host, "pointerDown", pinA.x, pinA.y, 0);
    sendPointer(host, "pointerUp", pinA.x, pinA.y, 0);

    // Move pointer to an off-center screen point so wheel zoom around (400, 300) changes its world coordinates.
    sendPointer(host, "pointerMove", 650, 150, 0);
    const ghostPoints = () => container.querySelector('polyline[stroke-dasharray="0.8 0.5"]')?.getAttribute("points");
    const beforeZoom = ghostPoints();
    expect(beforeZoom).toBeTruthy();

    // Wheel zoom centered at (400, 300) while pointer stays at (650, 150): world point under (650, 150) moves!
    fireEvent.wheel(host, { clientX: 400, clientY: 300, deltaY: -40 });
    const afterZoom = ghostPoints();
    expect(afterZoom).toBeTruthy();
    expect(afterZoom).not.toBe(beforeZoom);
  });
});
