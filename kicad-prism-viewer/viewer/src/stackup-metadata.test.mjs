import assert from "node:assert/strict";
import test from "node:test";

import {
  formatCopperFinish,
  formatEdgeConnector,
  formatManufacturingYesNo,
  normalizeNetClasses,
  resolveStackupFabrication,
  resolveStackupNetClasses,
} from "./stackup-metadata.js";

test("reads camelCase fabrication settings from board.stackup.settings", () => {
  const fabrication = resolveStackupFabrication({
    stackup: {
      schema: "prism.stackup.a0",
      present: true,
      settings: {
        copperFinish: "ENIG",
        dielectricConstraints: true,
        edgeConnector: "yes",
        castellatedPads: true,
        edgePlating: true,
      },
    },
    topology: {},
  });

  assert.deepEqual(fabrication, {
    copperFinish: "ENIG",
    edgeConnector: "Yes",
    castellatedPads: "Yes",
    edgePlating: "Yes",
    impedanceControl: "Yes",
  });
});

test("treats edgeConnector 'none' as No and 'bevelled' as Yes, Bevelled", () => {
  const noneResult = resolveStackupFabrication({
    stackup: {
      settings: {
        copperFinish: "HAL SnPb",
        dielectricConstraints: false,
        edgeConnector: "none",
        castellatedPads: false,
        edgePlating: false,
      },
    },
  });
  assert.deepEqual(noneResult, {
    copperFinish: "HAL SnPb",
    edgeConnector: "No",
    castellatedPads: "No",
    edgePlating: "No",
    impedanceControl: "No",
  });

  const bevelledResult = resolveStackupFabrication({
    stackup: {
      settings: {
        copperFinish: "Hard gold",
        edgeConnector: "bevelled",
        castellatedPads: false,
        edgePlating: true,
        dielectricConstraints: false,
      },
    },
  });
  assert.equal(bevelledResult.edgeConnector, "Yes, Bevelled");
  assert.equal(formatEdgeConnector("EdgeConnectorConstraint.NONE"), "No");
  assert.equal(formatEdgeConnector("EdgeConnectorConstraint.BEVELLED"), "Yes, Bevelled");
  assert.equal(formatEdgeConnector(false), "No");
  assert.equal(formatEdgeConnector(true), "Yes");
});

test("prefers board.stackup.settings (including explicit false) over legacy topology and pack header fallbacks", () => {
  const fabrication = resolveStackupFabrication({
    stackup: {
      settings: {
        copperFinish: "OSP",
        edgeConnector: "none",
        castellatedPads: false,
        edgePlating: false,
        dielectricConstraints: false,
      },
    },
    topology: {
      board: {
        stackup: {
          copper_finish: "ENIG",
          edge_connector: true,
          castellated_pads: true,
          edge_plating: true,
          dielectric_constraints: true,
        },
      },
    },
    analyticHeader: {
      stack: {
        copper_finish: "HAL lead-free",
        edge_plating: true,
        impedance_controlled: true,
      },
    },
  });

  assert.deepEqual(fabrication, {
    copperFinish: "OSP",
    edgeConnector: "No",
    castellatedPads: "No",
    edgePlating: "No",
    impedanceControl: "No",
  });
});

test("falls back to legacy topology and analytic pack stack header when board.stackup.settings is absent", () => {
  const fromLegacy = resolveStackupFabrication({
    stackup: null,
    topology: {
      board: {
        stackup: {
          copper_finish: "CopperFinish.ENIG",
          edge_connector: "EdgeConnectorConstraint.YES",
          castellated_pads: true,
          edge_plating: false,
          dielectric_constraints: true,
        },
      },
    },
  });
  assert.deepEqual(fromLegacy, {
    copperFinish: "ENIG",
    edgeConnector: "Yes",
    castellatedPads: "Yes",
    edgePlating: "No",
    impedanceControl: "Yes",
  });

  const fromPackHeader = resolveStackupFabrication({
    stackup: null,
    topology: {},
    analyticHeader: {
      stack: {
        copper_finish: "Immersion silver",
        edge_plating: true,
        impedance_controlled: true,
      },
    },
  });
  assert.deepEqual(fromPackHeader, {
    copperFinish: "Immersion silver",
    edgeConnector: "No",
    castellatedPads: "No",
    edgePlating: "Yes",
    impedanceControl: "Yes",
  });

  assert.deepEqual(resolveStackupFabrication({}), {
    copperFinish: "None",
    edgeConnector: "No",
    castellatedPads: "No",
    edgePlating: "No",
    impedanceControl: "No",
  });
});

test("formats copper finish and yes/no flags consistently", () => {
  assert.equal(formatCopperFinish(undefined), "None");
  assert.equal(formatCopperFinish(""), "None");
  assert.equal(formatCopperFinish("CopperFinish.HAL SnPb"), "HAL SnPb");
  assert.equal(formatManufacturingYesNo("none"), "No");
  assert.equal(formatManufacturingYesNo("0"), "No");
  assert.equal(formatManufacturingYesNo("true"), "Yes");
  assert.equal(formatManufacturingYesNo(true), "Yes");
});

test("resolves and normalizes net classes from analytic pack header (nm) and legacy topology (mm)", () => {
  const fromAnalytic = resolveStackupNetClasses({
    topology: {},
    analyticHeader: {
      net_classes: [
        {
          name: "Default",
          constituents: ["Default"],
          track_width_nm: 200000,
          clearance_nm: 200000,
          diff_pair_width_nm: 200000,
          diff_pair_gap_nm: 250000,
          via_diameter_nm: 600000,
          via_drill_nm: 300000,
        },
        {
          name: "Power",
          constituents: ["Power"],
          track_width_nm: 500000,
          clearance_nm: 250000,
        },
      ],
    },
  });

  assert.deepEqual(fromAnalytic, [
    {
      name: "Default",
      track_width: 0.2,
      clearance: 0.2,
      diff_pair_width: 0.2,
      diff_pair_gap: 0.25,
      via_diameter: 0.6,
      via_drill: 0.3,
    },
    {
      name: "Power",
      track_width: 0.5,
      clearance: 0.25,
      diff_pair_width: undefined,
      diff_pair_gap: undefined,
      via_diameter: undefined,
      via_drill: undefined,
    },
  ]);

  const fromLegacy = resolveStackupNetClasses({
    topology: {
      board: {
        net_classes: [
          {
            name: "USB_90",
            track_width: 0.15,
            clearance: 0.15,
            diff_pair_width: 0.14,
            diff_pair_gap: 0.16,
            via_diameter: 0.45,
            via_drill: 0.2,
          },
        ],
      },
    },
    manifest: { netClasses: [{ name: "Ignored" }] },
  });
  assert.equal(fromLegacy.length, 1);
  assert.equal(fromLegacy[0].name, "USB_90");
  assert.equal(fromLegacy[0].diff_pair_width, 0.14);

  assert.deepEqual(normalizeNetClasses([{ name: "" }, null]), []);
  assert.deepEqual(resolveStackupNetClasses({ topology: {}, manifest: { netClasses: [] } }), []);
});
