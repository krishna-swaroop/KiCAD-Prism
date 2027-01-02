import { useEffect, useState, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useCommittedRef } from "@/hooks/use-committed-ref";
import { cn } from "@/lib/utils";

interface PaletteRow<T> { key: string; name: ReactNode; detail: ReactNode; value: T; disabled?: boolean; /** In place of the group's. */ icon?: LucideIcon }
interface PaletteGroup<T> { key: string; title?: string; icon: LucideIcon; rows: PaletteRow<T>[] }

interface SearchPaletteProps<T> {
  title: string;
  placeholder: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  query: string;
  onQuery: (query: string) => void;
  groups: PaletteGroup<T>[];
  /** Shown in place of rows: nothing matched, still reading. */
  status: string | null;
  /** The rows are still those of an earlier query. */
  stale: boolean;
  error?: string;
  onPick: (value: T) => void;
}

/** One search field over a list; arrows and Enter pick without the mouse. */
export function SearchPalette<T>({ title, placeholder, open, onOpenChange, query, onQuery, groups, status, stale, error, onPick }: SearchPaletteProps<T>) {
  const [activeIndex, setActiveIndex] = useState(0);
  const pickable = groups.flatMap((g) => g.rows.filter((r) => !r.disabled));
  const active = pickable[Math.min(activeIndex, pickable.length - 1)];
  const pick = (row: PaletteRow<T>) => {
    onOpenChange(false);
    onQuery("");
    setActiveIndex(0);
    onPick(row.value);
  };
  // Enter pressed ahead of the results picks from the ones it was typed for.
  const [entered, setEntered] = useState(false);
  const enterRef = useCommittedRef(() => { if (active) pick(active); });
  useEffect(() => {
    if (!entered || stale) return;
    setEntered(false);
    enterRef.current();
  }, [entered, stale, enterRef]);
  const step = (by: number) => setActiveIndex((pickable.indexOf(active) + by + pickable.length) % pickable.length);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-[12vh] translate-y-0 gap-0 p-0 sm:max-w-lg [&>button]:right-6 [&>button]:top-[22px]" aria-describedby={undefined}>
        <DialogTitle className="sr-only">{title}</DialogTitle>
        <div className="border-b p-3">
          <Input autoFocus onFocus={(event) => event.target.select()} className="pr-9" aria-label="Search" placeholder={placeholder} value={query} maxLength={200}
            onChange={(event) => { onQuery(event.target.value); setActiveIndex(0); setEntered(false); }}
            onKeyDown={(event) => {
              if (event.key === "Enter" && stale) { event.preventDefault(); setEntered(true); return; }
              if (!active || !["ArrowDown", "ArrowUp", "Enter"].includes(event.key)) return;
              event.preventDefault();
              if (event.key === "Enter") pick(active);
              else step(event.key === "ArrowDown" ? 1 : -1);
            }} />
        </div>
        <div className="max-h-[60vh] overflow-y-auto p-2" role="listbox" aria-label={title}>
          {error ? <p className="p-2 text-sm text-destructive-text">{error}</p> : null}
          {status ? <p className="p-4 text-center text-sm text-muted-foreground">{status}</p> : null}
          {groups.filter((g) => g.rows.length > 0).map(({ key, title: heading, icon, rows }) => (
            <div key={key} className="py-1">
              {heading ? <div className="px-2 py-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{heading}</div> : null}
              {rows.map((row) => { const Icon = row.icon ?? icon; return (
                <button key={row.key} type="button" role="option" aria-selected={row === active} disabled={row.disabled}
                  ref={row === active ? (element) => element?.scrollIntoView?.({ block: "nearest" }) : undefined}
                  onClick={() => pick(row)}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-accent focus-visible:bg-accent focus-visible:outline-none disabled:opacity-50 disabled:hover:bg-transparent",
                    row === active && "bg-accent",
                  )}>
                  <Icon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                  <span className="min-w-0 flex-1 truncate">{row.name}</span>
                  <span className="shrink-0 truncate font-mono text-xs text-muted-foreground">{row.detail}</span>
                </button>
              ); })}
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
