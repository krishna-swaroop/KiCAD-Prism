// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { SystemDocument, TypedConnector } from "./api";
import { applyPinList, join, joinedTo, mergeConnectors, parsePinList } from "./pin-list";
import { PinListDialog } from "./pin-list-dialog";

afterEach(cleanup);

const pin = (conn: string | null, number: string | null, name: string) => ({ conn, number, name });

it("reads a table by its headings, a connector said once and a quoted cell", () => {
  const csv = 'Item,Connector,Pin No.,Description,Signal Name\r\n1,J1,1,"Main, bus",VBUS\r\n2,,2,,-\r\n3,J2,A,"say ""on""",EN\r\n';
  expect(parsePinList(csv)).toEqual([pin("J1", "1", "VBUS"), pin("J1", "2", ""), pin("J2", "A", "EN")]);
});

it("reads a table without headings by its shape", () => {
  expect(parsePinList("1\tVBUS\n2\tRTN")).toEqual([pin(null, "1", "VBUS"), pin(null, "2", "RTN")]);
  expect(parsePinList("VBUS\nRTN\n")).toEqual([pin(null, null, "VBUS"), pin(null, null, "RTN")]);
  expect(parsePinList("P1\t1\tA\nP1\t2\tB")).toEqual([pin("P1", "1", "A"), pin("P1", "2", "B")]);
  // One row, told apart by the unit's own connector.
  expect(parsePinList("P1\t1\tA", ["P1"])).toEqual([pin("P1", "1", "A")]);
  // A third column that is no heading and repeats nothing is not a connector.
  expect(parsePinList("1\tVBUS\t28 V\n2\tRTN\t0 V")).toEqual([pin(null, "1", "VBUS"), pin(null, "2", "RTN")]);
});

it("leaves out a title over the headings, and only there", () => {
  expect(parsePinList("Motor controller pinout\t\t\nRev B\nConnector\tPin\tSignal\nP1\t1\tVBUS")).toEqual([pin("P1", "1", "VBUS")]);
  expect(parsePinList("VBUS\n2\tRTN")).toEqual([pin(null, "VBUS", ""), pin(null, "2", "RTN")]);
  expect(parsePinList("Motor controller, rev B\nPin,Signal\n1,VBUS")).toEqual([pin(null, "1", "VBUS")]);
  expect(parsePinList("1,VBUS\nNo,Signal")).toHaveLength(2);
  expect(parsePinList("SIGNAL\nPIN")).toHaveLength(1);
});

const J1: TypedConnector = { name: "J1", pinCount: 3, part: "ABC-1" };

it("names the pins that are there, and takes any other list as the connector's own", () => {
  expect(applyPinList([J1], "J1", [pin(null, "2", "RTN")]).connectors)
    .toEqual([{ ...J1, pins: [{ number: "1" }, { number: "2", name: "RTN" }, { number: "3" }] }]);
  const made = applyPinList([J1], "J1", [pin("j1", "A", "VBUS"), pin("j1", "B", ""), pin("j1", "A", "X"), pin("J2", null, "EN")]);
  expect(made.connectors).toEqual([
    { ...J1, pinCount: 2, pins: [{ number: "A", name: "VBUS" }, { number: "B" }] },
    { name: "J2", pinCount: 1, pins: [{ number: "1", name: "EN" }] },
  ]);
  expect(made.problems).toEqual(["J1 lists pin A twice"]);
  // What was typed on the connector before does not go unsaid.
  expect(applyPinList(made.connectors, "J1", [pin(null, "7", "EN")]).problems).toEqual(["J1: 2 pins replaced by 1"]);
});

function show() {
  const onApply = vi.fn();
  const device = (id: string, name: string) => ({ id, name, kind: "device", source: {}, connectors: [J1] });
  const document = {
    occurrences: [device("u1", "Wheel 1"), device("u2", "Wheel 2")],
    subports: [{ id: "s1", occ: "u1", conn: "J1", name: "Power", pins: ["3"] }],
  } as unknown as SystemDocument;
  render(<PinListDialog id="u1" document={document} onOpenChange={vi.fn()} onApply={onApply} />);
  const paste = (text: string) => fireEvent.paste(screen.getByLabelText("Paste pins"), { clipboardData: { getData: () => text } });
  return { onApply, paste };
}

