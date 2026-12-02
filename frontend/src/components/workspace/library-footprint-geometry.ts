import type {
  CatalogComponent,
  CatalogValidationFinding,
  CatalogValidationRun,
} from "@/types/catalog";

/**
 * The footprint geometry evidence that KLC validation records on the backend
 * (`backend/app/services/catalog/footprint_geometry.py`): courtyard clearance,
 * its limit, and the pad pitch. The backend is the only place that calculates
 * these values, because the release gate uses them. This module only reads
 * them; it never calculates a clearance or a pitch.
 */

export const RULE_GEOMETRY = "PRISM-FP-GEOMETRY";
const PRISM_RULE = /^PRISM-(CRTYD|PITCH|FP)-/;

export interface GeometryPad {
  number: string;
  type: string;
  shape: string;
  x: number;
  y: number;
  size_x: number;
  size_y: number;
  rotation: number;
  sides: string[];
  courtyard_distance: number | null;
  inside: boolean;
}

export interface PitchRow {
  axis: "x" | "y";
  pads: string[];
  pitch: number;
  uniform: boolean;
}

export interface FootprintGeometryEvidence {
  name: string;
  kicad_version: string;
  bounds: { width: number; height: number };
  courtyard: {
    front: "closed" | "open" | "missing";
    back: "closed" | "open" | "missing";
    body_measured: boolean;
    body_distance: number | null;
    body_inside: boolean;
  };
  pads: GeometryPad[];
  /** `value` is the error limit; `recommended` the F5.3 class clearance (a warning). */
  limit: { value: number; class: string; recommended?: number; recommended_class?: string };
  clearance: { minimum: number | null; source: "pad" | "body" | ""; pad: string };
  pitch: { rows: PitchRow[]; minimum: number | null; tag: number[] };
}

export type FootprintGeometryResult =
  | { state: "not_validated" }
  | { state: "failed"; message: string; findings: CatalogValidationFinding[] }
  | {
      state: "measured";
      evidence: FootprintGeometryEvidence;
      findings: CatalogValidationFinding[];
    };

function isEvidence(value: unknown): value is FootprintGeometryEvidence {
  const candidate = value as Partial<FootprintGeometryEvidence> | null;
  return Boolean(
    candidate &&
      Array.isArray(candidate.pads) &&
      candidate.courtyard &&
      candidate.limit &&
      candidate.clearance &&
      candidate.pitch,
  );
}

/**
 * The geometry result of the footprint's latest validation run. A run from
 * before the geometry check, or no run, is "not validated".
 */
export function footprintGeometry(
  runs: readonly CatalogValidationRun[] | undefined,
  footprintAssetId?: string,
): FootprintGeometryResult {
  const run = (runs ?? []).find(
    (candidate) =>
      candidate.asset_type === "footprint" &&
      (!footprintAssetId || candidate.asset_id === footprintAssetId),
  );
  const findings = (run?.findings ?? []).filter((finding) => PRISM_RULE.test(finding.rule_code));
  const record = findings.find((finding) => finding.rule_code === RULE_GEOMETRY);
  if (!run || !record) return { state: "not_validated" };
  if (record.severity === "error") {
    return { state: "failed", message: record.message, findings };
  }
  const evidence = record.details?.[0];
  if (!isEvidence(evidence)) return { state: "not_validated" };
  return { state: "measured", evidence, findings };
}

/**
 * The identity of the validation evidence on view: component, revision, and
 * the latest run of each asset. A new run of the same revision changes it, so
 * the evidence is read again and the old result is not shown.
 */
export function validationEvidenceKey(component: Pick<CatalogComponent, "id" | "revision_id" | "validation">): string {
  const runs = (component.validation?.assets ?? []).map((asset) => asset.latest_run?.id ?? "").join(",");
  return `${component.id}:${component.revision_id}:${runs}`;
}

export function formatMm(value: number | null | undefined): string {
  return value === null || value === undefined ? "—" : `${value.toFixed(3)} mm`;
}

export interface GeometryCheck {
  /** False only for an error: a warning does not block the release. */
  passed: boolean;
  warning: boolean;
  detail: string;
}

const NOT_VALIDATED: GeometryCheck = {
  passed: false,
  warning: false,
  detail: "Not validated · run Validate on the Assets tab",
};

const ruleFinding = (
  findings: CatalogValidationFinding[],
  prefix: string,
  severity: "error" | "warning",
) => findings.find((finding) => finding.severity === severity && finding.rule_code.startsWith(prefix));

const findingText = (finding: CatalogValidationFinding) => finding.message.replace(/^PRISM-[A-Z-]+: /, "");

