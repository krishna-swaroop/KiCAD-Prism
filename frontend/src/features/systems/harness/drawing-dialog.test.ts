import { describe, expect, it } from "vitest";

import type { ViewHarness } from "../api";
import { PAGES, drawingOptions, harnessNets } from "./drawing-dialog";

const all = new Set(PAGES.map(([p]) => p));
const blank = { title: "", drawing_number: "", drawing_revision: "", author: "", approver: "" };

describe("drawing options", () => {
  it("sends nothing for the defaults", () => {
    expect(drawingOptions(all, "A3", blank, new Set(["/A", "/B"]), ["/A", "/B"])).toEqual({});
  });

  it("sends the pages in print order, the size, typed title fields and a net subset", () => {
    expect(drawingOptions(new Set(["bom", "formboard"]), "A4", { ...blank, author: " AB " }, new Set(["/B"]), ["/A", "/B"])).toEqual({
      pages: ["formboard", "bom"], size: "A4", author: "AB", nets: ["/B"],
    });
    expect(drawingOptions(all, "A3", { ...blank, title: "Fan lead", drawing_revision: "B" }, new Set(), [])).toEqual({
      title: "Fan lead", drawing_revision: "B",
    });
  });

  it("lists each net once by its signal name", () => {
    const wire = (net: string | null, signal: string) => ({ net, signal }) as ViewHarness["wires"][number];
    const shown = { wires: [wire("net:fan/P1/2", "+5V0"), wire("net:fan/P1/1", "GND"), wire("net:fan/P1/2", "+5V0"), wire(null, "x")] };
    expect(harnessNets(shown as ViewHarness)).toEqual([
      { net: "net:fan/P1/2", label: "+5V0" }, { net: "net:fan/P1/1", label: "GND" },
    ]);
  });
});
