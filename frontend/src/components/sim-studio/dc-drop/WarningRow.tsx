import { useState } from "react";
import { Check, TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

import type { SetupWarning } from "../types";

import { useFacts } from "./fact-context";
import { withWarningConfirmed, withWarningFix } from "./readiness";

/** One pre-run setup warning: clickable to edit, optional one-click fix, and confirmable once with a note. */
export function WarningRow({ warning, onOpen }: {
    warning: SetupWarning;
    onOpen?: (warning: SetupWarning) => void;
}) {
    const { canEdit, onSetup } = useFacts();
    const [open, setOpen] = useState(false);
    const [note, setNote] = useState("");
    const confirm = () => {
        const trimmed = note.trim();
        if (!trimmed) return;
        onSetup((setup) => withWarningConfirmed(setup, warning, trimmed));
        setNote("");
        setOpen(false);
    };
    const confirmable = warning.confirmable !== false;
    const hasActions = canEdit && (Boolean(warning.fix) || confirmable);
    return (
        <li className="space-y-1.5">
            <div className="flex items-start gap-2">
                <TriangleAlert className="mt-0.5 size-3.5 shrink-0 text-warning" aria-hidden />
                {onOpen ? (
                    <button type="button" className="min-w-0 flex-1 text-left hover:underline" onClick={() => onOpen(warning)}>
                        {warning.message}
                    </button>
                ) : (
                    <span className="min-w-0 flex-1">{warning.message}</span>
                )}
            </div>
            {hasActions && (
                <div className="flex flex-wrap items-center gap-1.5 pl-5">
                    {warning.fix && (
                        <Button variant="outline" size="xs" onClick={() => onSetup((setup) => withWarningFix(setup, warning))}>
                            {warning.fix.label}
                        </Button>
                    )}
                    {confirmable && (
                        <Popover open={open} onOpenChange={setOpen}>
                            <PopoverTrigger asChild>
                                <Button variant="ghost" size="xs">
                                    <Check className="size-3" aria-hidden /> Confirm
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent align="start" className="w-72 p-3">
                                <form className="space-y-2" onSubmit={(event) => { event.preventDefault(); confirm(); }}>
                                    <Input
                                        autoFocus
                                        className="h-7 text-xs"
                                        aria-label="Note"
                                        placeholder="Why this is right"
                                        value={note}
                                        onChange={(event) => setNote(event.target.value)}
                                    />
                                    <div className="flex justify-end gap-1.5">
                                        <Button type="button" variant="ghost" size="xs" onClick={() => setOpen(false)}>Cancel</Button>
                                        <Button type="submit" size="xs" disabled={!note.trim()}>Confirm</Button>
                                    </div>
                                </form>
                            </PopoverContent>
                        </Popover>
                    )}
                </div>
            )}
        </li>
    );
}