export function courtyardCheck(result: FootprintGeometryResult): GeometryCheck {
  if (result.state === "not_validated") return NOT_VALIDATED;
  if (result.state === "failed") return { passed: false, warning: false, detail: result.message };
  const { evidence, findings } = result;
  const error = ruleFinding(findings, "PRISM-CRTYD-", "error");
  if (error) return { passed: false, warning: false, detail: findingText(error) };
  const { courtyard, clearance, limit } = evidence;
  if (courtyard.front !== "closed" && courtyard.back !== "closed") {
    return {
      passed: false,
      warning: false,
      detail: `No closed courtyard (front ${courtyard.front}, back ${courtyard.back})`,
    };
  }
  const warning = ruleFinding(findings, "PRISM-CRTYD-", "warning");
  if (warning) return { passed: true, warning: true, detail: findingText(warning) };
  if (clearance.minimum === null) {
    // Nothing was measured: no copper on a side with a courtyard, and no
    // closed body outline. Not a pass; the reviewer must check it.
    return {
      passed: true,
      warning: true,
      detail: "Clearance not measured · no copper or closed Fab body on a side with a courtyard",
    };
  }
  const nearest = clearance.source === "body" ? "body" : `pad ${clearance.pad}`;
  return {
    passed: true,
    warning: false,
    detail: `${formatMm(clearance.minimum)} at ${nearest} · limit ${limit.value.toFixed(2)} mm (${limit.class})`,
  };
}

export function pitchCheck(result: FootprintGeometryResult): GeometryCheck {
  if (result.state === "not_validated") return NOT_VALIDATED;
  if (result.state === "failed") return { passed: false, warning: false, detail: result.message };
  const { evidence, findings } = result;
  const error = ruleFinding(findings, "PRISM-PITCH-", "error");
  if (error) return { passed: false, warning: false, detail: findingText(error) };
  const warning = ruleFinding(findings, "PRISM-PITCH-", "warning");
  if (warning) return { passed: true, warning: true, detail: findingText(warning) };
  const unknown = findings.find((finding) => finding.rule_code === "PRISM-PITCH-UNKNOWN");
  if (unknown) return { passed: true, warning: true, detail: findingText(unknown) };
  const { minimum, tag, rows } = evidence.pitch;
  if (minimum === null) return { passed: true, warning: false, detail: "No pad rows" };
  const uneven = rows.filter((row) => !row.uniform).length;
  const parts = [`Minimum ${formatMm(minimum)}`];
  if (tag.length) parts.push(`name states ${tag.map((value) => `${value} mm`).join(" × ")}`);
  if (uneven) parts.push(`${uneven} row(s) with unequal gaps`);
  return { passed: true, warning: false, detail: parts.join(" · ") };
}

/** The pad fields the footprint parser gives, as far as the table uses them. */
export interface ParsedPad {
  number: string;
  type: string;
  shape: string;
  at?: { position?: { x: number; y: number }; rotation?: number };
  size: { x: number; y: number };
  layers: string[];
  roundrect_rratio?: number;
  solder_mask_margin?: number;
  solder_paste_margin?: number;
  solder_paste_margin_ratio?: number;
  drill?: { oval?: boolean; diameter?: number; width?: number };
}

export interface PadTableRow {
  key: string;
  number: string;
  type: string;
  shape: string;
  x: number;
  y: number;
  size: string;
  drill: string;
  layers: string;
  roundrectRatio: number | null;
  maskMargin: number | null;
  pasteMargin: string;
  courtyardDistance: number | null;
  inside: boolean | null;
}

const MATCH_MM = 0.001;

function drillText(drill: ParsedPad["drill"]): string {
  if (!drill?.diameter) return "";
  if (drill.oval && drill.width) return `${drill.diameter.toFixed(3)} × ${drill.width.toFixed(3)}`;
  return drill.diameter.toFixed(3);
}

function pasteText(pad: ParsedPad): string {
  const parts = [];
  if (pad.solder_paste_margin) parts.push(pad.solder_paste_margin.toFixed(3));
  if (pad.solder_paste_margin_ratio) parts.push(`${(pad.solder_paste_margin_ratio * 100).toFixed(0)}%`);
  return parts.join(" · ");
}

/**
 * One row for each pad: the pad data from the footprint file, and the
 * courtyard distance from the backend evidence, joined by number and position.
 */
export function padTableRows(
  pads: readonly ParsedPad[],
  evidence?: FootprintGeometryEvidence,
): PadTableRow[] {
  const measured = [...(evidence?.pads ?? [])];
  return pads.map((pad, index) => {
    const x = pad.at?.position?.x ?? 0;
    const y = pad.at?.position?.y ?? 0;
    const matchIndex = measured.findIndex(
      (item) =>
        item.number === pad.number &&
        Math.abs(item.x - x) <= MATCH_MM &&
        Math.abs(item.y - y) <= MATCH_MM,
    );
    const match = matchIndex >= 0 ? measured.splice(matchIndex, 1)[0] : undefined;
    return {
      key: `${index}:${pad.number}`,
      number: pad.number,
      type: pad.type,
      shape: pad.shape,
      x,
      y,
      size: `${pad.size.x.toFixed(3)} × ${pad.size.y.toFixed(3)}`,
      drill: drillText(pad.drill),
      layers: pad.layers.join(" "),
      roundrectRatio: pad.shape === "roundrect" ? pad.roundrect_rratio ?? null : null,
      maskMargin: pad.solder_mask_margin ?? null,
      pasteMargin: pasteText(pad),
      courtyardDistance: match?.courtyard_distance ?? null,
      inside: match ? match.inside : null,
    };
  });
}
