import { describe, expect, it } from "vitest";

import type { ViewHarnessEnd } from "../api";
import { pinout } from "./pinout";

function end(side: "left" | "right", pads: [string, [number, number][], string | null][]): ViewHarnessEnd {
  return {
    id: "e1", occ: "obc", occurrence: "OBC", conn: "J1", subport: null, side, status: "ok", mpn: null, mount: null,
    housing: null, contact: null, backshell: null, proposals: { housing: [], contact: [] }, assembly: "a1",
    cavities: pads.map(([number, at, wire]) => ({ number, name: null, type: null, net: `/N${number}`, wire, pads: at })),
  } as ViewHarnessEnd;
}

const card = { x: 400, y: 100, w: 210, h: 160 };

describe("pinout drawings", () => {
  it("draws the mating face mirrored beside the card, away from the wires", () => {
    const e = end("left", [["1", [[0, 0]], "w1"], ["2", [[2.54, 0]], null], ["MP", [[-3, 2], [5.5, 2]], null]]);
    const face = pinout(e, card, "mating")!;
    expect(face.x + face.w).toBeLessThan(card.x);
    const at = (cavity: string) => face.pads.find((p) => p.cavity === cavity)!;
    expect(at("1").x).toBeGreaterThan(at("2").x);
    expect(face.pads.filter((p) => p.cavity === "MP")).toHaveLength(2);
    expect(at("1").wire).toBe("w1");
    expect(face.tether[1]).toEqual({ x: card.x, y: expect.any(Number) });

    const board = pinout(e, card, "board")!;
    const on = (cavity: string) => board.pads.find((p) => p.cavity === cavity)!;
    expect(on("1").x).toBeLessThan(on("2").x);
  });

  it("sits right of a right-side card and is absent without pads", () => {
    expect(pinout(end("right", [["1", [[0, 0]], null], ["2", [[0, 2]], null]]), card, "mating")!.x).toBeGreaterThan(card.x + card.w);
    expect(pinout(end("right", [["1", [], null]]), card, "mating")).toBeNull();
  });
});
