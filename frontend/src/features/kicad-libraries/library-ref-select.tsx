import { useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { CheckIcon, ChevronDownIcon, SearchX } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useVirtualViewport } from "@/hooks/use-virtual-viewport";
import { cn } from "@/lib/utils";

import type { RemoteRefs } from "./use-remote-refs";

interface LibraryRefSelectProps {
    id: string;
    /** The chosen tag or branch; empty means the repository's default branch. */
    value: string;
    refs: RemoteRefs;
    onChange: (ref: string) => void;
}

const HINTS: Record<RemoteRefs["status"], string> = {
    idle: "Enter the repository address. Its branches and tags load here.",
    checking: "Reading the repository.",
    ready: "",
    failed: "",
};

/** Every row, headers included, is this tall: it lets the list mount only the rows in view. */
const ROW_HEIGHT = 32;
const LIST_MAX_HEIGHT = 256;
const OVERSCAN = 6;

type Group = "current" | "branch" | "tag";

interface RefOption {
    key: string;
    name: string;
    label: string;
    group: Group;
}

type Row = { kind: "header"; key: string; label: string } | { kind: "option"; key: string; option: RefOption; index: number };

interface Layout {
    rows: Row[];
    /** The row each option sits in. */
    rowOf: number[];
    options: RefOption[];
}

function matches(name: string, needle: string): boolean {
    return needle === "" || name.toLowerCase().includes(needle);
}

/** The options that match what was typed, grouped as the menu shows them. */
function layoutFor(refs: RemoteRefs, value: string, needle: string): Layout {
    const known = refs.tags.includes(value) || refs.branches.includes(value);
    const rows: Row[] = [];
    const rowOf: number[] = [];
    const options: RefOption[] = [];
    const add = (option: RefOption) => {
        rowOf.push(rows.length);
        rows.push({ kind: "option", key: option.key, option, index: options.length });
        options.push(option);
    };
    if (value !== "" && !known && matches(value, needle)) {
        add({ key: "current", name: value, label: `${value} (not in the repository)`, group: "current" });
    }
    const branches = refs.branches.filter((name) => matches(name, needle));
    if (branches.length > 0) {
        rows.push({ kind: "header", key: "header:branch", label: "Branches" });
        for (const name of branches) {
            add({ key: `branch:${name}`, name, label: name === refs.defaultBranch ? `${name} (default)` : name, group: "branch" });
        }
    }
    const tags = refs.tags.filter((name) => matches(name, needle));
    if (tags.length > 0) {
        rows.push({ kind: "header", key: "header:tag", label: "Tags" });
        for (const name of tags) add({ key: `tag:${name}`, name, label: name, group: "tag" });
    }
    return { rows, rowOf, options };
}

interface RefListProps {
    value: string;
    refs: RemoteRefs;
    listId: string;
    onPick: (ref: string) => void;
}

