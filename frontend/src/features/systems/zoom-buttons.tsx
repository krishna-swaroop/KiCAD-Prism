import { Maximize, Minus, Plus, SquareDashedMousePointer } from "lucide-react";

import { Button } from "@/components/ui/button";
import { shortcutKeys } from "@/lib/shortcuts";

/** Zoom and fit, in the corner of a drawing. */
export function ZoomButtons({ onZoom, onFit, onSelectAll }: { onZoom: (by: number) => void; onFit: () => void; onSelectAll?: () => void }) {
  return (
    <div data-overlay className="absolute bottom-3 right-3 flex gap-0.5 rounded-lg border bg-card p-0.5 shadow-sm">
      <Button variant="ghost" size="icon-sm" title="Zoom in" aria-label="Zoom in" onClick={() => onZoom(1.25)}><Plus /></Button>
      <Button variant="ghost" size="icon-sm" title="Zoom out" aria-label="Zoom out" onClick={() => onZoom(0.8)}><Minus /></Button>
      <Button variant="ghost" size="icon-sm" title="Fit (F)" aria-label="Fit" onClick={onFit}><Maximize /></Button>
      {onSelectAll ? <Button variant="ghost" size="icon-sm" title={`Select all (${shortcutKeys("mod+a").join("+")})`} aria-label="Select all" onClick={onSelectAll}><SquareDashedMousePointer /></Button> : null}
    </div>
  );
}
