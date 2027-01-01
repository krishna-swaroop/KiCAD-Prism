import { Fragment, useId, useState, type ReactNode } from "react";

import { Input } from "@/components/ui/input";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

import { filtered, type Option } from "./destinations";

/** A drop-down whose list narrows as one types. It hangs from its children; `byKey` tells a pick made with Enter. */
export function PickList({ label, options, value, clear, modal, children, onPick, onClear, onClose, onTab }: {
  label: string; options: Option[]; value?: string; /** What taking the choice away is called; absent when there is none. */ clear?: string; /** Set inside a dialog, which otherwise keeps the list from scrolling. */ modal?: boolean; children: ReactNode;
  onPick: (value: string, byKey: boolean) => void; onClear?: () => void; onClose: () => void; onTab?: (back: boolean) => void;
}) {
  const list = useId();
  const [text, setText] = useState("");
  const [at, setAt] = useState<number | null>(null);
  const shown = filtered(options, text);
  const own = text ? -1 : shown.findIndex((o) => o.value === value);
  const active = Math.min(at ?? Math.max(0, own), shown.length - 1);
  const move = (to: number) => setAt((to + shown.length) % (shown.length || 1));
  return (
    <Popover open modal={modal} onOpenChange={(open) => { if (!open) onClose(); }}>
      <PopoverAnchor asChild>{children}</PopoverAnchor>
      <PopoverContent align="start" className="w-72 gap-1 p-1" onCloseAutoFocus={(event) => event.preventDefault()}>
        <Input role="combobox" aria-expanded aria-controls={list} aria-activedescendant={shown[active] ? `${list}-${active}` : undefined} aria-label={label} autoFocus
          placeholder="Filter" className="h-7 text-xs" value={text} onChange={(event) => { setText(event.target.value); setAt(null); }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); move(active + (event.key === "ArrowDown" ? 1 : -1)); }
            if (event.key === "Enter") { event.preventDefault(); if (shown[active]) onPick(shown[active].value, true); }
            if (event.key === "Tab" && onTab) { event.preventDefault(); onTab(event.shiftKey); }
          }} />
        <div role="listbox" id={list} aria-label={label} className="max-h-[min(18rem,calc(var(--radix-popover-content-available-height)-3.5rem))] overflow-y-auto">
          {shown.map((o, i) => (
            <Fragment key={o.value}>
            {o.group && o.group !== shown[i - 1]?.group ? <div role="presentation" className="sticky top-0 bg-popover px-2 pb-0.5 pt-1.5 font-semibold">{o.group}</div> : null}
            <div id={`${list}-${i}`} role="option" aria-selected={o.value === value}
              ref={i === active ? (element) => ((i ? null : element?.previousElementSibling) ?? element)?.scrollIntoView?.({ block: "nearest" }) : undefined}
              className={cn("flex h-7 cursor-pointer items-center gap-2 rounded-sm px-2", i === active && "bg-accent", o.held && "text-muted-foreground")}
              onPointerMove={() => { if (i !== active) setAt(i); }} onClick={() => onPick(o.value, false)}>
              <span className={cn("shrink-0 font-mono", o.value === value && "font-semibold")}>{o.code}</span>
              <span className="min-w-0 flex-1 truncate" title={o.label}>{o.label}</span>
              {o.detail ? <span className="shrink-0 text-muted-foreground">{o.detail}</span> : null}
            </div>
            </Fragment>
          ))}
          {shown.length ? null : <div className="px-2 py-1.5 text-muted-foreground">No match</div>}
        </div>
        {clear ? <button type="button" className="h-7 rounded-sm border-t px-2 text-left hover:bg-accent" onClick={onClear}>{clear}</button> : null}
      </PopoverContent>
    </Popover>
  );
}
