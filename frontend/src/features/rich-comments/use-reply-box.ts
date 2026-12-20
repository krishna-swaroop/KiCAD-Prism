import { useCallback, useRef, useState } from "react";
import type { RichComposerHandle } from "./rich-composer";

/**
 * A thread's reply box visibility and quote seed. Draft text stays inside the
 * composer child component so keystrokes never re-render the surrounding thread
 * or comment list.
 */
export function useReplyBox(initialOpen = false) {
    const [box, setBox] = useState<{ open: boolean; seed: string | undefined }>({
        open: initialOpen,
        seed: undefined,
    });
    const ref = useRef<RichComposerHandle>(null);

    const openWith = useCallback((markdown?: string) => {
        setBox({ open: true, seed: markdown });
    }, []);
    const close = useCallback(() => {
        setBox({ open: false, seed: undefined });
    }, []);
    const toggle = useCallback(() => {
        setBox((current) => ({ open: !current.open, seed: undefined }));
    }, []);
    const quote = useCallback((markdown: string) => {
        if (ref.current) {
            ref.current.insertMarkdown(markdown);
        } else {
            setBox({ open: true, seed: markdown });
        }
    }, []);

    return {
        open: box.open,
        seed: box.seed,
        ref,
        openWith,
        close,
        toggle,
        quote,
    };
}
