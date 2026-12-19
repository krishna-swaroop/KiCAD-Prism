import { describe, expect, it } from "vitest";

import type { CatalogValidationFinding, CatalogValidationRun } from "@/types/catalog";

import {
  courtyardCheck,
  footprintGeometry,
  padTableRows,
  pitchCheck,
  validationEvidenceKey,
  type FootprintGeometryEvidence,
  type ParsedPad,
} from "./library-footprint-geometry";

const evidence: FootprintGeometryEvidence = {
  name: "SOT-23",
  kicad_version: "10.0.4",
  bounds: { width: 3, height: 2.5 },
  courtyard: { front: "closed", back: "missing", body_measured: true, body_distance: 0.4, body_inside: true },
  pads: [
    { number: "1", type: "smd", shape: "roundrect", x: -0.95, y: 1.1, size_x: 0.6, size_y: 0.7, rotation: 0, sides: ["front"], courtyard_distance: 0.3, inside: true },
    { number: "2", type: "smd", shape: "roundrect", x: 0.95, y: 1.1, size_x: 0.6, size_y: 0.7, rotation: 0, sides: ["front"], courtyard_distance: 0.31, inside: true },
    { number: "3", type: "smd", shape: "roundrect", x: 0, y: -1.1, size_x: 0.6, size_y: 0.7, rotation: 0, sides: ["front"], courtyard_distance: 0.32, inside: true },
  ],
  limit: { value: 0.25, class: "default" },
  clearance: { minimum: 0.3, source: "pad", pad: "1" },
  pitch: { rows: [{ axis: "x", pads: ["1", "2"], pitch: 1.9, uniform: true }], minimum: 1.9, tag: [] },
};

function finding(rule: string, severity: CatalogValidationFinding["severity"], message: string, details?: unknown[]): CatalogValidationFinding {
  return { id: rule, run_id: "run", severity, rule_code: rule, rule_url: "", message: `${rule}: ${message}`, details };
}

function run(findings: CatalogValidationFinding[], assetId = "fp-1"): CatalogValidationRun {
  return {
    id: "run",
    asset_id: assetId,
    asset_type: "footprint",
    checker_type: "klc_footprint",
    status: "passed",
    error_count: 0,
    warning_count: 0,
    exit_code: 0,
    tool_version: "",
    created_at: "",
    finished_at: "",
    reports: { json: "", junit: "", stdout: "", stderr: "" },
    findings,
  } as CatalogValidationRun;
}

const measured = [run([finding("PRISM-FP-GEOMETRY", "info", "measured", [evidence])])];

describe("footprintGeometry", () => {
  it("is not validated without a run, or with a run from before the check", () => {
    expect(footprintGeometry(undefined).state).toBe("not_validated");
    expect(footprintGeometry([run([finding("F5.3", "error", "No courtyard")])]).state).toBe("not_validated");
  });

  it("reads the measured evidence of the matching footprint asset", () => {
    const result = footprintGeometry(measured, "fp-1");
    expect(result.state).toBe("measured");
    expect(footprintGeometry(measured, "fp-other").state).toBe("not_validated");
  });

  it("reports a check that did not complete", () => {
    const result = footprintGeometry([run([finding("PRISM-FP-GEOMETRY", "error", "Footprint geometry check did not complete: crashed")])]);
    expect(result.state).toBe("failed");
    expect(courtyardCheck(result)).toEqual({ passed: false, warning: false, detail: "PRISM-FP-GEOMETRY: Footprint geometry check did not complete: crashed" });
  });
});

