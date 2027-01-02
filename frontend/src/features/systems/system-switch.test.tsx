// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useNavigate, type NavigateFunction } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";

import { SystemPage } from "./system-page";

const answer = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const systemOf = (url: string) => /systems\/(one|two)/.exec(url)?.[1];

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it("shows nothing of one system in the next, and keeps a system's own drawing", async () => {
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input instanceof Request ? input.url : input);
    const id = systemOf(url);
    // The next one cannot be read by the engine.
    if (url.includes("/view")) return id === "two" ? answer({ detail: "No engine" }, 400) : answer({
      etag: "v1", status: "ready", retryAfterSeconds: null, exports: [], counts: { error: 1 }, places: [], occurrences: [], connections: [], harnesses: [], patches: [], bom: [],
      suggestions: [], subportSuggestions: [], findings: [{ key: "f1", code: "c", severity: "error", message: "Wrong in one", items: ["a"] }],
    });
    if (url.includes("/changes")) return answer({ changes: [] });
    if (url.includes("/revisions")) return answer({ items: [] });
    return answer({ id, name: `System ${id}`, etag: "v1", latestRevision: null, unexportedChanges: true, document: { occurrences: [{ id: "a", kind: "device", name: "A", source: {}, connectors: [] }], connections: [] } });
  }));
  let go: NavigateFunction = () => undefined;
  const Go = () => { go = useNavigate(); return null; };
  render(<MemoryRouter initialEntries={["/system/one?select=a"]}><Go /><Routes><Route path="/system/:systemId" element={<SystemPage user={null} />} /></Routes></MemoryRouter>);
  await screen.findByRole("heading", { level: 1, name: "System one" });
  const drawing = await screen.findByRole("application");
  await waitFor(() => expect(window.document.body.textContent).toContain("Wrong in one"));
  await act(async () => go("/system/one"));
  expect(screen.getByRole("application")).toBe(drawing);
  await act(async () => go("/system/two?select=a"));
  await screen.findByRole("heading", { level: 1, name: "System two" });
  await screen.findByText("No engine");
  expect(window.document.body.textContent).not.toContain("Wrong in one");
});

it("does not fit the previous system's view or changes into the next system while its view is still pending", async () => {
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  let resolveTwoView!: (r: Response) => void;
  let resolveTwoChanges!: (r: Response) => void;
  vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input instanceof Request ? input.url : input);
    const id = systemOf(url);
    if (url.includes("/view")) {
      if (id === "two") return new Promise<Response>((r) => { resolveTwoView = r; });
      return answer({
        etag: "v1", status: "ready", retryAfterSeconds: null, exports: [], counts: { error: 1 }, places: [], occurrences: [], connections: [], harnesses: [], patches: [], bom: [],
        suggestions: [], subportSuggestions: [], findings: [{ key: "f1", code: "c", severity: "error", message: "Wrong in one", items: ["a"] }],
      });
    }
    if (url.includes("/changes")) {
      if (id === "two") return new Promise<Response>((r) => { resolveTwoChanges = r; });
      return answer({ changes: [{ occurrence: "a", name: "A", kind: "board", status: "ready", from: { commit: "1111111" }, to: { commit: "2222222" }, interface: { connectorsAdded: [], connectorsRemoved: [], connectorsChanged: [] }, connections: [], exports: [], delta: { counts: { before: {}, after: {} }, connections: [], findings: { cleared: [], raised: [] } }, accept: { op: "accept-change", id: "a", to: "2222222" } }] });
    }
    if (url.includes("/revisions")) return answer({ items: [] });
    return answer({ id, name: `System ${id}`, etag: "v1", latestRevision: null, unexportedChanges: true, document: { occurrences: [{ id: "a", kind: "device", name: "A", source: {}, connectors: [] }], connections: [] } });
  }));
  let go: NavigateFunction = () => undefined;
  const Go = () => { go = useNavigate(); return null; };
  render(<MemoryRouter initialEntries={["/system/one?select=a"]}><Go /><Routes><Route path="/system/:systemId" element={<SystemPage user={null} />} /></Routes></MemoryRouter>);
  await waitFor(() => expect(window.document.body.textContent).toContain("Wrong in one"));
  await act(async () => go("/system/two?select=a"));
  await screen.findByRole("heading", { level: 1, name: "System two" });
  // While system two's view and changes are still in flight, system one's finding and updates must not appear.
  expect(window.document.body.textContent).not.toContain("Wrong in one");
  expect(screen.queryByRole("button", { name: /Updates/ })).toBeNull();
  resolveTwoView(answer({ etag: "v1", status: "ready", retryAfterSeconds: null, exports: [], counts: {}, places: [], occurrences: [], connections: [], harnesses: [], patches: [], bom: [], suggestions: [], subportSuggestions: [], findings: [] }));
  resolveTwoChanges(answer({ changes: [] }));
});
