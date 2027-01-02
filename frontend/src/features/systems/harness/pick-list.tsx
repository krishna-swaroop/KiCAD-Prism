import { Fragment, memo, useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";

import { Input } from "@/components/ui/input";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

import { filtered, type Option } from "./destinations";

const PickRow = memo(function PickRow({ id, index, option, active, selected, byKey, onHover, onChoose }: {
  id: string; index: number; option: Option; active: boolean; selected: boolean; /** The pointer is not what made it active. */ byKey: RefObject<boolean>; onHover: (index: number) => void; onChoose: (value: string) => void;
}) {
  const row = useRef<HTMLDivElement>(null);
  // The group's heading stays in sight above its first row.
  useEffect(() => { if (active && byKey.current) ((index ? null : row.current?.previousElementSibling) ?? row.current)?.scrollIntoView?.({ block: "nearest" }); }, [active, byKey, index]);
  return (
    <div ref={row} id={id} role="option" aria-selected={selected}
      className={cn("flex h-7 cursor-pointer items-center gap-2 rounded-sm px-2", active && "bg-accent", option.held && "text-muted-foreground")}
      onPointerMove={() => onHover(index)} onClick={() => onChoose(option.value)}>
      <span className={cn("shrink-0 font-mono", selected && "font-semibold")}>{option.code}</span>
      <span className="min-w-0 flex-1 truncate" title={option.label}>{option.label}</span>
      {option.detail ? <span className="shrink-0 text-muted-foreground">{option.detail}</span> : null}
    </div>
  );
});

/** A drop-down whose list narrows as one types. It hangs from its children; `byKey` tells a pick made with Enter. */
export function PickList({ label, options, value, clear, modal, children, onPick, onClear, onClose, onTab }: {
  label: string; options: Option[]; value?: string; /** What taking the choice away is called; absent when there is none. */ clear?: string; /** Set inside a dialog, which otherwise keeps the list from scrolling. */ modal?: boolean; children: ReactNode;
  onPick: (value: string, byKey: boolean) => void; onClear?: () => void; onClose: () => void; onTab?: (back: boolean) => void;
}) {
  const list = useId();
  const [text, setText] = useState("");
  const [at, setAt] = useState<number | null>(null);
  const byKey = useRef(true);
  const shown = useMemo(() => filtered(options, text), [options, text]);
  const own = useMemo(() => (text ? -1 : shown.findIndex((o) => o.value === value)), [text, shown, value]);
  const active = Math.min(at ?? Math.max(0, own), shown.length - 1);
  const move = (to: number) => { byKey.current = true; setAt((to + shown.length) % (shown.length || 1)); };
  const onHover = useCallback((index: number) => {
    byKey.current = false;
    setAt((cur) => (cur === index ? cur : index));
  }, []);
  const onChoose = useCallback((picked: string) => onPick(picked, false), [onPick]);
  return (
    <Popover open modal={modal} onOpenChange={(open) => { if (!open) onClose(); }}>
      <PopoverAnchor asChild>{children}</PopoverAnchor>
      <PopoverContent align="start" className="w-72 gap-1 p-1" onCloseAutoFocus={(event) => event.preventDefault()}>
        <Input role="combobox" aria-expanded aria-controls={list} aria-activedescendant={shown[active] ? `${list}-${active}` : undefined} aria-label={label} autoFocus
          placeholder="Filter" className="h-7 text-xs" value={text} onChange={(event) => { byKey.current = true; setText(event.target.value); setAt(null); }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); move(active + (event.key === "ArrowDown" ? 1 : -1)); }
            if (event.key === "Enter") { event.preventDefault(); if (shown[active]) onPick(shown[active].value, true); }
            if (event.key === "Tab" && onTab) { event.preventDefault(); onTab(event.shiftKey); }
          }} />
        <div role="listbox" id={list} aria-label={label} className="max-h-[min(18rem,calc(var(--radix-popover-content-available-height)-3.5rem))] overflow-y-auto">
          {shown.map((o, i) => (
            <Fragment key={o.value}>
              {o.group && o.group !== shown[i - 1]?.group ? <div role="presentation" className="sticky top-0 bg-popover px-2 pb-0.5 pt-1.5 font-semibold">{o.group}</div> : null}
              <PickRow id={`${list}-${i}`} index={i} option={o} active={i === active} selected={o.value === value} byKey={byKey} onHover={onHover} onChoose={onChoose} />
            </Fragment>
          ))}
          {shown.length ? null : <div className="px-2 py-1.5 text-muted-foreground">No match</div>}
        </div>
        {clear ? <button type="button" className="h-7 rounded-sm border-t px-2 text-left hover:bg-accent" onClick={onClear}>{clear}</button> : null}
      </PopoverContent>
    </Popover>
  );
}
