import { useEffect, useId, useRef, useState } from "react";
import { CheckCircle2, ChevronRight, TriangleAlert, XCircle } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";

import type { ConfirmedWarning, SetupWarning, WarningLink } from "../types";

import { useFacts } from "./fact-context";
import {
    withConfirmationRestored, withFactRestored, withWarningConfirmed, withWarningFix, withWarningWithdrawn,
} from "./readiness";
import { factAt } from "./tree-facts";

/** One pre-run setup warning: clickable to edit, optional fix/secondary jump, and inline confirmation with reason. */
export function WarningRow({ warning, onOpen, onSecondary }: {
    warning: SetupWarning;
    onOpen?: (warning: SetupWarning) => void;
    onSecondary?: (link: WarningLink) => void;
}) {
    const { setup, canEdit, onSetup } = useFacts();
    const [confirming, setConfirming] = useState(false);
    const [note, setNote] = useState("");
    const noteId = useId();
    const rowRef = useRef<HTMLLIElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        if (!confirming) return;
        textareaRef.current?.focus({ preventScroll: true });
        rowRef.current?.scrollIntoView({ block: "nearest" });
    }, [confirming]);

    const isError = warning.severity === "error";
    const confirmable = warning.confirmable !== false;
    const hasFix = canEdit && Boolean(warning.fix);
    const hasSecondary = Boolean(warning.secondary && onSecondary);
    const inlineConfirm = canEdit && confirmable && !hasFix && !hasSecondary;
    const hasActionRow = hasFix || hasSecondary;

    const closeConfirm = () => {
        setConfirming(false);
        setNote("");
        window.setTimeout(() => triggerRef.current?.focus(), 0);
    };

    const submitConfirm = () => {
        const trimmed = note.trim();
        if (!trimmed) return;
        const confirmKey = warning.confirm_key ?? `confirmed/${warning.key}`;
        onSetup((current) => withWarningConfirmed(current, warning, trimmed));
        setConfirming(false);
        setNote("");
        toast("Warning confirmed", {
            action: {
                label: "Undo",
                onClick: () => onSetup((current) => withWarningWithdrawn(current, { key: warning.key, confirm_key: confirmKey })),
            },
        });
    };

    const applyFix = () => {
        if (!warning.fix) return;
        const { fact_key: factKey, label } = warning.fix;
        const prevValue = structuredClone(factAt(setup, factKey));
        const prevProv = structuredClone(setup.provenance?.[factKey]);
        onSetup((current) => withWarningFix(current, warning));
        toast(label, {
            action: {
                label: "Undo",
                onClick: () => onSetup((current) => withFactRestored(current, factKey, prevValue, prevProv)),
            },
        });
    };

    const Icon = isError ? XCircle : TriangleAlert;
    const iconTone = isError ? "text-destructive" : "text-warning";

    return (
        <li ref={rowRef} className="space-y-1">
            <div className="flex items-start gap-2">
                <Icon className={cn("mt-0.5 size-3.5 shrink-0", iconTone)} aria-hidden />
                {onOpen ? (
                    <button
                        type="button"
                        className="min-w-0 flex-1 rounded px-1 py-0.5 -mx-1 -my-0.5 text-left hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        onClick={() => onOpen(warning)}
                    >
                        {warning.message}
                    </button>
                ) : (
                    <span className="min-w-0 flex-1">{warning.message}</span>
                )}
                {inlineConfirm && !confirming && (
                    <Button ref={triggerRef} variant="outline" size="xs" className="shrink-0" onClick={() => setConfirming(true)}>
                        Confirm
                    </Button>
                )}
            </div>
            {hasActionRow && (
                <div className="flex flex-wrap items-center gap-1.5 pl-[22px]">
                    {hasFix && warning.fix && (
                        <Button variant="outline" size="xs" onClick={applyFix}>
                            {warning.fix.label}
                        </Button>
                    )}
                    {hasSecondary && warning.secondary && onSecondary && (
                        <Button variant="outline" size="xs" onClick={() => onSecondary(warning.secondary!)}>
                            {warning.secondary.label}
                        </Button>
                    )}
                    {canEdit && confirmable && !confirming && (
                        <Button ref={triggerRef} variant="outline" size="xs" onClick={() => setConfirming(true)}>
                            Confirm
                        </Button>
                    )}
                </div>
            )}
            {canEdit && confirmable && confirming && (
                <form
                    className="space-y-1.5 pl-[22px] pt-0.5"
                    onSubmit={(event) => { event.preventDefault(); submitConfirm(); }}
                    onKeyDown={(event) => {
                        if (event.key === "Escape") {
                            event.preventDefault();
                            event.stopPropagation();
                            closeConfirm();
                        }
                    }}
                >
                    <label htmlFor={noteId} className="block text-[11px] font-medium text-muted-foreground">
                        Reason
                    </label>
                    <textarea
                        ref={textareaRef}
                        id={noteId}
                        rows={2}
                        className="w-full resize-none rounded-md border border-input bg-background px-2 py-1.5 text-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        placeholder="Why this value is right"
                        value={note}
                        onChange={(event) => setNote(event.target.value)}
                        onKeyDown={(event) => {
                            if (event.key === "Enter" && !event.shiftKey) {
                                event.preventDefault();
                                submitConfirm();
                            }
                        }}
                    />
                    <div className="flex justify-end gap-1.5">
                        <Button type="button" variant="outline" size="xs" onClick={closeConfirm}>Cancel</Button>
                        <Button type="submit" size="xs" disabled={!note.trim()}>Confirm</Button>
                    </div>
                </form>
            )}
        </li>
    );
}

