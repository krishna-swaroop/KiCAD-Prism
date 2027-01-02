import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import type { SystemDocument, ViewHarness, WireEnd } from "../api";
import { WiringCanvas } from "./wiring-canvas";

class ResizeObserverMock {
  private cb: ResizeObserverCallback;
  constructor(cb: ResizeObserverCallback) { this.cb = cb; }
  observe(target: Element) { this.cb([{ target, contentRect: { width: 1000, height: 700 } as DOMRectReadOnly } as ResizeObserverEntry], this); }
  unobserve() {}
  disconnect() {}
}

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", ResizeObserverMock);
  if (!Element.prototype.setPointerCapture) Element.prototype.setPointerCapture = () => {};
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const pin = (number: string, net: string | null = null, wires: string[] = []) => ({ number, name: null, net, reserved: false, wires, contact: null, seal: null, plug: null });

function makeHarness(pins1 = [pin("1", "/A", ["w1"]), pin("2", "/B")], pins2 = [pin("1", "/A", ["w1"]), pin("2", "/B")]): ViewHarness {
  return {
    id: "h1", name: "Main", links: [], defaults: {},
    ends: [
      { id: "c1", designator: "C1", kind: "connector", conn: "J1", name: "Board J1", assembly: 0, pins: pins1 },
      { id: "c2", designator: "C2", kind: "connector", conn: "J2", name: "Board J2", assembly: 0, pins: pins2 },
    ],
    nodes: [],
    wires: [{ id: "w1", designator: "W1", a: { at: "c1", cavity: "1" }, b: { at: "c2", cavity: "1" }, signal: "A", route: [] }],
    cables: [], bundles: [], proposed: [],
  } as unknown as ViewHarness;
}

const DOC: SystemDocument = { harnesses: [{ id: "h1", name: "Main", links: [] }] };

it("keeps cavity names like 'backshell' and '1/2' intact when opening cells or clicking rows", () => {
  const harness = makeHarness([pin("backshell", "/SHLD"), pin("1/2", "/SIG")], [pin("1", "/SHLD")]);
  harness.wires = [];
  const onPin = vi.fn<(p: WireEnd) => void>();
  const { container } = render(
    <WiringCanvas document={DOC} harness={harness} missing={[]} selected={[]} pin={null} lit={null} canEdit fitRequest={0} reveal={0} place="test-pins" cancelled={0}
      onHold={vi.fn()} onSelect={vi.fn()} onPin={onPin} onWire={vi.fn()} onRetarget={vi.fn()} onRemove={vi.fn()} onMoveWires={vi.fn()} onPlace={vi.fn()} onFit={vi.fn()} />,
  );

  // Clicking a "to" cell on a pin named "backshell" or "1/2" opens the picker for that exact cavity, not a land or truncated pin.
  const backshellRow = container.querySelector('[data-at="c1"][data-cavity="backshell"]')!;
  expect(backshellRow).toBeTruthy();
  fireEvent.click(backshellRow.querySelector('[data-cell="to"]')!);
  expect(screen.getByRole("combobox", { name: "C1-backshell to" })).toBeTruthy();

  const slashRow = container.querySelector('[data-at="c1"][data-cavity="1/2"]')!;
  expect(slashRow).toBeTruthy();
  fireEvent.click(slashRow.querySelector('[data-cell="to"]')!);
  expect(screen.getByRole("combobox", { name: "C1-1/2 to" })).toBeTruthy();

  // Pointer down/up on the "backshell" row reports cavity: "backshell", never land: "backshell".
  const origElemFromPoint = document.elementFromPoint;
  document.elementFromPoint = () => backshellRow;
  try {
    const app = screen.getByRole("application", { name: "Wiring" });
    const ev = (type: string) => new MouseEvent(type, { bubbles: true, button: 0, clientX: 50, clientY: 50 });
    fireEvent(app, ev("pointerdown"));
    fireEvent(app, ev("pointerup"));
    expect(onPin).toHaveBeenCalledWith({ at: "c1", cavity: "backshell" });
  } finally {
    document.elementFromPoint = origElemFromPoint;
  }
});

it("calls the latest onWire callback from a refusal bubble after the harness updates", () => {
  const harness = makeHarness();
  const staleWire = vi.fn();
  const freshWire = vi.fn();
  const baseProps = {
    document: DOC, harness, missing: [], selected: [], pin: null, lit: null, canEdit: true, fitRequest: 0, reveal: 0, place: "test-refusal", cancelled: 0,
    onHold: vi.fn(), onSelect: vi.fn(), onPin: vi.fn(), onRetarget: vi.fn(), onRemove: vi.fn(), onMoveWires: vi.fn(), onPlace: vi.fn(), onFit: vi.fn(),
  };
  const { container, rerender } = render(<WiringCanvas {...baseProps} onWire={staleWire} />);

  // Expand unused pins so free pin c1/2 is shown, then connect c1/2 -> c2/1 (occupied by W1 -> Share pin bubble).
  fireEvent.click(screen.getByRole("button", { name: /Unused pins/i }));
  const row2 = container.querySelector('[data-at="c1"][data-cavity="2"]')!;
  fireEvent.click(row2.querySelector('[data-cell="to"]')!);
  fireEvent.click(screen.getByRole("option", { name: /C2 J2/ }));
  fireEvent.click(screen.getByRole("option", { name: /^1\b/ }));
  expect(screen.getByRole("alert").textContent).toContain("C2-1 has W1");

  // Rerender with an updated harness/callback while the bubble is still shown.
  rerender(<WiringCanvas {...baseProps} harness={{ ...harness }} onWire={freshWire} />);
  fireEvent.click(screen.getByRole("button", { name: "Share pin" }));

  expect(staleWire).not.toHaveBeenCalled();
  expect(freshWire).toHaveBeenCalledWith({ at: "c1", cavity: "2" }, { at: "c2", cavity: "1" }, { shared: true });
});