/** The filter box and the list under it. Mounted only while the menu is open, so each opening starts fresh. */
function RefList({ value, refs, listId, onPick }: RefListProps) {
    const [query, setQuery] = useState("");
    const needle = query.trim().toLowerCase();
    const { rows, rowOf, options } = useMemo(() => layoutFor(refs, value, needle), [refs, value, needle]);
    const total = refs.branches.length + refs.tags.length;

    // The highlighted option is kept as a name so a refresh of the lists never moves it.
    const [highlight, setHighlight] = useState<string | null>(() => value || refs.defaultBranch);
    const found = options.findIndex((option) => option.name === highlight);
    const active = found >= 0 ? found : 0;

    const { viewportRef, onScroll, scrollTop, resetScroll } = useVirtualViewport({ rowHeight: ROW_HEIGHT });
    const scroller = useRef<HTMLDivElement | null>(null);
    const listHeight = Math.max(ROW_HEIGHT, Math.min(rows.length * ROW_HEIGHT, LIST_MAX_HEIGHT));
    const attach = (node: HTMLDivElement | null) => {
        scroller.current = node;
        viewportRef(node);
    };

    // Open with the chosen option in view. Only the opening moves the list; nothing else writes its scroll offset.
    const opening = useRef({ row: rowOf[active] ?? 0, height: listHeight, rows: rows.length });
    useLayoutEffect(() => {
        const { row, height, rows: count } = opening.current;
        const node = scroller.current;
        if (!node) return;
        const centred = row * ROW_HEIGHT - (height - ROW_HEIGHT) / 2;
        node.scrollTop = Math.max(0, Math.min(centred, count * ROW_HEIGHT - height));
    }, []);

    const reveal = (index: number) => {
        const node = scroller.current;
        if (!node) return;
        const row = rowOf[index] ?? 0;
        const headed = rows[row - 1]?.kind === "header";
        const top = (headed ? row - 1 : row) * ROW_HEIGHT;
        const bottom = (row + 1) * ROW_HEIGHT;
        if (top < node.scrollTop) node.scrollTop = top;
        else if (bottom > node.scrollTop + listHeight) node.scrollTop = bottom - listHeight;
    };

    const move = (index: number) => {
        if (options.length === 0) return;
        const next = Math.max(0, Math.min(options.length - 1, index));
        setHighlight(options[next].name);
        reveal(next);
    };

    const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        switch (event.key) {
            case "ArrowDown": move(active + 1); break;
            case "ArrowUp": move(active - 1); break;
            case "Home": move(0); break;
            case "End": move(options.length - 1); break;
            case "PageDown": move(active + Math.floor(listHeight / ROW_HEIGHT)); break;
            case "PageUp": move(active - Math.floor(listHeight / ROW_HEIGHT)); break;
            case "Enter":
                if (options[active]) onPick(options[active].name);
                break;
            default: return;
        }
        event.preventDefault();
    };

    const first = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - OVERSCAN);
    const last = Math.min(rows.length, Math.ceil((scrollTop + listHeight) / ROW_HEIGHT) + OVERSCAN);
    const activeRendered = options.length > 0 && rowOf[active] >= first && rowOf[active] < last;
    const optionId = (index: number) => `${listId}-option-${index}`;

    return (
        <>
            <Input
                type="text"
                role="combobox"
                aria-label="Filter branches and tags"
                aria-expanded
                aria-autocomplete="list"
                aria-controls={listId}
                aria-activedescendant={activeRendered ? optionId(active) : undefined}
                autoComplete="off"
                spellCheck={false}
                placeholder="Filter"
                value={query}
                onChange={(event) => {
                    setQuery(event.target.value);
                    setHighlight(null);
                    resetScroll();
                }}
                onKeyDown={onKeyDown}
            />
            <div
                ref={attach}
                id={listId}
                role="listbox"
                aria-label="Branches and tags"
                onScroll={onScroll}
                style={{ height: listHeight }}
                className="themed-scrollbar overflow-y-auto"
            >
                <div className="relative" style={{ height: rows.length * ROW_HEIGHT }}>
                    {rows.slice(first, last).map((row, offset) => {
                        const style = { top: (first + offset) * ROW_HEIGHT, height: ROW_HEIGHT };
                        if (row.kind === "header") {
                            return (
                                <div key={row.key} role="presentation" style={style} className="absolute inset-x-0 flex items-center px-2 text-xs text-muted-foreground">
                                    {row.label}
                                </div>
                            );
                        }
                        const selected = row.option.name === value;
                        return (
                            <div
                                key={row.key}
                                id={optionId(row.index)}
                                role="option"
                                aria-selected={selected}
                                aria-setsize={options.length}
                                aria-posinset={row.index + 1}
                                style={style}
                                className={cn(
                                    "absolute inset-x-0 flex cursor-default items-center rounded-sm pr-8 pl-2 text-xs select-none",
                                    row.index === active && "bg-accent text-accent-foreground",
                                )}
                                // Keep the focus in the filter box.
                                onMouseDown={(event) => event.preventDefault()}
                                onMouseMove={() => { if (row.option.name !== options[active]?.name) setHighlight(row.option.name); }}
                                onClick={() => onPick(row.option.name)}
                            >
                                <span className="truncate">{row.option.label}</span>
                                {selected && <CheckIcon className="absolute right-2 size-4" />}
                            </div>
                        );
                    })}
                </div>
                {rows.length === 0 && (
                    <div className="flex h-full items-center justify-center gap-1.5 text-xs text-muted-foreground">
                        <SearchX className="size-4" /> No matches
                    </div>
                )}
            </div>
            {needle !== "" && (
                <p className="px-2 text-xs text-muted-foreground tabular-nums">{options.filter((option) => option.group !== "current").length} of {total}</p>
            )}
        </>
    );
}

/** Pick a tag or branch from what the repository really has, filtering as you type; empty until the address has been read. */
export function LibraryRefSelect({ id, value, refs, onChange }: LibraryRefSelectProps) {
    const [open, setOpen] = useState(false);
    const listId = useId();
    const ready = refs.status === "ready";
    const hint = refs.status === "failed" ? refs.error : HINTS[refs.status];

    return (
        <div className="flex flex-col gap-1.5">
            <Popover open={open && ready} onOpenChange={setOpen} modal>
                <PopoverTrigger asChild>
                    <button
                        id={id}
                        type="button"
                        role="combobox"
                        aria-haspopup="listbox"
                        aria-expanded={open && ready}
                        aria-controls={open && ready ? listId : undefined}
                        disabled={!ready}
                        data-placeholder={value === "" ? "" : undefined}
                        className="border-input data-[placeholder]:text-muted-foreground dark:bg-input/30 dark:hover:bg-input/50 focus-visible:border-ring focus-visible:ring-ring/50 flex h-9 w-full items-center justify-between gap-1.5 rounded-md border bg-transparent py-2 pr-2 pl-3 text-xs leading-none whitespace-nowrap transition-colors outline-none select-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <span className="min-w-0 truncate">{value || (ready ? "Choose a branch or tag" : "Waiting for the repository")}</span>
                        <ChevronDownIcon className="pointer-events-none size-4 shrink-0 text-muted-foreground" />
                    </button>
                </PopoverTrigger>
                <PopoverContent align="start" className="w-(--radix-popover-trigger-width) gap-1 p-1">
                    <RefList
                        value={value}
                        refs={refs}
                        listId={listId}
                        onPick={(picked) => { onChange(picked); setOpen(false); }}
                    />
                </PopoverContent>
            </Popover>
            {hint && (
                <p className={refs.status === "failed" ? "text-sm text-destructive" : "text-xs text-muted-foreground"} role={refs.status === "failed" ? "alert" : undefined}>
                    {hint}
                </p>
            )}
        </div>
    );
}