it("stores a pasted list on the unit and its copies", () => {
  const { onApply, paste } = show();
  expect((screen.getByRole("button", { name: "Save" }) as HTMLButtonElement).disabled).toBe(true);
  paste("1\tVBUS\n2\tRTN");
  fireEvent.click(screen.getByLabelText("Wheel 2"));
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  const connectors = [{ ...J1, pins: [{ number: "1", name: "VBUS" }, { number: "2", name: "RTN" }, { number: "3" }] }];
  expect(onApply).toHaveBeenCalledWith([{ op: "set-connectors", id: "u1", connectors }, { op: "set-connectors", id: "u2", connectors }]);
});

it("says which used pins a list leaves out, and holds a pin without a number back", () => {
  const { paste } = show();
  paste("A\tVBUS\nB\tRTN");
  expect(screen.getByLabelText("Problems").textContent).toContain("Wheel 1 J1: 3 in use");
  fireEvent.change(screen.getByLabelText("Number of pin 1"), { target: { value: "" } });
  expect((screen.getByRole("button", { name: "Save" }) as HTMLButtonElement).disabled).toBe(true);
});

it("joins pins across connectors, and lets a pin or the last of a pair go", () => {
  const unit: TypedConnector[] = [{ name: "J1", pinCount: 3 }, { name: "J2", pinCount: 1 }];
  const [p1, p3, far] = [{ conn: "J1", number: "1" }, { conn: "J1", number: "3" }, { conn: "J2", number: "1" }];
  const both = join(join(unit, p1, p3), far, p1);
  expect(joinedTo(both, p1)).toEqual([p3, far]);
  const left = join(join(both, p3, null), far, null);
  expect(left.flatMap((c) => c.pins!.map((p) => p.joined))).toEqual([undefined, undefined, undefined, undefined]);
  // Two nets joined to each other are one.
  const two = join(join([{ name: "J1", pinCount: 4 }], p1, { conn: "J1", number: "2" }), p3, { conn: "J1", number: "4" });
  expect(joinedTo(join(two, p1, p3), p1)).toHaveLength(3);
});

it("marks the pins a table says to leave open, and only those", () => {
  const list = parsePinList("1\tDNC\n2\tDo not connect. Internal use\n3\tNC\n4\tDNCLK");
  expect(list.map((p) => Boolean(p.noConnect))).toEqual([true, true, false, false]);
});

it("joins a pin to another from a list, and a pin to leave open is joined to none", () => {
  const { onApply } = show();
  fireEvent.click(screen.getByLabelText("Joined to pin 1"));
  fireEvent.click(screen.getByRole("option", { name: "2" }));
  expect(screen.getByLabelText("Joined to pin 2").textContent).toBe("1");
  fireEvent.click(screen.getByLabelText("Do not connect pin 3"));
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  const pins = [{ number: "1", joined: "N1" }, { number: "2", joined: "N1" }, { number: "3", noConnect: true }];
  expect(onApply).toHaveBeenCalledWith([{ op: "set-connectors", id: "u1", connectors: [{ ...J1, pins }] }]);
});

