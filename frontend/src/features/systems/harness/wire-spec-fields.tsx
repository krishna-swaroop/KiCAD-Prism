/** A wire's construction (F21) in the harness rail: conductor, strands, wall, insulation. */
import type { WireSpec } from "../api";
import { Choice, Field, ROW_CLASS } from "./rail-fields";

const CONDUCTORS = ["solid", "stranded"];
export const INSULATIONS = ["PVC", "PTFE", "ETFE", "FEP", "PFA", "XLPE", "XL-ETFE", "Silicone", "Polyimide"];

/** A positive number typed in a field, else undefined (a cleared field unsets it). */
function positive(text: string | null): number | undefined {
  const n = text === null ? Number.NaN : Number(text);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

const hint = (v: number | string | undefined) => (v === undefined ? undefined : String(v));

/** `spec` with `field` set or unset; null when nothing is left. */
export function withField(spec: WireSpec | undefined, field: keyof WireSpec, value: WireSpec[keyof WireSpec]): WireSpec | null {
  const next: Record<string, unknown> = { ...spec, [field]: value };
  for (const key of Object.keys(next)) if (next[key] === undefined) delete next[key];
  return Object.keys(next).length ? (next as WireSpec) : null;
}

export function WireSpecFields({ spec, under, disabled, onChange, odMm }: {
  spec: WireSpec | undefined;
  /** What applies where `spec` is unset: the harness default's. */
  under?: WireSpec;
  disabled: boolean;
  onChange: (spec: WireSpec | null) => void;
  /** The resolved outer diameter, shown read-only. */
  odMm?: number | null;
}) {
  const set = (field: keyof WireSpec, value: WireSpec[keyof WireSpec]) => onChange(withField(spec, field, value));
  const stranded = (spec?.conductor ?? under?.conductor) === "stranded";
  return (
    <>
      <Choice label="Conductor" value={spec?.conductor} options={CONDUCTORS} placeholder={under?.conductor} disabled={disabled}
        onChange={(v) => set("conductor", (v ?? undefined) as WireSpec["conductor"])} />
      {stranded ? (
        <>
          <Field label="Strands" value={spec?.strands} placeholder={hint(under?.strands)} numeric disabled={disabled}
            onCommit={(v) => set("strands", positive(v) ? Math.round(positive(v) ?? 1) : undefined)} />
          <Field label="Strand (mm)" value={spec?.strandMm} placeholder={hint(under?.strandMm)} numeric disabled={disabled}
            onCommit={(v) => set("strandMm", positive(v))} />
        </>
      ) : null}
      <Field label="Wall (mm)" value={spec?.wallMm} placeholder={hint(under?.wallMm)} numeric disabled={disabled}
        onCommit={(v) => set("wallMm", positive(v))} />
      <Choice label="Insulation" value={spec?.insulation} options={INSULATIONS} placeholder={under?.insulation} disabled={disabled}
        onChange={(v) => set("insulation", v ?? undefined)} />
      {odMm !== undefined ? (
        <div className={ROW_CLASS}>
          <span className="text-muted-foreground">OD</span>
          <span className="font-mono">{odMm === null ? "—" : `${odMm} mm`}</span>
        </div>
      ) : null}
    </>
  );
}
