import { Link } from "react-router-dom";

import { Badge } from "@/components/ui/badge";
import { PRESENCE_ASSETS } from "@/features/library-usage/asset-ticks";
import { libraryComponentHref } from "@/features/library-usage/library-usage-api";
import type { ProjectComponentImportProposal } from "@/types/catalog";

/**
 * Issue #157: what accepting a proposal does. A new part, or the library part it lands on with
 * the asset types it would add; a part that already has them all gets nothing new.
 */
export function ProposalCatalogMatch({ proposal }: { proposal: ProjectComponentImportProposal }) {
  if (proposal.status !== "candidate" || proposal.catalog_match === undefined) return null;
  const match = proposal.catalog_match;
  if (!match) return <Badge variant="info">New part</Badge>;
  const added = new Set(match.adds);
  const adds = PRESENCE_ASSETS.flatMap(({ type, label }) => (added.has(type) ? [label] : []));
  return (
    <span className="flex min-w-0 items-center gap-1.5 text-xs">
      <Badge variant={adds.length ? "secondary" : "outline"}>{adds.length ? `Adds ${adds.join(", ")}` : "In library"}</Badge>
      <Link to={libraryComponentHref(match.componentId)} className="truncate text-muted-foreground hover:text-foreground hover:underline" title={[match.name, match.mpn].filter(Boolean).join(" · ")}>
        {match.name || match.mpn}
        {match.releasedVersion != null ? ` v${match.releasedVersion}` : ""}
      </Link>
    </span>
  );
}
