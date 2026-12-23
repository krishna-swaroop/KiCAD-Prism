import { expect, it } from "vitest";

import type { CadBundle, HarnessCad, ViewHarness } from "../api";
import { cadProblem, takeLengths } from "./cad";

const routed = (bundle: string, state: CadBundle["state"], lengthMm: number | null = null, reason: string | null = null): CadBundle =>
  ({ bundle, state, lengthMm, odMm: null, path: [], reason });
const cad = (bundles: CadBundle[]): HarnessCad => ({ link: { tool: "solidcraft", design: "Sat", live: true, seenAt: "", linkedBy: "" }, bundles, unmatched: [], shape: null });

it("takes only the lengths that differ, and keeps where they came from", () => {
  const harness = { id: "h1", bundles: [{ id: "b1" }, { id: "b2" }, { id: "b3" }] } as unknown as ViewHarness;
  const ops = takeLengths(harness, cad([routed("b1", "same", 100), routed("b2", "changed", 223.1), routed("b3", "broken", null, "reversal"), routed("b9", "changed", 5)]));
  expect(ops).toEqual([{ op: "set-harness-items", harness: "h1", list: "bundles", ids: ["b2"], set: { lengthMm: 223.1, measured: { tool: "solidcraft", design: "Sat" } } }]);
});

it("keeps where a bundle runs only when the design tells all of it", () => {
  const harness = { id: "h1", bundles: [{ id: "b1" }] } as unknown as ViewHarness;
  const set = (path: CadBundle["path"]) => takeLengths(harness, cad([{ ...routed("b1", "changed", 100), path }]))[0].set;
  expect(set([[0, 0, 0], [50, 0, 0], [50, 50, 0]])).toHaveProperty("path");
  // Straight between its ends, though it is longer than that.
  expect(set([[0, 0, 0], [70, 0, 0]])).not.toHaveProperty("path");
});

it("says why a bundle has no length in CAD", () => {
  expect([routed("b1", "missing"), routed("b1", "ambiguous"), routed("b1", "broken", null, "bend-does-not-fit")].map(cadProblem)).toEqual(["No route", "Two routes", "Bend does not fit"]);
});
