import { useState } from "react";
import { Ruler } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useServerState } from "@/lib/server-state";
import { cn } from "@/lib/utils";

import { readHarnessCad, type CadBundle, type HarnessCad, type Op, type ViewHarness } from "../api";
import { setItems } from "./model";

const TOOLS: Record<string, string> = { solidcraft: "SolidCraft" };
export const toolName = (tool: string) => TOOLS[tool] ?? tool;

/** Why a bundle has no length in CAD, in a few words. */
export const cadProblem = (b: CadBundle) => ({ "lost-anchor": "Route lost its part", "too-short": "Route has one point", reversal: "Route doubles back", "bend-does-not-fit": "Bend does not fit", "not-one-path": "Not one path" })[b.reason ?? ""]
  ?? (b.state === "ambiguous" ? "Two routes" : b.state === "missing" ? "No route" : "Cannot measure");

/** The CAD design the harness is routed in, followed closely while it is open. */
export function useHarnessCad(systemId: string, harness: string | null, etag: string | null): HarnessCad | null {
  const [live, setLive] = useState(false);
  const read = useServerState(harness && etag ? ["systems", "cad", systemId, harness, etag] : null, (signal) => readHarnessCad(systemId, harness!, signal), {
    keepPrevious: true, pollMs: live ? 700 : 4000, whileVisible: true,
  });
  const found = harness ? read.data ?? null : null;
  const now = found?.link?.live ?? false;
  if (now !== live) setLive(now);
  return found?.link ? found : null;
}

/** Take every length that differs, and say where it came from. */
export function takeLengths(harness: ViewHarness, cad: HarnessCad): Op[] {
  const own = new Set(harness.bundles.map((b) => b.id));
  return cad.bundles.filter((b) => b.state === "changed" && b.lengthMm !== null && own.has(b.bundle)).map((b) =>
    setItems(harness, "bundles", [b.bundle], { lengthMm: b.lengthMm, measured: { tool: cad.link!.tool, design: cad.link!.design } }));
}

/** Which design is linked, whether it is open, and its lengths to take. */
export function CadStatus({ harness, cad, canEdit, onApply }: { harness: ViewHarness; cad: HarnessCad; canEdit: boolean; onApply: (ops: Op[]) => void }) {
  const link = cad.link!;
  const ops = takeLengths(harness, cad);
  return (
    <>
      <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground" title={link.live ? undefined : `Last seen ${new Date(link.seenAt).toLocaleString()}`}>
        <span className={cn("size-2 shrink-0 rounded-full", link.live ? "bg-success" : "bg-muted-foreground")} />
        <span className="max-w-48 truncate">{`${toolName(link.tool)} · ${link.design}`}</span>
        {link.live ? null : <span className="shrink-0">Offline</span>}
      </span>
      {canEdit && ops.length ? <Button size="sm" onClick={() => onApply(ops)}><Ruler /> {`Accept ${ops.length} ${ops.length === 1 ? "length" : "lengths"}`}</Button> : null}
    </>
  );
}
