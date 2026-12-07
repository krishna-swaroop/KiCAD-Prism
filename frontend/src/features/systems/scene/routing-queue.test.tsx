import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { ViewConnection, ViewCorridor, ViewOccurrence } from "../api";
import { RoutingQueue } from "./routing-queue";
import { airwireDescriptors, AIRWIRES, pathwayDescriptor, PATHWAYS } from "./scene-descriptor";

const occurrences: ViewOccurrence[] = [
  { id: "obc", name: "OBC", kind: "board", status: "ready", source: {}, connectors: [] },
  { id: "eps", name: "EPS", kind: "board", status: "ready", source: {}, connectors: [] },
];

const unroutedLink: ViewConnection = {
  id: "link1",
  kind: "logical",
  a: { occ: "obc", conn: "J1" },
  b: { occ: "eps", conn: "J2" },
  status: "mapped",
  basis: "net-match",
  pair: null,
  pins: [{ a: { number: "1", name: "CAN_H", type: null, net: "CAN_H" }, b: { number: "1", name: "CAN_H", type: null, net: "CAN_H" }, net: "CAN_H" }],
  unpaired: [],
  requirements: { signalClass: "CAN-FD", emcClass: "Digital" },
  allocation: {
    status: "unallocated",
    wiredPins: 0,
    totalPins: 1,
    harnessIds: [],
    estimatedOdMm: 2.6,
    pointAMm: [0, 0, 0],
    pointBMm: [100, 0, 0],
  },
};

const corridor: ViewCorridor = {
  pathwayId: "p1",
  name: "Main Spine",
  bundleIds: ["h1/b1", "h2/b1"],
  combinedOdMm: 6.4,
  emcClasses: ["Power", "RF"],
  emcConflict: "Power and RF bundles share this corridor",
};

describe("Phase 3 3D airwires, pathways, and RoutingQueue", () => {
  it("renders unrouted logical links as 3D airwires and emits pathway vertex handles in edit mode", () => {
    const [aw] = airwireDescriptors([unroutedLink], "link1");
    expect(aw.harness).toBe(AIRWIRES);
    expect(aw.segments[0]).toMatchObject({ id: "link1", selected: true, samplesMm: [0, 0, 0, 100, 0, 0] });

    const [pw] = pathwayDescriptor(
      [{ id: "p1", name: "Spine", points: [{ x: 0, y: 0, z: 0 }, { x: 50, y: 0, z: 0 }] }],
      { editableHandles: true, selected: `${PATHWAYS}/p1:1`, sketchPoints: [{ x: 1, y: 2, z: 3 }, { x: 4, y: 5, z: 6 }] },
    );
    expect(pw.handles.some((h) => h.id === "p1:1" && h.selected)).toBe(true);
    expect(pw.segments.some((s) => s.id === "@sketch" && s.preview)).toBe(true);
  });

  it("displays unrouted links and shared corridor EMC alerts and triggers 1-click Route", () => {
    const onSelect = vi.fn();
    const onRouteLink = vi.fn();
    render(
      <RoutingQueue
        connections={[unroutedLink]}
        corridors={[corridor]}
        occurrences={occurrences}
        selected={null}
        canEdit
        onSelect={onSelect}
        onRouteLink={onRouteLink}
      />,
    );
    expect(screen.getByText("CAN-FD (link1)")).toBeTruthy();
    expect(screen.getByText("Main Spine")).toBeTruthy();
    expect(screen.getByText(/2b · Ø6.4mm/)).toBeTruthy();
    expect(screen.getByText(/Power and RF bundles share this corridor/)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /^Route$/i }));
    expect(onRouteLink).toHaveBeenCalledWith(unroutedLink);
  });
});
