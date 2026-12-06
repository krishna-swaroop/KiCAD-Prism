import { describe, expect, it } from "vitest";

import type { DocumentHarness, SystemRecord, ViewHarness } from "../api";
import { proposedWires } from "./autowire";

const wire = (id: string, a: string, b: string) => ({ id, a: { end: "e1", cavity: a }, b: { end: "e2", cavity: b } });
const harness = { id: "h2", wires: [] } as unknown as DocumentHarness;
const record = (wires: ReturnType<typeof wire>[]) => ({ document: { harnesses: [{ id: "h2", wires }] } }) as unknown as SystemRecord;
const pin = (number: string, net: string | null, name: string) => ({ number, net, name });
const shown = {
  ends: [
    { id: "e1", cavities: [pin("1", "/GND", "1"), pin("2", "/+5V0", "2")] },
    { id: "e2", cavities: [pin("1", null, "GND"), pin("2", null, "+5V")] },
  ],
} as unknown as ViewHarness;

describe("autowire proposals", () => {
  it("marks the wires the names-only run did not make as by number", () => {
    const full = record([wire("w1", "1", "1"), wire("w2", "2", "2")]);
    const named = record([wire("w1", "1", "1")]);
    expect(proposedWires(harness, shown, full, named)).toEqual([
      { id: "w1", a: "1", b: "1", aLabel: "GND", bLabel: "GND", by: "name" },
      { id: "w2", a: "2", b: "2", aLabel: "+5V0", bLabel: "+5V", by: "number" },
    ]);
    expect(proposedWires(harness, shown, full, null).map((w) => w.by)).toEqual(["number", "number"]);
  });
});
