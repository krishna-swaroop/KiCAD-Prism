import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { SystemView, TraceHop } from "./api";
import { PinTable } from "./port-parts";
import { renamed } from "./system-properties";
import { signalTargets } from "./system-sheet";
import { depths, ownOcc, treeOrder } from "./trace-panel";

const pin = (number: string, net: string | null, name: string | null = null) => ({ number, name, type: null, net });

describe("signal trace", () => {
  it("offers one Find target per board net on a connector, and named pins without a net", () => {
    const view = {
      occurrences: [{
        id: "obc", name: "OBC", connectors: [
          { name: "J1", pins: [pin("1", "/GND"), pin("2", "/GND"), pin("3", "/UART_TX"), pin("4", null, "NC_A"), pin("5", "unconnected-(J1-Pad5)")] },
          { name: "J2", pins: [pin("1", "/GND")] },
        ],
      }],
    } as unknown as SystemView;
    expect(signalTargets(view).map((t) => [t.label, t.detail, t.id])).toEqual([
      ["/GND", "OBC / J1 / 1", "trace:obc/J1/1"],
      ["/UART_TX", "OBC / J1 / 3", "trace:obc/J1/3"],
      ["NC_A", "OBC / J1 / 4", "trace:obc/J1/4"],
    ]);
  });

  it("depths follow each hop's from", () => {
    const hop = (from: number | null) => ({ from }) as TraceHop;
    expect(depths([hop(null), hop(0), hop(1), hop(0)])).toEqual([0, 1, 2, 1]);
  });

  it("lists inner hops under the port they came through, and selects their package", () => {
    const hop = (occ: string, from: number | null, within?: string[]) => ({ occ, from, within }) as TraceHop;
    const hops = [hop("pkg", null), hop("pkg", 0), hop("obc", 0), hop("top", 0, ["PKG"]), hop("base", 3, ["PKG"])];
    expect(treeOrder(hops)).toEqual([0, 1, 2, 3, 4]);
    expect(treeOrder([hop("a", null), hop("b", 0), hop("c", 1), hop("d", 0)])).toEqual([0, 1, 2, 3]);
    expect(treeOrder([hop("a", null), hop("b", 0), hop("d", 0), hop("c", 1)])).toEqual([0, 1, 3, 2]);
    expect(ownOcc(hops, 4)).toBe("pkg");
    expect(ownOcc(hops, 2)).toBe("obc");
  });

  it("marks mate rows whose net names differ", () => {
    expect(renamed(pin("1", "/Power/VBUS"), pin("1", "/VBUS"))).toBe(false);
    expect(renamed(pin("1", "/UTXD_AUX"), pin("1", "/PAY_AUX_TX"))).toBe(true);
    expect(renamed(pin("1", null), pin("1", "/X"))).toBe(false);
  });

  it("traces a pin from a pin table", () => {
    const onTrace = vi.fn();
    render(<PinTable pins={[pin("14", "/GPIO3")]} onTrace={onTrace} />);
    fireEvent.click(screen.getByRole("button", { name: "14" }));
    expect(onTrace).toHaveBeenCalledWith("14");
  });
});
