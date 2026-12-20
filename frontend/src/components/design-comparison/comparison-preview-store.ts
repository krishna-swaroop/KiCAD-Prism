import type { ComparisonSelection } from "./comparison-selection-bridge";

/**
 * Imperative hover-preview channel between the review queue and the active
 * comparison viewer shell. Moving hover state out of React state prevents
 * pointer motion over queue rows from re-rendering the workspace tree.
 */
export interface ComparisonPreviewStore {
    get(): ComparisonSelection;
    set(selection: ComparisonSelection): void;
    subscribe(listener: (selection: ComparisonSelection) => void): () => void;
}

function samePreviewSelection(
    a: ComparisonSelection,
    b: ComparisonSelection,
): boolean {
    if (a === b) return true;
    if (!a || !b || a.kind !== b.kind || a.id !== b.id) return false;
    if (a.documentPath !== b.documentPath) return false;
    if (a.kind === "instance" && b.kind === "instance") {
        return a.reference === b.reference;
    }
    return true;
}

export function createComparisonPreviewStore(): ComparisonPreviewStore {
    let current: ComparisonSelection = null;
    const listeners = new Set<(selection: ComparisonSelection) => void>();
    return {
        get: () => current,
        set: (selection: ComparisonSelection) => {
            if (samePreviewSelection(current, selection)) return;
            current = selection;
            for (const listener of listeners) listener(selection);
        },
        subscribe: (listener: (selection: ComparisonSelection) => void) => {
            listeners.add(listener);
            return () => {
                listeners.delete(listener);
            };
        },
    };
}
