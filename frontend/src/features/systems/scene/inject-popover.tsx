import { GitFork, Plug, Spline, X } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import type { PrismSystemHarnessInjectPointDetail } from "@/types/prism-semantic-viewer";

interface PatchPreset {
  label: string;
  ways: number;
  plug: string;
  receptacle: string;
}

const PATCH_PRESETS: readonly PatchPreset[] = [
  { label: "JST GH 4-way", ways: 4, plug: "GHR-04V-S", receptacle: "BM04B-GHS-TBT" },
  { label: "Deutsch DT 6-way", ways: 6, plug: "DT06-6S", receptacle: "DT04-6P" },
  { label: "Micro-D MDM 9-way", ways: 9, plug: "MDM-9PH001", receptacle: "MDM-9SH001" },
  { label: "Molex Micro-Fit 12-way", ways: 12, plug: "43025-1200", receptacle: "43020-1200" },
  { label: "Micro-D MDM 15-way", ways: 15, plug: "MDM-15PH001", receptacle: "MDM-15SH001" },
  { label: "D38999 III 22-way", ways: 22, plug: "D38999/26FB35PN", receptacle: "D38999/20FB35SN" },
  { label: "Micro-D MDM 25-way", ways: 25, plug: "MDM-25PH001", receptacle: "MDM-25SH001" },
  { label: "D38999 III 37-way", ways: 37, plug: "D38999/26FD35PN", receptacle: "D38999/20FD35SN" },
];

const SPARE_OPTIONS = [0, 10, 20] as const;

export interface InjectCommitPayload {
  kind: "patch" | "breakout" | "splice";
  name: string;
  ways?: number;
  plug?: string;
  receptacle?: string;
  mpn?: string;
}

/**
 * Floating 3D popover opened when clicking along a harness trunk in Inject (`I`) mode.
 * Lets EAIT engineers insert an auto-sized mated inline Patch Connector (Bulkhead / Disconnect),
 * a Breakout / Y-Branch, or an inline Splice without losing the routed 3D polyline.
 */
