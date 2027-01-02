// @vitest-environment jsdom
import { act, cleanup, createEvent, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { useSvgViewport } from "./use-svg-viewport";

const menu = vi.fn();
function Drawing({ below }: { below?: number }) {
  const { host, viewBox } = useSvgViewport({ x: 0, y: 0, w: 100, h: 100 }, { fitRequest: 0, minZoom: 0.1, maxZoom: 10, fitPadding: 1, below, onMenu: menu });
  return <div ref={host} data-testid="host" data-view={viewBox}><button data-overlay>Tool</button></div>;
}

beforeEach(() => {
  vi.useFakeTimers();
  menu.mockClear();
  vi.stubGlobal("ResizeObserver", class {
    constructor(private readonly tell: (entries: object[]) => void) {}
    observe() { resize = (width) => this.tell([{ contentRect: { width, height: 100 } }]); this.tell([{ contentRect: { width: 100, height: 100 } }]); }
    disconnect() {}
  });
  Element.prototype.setPointerCapture = () => {};
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

let resize: (width: number) => void;
const host = () => screen.getByTestId("host");
const view = () => host().dataset.view!.split(" ").map((n) => Math.round(Number(n)));
/** jsdom's pointer events carry no position. */
const point = (type: "pointerDown" | "pointerMove" | "pointerUp", x: number, y: number, button: number, target: Element = host()) => {
  const event = createEvent[type](target, { bubbles: true });
  for (const [key, value] of Object.entries({ clientX: x, clientY: y, button, pointerId: 1 })) Object.defineProperty(event, key, { value });
  fireEvent(target, event);
};
const drag = (button: number, target?: Element) => { point("pointerDown", 10, 10, button, target); point("pointerMove", 40, 30, button); point("pointerUp", 40, 30, button); act(() => { vi.runAllTimers(); }); };

it("moves the view with the right and middle buttons, and never the left", () => {
  render(<Drawing />);
  expect(view()).toEqual([0, 0, 100, 100]);
  drag(0);
  expect(view()).toEqual([0, 0, 100, 100]);
  drag(2);
  expect(view()).toEqual([-30, -20, 100, 100]);
  drag(1);
  expect(view()).toEqual([-60, -40, 100, 100]);
  drag(2, screen.getByRole("button"));
  expect(view()).toEqual([-60, -40, 100, 100]);
  expect(menu).not.toHaveBeenCalled();
});

it("fits above what floats at the bottom", () => {
  render(<Drawing below={20} />);
  expect(view()).toEqual([-12, 0, 125, 125]);
});

it("asks for the menu when the right button comes up where it went down, wherever the browser would", () => {
  render(<Drawing />);
  point("pointerDown", 10, 10, 2);
  expect(fireEvent.contextMenu(host())).toBe(false);
  expect(menu).not.toHaveBeenCalled();
  point("pointerUp", 11, 10, 2);
  act(() => { vi.runAllTimers(); });
  expect(fireEvent.contextMenu(host())).toBe(false);
  expect(menu).toHaveBeenCalledTimes(1);
  // Ctrl+click on a Mac, or the menu key.
  point("pointerDown", 10, 10, 0);
  fireEvent.contextMenu(host());
  expect(menu).toHaveBeenCalledTimes(2);
});

it("zooms with the wheel, and goes up and down with Shift", () => {
  render(<Drawing />);
  fireEvent.wheel(host(), { deltaY: 30, shiftKey: true });
  expect(view()).toEqual([0, 30, 100, 100]);
  fireEvent.wheel(host(), { deltaX: -30, shiftKey: true });
  expect(view()).toEqual([0, 0, 100, 100]);
  fireEvent.wheel(host(), { deltaX: 20, deltaY: 3 });
  expect(view()).toEqual([20, 0, 100, 100]);
  fireEvent.wheel(host(), { deltaY: -20 });
  expect(view()[2]).toBeLessThan(100);
});

it("keeps the drawing in view when the window changes, and in place when a panel opens", () => {
  render(<Drawing />);
  act(() => resize(60));
  expect(view()).toEqual([0, 0, 60, 100]);
  vi.stubGlobal("innerWidth", 500);
  act(() => resize(100));
  expect(view()).toEqual([-20, 0, 100, 100]);
  cleanup();
  render(<Drawing />);
  vi.stubGlobal("innerWidth", 400);
  act(() => resize(50));
  expect(view()).toEqual([0, -50, 100, 200]);
});
