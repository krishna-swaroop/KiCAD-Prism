import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getDeviceInterface } from "./catalog-client";
import { SystemDeviceEvidence, type DeviceInterface } from "./library-component-device-readiness";

vi.mock("./catalog-client");

const device: DeviceInterface = {
  componentId: "fpa", revisionId: "r1", isDevice: true, errorCount: 1, warningCount: 1,
  interface: { connectors: [{ name: "P1", part: "DF40-80", matingParts: ["DF40-80R"],
    pins: [{ number: "P1-1", pin: "1", name: "A", type: "passive" }] }] },
  findings: [
    { code: "device.model-missing", severity: "error", connector: null, message: "no 3D model is attached" },
    { code: "device.part-unresolved", severity: "warning", connector: "P1", message: "DF40-80 is not in the catalog" },
  ],
};

beforeEach(() => vi.clearAllMocks());

describe("SystemDeviceEvidence", () => {
  it("shows connectors and findings for a device revision", async () => {
    vi.mocked(getDeviceInterface).mockResolvedValue(device);
    render(<SystemDeviceEvidence componentId="fpa" revisionId="r1" />);
    expect(await screen.findByText("System device")).toBeTruthy();
    expect(screen.getByText("1 connector · 1 error · 1 warning")).toBeTruthy();
    expect(screen.getByText("DF40-80R")).toBeTruthy();
    expect(screen.getByText("no 3D model is attached")).toBeTruthy();
    expect(vi.mocked(getDeviceInterface)).toHaveBeenCalledWith("fpa", "r1", expect.any(AbortSignal));
  });

  it("renders nothing for a part that is not a device", async () => {
    vi.mocked(getDeviceInterface).mockResolvedValue({ ...device, isDevice: false, interface: null, findings: [] });
    const { container } = render(<SystemDeviceEvidence componentId="r" revisionId="r1" />);
    await vi.waitFor(() => expect(getDeviceInterface).toHaveBeenCalled());
    expect(container.textContent).toBe("");
  });
});
