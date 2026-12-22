// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Box } from "lucide-react";
import { afterEach, expect, it, vi } from "vitest";

import { SearchPalette } from "./search-palette";

afterEach(cleanup);

it("holds Enter until the rows are for what was typed", () => {
  const onPick = vi.fn();
  const palette = (row: string, stale: boolean) => (
    <SearchPalette title="Add" placeholder="Search" open onOpenChange={vi.fn()} query="mod" onQuery={vi.fn()} status={null} stale={stale} onPick={onPick}
      groups={[{ key: "g", icon: Box, rows: [{ key: row, name: row, detail: "", value: row }] }]} />
  );
  const { rerender } = render(palette("OBC", true));
  fireEvent.keyDown(screen.getByRole("textbox"), { key: "Enter" });
  expect(onPick).not.toHaveBeenCalled();
  rerender(palette("MODEM", false));
  expect(onPick).toHaveBeenCalledTimes(1);
  expect(onPick).toHaveBeenCalledWith("MODEM");
});
