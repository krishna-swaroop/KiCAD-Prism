import { expect, it } from "vitest";

import { pinText, pointName } from "./model";

it("says a pin as it is, and hides the token of one that may not be seen", () => {
  expect(["7", "c", "C", "A7", "?"].map(pinText)).toEqual(["7", "c", "C", "A7", "?"]);
  expect(pinText("?ykjhctsbquhcynq")).toBe("Hidden");
  expect(pointName({ at: "c1", cavity: "?ykjhctsbquhcynq" })).toBe("C1-Hidden");
});
