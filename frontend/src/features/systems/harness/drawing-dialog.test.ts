import { describe, expect, it } from "vitest";

import { PAGES, drawingOptions } from "./drawing-dialog";

const all = new Set(PAGES.map(([p]) => p));
const blank = { drawing_number: "", author: "", approver: "" };

describe("drawing options", () => {
  it("sends nothing for the defaults", () => {
    expect(drawingOptions(all, "A3", blank, new Set(["/A", "/B"]), ["/A", "/B"])).toEqual({});
  });

  it("sends the pages in print order, the size, typed title fields and a net subset", () => {
    expect(drawingOptions(new Set(["bom", "formboard"]), "A4", { ...blank, author: " AB " }, new Set(["/B"]), ["/A", "/B"])).toEqual({
      pages: ["formboard", "bom"], size: "A4", author: "AB", nets: ["/B"],
    });
  });
});
