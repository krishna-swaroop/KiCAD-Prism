import type { KeyboardEvent, MouseEvent } from "react";

import { cn } from "@/lib/utils";

import type { SystemDocument, SystemView } from "./api";

/** Screen pixels per sheet millimetre until the schematic sheet (P1-10) draws it. */
const PX_PER_MM = 4;

interface SystemSheetProps {
  document: SystemDocument;
  view: SystemView | undefined;
  selected: string | null;
  onSelect: (id: string | null) => void;
  /** While placing, a click on the sheet places there (millimetres). */
  placing: boolean;
  onPlace: (at: { x: number; y: number }) => void;
}

/**
 * The sheet area. P1-10 replaces this with the KiCad-style schematic sheet; for
 * now each occurrence is a box at its layout position, selectable, and a click
 * places what the Add palette picked.
 */
export function SystemSheet({ document, view, selected, onSelect, placing, onPlace }: SystemSheetProps) {
  const errors = new Set((view?.findings ?? []).flatMap((f) => (f.severity === "error" ? f.items : [])));
  const click = (event: MouseEvent<HTMLDivElement>) => {
    if (!placing) {
      onSelect(null);
      return;
    }
    const box = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - box.left + event.currentTarget.scrollLeft) / PX_PER_MM;
    const y = (event.clientY - box.top + event.currentTarget.scrollTop) / PX_PER_MM;
    onPlace({ x, y });
  };
  // Enter places at the middle of what is in view, for the keyboard.
  const key = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!placing || event.key !== "Enter") return;
    const sheet = event.currentTarget;
    onPlace({ x: (sheet.scrollLeft + sheet.clientWidth / 2) / PX_PER_MM, y: (sheet.scrollTop + sheet.clientHeight / 2) / PX_PER_MM });
  };
  return (
    <div
      role="application"
      aria-label="Sheet"
      tabIndex={0}
      onKeyDown={key}
      className={cn(
        "relative min-h-0 min-w-0 flex-1 overflow-auto bg-[radial-gradient(circle,var(--border)_1px,transparent_1px)] [background-size:20px_20px]",
        placing && "cursor-crosshair",
      )}
      onClick={click}
      data-testid="system-sheet"
    >
      {(document.occurrences ?? []).map((occurrence, index) => {
        const at = document.layout?.[occurrence.id] ?? { x: 20 + (index % 4) * 50, y: 20 + Math.floor(index / 4) * 40 };
        return (
          <button
            key={occurrence.id}
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              if (!placing) onSelect(occurrence.id);
            }}
            className={cn(
              "absolute min-w-28 rounded-sm border-2 bg-background px-2 py-1 text-left text-xs shadow-sm",
              selected === occurrence.id ? "border-primary ring-2 ring-primary/30" : "border-foreground/60",
              errors.has(occurrence.id) && "border-destructive",
            )}
            style={{ left: (at.x ?? 0) * PX_PER_MM, top: (at.y ?? 0) * PX_PER_MM }}
          >
            <div className="font-semibold">{occurrence.name}</div>
            <div className="font-mono text-[10px] text-muted-foreground">{occurrence.id}</div>
          </button>
        );
      })}
    </div>
  );
}
