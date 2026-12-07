import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { InjectPopover } from "./inject-popover";

const TARGET = {
  harness: "h1",
  bundle: "b1",
  pointMm: [50, 10, 5] as [number, number, number],
  tangent: [1, 0, 0] as [number, number, number],
  stationT: 0.48,
  arcLengthMm: 142,
  totalLengthMm: 295,
  clientX: 400,
  clientY: 220,
};

describe("InjectPopover", () => {
  it("auto-sizes an inline patch connector with spare cavities and commits mated plug/receptacle", () => {
    const onCommit = vi.fn();
    render(
      <InjectPopover
        target={TARGET}
        wireCount={8}
        defaultIndex={1}
        onCommit={onCommit}
        onClose={() => {}}
      />,
    );
    // 8 wires + 20% spare = 10 ways minimum -> recommends 12-way Micro-Fit
    expect(screen.getByText(/min 10 ways/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Insert Patch Connector" }));
    expect(onCommit).toHaveBeenCalledWith(expect.objectContaining({
      kind: "patch",
      name: "J-INLINE-1",
      ways: 12,
      plug: "43025-1200",
      receptacle: "43020-1200",
    }));
  });

  it("switches to Breakout mode cleanly", () => {
    const onCommit = vi.fn();
    render(
      <InjectPopover
        target={TARGET}
        wireCount={4}
        defaultIndex={2}
        onCommit={onCommit}
        onClose={() => {}}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Breakout" }));
    fireEvent.click(screen.getByRole("button", { name: "Insert Breakout" }));
    expect(onCommit).toHaveBeenCalledWith({ kind: "breakout", name: "BO-2" });
  });
});
