import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { DocumentHarness, ViewHarness } from "../api";
import { schematic } from "./schematic";
import { SchematicSvg, type SchematicDisplay } from "./schematic-svg";

const DISPLAY: SchematicDisplay = {
  pinouts: false,
  boardSide: false,
  groups: false,
  highlight: true,
  dashUnrouted: false,
  parts: false,
  destinations: true,
  wiring: false,
  ids: false,
  warnings: true,
};

const harness: DocumentHarness = {
  id: "h1",
  name: "Power",
  ends: [
    { id: "e1", occ: "cdh", conn: "J1", side: "left" },
    { id: "e2", occ: "eps", conn: "J4", side: "right" },
  ],
  nodes: [],
  wires: [
    { id: "w1", a: { end: "e1", cavity: "1" }, b: { end: "e2", cavity: "2" }, colour: { base: "blue" } },
  ],
  bundles: [],
};

const shown = {
  id: "h1",
  name: "Power",
  ends: [
    {
      id: "e1", occ: "cdh", occurrence: "C&DH", conn: "J1", subport: null, side: "left", housing: null, status: "ready",
      cavities: [
        { number: "1", net: "/PWR_IN", name: "PWR_IN", wire: "w1" },
        { number: "2", net: "/GND", name: "GND", wire: null },
      ],
    },
    {
      id: "e2", occ: "eps", occurrence: "EPS", conn: "J4", subport: null, side: "right", housing: null, status: "ready",
      cavities: [
        { number: "1", net: "/GND", name: "GND", wire: null },
        { number: "2", net: "/PWR_OUT", name: "PWR_OUT", wire: "w1" },
      ],
    },
  ],
  nodes: [],
  bundles: [],
  wires: [
    { id: "w1", a: { end: "e1", cavity: "1" }, b: { end: "e2", cavity: "2" }, signal: "PWR_IN", colour: { base: "blue" }, route: ["b1"] },
  ],
  cables: [],
} as unknown as ViewHarness;

describe("SchematicSvg with Destinations enabled", () => {
  it("renders wires alongside pure-SVG destination cells without mounting per-row Select editors at rest", () => {
    const sch = schematic({}, harness, shown, { destinations: true });
    const onSelectWire = vi.fn();
    const { container } = render(
      <svg>
        <SchematicSvg
          sch={sch}
          shown={shown}
          item={null}
          lit={null}
          display={DISPLAY}
          warnings={new Map()}
          hotRow={null}
          drawing={null}
          canEdit
          onDest={vi.fn()}
          onSelectWire={onSelectWire}
        />
      </svg>,
    );

    // Wires stay visible while Destinations is toggled on.
    expect(container.querySelectorAll("[data-wire]")).toHaveLength(1);
    // Pure SVG cells render for all rows, with zero destination foreignObjects mounted at rest.
    expect(container.querySelectorAll("[data-dest-cell]")).toHaveLength(8);
    expect(container.querySelectorAll("[data-dest-editor]")).toHaveLength(0);

    // Clicking a wired row's port cell opens a single on-demand Select editor and highlights its wire.
    const portCell = container.querySelector('[aria-label="e1.1 port"]');
    expect(portCell).not.toBeNull();
    fireEvent.click(portCell!);
    expect(onSelectWire).toHaveBeenCalledWith("w1");
    expect(container.querySelectorAll("[data-dest-editor]")).toHaveLength(1);
  });
});
