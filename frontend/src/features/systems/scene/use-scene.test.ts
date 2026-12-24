// @vitest-environment jsdom
import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { forgetServerState } from "@/lib/server-state";
import type { SystemRecord, SystemScene } from "../api";

const mockReadScene = vi.fn();
const mockReadCad = vi.fn();
const mockReadHarnessCad = vi.fn();

vi.mock("../api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../api")>();
  return {
    ...actual,
    readScene: (...args: unknown[]) => mockReadScene(...args),
    readCad: (...args: unknown[]) => mockReadCad(...args),
    readHarnessCad: (...args: unknown[]) => mockReadHarnessCad(...args),
  };
});

import { useScene } from "./use-scene";

const record = (etag: string): SystemRecord => ({
  id: "sys_test",
  name: "Test",
  etag,
  folderId: null,
  latestRevision: null,
  unexportedChanges: false,
  createdBy: "a",
  createdAt: "2026-01-01T00:00:00Z",
  updatedBy: "a",
  updatedAt: "2026-01-01T00:00:00Z",
  document: { version: 1, occurrences: [], connections: [], harnesses: [] } as unknown as SystemRecord["document"],
});

const sceneOf = (etag: string): SystemScene => ({
  systemId: "sys_test",
  etag,
  status: "ready",
  retryAfterSeconds: null,
  items: [],
  assets: [],
  harnesses: [],
  mates: [],
});

describe("useScene", () => {
  beforeEach(() => {
    forgetServerState();
    mockReadScene.mockReset();
    mockReadCad.mockReset();
    mockReadHarnessCad.mockReset();
    mockReadCad.mockResolvedValue({ link: null, caughtUp: null, items: [], harnesses: {} });
  });

  it("does not fetch /scene while closed and retains the last loaded scene across tab switches", async () => {
    mockReadScene.mockImplementation(async () => sceneOf('"system:sys_test:1"'));
    const { result, rerender } = renderHook(
      ({ open, etag }) => useScene("sys_test", record(etag), open, etag),
      { initialProps: { open: false, etag: '"system:sys_test:1"' } },
    );

    await Promise.resolve();
    expect(mockReadScene).not.toHaveBeenCalled();
    expect(result.current.scene).toBeUndefined();

    rerender({ open: true, etag: '"system:sys_test:1"' });
    await waitFor(() => expect(result.current.scene?.etag).toBe('"system:sys_test:1"'));
    expect(mockReadScene).toHaveBeenCalledTimes(1);

    rerender({ open: false, etag: '"system:sys_test:2"' });
    await Promise.resolve();
    expect(mockReadScene).toHaveBeenCalledTimes(1);
    expect(result.current.scene?.etag).toBe('"system:sys_test:1"');
  });
});