describe("checks", () => {
  it("passes with the clearance, its source, and the limit", () => {
    expect(courtyardCheck(footprintGeometry(measured))).toEqual({
      passed: true,
      warning: false,
      detail: "0.300 mm at pad 1 · limit 0.25 mm (default)",
    });
    expect(pitchCheck(footprintGeometry(measured))).toEqual({ passed: true, warning: false, detail: "Minimum 1.900 mm" });
  });

  it("fails with the backend message", () => {
    const result = footprintGeometry([
      run([
        finding("PRISM-FP-GEOMETRY", "info", "measured", [evidence]),
        finding("PRISM-CRTYD-CLEARANCE", "error", "courtyard clearance 0.100 mm at pad 1 is less than 0.25 mm (default)"),
        finding("PRISM-PITCH-NAME", "error", "name states pitch 0.95 mm, but the pad rows have 1.900 mm"),
      ]),
    ]);
    expect(courtyardCheck(result)).toEqual({
      passed: false,
      warning: false,
      detail: "courtyard clearance 0.100 mm at pad 1 is less than 0.25 mm (default)",
    });
    expect(pitchCheck(result).passed).toBe(false);
  });

  it("passes a warning, and says so", () => {
    const result = footprintGeometry([
      run([
        finding("PRISM-FP-GEOMETRY", "info", "measured", [evidence]),
        finding("PRISM-CRTYD-CLEARANCE", "warning", "courtyard clearance 0.300 mm at pad 1 is less than the 0.50 mm that KLC F5.3 recommends for a crystal"),
        finding("PRISM-PITCH-NAME", "warning", "name states pitch 0.95 mm, but the pad rows have 1.900 mm"),
      ]),
    ]);
    expect(courtyardCheck(result)).toMatchObject({ passed: true, warning: true });
    expect(courtyardCheck(result).detail).toMatch(/recommends for a crystal$/);
    expect(pitchCheck(result)).toMatchObject({ passed: true, warning: true });
  });

  it("does not pass a clearance that was not measured", () => {
    const unmeasured = footprintGeometry([
      run([finding("PRISM-FP-GEOMETRY", "info", "measured", [{ ...evidence, clearance: { minimum: null, source: "", pad: "" } }])]),
    ]);
    expect(courtyardCheck(unmeasured)).toMatchObject({ passed: true, warning: true });
    expect(courtyardCheck(unmeasured).detail).toMatch(/^Clearance not measured/);
  });

  it("asks for validation when there is no evidence", () => {
    expect(courtyardCheck({ state: "not_validated" }).detail).toMatch(/^Not validated/);
  });
});

describe("validationEvidenceKey", () => {
  it("changes with the revision and with each new run", () => {
    const component = {
      id: "c1",
      revision_id: "r1",
      validation: { assets: [{ latest_run: { id: "a" } }, { latest_run: null }] },
    } as unknown as Parameters<typeof validationEvidenceKey>[0];
    expect(validationEvidenceKey(component)).toBe("c1:r1:a,");
    expect(validationEvidenceKey({ ...component, revision_id: "r2" })).not.toBe(validationEvidenceKey(component));
  });
});

describe("padTableRows", () => {
  const pad = (number: string, x: number, y: number): ParsedPad => ({
    number,
    type: "smd",
    shape: "roundrect",
    at: { position: { x, y } },
    size: { x: 0.6, y: 0.7 },
    layers: ["F.Cu", "F.Paste", "F.Mask"],
    roundrect_rratio: 0.25,
  });

  it("joins the backend distance by number and position", () => {
    const rows = padTableRows([pad("1", -0.95, 1.1), pad("3", 0, -1.1)], evidence);
    expect(rows.map((row) => [row.number, row.courtyardDistance, row.roundrectRatio])).toEqual([
      ["1", 0.3, 0.25],
      ["3", 0.32, 0.25],
    ]);
    expect(rows[0].size).toBe("0.600 × 0.700");
  });

  it("keeps two pads with one number apart", () => {
    const twin: FootprintGeometryEvidence = {
      ...evidence,
      pads: [
        { ...evidence.pads[0], number: "5", x: -1, y: 0, courtyard_distance: 0.4 },
        { ...evidence.pads[0], number: "5", x: 1, y: 0, courtyard_distance: 0.2, inside: false },
      ],
    };
    const rows = padTableRows([pad("5", 1, 0), pad("5", -1, 0)], twin);
    expect(rows.map((row) => [row.courtyardDistance, row.inside])).toEqual([
      [0.2, false],
      [0.4, true],
    ]);
  });

  it("shows the pads without evidence", () => {
    const rows = padTableRows([{ ...pad("1", 0, 0), type: "thru_hole", drill: { oval: true, diameter: 0.8, width: 1.6 } }]);
    expect(rows[0]).toMatchObject({ courtyardDistance: null, inside: null, drill: "0.800 × 1.600" });
  });
});
