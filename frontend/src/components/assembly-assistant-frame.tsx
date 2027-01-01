import { useEffect, useRef, useState } from "react";

/** Every entry InteractiveHtmlBom stores starts with this. */
const KEY_PREFIX = "KiCad_HTML_BOM__";
const MAX_VALUE_LENGTH = 200_000;

function storedEntries(): string {
    const entries: Record<string, string> = {};
    try {
        for (const key of Object.keys(localStorage)) {
            if (key.startsWith(KEY_PREFIX)) entries[key] = localStorage.getItem(key) ?? "";
        }
    } catch {
        // Storage is blocked: the page starts with its defaults.
    }
    return JSON.stringify(entries);
}

function saveEntry(data: unknown): void {
    if (typeof data !== "object" || data === null) return;
    const { type, key, value } = data as Record<string, unknown>;
    if (type !== "prism-ibom-storage" || typeof key !== "string" || !key.startsWith(KEY_PREFIX)) return;
    try {
        if (value === null) localStorage.removeItem(key);
        else if (typeof value === "string" && value.length <= MAX_VALUE_LENGTH) localStorage.setItem(key, value);
    } catch {
        // Storage is blocked or full: the marks last as long as the page.
    }
}

/**
 * The interactive BOM from the project's repository. It runs sandboxed, without
 * this origin, so this tab keeps its settings and placed marks: they go in through
 * the frame's name and come back as messages (backend/app/api/ibom_page.py).
 */
export function AssemblyAssistantFrame({ url }: { url: string }) {
    const frame = useRef<HTMLIFrameElement>(null);
    const [initialEntries] = useState(storedEntries);

    useEffect(() => {
        const onMessage = (event: MessageEvent) => {
            if (frame.current && event.source === frame.current.contentWindow) saveEntry(event.data);
        };
        window.addEventListener("message", onMessage);
        return () => window.removeEventListener("message", onMessage);
    }, []);

    return (
        <iframe
            ref={frame}
            title="Assembly Assistant"
            name={initialEntries}
            src={url}
            className="h-full w-full border-0 bg-background"
            sandbox="allow-scripts allow-downloads allow-modals"
            allow="fullscreen"
        />
    );
}
