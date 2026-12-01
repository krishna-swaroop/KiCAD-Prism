import { describe, expect, it } from "vitest";
import { schematicNetClasses } from "./schematic-netclasses";
import type { PrismSemanticIndex } from "@/types/prism-selection";

const ROOT = "/root";
const CHILD = "/root/child";

const INDEX = {
  schema: "prism.semantic_index.a3",
  components: [],
  terminals: [],
  indexes: {},
  nets: [
    {
      netUid: "n1",
      name: "HV_OUT",
      netClass: "HV,Default",
      schematicRefs: [
        {
          sheetInstancePath: ROOT,
          wireUuids: ["w1"],
          labelUuids: ["l1"],
          junctionUuids: ["j1"],
          busEntryUuids: [],
          flagUuids: ["f1"],
          pinUuids: ["p1"],
        },
        { sheetInstancePath: CHILD, wireUuids: ["w2"], labelUuids: [], junctionUuids: [], pinUuids: [] },
        { wireUuids: ["lost"], labelUuids: [], junctionUuids: [], pinUuids: [] },
      ],
    },
    { netUid: "n2", name: "GND", netClass: "Default", schematicRefs: [{ sheetInstancePath: ROOT, wireUuids: ["g"] }] },
  ],
  pinlessNets: [
    { name: "/SPARE", netClass: "HV,Default", schematicRefs: [{ sheetInstancePath: ROOT, wireUuids: ["w3"], busEntryUuids: ["e1"] }] },
  ],
  buses: [
    { kind: "bus", sourceUuid: "b1", sheetInstancePath: ROOT, netClass: "BUSC" },
    { kind: "bus_entry", sourceUuid: "e1", sheetInstancePath: ROOT },
    { kind: "bus", sourceUuid: "b2", sheetInstancePath: ROOT, netClass: "" },
  ],
} as unknown as PrismSemanticIndex;

describe("schematicNetClasses", () => {
  it("groups styled items by class and sheet instance", () => {
    expect(schematicNetClasses(INDEX)).toEqual([
      {
        netClass: "HV,Default",
        pages: [
          { sheetPath: ROOT, uuids: ["w1", "l1", "f1", "j1", "w3", "e1"] },
          { sheetPath: CHILD, uuids: ["w2"] },
        ],
      },
      { netClass: "BUSC", pages: [{ sheetPath: ROOT, uuids: ["b1"] }] },
    ]);
  });

  it("leaves out pins, Default, unnamed buses and unplaced items", () => {
    const all = schematicNetClasses(INDEX).flatMap((entry) => entry.pages.flatMap((page) => page.uuids));
    for (const uuid of ["p1", "g", "b2", "lost"]) expect(all).not.toContain(uuid);
  });

  it("is empty without an index", () => {
    expect(schematicNetClasses(null)).toEqual([]);
  });
});
