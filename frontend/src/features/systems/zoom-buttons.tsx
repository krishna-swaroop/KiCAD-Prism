import { Maximize, Minus, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";

/** Zoom and fit, in the corner of a drawing. */
export function ZoomButtons({ onZoom, onFit }: { onZoom: (by: number) => void; onFit: () => void }) {
  return (
    <div data-overlay className="absolute bottom-3 right-3 flex gap-0.5 rounded-lg border bg-card p-0.5 shadow-sm">
      <Button variant="ghost" size="icon-sm" title="Zoom in" aria-label="Zoom in" onClick={() => onZoom(1.25)}><Plus /></Button>
      <Button variant="ghost" size="icon-sm" title="Zoom out" aria-label="Zoom out" onClick={() => onZoom(0.8)}><Minus /></Button>
      <Button variant="ghost" size="icon-sm" title="Fit (F)" aria-label="Fit" onClick={onFit}><Maximize /></Button>
    </div>
  );
}
