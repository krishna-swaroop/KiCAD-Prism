import { expect, it } from "vitest";

import type { SystemDocument } from "../api";
import { losses } from "./losses";

const link = (id: string) => ({ id, kind: "link" }) as NonNullable<SystemDocument["connections"]>[number];

it("says what went along, but not what was asked to go", () => {
  const before = { connections: [link("l1"), link("l2")], harnesses: [{ id: "h1", name: "Main", links: [], bundles: [{ id: "b1", a: "c1", b: "c2" }] }] } as SystemDocument;
  expect(losses(before, { connections: [link("l2")], harnesses: before.harnesses }, ["l1"])).toBeNull();
  expect(losses(before, { connections: [], harnesses: [] }, ["l1"])).toBe("1 link, 1 bundle");
});