describe("when someone else changes the unit meanwhile", () => {
  const J2: TypedConnector = { name: "J2", pinCount: 2 };
  const unit = (...connectors: TypedConnector[]) => ({ occurrences: [{ id: "u1", name: "Wheel 1", kind: "device", source: {}, connectors }] }) as unknown as SystemDocument;
  const named = { ...J1, pins: [{ number: "1", name: "VBUS" }, { number: "2" }, { number: "3" }] };
  /** Names pin 1 of J1 here, while the unit becomes `theirs`, and saves. */
  function change(...theirs: TypedConnector[]) {
    const onApply = vi.fn();
    const dialog = (document: SystemDocument) => <PinListDialog id="u1" document={document} onOpenChange={vi.fn()} onApply={onApply} />;
    const { rerender } = render(dialog(unit(J1, J2)));
    fireEvent.change(screen.getByLabelText("Name of pin 1"), { target: { value: "VBUS" } });
    rerender(dialog(unit(...theirs)));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    return onApply;
  }
  const stores = (...connectors: TypedConnector[]) => [{ op: "set-connectors", id: "u1", connectors }];

  it("keeps their other connectors", () => {
    const [part, J3] = [{ ...J2, part: "ABC-2" }, { name: "J3", pinCount: 1 }];
    expect(change(J1, part, J3)).toHaveBeenCalledWith(stores(named, part, J3));
  });

  it("asks when both changed the same one", () => {
    const [theirs, part] = [{ ...J1, part: "ABC-9" }, { ...J2, part: "ABC-2" }];
    const mine = change(theirs, part);
    expect(mine).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toBe("Someone else changed J1");
    fireEvent.click(screen.getByRole("button", { name: "Keep mine" }));
    expect(mine).toHaveBeenCalledWith(stores(named, part));
    cleanup();
    const other = change(theirs, part);
    fireEvent.click(screen.getByRole("button", { name: "Keep theirs" }));
    expect(other).not.toHaveBeenCalled();
  });

  it("never runs joins made apart into one", () => {
    const pair = (name: string) => [{ name, pinCount: 2 }, { name, pinCount: 2, pins: [{ number: "1", joined: "N1" }, { number: "2", joined: "N1" }] }];
    const [[a, joinedA], [b, joinedB]] = [pair("J1"), pair("J2")];
    const { clash, keep } = mergeConnectors([a, b], [joinedA, b], [a, joinedB]);
    expect(clash).toEqual(["J1", "J2"]);
    expect(keep("mine")).toEqual([joinedA, b]);
    expect(keep("theirs")).toEqual([a, joinedB]);
  });

  it("does not overwrite concurrent edits on an 'Also for' unit", () => {
    const J2a: TypedConnector = { name: "J2", pinCount: 2, pins: [{ number: "1", name: "OLD" }, { number: "2" }] };
    const J2b: TypedConnector = { name: "J2", pinCount: 2, pins: [{ number: "1", name: "THEIRS" }, { number: "2" }] };
    const makeDoc = (u2Connectors: TypedConnector[]) => ({
      occurrences: [
        { id: "u1", name: "Wheel 1", kind: "device", source: {}, connectors: [J1, J2a] },
        { id: "u2", name: "Wheel 2", kind: "device", source: {}, connectors: u2Connectors },
      ],
    }) as unknown as SystemDocument;
    const onApply = vi.fn();
    const { rerender } = render(<PinListDialog id="u1" document={makeDoc([J1, J2a])} onOpenChange={vi.fn()} onApply={onApply} />);
    fireEvent.click(screen.getByLabelText("Wheel 2"));
    fireEvent.change(screen.getByLabelText("Name of pin 1"), { target: { value: "VBUS" } });
    // Collaborator renames a pin on u2's untouched connector J2 while the dialog is open.
    rerender(<PinListDialog id="u1" document={makeDoc([J1, J2b])} onOpenChange={vi.fn()} onApply={onApply} />);
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onApply).toHaveBeenCalledWith([
      { op: "set-connectors", id: "u1", connectors: [named, J2a] },
      { op: "set-connectors", id: "u2", connectors: [named, J2b] },
    ]);

    // If the collaborator edited u2's J1 (the same connector we edited), ask instead of overwriting.
    cleanup();
    const onApplyClash = vi.fn();
    const J1b: TypedConnector = { ...J1, pins: [{ number: "1", name: "CONCURRENT" }, { number: "2" }, { number: "3" }] };
    const { rerender: rerender2 } = render(<PinListDialog id="u1" document={makeDoc([J1, J2a])} onOpenChange={vi.fn()} onApply={onApplyClash} />);
    fireEvent.click(screen.getByLabelText("Wheel 2"));
    fireEvent.change(screen.getByLabelText("Name of pin 1"), { target: { value: "VBUS" } });
    rerender2(<PinListDialog id="u1" document={makeDoc([J1b, J2a])} onOpenChange={vi.fn()} onApply={onApplyClash} />);
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onApplyClash).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toBe("Someone else changed Wheel 2 J1");
  });
});

it("parses a large single-column pin list without overflowing the call stack", () => {
  const big = Array.from({ length: 150_000 }, (_, i) => `SIG_${i + 1}`).join("\n");
  const parsed = parsePinList(big, ["J1"]);
  expect(parsed).toHaveLength(150_000);
  expect(parsed[0]).toEqual({ conn: null, number: null, name: "SIG_1" });
});

it("reads past the mark a list of ours puts before what looks like a formula", () => {
  const rows = parsePinList("Pin\tName\n1\t\u200b+3V3\n\u200b-\tGND", []);
  expect(JSON.stringify(rows)).not.toContain("\u200b");
  expect(JSON.stringify(rows)).toContain('"+3V3"');
});
