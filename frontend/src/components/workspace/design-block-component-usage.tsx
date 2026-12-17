import { useSearchParams } from "react-router-dom";
import { Blocks } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { useServerState } from "@/lib/server-state";
import { listBlocksUsingComponent } from "./design-blocks-client";
import { DesignBlockStageBadge } from "./design-block-list";
import { EmptyState, LoadingState, PanelCard } from "./library-component-chrome";

/** The design blocks whose current or released revision places a component, with its references in each. */
export function ComponentDesignBlocksPanel({ componentId }: { componentId: string }) {
  const [, setSearchParams] = useSearchParams();
  const read = useServerState(
    ["catalog", "design-blocks", "by-component", componentId],
    (signal) => listBlocksUsingComponent(componentId, signal),
  );
  const openBlock = (blockId: string) =>
    setSearchParams((current) => {
      const updated = new URLSearchParams(current);
      for (const key of ["component", "componentTab", "revision", "compare"]) updated.delete(key);
      updated.set("libraryView", "blocks");
      updated.set("block", blockId);
      return updated;
    });

  return (
    <PanelCard title="Design blocks">
      {read.error ? <EmptyState icon={Blocks} title={read.error.message} />
        : !read.data ? <LoadingState label="Loading design blocks" />
        : read.data.length === 0 ? <EmptyState icon={Blocks} title="No design block places this component" />
        : (
          <ul className="divide-y text-sm">
            {read.data.map((use) => (
              <li key={`${use.id}:${use.version}:${use.reference}`} className="flex flex-wrap items-center gap-2 py-2">
                <button type="button" className="min-w-0 flex-1 truncate text-left font-medium underline-offset-2 hover:underline" onClick={() => openBlock(use.id)}>
                  {use.library} / {use.name}
                </button>
                <Badge variant="outline">v{use.version}</Badge>
                <DesignBlockStageBadge stage={use.release_status} />
                <Badge variant="secondary">{use.reference}</Badge>
              </li>
            ))}
          </ul>
        )}
    </PanelCard>
  );
}
