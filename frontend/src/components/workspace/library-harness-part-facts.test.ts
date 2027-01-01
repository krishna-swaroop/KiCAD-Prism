import { describe, expect, it } from "vitest";

import { editText, factsOf, harnessFieldLabel, listCells, readRow, rowsOf, rowText, wireRange, type HarnessPart } from "./library-harness-part-facts";

const row = (type: string, label: string) => rowsOf(type).find((r) => r.label === label)!;
const part = (type: string, more: Partial<HarnessPart> = {}): HarnessPart => ({
  componentId: "c", revisionId: "r", revision: 1, type, name: "P", mpn: "P", manufacturer: "Acme", description: "", facts: {}, wires: 0, lengthMm: null,
  wireSizes: [], workflowStage: "open", updatedAt: "", createdBy: "", ...more,
});

describe("harness part facts", () => {
  it("reads back every value it shows", () => {
    for (const [type, label, typed, shown] of [
      ["contact", "Wire size", "28-32", "32–28 AWG"], ["contact", "Wire size", "2/0–4 AWG", "4–2/0 AWG"], ["contact", "Wire size", "0.5 to 1.5mm2", "0.5–1.5 mm²"],
      ["contact", "Wire size", "24–20 AWG, 0.2–0.5 mm²", "24–20 AWG, 0.2–0.5 mm²"], ["contact", "Wire size", "≤ 1.5 mm²", "≤ 1.5 mm²"], ["wire", "Wire size", "22", "22 AWG"],
      ["contact", "Wire size", "0,5 mm²", "0.5 mm²"], ["contact", "Wire size", "0,128 mm²", "0.128 mm²"], ["contact", "Wire size", "0,125–0,5 mm²", "0.125–0.5 mm²"],
      ["contact", "Wire size", "28–22 AWG,0.08–0.33 mm²", "28–22 AWG, 0.08–0.33 mm²"], ["contact", "Wire size", "28–22 AWG, 0,08–0,33 mm²", "28–22 AWG, 0.08–0.33 mm²"], ["contact", "Strip length", "1,5", "1.5 mm"],
      ["contact", "Insulation diameter", "1.4-0.8 mm", "0.8–1.4 mm"], ["sleeve", "Temperature", "-40 to 105", "−40 to 105 °C"], ["sleeve", "Temperature", "-65 – -10", "−65 to −10 °C"],
      ["contact", "Strip length", "2.5 mm", "2.5 mm"], ["housing", "Cavities", "4", "4"], ["cable", "Shielded", "Yes", "Yes"], ["housing", "Contact family", " SH 1.0 ", "SH 1.0"],
    ] as const) {
      const fields = readRow(typed, row(type, label));
      expect(fields, `${label}: ${typed}`).not.toBeNull();
      const text = rowText(factsOf(fields!), row(type, label));
      expect(text).toBe(shown);
      expect(readRow(text, row(type, label))).toEqual(fields);
    }
  });

  it("refuses what it cannot read, and clears what is blank", () => {
    for (const [type, label, typed] of [["contact", "Wire size", "thin"], ["contact", "Wire size", "28 AWG, 30 AWG"], ["contact", "Wire size", "0 mm²"], ["contact", "Wire size", "28,22"], ["contact", "Wire size", "28,0.5 mm²"], ["contact", "Strip length", "-1"],
      ["housing", "Cavities", "2.5"], ["contact", "Insulation diameter", "-1–2"], ["sleeve", "Temperature", "hot"]] as const) expect(readRow(typed, row(type, label)), typed).toBeNull();
    expect(readRow(" ", row("contact", "Wire size"))).toEqual({ harness_gauge_min_awg: "", harness_gauge_max_awg: "", harness_area_min_mm2: "", harness_area_max_mm2: "" });
  });

  it("says in the list what a part lacks, and nothing of what its type has not", () => {
    expect(listCells(part("contact"))).toEqual({ family: { missing: "No family" }, wire: { missing: "No wire size" }, details: { missing: "No strip length" } });
    expect(listCells(part("other"))).toEqual({ family: { text: "" }, wire: { text: "" }, details: { text: "" } });
    expect(listCells(part("ready-made-cable")).details).toEqual({ missing: "No pinout" });
    expect(listCells(part("pre-wired-connector", { wires: 4, lengthMm: 300, wireSizes: [{ awg: 28, mm2: null }] }))).toEqual({ family: { text: "" }, wire: { text: "28 AWG" }, details: { text: "4 wires, 300 mm" } });
    expect(wireRange({ areaMaxMm2: 1.5 })).toBe("≤ 1.5 mm²");
  });
});

it("names a stored field as the part's page does", () => {
  expect(["field:harness_insertion_mm", "field:harness_role", "field:harness_gauge_min_awg", "harness_cavities"].map(harnessFieldLabel)).toEqual(["Insertion depth (mm)", "Type", "Thinnest wire (AWG)", "Cavities"]);
  expect(harnessFieldLabel("field:rohs")).toBeUndefined();
  expect(editText({ stripMm: "2" }, row("contact", "Strip length"))).toBe("2");
  expect(editText({ gaugeMinAwg: "28" }, row("contact", "Wire size"))).toBe("28 AWG");
});
