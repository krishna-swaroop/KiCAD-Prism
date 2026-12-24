// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { CommitField } from "./commit-field";

const [NEW, OLD] = ["a".repeat(40), "b".repeat(40)];
const commit = (full_hash: string, message: string) => ({ full_hash, hash: full_hash.slice(0, 7), message, author: "A", date: "2026-01-02T00:00:00Z" });
vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });

afterEach(cleanup);

it("moves a board to the commit chosen, and only where it may be edited", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ commits: [commit(NEW, "Fix DRC"), commit(OLD, "First")] }), { headers: { "content-type": "application/json" } })));
  const apply = vi.fn();
  const { rerender } = render(<CommitField id="u1" projectId="p" commit={NEW} canEdit onApply={apply} />);
  fireEvent.click(screen.getByRole("button", { name: "Commit aaaaaaa" }));
  fireEvent.click(await screen.findByRole("option", { name: /First/ }));
  expect(apply).toHaveBeenCalledWith([{ op: "accept-change", id: "u1", to: OLD }]);
  fireEvent.click(screen.getByRole("button", { name: "Commit aaaaaaa" }));
  fireEvent.click(await screen.findByRole("option", { name: /Fix DRC/ }));
  expect(apply).toHaveBeenCalledOnce();
  rerender(<CommitField id="u1" projectId="p" commit={NEW} canEdit={false} onApply={apply} />);
  expect(screen.queryByRole("button")).toBeNull();
  expect(screen.getByText("aaaaaaa")).toBeTruthy();
});
