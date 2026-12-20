import { describe, expect, it } from "vitest";
import { inventoryWarnings } from "./inventory-presentation";

describe("inventoryWarnings", () => {
  it("flags a failed read", () => {
    expect(inventoryWarnings({ fetch_status: "error" })).toEqual(["Sync failed"]);
  });

  it("does not treat a provisional read as a failure", () => {
    expect(inventoryWarnings({ fetch_status: "provisional" })).toEqual([]);
  });

  it("stays quiet for a confirmed read", () => {
    expect(inventoryWarnings({ fetch_status: "ok" })).toEqual([]);
  });
});
