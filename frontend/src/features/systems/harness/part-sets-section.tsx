import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import type { Op, ViewEnd, ViewHarness } from "../api";
import { Section } from "../rail-parts";
import { partSetOp, setParts } from "./part-sets";

/** The catalog's sets for what an end mates, while it has neither a housing nor contacts. */
export function PartSetsSection({ harness, end, onApply }: { harness: ViewHarness; end: ViewEnd; onApply: (ops: Op[]) => void }) {
  if (!end.proposedSets?.length || end.part || end.contacts?.length || end.finish || end.comesWith) return null;
  return (
    <Section title="Part sets">
      {end.proposedSets.map((set) => (
        <div key={set.name} className="flex items-center gap-2 py-1 text-xs">
          <div className="min-w-0 flex-1">
            <span className="flex items-center gap-2"><span className="truncate">{set.name}</span>{set.default ? <Badge variant="outline">Default</Badge> : null}</span>
            <span className="block font-mono text-muted-foreground [overflow-wrap:anywhere]">{setParts(set).join(" · ")}</span>
          </div>
          <Button size="xs" variant="outline" aria-label={`Use set ${set.name}`} onClick={() => onApply([partSetOp(harness, end, set)])}>Use set</Button>
        </div>
      ))}
    </Section>
  );
}
