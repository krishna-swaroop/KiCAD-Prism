import { describe, expect, it } from "vitest";

import { KiCadRpcError } from "./kicad-bridge";
import { PanelApiError } from "./panel-api";
import { classifyPlacementError, formatPlacementError } from "./panel-placement";

describe("placement error classification", () => {
  it("treats a detail-bodied API failure as pre-dispatch, not a KiCad rejection", () => {
    const error = new PanelApiError(400, "Selected representation is incomplete");
    expect(classifyPlacementError(error)).toBe("pre_dispatch");
    expect(formatPlacementError(error)).toBe(
      "Placement did not start: Selected representation is incomplete",
    );
  });

  it("keeps an explicit KiCad rejection distinct from an unknown outcome", () => {
    const error = new KiCadRpcError("rpc", "invalid footprint");
    expect(classifyPlacementError(error)).toBe("rpc");
    expect(formatPlacementError(error)).toBe("Placement failed: invalid footprint");
  });
});
