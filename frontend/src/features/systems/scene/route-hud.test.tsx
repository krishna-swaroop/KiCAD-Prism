import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { DocumentHarness, ViewConnection, ViewFinding, ViewHarness } from "../api";
import { estimateBundleDropMv, estimateBundleMassG, resolveActiveBundle, RouteHud } from "./route-hud";

const harness: ViewHarness = {
  id: "h1",
  name: "Power Bus",
  ends: [],
  nodes: [],
  bundles: [{
    id: "b1",
    a: "e1",
    b: "e2",
    lengthMm: null,
    assembly: null,
    wires: ["w1", "w2"],
    routedMm: 250,
    minBendMm: 14,
    usedMm: 250,
    section: { packedMm: 4.0, members: [] },
  }],
  wires: [
    { id: "w1", a: { end: "e1", occ: "obc", conn: "J1", cavity: "1", pin: null }, b: { end: "e2", occ: "eps", conn: "J1", cavity: "1", pin: null }, signal: "+28V", net: "+28V", awg: 18, colour: null, type: null, cable: null, route: ["b1"], segments: [], lengthMm: 250 },
    { id: "w2", a: { end: "e1", occ: "obc", conn: "J1", cavity: "2", pin: null }, b: { end: "e2", occ: "eps", conn: "J1", cavity: "2", pin: null }, signal: "GND", net: "GND", awg: 18, colour: null, type: null, cable: null, route: ["b1"], segments: [], lengthMm: 250 },
  ],
  assemblies: [],
  cables: [],
  bom: [],
};

const docHarness: DocumentHarness = {
  id: "h1",
  name: "Power Bus",
  defaults: { bendRatio: 6 },
  ends: [],
  nodes: [],
  bundles: [{ id: "b1", a: "e1", b: "e2" }],
  wires: [],
};

const logicalConn: ViewConnection = {
  id: "link1",
  kind: "logical",
  a: { occ: "obc", conn: "J1" },
  b: { occ: "eps", conn: "J1" },
  status: "mapped",
  basis: "net-match",
  pair: null,
  pins: [],
  unpaired: [],
  requirements: { signalClass: "Power", maxCurrentA: 5 },
  allocation: { status: "routed", wiredPins: 2, totalPins: 2, harnessIds: ["h1"], estimatedOdMm: 4.0 },
};

describe("RouteHud", () => {
  it("estimates realistic bundle mass and DC voltage drop", () => {
    const mass = estimateBundleMassG(harness, harness.bundles[0], 250);
    expect(mass).toBeGreaterThan(3);
    expect(mass).toBeLessThan(10);
    const drop = estimateBundleDropMv(harness, harness.bundles[0], 250, [logicalConn]);
    expect(drop).toBeGreaterThan(10);
    expect(drop).toBeLessThan(50);
  });

  it("renders live manufacturability telemetry and switches to live drag metrics", () => {
    const findings: ViewFinding[] = [
      { key: "k1", code: "harness.route-collides", severity: "error", message: "clash", items: ["h1/b1"], accepted: null },
    ];
    const { rerender } = render(
      <RouteHud harness={harness} docHarness={docHarness} bundleId="b1" findings={findings} connections={[logicalConn]} liveMetrics={null} />,
    );
    expect(screen.getByText("Power Bus / b1")).toBeTruthy();
    expect(screen.getByText("250.0 mm")).toBeTruthy();
    expect(screen.getByText("4.0 mm")).toBeTruthy();
    expect(screen.getByText("14.0 / 24 mm")).toBeTruthy();

    rerender(
      <RouteHud
        harness={harness}
        docHarness={docHarness}
        bundleId="b1"
        findings={findings}
        connections={[logicalConn]}
        liveMetrics={{ bundle: "b1", lengthMm: 312.5, minBendMm: 28.0, violations: 0 }}
      />,
    );
    expect(screen.getByText("312.5 mm")).toBeTruthy();
    expect(screen.getByText("28.0 / 24 mm")).toBeTruthy();
  });

  it("resolves active bundle from waypoint selection or route-mode fallback", () => {
    expect(resolveActiveBundle("h1/b1:2", [harness], false)?.bundleId).toBe("b1");
    expect(resolveActiveBundle(null, [harness], true)?.bundleId).toBe("b1");
    expect(resolveActiveBundle(null, [harness], false)).toBeNull();
  });
});
