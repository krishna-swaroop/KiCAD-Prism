/**
 * Stackup fabrication settings and net-class resolution for the Stackup workspace.
 *
 * Analytic bundles populate `board.stackup` from `projections/stackup.json`
 * (`prism.stackup.a0`, camelCase keys under `settings`) and `pack.header`
 * (`net_classes` in nanometres, `stack` fabrication flags). Legacy mesh bundles
 * populate `board.topology.board.stackup` and `board.topology.board.net_classes`
 * (snake_case keys, millimetres).
 */

function pickDefined(...values) {
  for (const value of values) {
    if (value !== undefined && value !== null && value !== "") return value;
  }
  return undefined;
}

function normalizedToken(value) {
  const text = String(value).trim().toLowerCase();
  return text.includes(".") ? text.split(".").pop() : text;
}

/** Display string for a copper surface finish ("None" when absent or empty). */
export function formatCopperFinish(value) {
  if (value === undefined || value === null || value === "") return "None";
  const text = String(value).trim();
  if (!text) return "None";
  return text.includes(".") ? text.split(".").pop() : text;
}

/** Display string for a boolean/enum manufacturing option ("Yes" or "No"). */
export function formatManufacturingYesNo(value) {
  if (value === undefined || value === null || value === "") return "No";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  const normalized = normalizedToken(value);
  if (["0", "false", "no", "n", "off", "none"].includes(normalized)) return "No";
  if (["1", "true", "yes", "y", "on"].includes(normalized)) return "Yes";
  return "Yes";
}

/** Display string for `edgeConnector`: "No" for "none"/false, "Yes, Bevelled" for "bevelled", else "Yes". */
export function formatEdgeConnector(value) {
  if (value === undefined || value === null || value === "") return "No";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  const normalized = normalizedToken(value);
  if (["0", "false", "no", "n", "off", "none"].includes(normalized)) return "No";
  if (normalized === "bevelled" || normalized === "beveled") return "Yes, Bevelled";
  return "Yes";
}

/**
 * Resolve normalized fabrication settings from the board's stackup projection,
 * legacy topology metadata, and analytic pack stack header (in that priority).
 */
export function resolveStackupFabrication({ stackup = null, topology = null, manifest = null, analyticHeader = null } = {}) {
  const settings = stackup?.settings || null;
  const legacy = topology?.board?.stackup || null;
  const headerStack = analyticHeader?.stack || manifest?.stackup || null;

  const copperFinish = pickDefined(
    settings?.copperFinish,
    settings?.copper_finish,
    legacy?.copper_finish,
    legacy?.copperFinish,
    headerStack?.copper_finish,
  );
  const edgeConnector = pickDefined(
    settings?.edgeConnector,
    settings?.edge_connector,
    legacy?.edge_connector,
    legacy?.edgeConnector,
  );
  const castellatedPads = pickDefined(
    settings?.castellatedPads,
    settings?.castellated_pads,
    legacy?.castellated_pads,
    legacy?.castellatedPads,
  );
  const edgePlating = pickDefined(
    settings?.edgePlating,
    settings?.edge_plating,
    legacy?.edge_plating,
    legacy?.edgePlating,
    headerStack?.edge_plating,
  );
  const impedanceControl = pickDefined(
    settings?.dielectricConstraints,
    settings?.dielectric_constraints,
    legacy?.dielectric_constraints,
    legacy?.dielectricConstraints,
    legacy?.impedance_controlled,
    headerStack?.impedance_controlled,
  );

  return {
    copperFinish: formatCopperFinish(copperFinish),
    edgeConnector: formatEdgeConnector(edgeConnector),
    castellatedPads: formatManufacturingYesNo(castellatedPads),
    edgePlating: formatManufacturingYesNo(edgePlating),
    impedanceControl: formatManufacturingYesNo(impedanceControl),
  };
}

function ruleMm(mmValue, nmValue) {
  if (mmValue !== undefined && mmValue !== null && mmValue !== "") {
    const number = Number(mmValue);
    if (Number.isFinite(number)) return number;
  }
  if (nmValue !== undefined && nmValue !== null && nmValue !== "") {
    const number = Number(nmValue);
    if (Number.isFinite(number)) return number / 1e6;
  }
  return undefined;
}

/** Normalize a net-class list (mm fields from topology or `*_nm` fields from a materialization header). */
export function normalizeNetClasses(entries) {
  if (!Array.isArray(entries)) return [];
  const normalized = [];
  for (const entry of entries) {
    const name = String(entry?.name || "").trim();
    if (!name) continue;
    normalized.push({
      name,
      track_width: ruleMm(entry.track_width ?? entry.trackWidth, entry.track_width_nm),
      clearance: ruleMm(entry.clearance, entry.clearance_nm),
      diff_pair_width: ruleMm(entry.diff_pair_width ?? entry.diffPairWidth, entry.diff_pair_width_nm),
      diff_pair_gap: ruleMm(entry.diff_pair_gap ?? entry.diffPairGap, entry.diff_pair_gap_nm),
      via_diameter: ruleMm(entry.via_diameter ?? entry.viaDiameter, entry.via_diameter_nm),
      via_drill: ruleMm(entry.via_drill ?? entry.viaDrill, entry.via_drill_nm),
    });
  }
  return normalized;
}

/** Resolve stackup net classes from legacy topology, analytic manifest, or pack header. */
export function resolveStackupNetClasses({ topology = null, manifest = null, analyticHeader = null } = {}) {
  for (const candidate of [topology?.board?.net_classes, manifest?.netClasses, analyticHeader?.net_classes]) {
    if (Array.isArray(candidate) && candidate.length) {
      return normalizeNetClasses(candidate);
    }
  }
  return [];
}