export function InjectPopover({
  target,
  wireCount,
  defaultIndex,
  onCommit,
  onClose,
}: {
  target: PrismSystemHarnessInjectPointDetail;
  wireCount: number;
  defaultIndex: number;
  onCommit: (payload: InjectCommitPayload) => void;
  onClose: () => void;
}) {
  const [kind, setKind] = useState<"patch" | "breakout" | "splice">("patch");
  const [sparePct, setSparePct] = useState<number>(20);
  const minWays = Math.max(1, Math.ceil(Math.max(1, wireCount) * (1 + sparePct / 100)));
  const matchingPresets = useMemo(
    () => PATCH_PRESETS.filter((p) => p.ways >= minWays),
    [minWays],
  );
  const recommended = matchingPresets[0] ?? PATCH_PRESETS[PATCH_PRESETS.length - 1];

  const [name, setName] = useState(`J-INLINE-${defaultIndex}`);
  const [customWays, setCustomWays] = useState<string>("");
  const [plug, setPlug] = useState<string>(recommended.plug);
  const [receptacle, setReceptacle] = useState<string>(recommended.receptacle);
  const [spliceMpn, setSpliceMpn] = useState<string>("");

  const effectiveWays = Math.max(
    minWays,
    Number.isFinite(Number(customWays)) && Number(customWays) > 0 ? Math.floor(Number(customWays)) : recommended.ways,
  );

  const selectKind = (next: "patch" | "breakout" | "splice") => {
    setKind(next);
    if (next === "patch") setName(`J-INLINE-${defaultIndex}`);
    else if (next === "breakout") setName(`BO-${defaultIndex}`);
    else setName(`SP-${defaultIndex}`);
  };

  const applyPreset = (preset: PatchPreset) => {
    setCustomWays(String(preset.ways));
    setPlug(preset.plug);
    setReceptacle(preset.receptacle);
  };

  const pct = Math.round(target.stationT * 100);
  const arcMm = Math.round(target.arcLengthMm);

  return (
    <aside
      aria-label="Insert inline connector or breakout"
      className="absolute bottom-3 right-3 z-30 w-80 rounded-lg border bg-card/95 p-3 shadow-lg backdrop-blur-md"
    >
      <div className="flex items-start justify-between gap-2 border-b pb-2">
        <div className="min-w-0">
          <div className="text-xs font-semibold text-foreground">Insert on Trunk</div>
          <div className="truncate font-mono text-[10px] text-muted-foreground">
            {`${target.harness}/${target.bundle} · ${arcMm} mm (${pct}%) · ${wireCount} ${wireCount === 1 ? "wire" : "wires"}`}
          </div>
        </div>
        <Button variant="ghost" size="icon-xs" aria-label="Close" onClick={onClose}>
          <X className="h-3.5 w-3.5" />
        </Button>
      </div>

      <div className="mt-2.5 grid grid-cols-3 gap-1 rounded-md bg-muted/60 p-0.5 text-[11px]">
        <button
          type="button"
          onClick={() => selectKind("patch")}
          className={`flex items-center justify-center gap-1 rounded py-1 font-medium transition ${
            kind === "patch" ? "bg-background text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Plug className="h-3 w-3" />
          Patch
        </button>
        <button
          type="button"
          onClick={() => selectKind("breakout")}
          className={`flex items-center justify-center gap-1 rounded py-1 font-medium transition ${
            kind === "breakout" ? "bg-background text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <GitFork className="h-3 w-3" />
          Breakout
        </button>
        <button
          type="button"
          onClick={() => selectKind("splice")}
          className={`flex items-center justify-center gap-1 rounded py-1 font-medium transition ${
            kind === "splice" ? "bg-background text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Spline className="h-3 w-3" />
          Splice
        </button>
      </div>

      <div className="mt-2.5 space-y-2 text-xs">
        <label className="block space-y-1">
          <span className="text-[11px] text-muted-foreground">Designator / Name</span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="h-7 w-full rounded border bg-background px-2 font-mono text-xs text-foreground"
          />
        </label>

        {kind === "patch" ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-muted-foreground">Spare cavities</span>
              <div className="flex items-center gap-1">
                {SPARE_OPTIONS.map((pctOpt) => (
                  <button
                    key={pctOpt}
                    type="button"
                    onClick={() => {
                      setSparePct(pctOpt);
                      const nextMin = Math.max(1, Math.ceil(Math.max(1, wireCount) * (1 + pctOpt / 100)));
                      const nextRec = PATCH_PRESETS.find((p) => p.ways >= nextMin) ?? PATCH_PRESETS[PATCH_PRESETS.length - 1];
                      setCustomWays("");
                      setPlug(nextRec.plug);
                      setReceptacle(nextRec.receptacle);
                    }}
                    className={`rounded border px-1.5 py-0.5 font-mono text-[10px] ${
                      sparePct === pctOpt
                        ? "border-sky-500 bg-sky-500/15 text-sky-700 dark:text-sky-300"
                        : "border-border text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {`+${pctOpt}%`}
                  </button>
                ))}
              </div>
            </div>

            <label className="block space-y-1">
              <span className="text-[11px] text-muted-foreground">
                {`Catalog mated pair (min ${minWays} ways)`}
              </span>
              <select
                aria-label="Catalog mated pair"
                value={`${plug}|${receptacle}`}
                onChange={(e) => {
                  const chosen = PATCH_PRESETS.find((p) => `${p.plug}|${p.receptacle}` === e.target.value);
                  if (chosen) applyPreset(chosen);
                }}
                className="h-7 w-full rounded border bg-background px-2 text-xs text-foreground"
              >
                {matchingPresets.map((p) => (
                  <option key={p.label} value={`${p.plug}|${p.receptacle}`}>
                    {`${p.label} (${p.plug} / ${p.receptacle})`}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-2 gap-1.5">
              <label className="block space-y-0.5">
                <span className="text-[10px] text-muted-foreground">Plug MPN</span>
                <input
                  type="text"
                  value={plug}
                  onChange={(e) => setPlug(e.target.value)}
                  className="h-6 w-full rounded border bg-background px-1.5 font-mono text-[11px]"
                />
              </label>
              <label className="block space-y-0.5">
                <span className="text-[10px] text-muted-foreground">Receptacle MPN</span>
                <input
                  type="text"
                  value={receptacle}
                  onChange={(e) => setReceptacle(e.target.value)}
                  className="h-6 w-full rounded border bg-background px-1.5 font-mono text-[11px]"
                />
              </label>
            </div>

            <label className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-muted-foreground">Ways (cavities)</span>
              <input
                type="number"
                min={Math.max(1, wireCount)}
                max={1000}
                value={effectiveWays}
                onChange={(e) => setCustomWays(e.target.value)}
                className="h-6 w-20 rounded border bg-background px-1.5 text-right font-mono text-xs"
              />
            </label>
          </>
        ) : null}

        {kind === "splice" ? (
          <label className="block space-y-1">
            <span className="text-[11px] text-muted-foreground">Splice MPN (optional)</span>
            <input
              type="text"
              placeholder="e.g. D-436-36"
              value={spliceMpn}
              onChange={(e) => setSpliceMpn(e.target.value)}
              className="h-7 w-full rounded border bg-background px-2 font-mono text-xs"
            />
          </label>
        ) : null}
      </div>

      <div className="mt-3 flex items-center justify-end gap-1.5 border-t pt-2">
        <Button size="xs" variant="ghost" onClick={onClose}>Cancel</Button>
        <Button
          size="xs"
          onClick={() => onCommit({
            kind,
            name,
            ...(kind === "patch" ? { ways: effectiveWays, plug, receptacle } : {}),
            ...(kind === "splice" && spliceMpn.trim() ? { mpn: spliceMpn.trim() } : {}),
          })}
        >
          {kind === "patch" ? "Insert Patch Connector" : kind === "breakout" ? "Insert Breakout" : "Insert Splice"}
        </Button>
      </div>
    </aside>
  );
}
