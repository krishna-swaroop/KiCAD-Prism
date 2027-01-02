// @vitest-environment jsdom
import { cleanup, createEvent, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { SystemDocument, SystemView, ViewConnector, ViewOccurrence } from "../api";
import { sheetGeometry } from "./geometry";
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
  it("clears sub-port pin drag on Escape (cancelled) so later moves do not re-pick pins", () => {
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

    // Start dragging on row 1, cancel via Escape (`cancelled` bump), move over row 3, then release pointer.
    // On the old code, `drag` stayed set so moving to row 3 re-picked pins 1..3 and releasing revealed "Group 3".
    sendPointer(host, "pointerDown", row1.x, row1.y, 0);
    rerender(<SystemSheet {...props} cancelled={1} />);
    sendPointer(host, "pointerMove", row3.x, row3.y, 0);
    sendPointer(host, "pointerUp", row3.x, row3.y, 0);
    expect(screen.queryByRole("button", { name: /^Group/ })).toBeNull();
  });

  it("releases sub-port pin drag on pointercancel so later moves do not extend the picked pins", () => {
    const boards = [board("a", connector("J1", 6))];
    const document = {
      occurrences: boards.map(({ id, name, kind, source }) => ({ id, name, kind, source })),
      connections: [],
      layout: { a: { x: 0, y: 0, unfolded: ["J1"] } },
    } as unknown as SystemDocument;
    const view = fitView({ occurrences: boards, connections: [], suggestions: [], subportSuggestions: [], findings: [] } as unknown as SystemView, document);
    const props = makeSheetProps(document, view);
    const { container } = render(<SystemSheet {...props} />);
    const host = screen.getByTestId("system-sheet");
    const svg = container.querySelector("svg")!;
    const [vx, vy, vw, vh] = svg.getAttribute("viewBox")!.split(" ").map(Number);
    const toScreen = (wx: number, wy: number) => ({
      x: ((wx - vx) / vw) * 800,
      y: ((wy - vy) / vh) * 600,
    });

    const row1 = toScreen(24, 5.08);
    const row3 = toScreen(24, 10.16);

    sendPointer(host, "pointerDown", row1.x, row1.y, 0);
    sendPointer(host, "pointerCancel", row1.x, row1.y, 0);
    // Drag ended on pointercancel, so "Group 1" is visible and moving to row 3 + releasing must not grow it to "Group 3".
    expect(screen.getByRole("button", { name: /^Group/ }).textContent).toBe("Group 1");
    sendPointer(host, "pointerMove", row3.x, row3.y, 0);
    sendPointer(host, "pointerUp", row3.x, row3.y, 0);
    expect(screen.getByRole("button", { name: /^Group/ }).textContent).toBe("Group 1");
  });

  it("keeps a draft wire and placing ghost following the pointer during a right-button pan", () => {
    const boards = [board("a", connector("J1", 2)), board("b", connector("J1", 2))];
    const document = {
      occurrences: boards.map(({ id, name, kind, source }) => ({ id, name, kind, source })),
      connections: [],
      layout: { a: { x: 0, y: 0 }, b: { x: 101.6, y: 0 } },
    } as unknown as SystemDocument;
    const view = fitView({ occurrences: boards, connections: [], suggestions: [], subportSuggestions: [], findings: [] } as unknown as SystemView, document);

    // 1. Draft wire follows the pointer while panning with the right button.
    const { rerender, container } = render(<SystemSheet {...makeSheetProps(document, view)} tool="link" />);
    const host = screen.getByTestId("system-sheet");
    const svg = container.querySelector("svg")!;
    const [vx, vy, vw, vh] = svg.getAttribute("viewBox")!.split(" ").map(Number);
    const toScreen = (wx: number, wy: number) => ({
      x: ((wx - vx) / vw) * 800,
      y: ((wy - vy) / vh) * 600,
    });

    const pinA = toScreen(17.78, 2.54);
    sendPointer(host, "pointerDown", pinA.x, pinA.y, 0);
    sendPointer(host, "pointerUp", pinA.x, pinA.y, 0);
    sendPointer(host, "pointerMove", 500, 300, 0);

    // Right-button pan: camera shifts left-to-right by +120 px while pointer moves to (620, 360).
    // The world point under the pointer stays anchored at the panned start, whereas stale `pointer` would drift by 120 px!
    const draftEnd = () => {
      const pts = container.querySelector('polyline[stroke-dasharray="0.8 0.5"]')?.getAttribute("points")?.trim().split(" ");
      return pts?.[pts.length - 1];
    };
    const endAtPanStart = draftEnd();
    expect(endAtPanStart).toBeTruthy();

    sendPointer(host, "pointerDown", 500, 300, 2);
    sendPointer(host, "pointerMove", 520, 310, 2); // crosses SLOP -> panning = true
    sendPointer(host, "pointerMove", 620, 360, 2); // while panning = true
    // Moving the pointer along with the pan keeps the same world spot under the mouse (not shifted by the pan delta).
    const [ex0, ey0] = endAtPanStart!.split(",").map(Number);
    const [ex1, ey1] = draftEnd()!.split(",").map(Number);
    expect(ex1).toBeCloseTo(ex0, 1);
    expect(ey1).toBeCloseTo(ey0, 1);
    sendPointer(host, "pointerUp", 620, 360, 2);

    // 2. Placing ghost follows the pointer during a pan too.
    rerender(<SystemSheet {...makeSheetProps(document, view)} placing="Board" />);
    sendPointer(host, "pointerMove", 400, 300, 0);
    const ghostPos = () => {
      const rect = container.querySelector('rect[stroke-dasharray="1 0.6"]');
      return rect ? { x: Number(rect.getAttribute("x")), y: Number(rect.getAttribute("y")) } : null;
    };
    const beforePan = ghostPos()!;
    sendPointer(host, "pointerDown", 400, 300, 2);
    sendPointer(host, "pointerMove", 420, 310, 2);
    sendPointer(host, "pointerMove", 520, 360, 2);
    const duringPan = ghostPos()!;
    expect(duringPan.x).toBeCloseTo(beforePan.x, 1);
    expect(duringPan.y).toBeCloseTo(beforePan.y, 1);
    sendPointer(host, "pointerUp", 520, 360, 2);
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

  it("leaves unattached wires untouched during live block drag and restores exact sheetGeometry on drop", () => {
    const boards = [
      board("a", connector("J1", 2)),
      board("b", connector("J1", 2), connector("J2", 2)),
      board("c", connector("J1", 2)),
    ];
    const document = {
      occurrences: boards.map(({ id, name, kind, source }) => ({ id, name, kind, source })),
      connections: [
        { id: "l1", kind: "link", a: { occ: "a", conn: "J1" }, b: { occ: "b", conn: "J1" } },
        { id: "l2", kind: "link", a: { occ: "b", conn: "J2" }, b: { occ: "c", conn: "J1" } },
      ],
      layout: { a: { x: 0, y: 0 }, b: { x: 76.2, y: 0 }, c: { x: 152.4, y: 0 } },
    } as unknown as SystemDocument;
    const view = fitView({ occurrences: boards, connections: [], suggestions: [], subportSuggestions: [], findings: [] } as unknown as SystemView, document);
    const onMove = vi.fn();
    const props = { ...makeSheetProps(document, view), onMove };
    const { rerender, container } = render(<SystemSheet {...props} />);
    const host = screen.getByTestId("system-sheet");
    const svg = container.querySelector("svg")!;
    const [vx, vy, vw, vh] = svg.getAttribute("viewBox")!.split(" ").map(Number);
    const toScreen = (wx: number, wy: number) => ({
      x: ((wx - vx) / vw) * 800,
      y: ((wy - vy) / vh) * 600,
    });
    const wirePoints = (id: string) => container.querySelector(`g[data-wire="${id}"] polyline`)?.getAttribute("points");

    const beforeL1 = wirePoints("l1");
    const beforeL2 = wirePoints("l2");
    expect(beforeL1).toBeTruthy();
    expect(beforeL2).toBeTruthy();

    // Drag board `a` from the left side of its body (clear of pin `J1` and its name) by (25.4, 25.4) mm.
    const boxA = container.querySelector('g[data-item="a"] rect')!;
    const ax = Number(boxA.getAttribute("x")) + 2;
    const ay = Number(boxA.getAttribute("y")) + Number(boxA.getAttribute("height")) / 2;
    const start = toScreen(ax, ay);
    const dest = toScreen(ax + 25.4, ay + 25.4);
    sendPointer(host, "pointerDown", start.x, start.y, 0);
    sendPointer(host, "pointerMove", dest.x, dest.y, 0);

    // During live drag: unattached wire `l2` stays exactly where it was; attached wire `l1` updates live.
    expect(wirePoints("l2")).toBe(beforeL2);
    expect(wirePoints("l1")).not.toBe(beforeL1);

    // On drop: onMove is invoked, and rendering the moved document produces the exact cold sheetGeometry routes.
    sendPointer(host, "pointerUp", dest.x, dest.y, 0);
    expect(onMove).toHaveBeenCalledTimes(1);
    const patch = onMove.mock.calls[0][0] as Record<string, { x?: number; y?: number }>;
    expect(patch.a).toBeDefined();
    const movedDoc = {
      ...document,
      layout: { ...document.layout, a: { ...document.layout?.a, ...patch.a } },
    } as unknown as SystemDocument;
    rerender(<SystemSheet {...props} document={movedDoc} />);

    // Flush router cache then compute cold sheetGeometry to compare against the rendered drop.
    sheetGeometry({ occurrences: [], connections: [], layout: {} } as unknown as SystemDocument, { occurrences: [], connections: [], suggestions: [], subportSuggestions: [], findings: [] } as unknown as SystemView);
    const cold = sheetGeometry(movedDoc, view);
    const fmt = (id: string) => cold.wires.find((w) => w.id === id)!.points.map((p) => `${p.x},${p.y}`).join(" ");
    expect(wirePoints("l1")).toBe(fmt("l1"));
    expect(wirePoints("l2")).toBe(fmt("l2"));
  });

  it("leaves the paper where it is while a wire is dragged", () => {
    const boards = [board("a", connector("J1", 2)), board("b", connector("J1", 2))];
    const document = {
      occurrences: boards.map(({ id, name, kind, source }) => ({ id, name, kind, source })),
      connections: [{ id: "l1", kind: "link", a: { occ: "a", conn: "J1" }, b: { occ: "b", conn: "J1" } }],
      layout: { a: { x: 0, y: 0 }, b: { x: 101.6, y: 0 } },
    } as unknown as SystemDocument;
    const view = fitView({ occurrences: boards, connections: [], suggestions: [], subportSuggestions: [], findings: [] } as unknown as SystemView, document);
    const { container } = render(<SystemSheet {...makeSheetProps(document, view)} />);
    const host = screen.getByTestId("system-sheet");
    const [vx, vy, vw, vh] = container.querySelector("svg")!.getAttribute("viewBox")!.split(" ").map(Number);
    const send = (type: "pointerDown" | "pointerMove", x: number, y: number) => sendPointer(host, type, ((x - vx) / vw) * 800, ((y - vy) / vh) * 600, 0);
    const paper = () => { const r = container.querySelector('rect[fill="url(#sheet-grid)"]')!; return ["x", "y", "width", "height"].map((k) => r.getAttribute(k)); };
    const line = () => container.querySelector('g[data-wire="l1"] polyline')!.getAttribute("points");
    const [paperBefore, lineBefore] = [paper(), line()];
    send("pointerDown", 60, 2.54);
    send("pointerMove", 60, -48.26);
    expect(line()).not.toBe(lineBefore);
    expect(paper()).toEqual(paperBefore);
  });
});
