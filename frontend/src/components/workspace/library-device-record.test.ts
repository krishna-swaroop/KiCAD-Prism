import { describe, expect, it } from "vitest";

import { asDocument, connectorsOf, faceOf, hasShape, missing, newConnector, placed, withOps, type DeviceConnector } from "./library-device-record";

const J1: DeviceConnector = { name: "J1", part: "SOCKET", matingParts: ["PLUG"], contacts: ["C-24"], backshell: "SHELL", at: { pointMm: [1, 2, 3], normal: [0, 0, 1], key: [1, 0, 0] }, pins: [{ number: "1", name: "TX" }] };

describe("a device's connectors", () => {
  it("names the next one and says what each lacks", () => {
    expect(newConnector([J1]).name).toBe("J2");
    expect(missing(J1)).toEqual([]);
    expect(missing(newConnector([]))).toEqual(["No pins", "No part", "No mating part", "Not placed"]);
    expect(connectorsOf({})).toEqual([]);
  });

  it("keeps what is joined and what stays open through the pin list and back", () => {
    const pins = [{ number: "1", name: "BUS", joined: "N1" }, { number: "2", name: "", joined: "N1" }, { number: "3", name: "Spare", noConnect: true }];
    const own = asDocument("Wheel", [{ ...J1, pins }]).occurrences![0].connectors!;
    expect(withOps([{ ...J1, pins }], [{ op: "set-connectors", id: "device", connectors: own }])[0].pins).toEqual(pins);
  });
  it("keeps everything else when the pin list or a click changes one", () => {
    const [typed] = asDocument("Wheel", [J1]).occurrences![0].connectors!;
    const pins = [{ number: "1", name: "TX" }, { number: "2" }];
    const [renamed, added] = withOps([J1], [{ op: "set-connectors", id: "device", connectors: [{ ...typed, pinCount: 2, pins }, { name: "J7", pinCount: 1, pins: [{ number: "1" }] }] }]);
    expect(renamed).toEqual({ ...J1, pins: [{ number: "1", name: "TX" }, { number: "2", name: "" }] });
    expect(added).toMatchObject({ name: "J7", part: "", at: null });
    // A click in 3D on a connector without pins makes one with none, not a guess.
    expect(withOps([], [{ op: "set-connectors", id: "device", connectors: [{ name: "J1", pinCount: 1, at: { pointMm: [0, 0, 5], normal: [0, 1, 0] } }] }])[0])
      .toMatchObject({ pins: [], at: { pointMm: [0, 0, 5], normal: [0, 1, 0] } });
  });

  it("tells a STEP file without a shape", () => {
    expect(hasShape({ minMm: [0, 0, 0], maxMm: [10, 10, 2] })).toBe(true);
    expect(hasShape({ minMm: [-1e100, -1e100, -1e100], maxMm: [1e100, 1e100, 1e100] })).toBe(false);
  });

  it("drops pin 1's direction only when the connector turns away from it", () => {
    expect(placed(J1.at, { pointMm: [9, 9, 9] })).toEqual({ pointMm: [9, 9, 9], normal: [0, 0, 1], key: [1, 0, 0] });
    expect(placed(J1.at, { normal: [1, 0, 0] }).key).toBeNull();
    expect(placed(null, { pointMm: [1, 0, 0] })).toEqual({ pointMm: [1, 0, 0], normal: [0, 0, 1], key: null });
    expect([faceOf([0, -1, 0]), faceOf([0.7, 0.7, 0])]).toEqual(["-Y", null]);
  });
});