/** Collapsed list of confirmed warnings with their recorded reason and a Withdraw action. */
export function ConfirmedWarningsSection({ items, onOpen, compact = false }: {
    items: ConfirmedWarning[];
    onOpen?: (warning: ConfirmedWarning) => void;
    compact?: boolean;
}) {
    const { canEdit, onSetup } = useFacts();
    const [open, setOpen] = useState(false);
    if (!items.length) return null;

    const withdraw = (item: ConfirmedWarning) => {
        const previous = { source: item.source, note: item.note };
        onSetup((current) => withWarningWithdrawn(current, item));
        toast("Confirmation withdrawn", {
            action: {
                label: "Undo",
                onClick: () => onSetup((current) => withConfirmationRestored(current, item.confirm_key, previous)),
            },
        });
    };

    return (
        <Collapsible open={open} onOpenChange={setOpen} className={cn("border-b", compact ? "px-3 py-1.5" : "px-4 py-2")}>
            <CollapsibleTrigger className="group flex w-full items-center gap-1.5 text-left text-xs text-muted-foreground hover:text-foreground">
                <ChevronRight className="size-3.5 shrink-0 transition-transform group-data-[state=open]:rotate-90" aria-hidden />
                <span className="font-medium">Confirmed</span>
                <span className="ml-auto tabular-nums">{items.length}</span>
            </CollapsibleTrigger>
            <CollapsibleContent>
                <ul className="mt-2 space-y-2 text-xs" aria-label="Confirmed warnings">
                    {items.map((item) => (
                        <li key={item.confirm_key} className="space-y-1">
                            <div className="flex items-start gap-2">
                                <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                                {onOpen ? (
                                    <button
                                        type="button"
                                        className="min-w-0 flex-1 rounded px-1 py-0.5 -mx-1 -my-0.5 text-left text-muted-foreground hover:bg-muted/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                        onClick={() => onOpen(item)}
                                    >
                                        {item.message}
                                    </button>
                                ) : (
                                    <span className="min-w-0 flex-1 text-muted-foreground">{item.message}</span>
                                )}
                                {canEdit && (
                                    <Button variant="outline" size="xs" className="shrink-0" onClick={() => withdraw(item)}>
                                        Withdraw
                                    </Button>
                                )}
                            </div>
                            <p className="pl-[22px] text-[11px] text-muted-foreground">Reason: {item.note}</p>
                        </li>
                    ))}
                </ul>
            </CollapsibleContent>
        </Collapsible>
    );
}
