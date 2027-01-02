// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { forgetModuleCaches } from "@/lib/module-caches";

import type { ViewConnector } from "./api";
import { PartPicker } from "./part-picker";

const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });

afterEach(() => {
  cleanup();
  forgetModuleCaches();
  vi.unstubAllGlobals();
});

it("refreshes pending board parts once the board becomes ready instead of staying stuck on no matches", async () => {
  let ready = false;
  vi.stubGlobal("fetch", vi.fn(async () => json(
    ready ? { status: "ready", items: [{ reference: "U1", value: "MCU", mpn: "STM32", pins: 64 }] } : { status: "pending", items: [] },
  )));
  const props = {
    systemId: "s1", occ: "b1", at: { left: 10, top: 10 }, size: { w: 600, h: 600 },
    onPick: vi.fn(), onClose: vi.fn(),
  };
  const { rerender } = render(<PartPicker {...props} connectors={[]} />);
  await screen.findByText("Reading board…");

  // The board finishes reading and its connectors fill in.
  ready = true;
  const connectors: ViewConnector[] = [{ name: "J1", mpn: "HDR-2", pinCount: 2, mount: null, part: null, pins: [] }];
  rerender(<PartPicker {...props} connectors={connectors} />);
  await waitFor(() => expect(screen.getByText("U1")).toBeTruthy());
  expect(screen.getByText("J1")).toBeTruthy();
});
