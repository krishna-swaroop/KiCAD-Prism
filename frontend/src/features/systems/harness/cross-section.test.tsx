import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { HarnessSection, ViewHarnessWire } from "../api";
import { CrossSection } from "./cross-section";

const wire = (id: string, base: string) => ({ id, colour: { base } }) as unknown as ViewHarnessWire;

describe("cross section", () => {
  it("draws the outline, a wire in its colour and a cable with its cores", () => {
    const section: HarnessSection = {
      packedMm: 6.5,
      members: [
        { kind: "cable", id: "cb1", wires: ["w1", "w2"], dMm: 4, xMm: -1.25, yMm: 0 },
        { kind: "wire", id: "w3", wires: ["w3"], dMm: 1.5, xMm: 2.5, yMm: 0 },
      ],
    };
    const { container } = render(
      <svg><CrossSection section={section} wires={[wire("w1", "red"), wire("w2", "black"), wire("w3", "green")]} /></svg>,
    );
    expect(container.querySelector("svg svg")?.getAttribute("aria-label")).toBe("Cross section, 6.50 mm");
    expect(container.querySelectorAll("circle")).toHaveLength(1 + 1 + 2 + 1);
    expect([...container.querySelectorAll("title")].map((t) => t.textContent)).toEqual(["cb1 · w1, w2 · 4 mm", "w3 · 1.5 mm"]);
  });
});
