import { useEffect, useState } from "react";
import { Eye, EyeOff, Focus } from "lucide-react";

import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useCommittedRef } from "@/hooks/use-committed-ref";
import type { PrismSemanticContextMenuDetail, PrismSemanticViewerElement } from "@/types/prism-semantic-viewer";

import { hiddenCount, hidePart, hideThings, NOTHING_HIDDEN, type Hidden } from "./scene";

/** The right-click menu of the 3D view: hides the part under the pointer, or the whole thing it is on. */
export function SceneMenu({ viewer, names, hidden, onHide }: {
  viewer: PrismSemanticViewerElement | null; /** What can be hidden, by id. */ names: ReadonlyMap<string, string>; hidden: Hidden; onHide: (hidden: Hidden) => void;
}) {
  const [at, setAt] = useState<PrismSemanticContextMenuDetail | null>(null);
  const some = hiddenCount(hidden) > 0;
  const latest = useCommittedRef({ names, some });
  useEffect(() => {
    if (!viewer) return undefined;
    const open = (event: Event) => {
      const { detail } = event as CustomEvent<PrismSemanticContextMenuDetail>;
      if (latest.current.some || latest.current.names.has(detail.occurrence?.split("/")[0] ?? "")) setAt(detail);
    };
    viewer.addEventListener("prism-semantic-viewer:contextmenu", open);
    return () => viewer.removeEventListener("prism-semantic-viewer:contextmenu", open);
  }, [viewer, latest]);
  const path = at?.occurrence;
  const id = path?.split("/")[0];
  const name = id === undefined ? undefined : names.get(id);
  const part = at?.reference;
  return (
    <DropdownMenu open={at !== null} onOpenChange={(open) => { if (!open) setAt(null); }}>
      <DropdownMenuTrigger asChild>
        <span aria-hidden="true" className="pointer-events-none fixed size-0" style={{ left: at?.clientX ?? 0, top: at?.clientY ?? 0 }} />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-auto" sideOffset={2}>
        {name && part ? <DropdownMenuItem onSelect={() => onHide(hidePart(hidden, path!, part))}><EyeOff /> Hide {part}{at.value ? <span className="text-muted-foreground">{at.value}</span> : null}</DropdownMenuItem> : null}
        {name ? (
          <>
            <DropdownMenuItem onSelect={() => onHide(hideThings(hidden, [id!]))}><EyeOff /> Hide {name}</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onHide({ ...hidden, things: new Set([...names.keys()].filter((other) => other !== id)) })}><Focus /> Show only {name}</DropdownMenuItem>
          </>
        ) : null}
        {name && some ? <DropdownMenuSeparator /> : null}
        {some ? <DropdownMenuItem onSelect={() => onHide(NOTHING_HIDDEN)}><Eye /> Show all</DropdownMenuItem> : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
