import { useState } from "react";
import { GitBranch, Ruler } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useServerState } from "@/lib/server-state";
import { cn } from "@/lib/utils";

import { readHarnessCad, type CadBundle, type HarnessCad, type Op, type SystemDocument, type ViewHarness } from "../api";
import { planned, type Plan, type Scaled } from "./layout-edit";
import { designator, setItems } from "./model";

const TOOLS: Record<string, string> = { solidcraft: "SolidCraft" };
export const toolName = (tool: string) => TOOLS[tool] ?? tool;

/** Why a bundle has no length in CAD, in a few words. */
export const cadProblem = (b: CadBundle) => ({ "lost-anchor": "Route lost its part", "too-short": "Route has one point", reversal: "Route doubles back", "bend-does-not-fit": "Bend does not fit", "not-one-path": "Not one path", reshaped: "Joins differently" })[b.reason ?? ""]
  ?? (b.state === "ambiguous" ? "Two routes" : b.state === "missing" ? "No route" : "Cannot measure");

/** The CAD design the harness is routed in, followed closely while it is open. */
export function useHarnessCad(systemId: string, harness: string | null, etag: string | null): HarnessCad | null {
  const [live, setLive] = useState(false);
  const read = useServerState(harness && etag ? ["systems", "cad", systemId, harness, etag] : null, (signal) => readHarnessCad(systemId, harness!, signal), {
    keepPrevious: true, pollMs: live ? 200 : 4000, whileVisible: true,
  });
  // Bundles are numbered alike in every harness, so what another one's design says must not stand in for this one's.
  const [of, setOf] = useState<string | null>(null);
  if (!read.placeholder && read.data && of !== harness) setOf(harness);
  const found = harness && (!read.placeholder || of === harness) ? read.data ?? null : null;
  const now = found?.link?.live ?? false;
  if (now !== live) setLive(now);
  return found?.link ? found : null;
}

/** A bundle's length as the design has it, and where it runs when the design tells more than its corners. */
export function shapedIn({ link }: HarnessCad, b: CadBundle) {
  const long = b.path.slice(1).reduce((sum, p, i) => sum + Math.hypot(...p.map((v, k) => v - b.path[i][k])), 0);
  const whole = b.path.length > 1 && Math.abs(long - (b.lengthMm ?? 0)) <= 0.5 + long / 100;
  return { lengthMm: b.lengthMm, measured: { tool: link!.tool, design: link!.design }, ...(whole ? { path: b.path } : {}) };
}

/** Take every bundle that differs, and say where it came from. One shaped here since is for its own panel to settle. */
export function takeLengths(harness: ViewHarness, cad: HarnessCad): Op[] {
  const mine = new Set([...(cad.clashes ?? []), ...(cad.keep ?? [])]);
  const own = new Set(harness.bundles.flatMap((b) => (mine.has(b.id) ? [] : [b.id])));
  return cad.bundles.filter((b) => b.state === "changed" && b.lengthMm !== null && own.has(b.bundle)).map((b) =>
    setItems(harness, "bundles", [b.bundle], shapedIn(cad, b)));
}

/** The harness as someone has shaped it in the design, when it branches another way there. */
export function takeShape(document: SystemDocument, harness: ViewHarness, cad: HarnessCad | null, scaled: Scaled | null = null): Plan | null {
  if (cad?.shape?.state !== "proposed") return null;
  return planned(document, harness, (draft) => draft.adopt(cad.shape!.bundles, { tool: cad.link!.tool, design: cad.link!.design }), scaled);
}

/** Why the drawing there cannot be taken. */
export const shapeProblem = ({ shape }: HarnessCad) => (shape?.state !== "held" ? null : {
  "not-joined": shape.point ? `${designator(shape.point)} is not joined` : "Not all joined", "loose-end": "Loose end", loop: "Two ways round",
  "same-point": "Two connectors at one point", "changed-in-both": "Changed here and there",
}[shape.reason ?? ""] ?? "Cannot be read");

/** Which design is linked, whether it is open, and its lengths to take. */
export function CadStatus({ harness, cad, canEdit, shape, onReview, onShape, onApply }: {
  harness: ViewHarness; cad: HarnessCad; canEdit: boolean; /** What taking the new shape would do. */ shape: Plan | null; onReview: (on: boolean) => void; onShape: () => void; onApply: (ops: Op[]) => void;
}) {
  const link = cad.link!;
  const ops = shape ? [] : takeLengths(harness, cad);
  const problem = shapeProblem(cad);
  return (
    <>
      <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground" title={link.live ? undefined : `Last seen ${new Date(link.seenAt).toLocaleString()}`}>
        <span className={cn("size-2 shrink-0 rounded-full", link.live ? "bg-success" : "bg-muted-foreground")} />
        <span className="max-w-48 truncate">{`${toolName(link.tool)} · ${link.design}`}</span>
        {link.live ? null : <span className="shrink-0">Offline</span>}
      </span>
      {problem ? <span className="shrink-0 text-xs font-medium text-warning-text">{problem}</span> : null}
      {canEdit && shape && "ops" in shape ? (
        <Button size="sm" onPointerEnter={() => onReview(true)} onPointerLeave={() => onReview(false)} onFocus={() => onReview(true)} onBlur={() => onReview(false)}
          onClick={() => { onReview(false); onShape(); }}><GitBranch /> Accept new branches</Button>
      ) : null}
      {canEdit && ops.length ? <Button size="sm" onClick={() => onApply(ops)}><Ruler /> {`Accept ${ops.length} ${ops.length === 1 ? "bundle" : "bundles"}`}</Button> : null}
    </>
  );
}
