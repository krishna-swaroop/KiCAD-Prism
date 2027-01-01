import { createContext, useContext, useEffect, type RefObject } from "react";

import type { SimSetup } from "../types";

import type { BoardIndex } from "./board-index";

/** A fact the "Missing" list sent the user to; `seq` re-triggers the same one. */
export interface FactFocus {
    key: string;
    seq: number;
}

/** What every fact field on the tree reads and writes through. */
export interface FactEditing {
    projectId: string;
    setup: SimSetup;
    board: BoardIndex | null;
    canEdit: boolean;
    onSetup: (change: (setup: SimSetup) => SimSetup) => void;
    focus: FactFocus | null;
    /** Keys of the facts the readiness report asks for. */
    missing: ReadonlySet<string>;
}

const FactContext = createContext<FactEditing | null>(null);
export const FactProvider = FactContext.Provider;

export function useFacts(): FactEditing {
    const value = useContext(FactContext);
    if (!value) throw new Error("A fact field needs a FactProvider.");
    return value;
}

/** Bring the asked-for fact into view and put the cursor in it. */
export function useFactJump(container: RefObject<HTMLElement | null>, focus: FactFocus | null) {
    useEffect(() => {
        if (!focus) return;
        // A frame later, so a section that opens for it is laid out.
        const frame = window.requestAnimationFrame(() => {
            const rows = [...(container.current?.querySelectorAll<HTMLElement>("[data-fact]") ?? [])];
            const row = rows.find((item) => item.dataset.fact?.split(" ").includes(focus.key));
            row?.scrollIntoView({ block: "nearest" });
            row?.querySelector<HTMLElement>("input:not([disabled]), select:not([disabled]), button:not([disabled])")?.focus({ preventScroll: true });
        });
        return () => window.cancelAnimationFrame(frame);
    }, [container, focus]);
}
