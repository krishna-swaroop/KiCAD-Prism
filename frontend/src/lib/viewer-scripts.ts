/**
 * On-demand loader for the prebuilt `<ecad-viewer>` (1.0 MB) and
 * `<prism-semantic-viewer>` (0.9 MB) custom-element bundles.
 *
 * Their cache-busted URLs live in `<meta>` tags in `index.html` (updated by
 * `scripts/build-ecad-viewer.sh` and `kicad-prism-viewer/scripts/sync-served-element.mjs`),
 * so routes that never mount a viewer (`/login`, Workspace, Supply, Settings)
 * pay zero network or parse cost on initial boot.
 */

const loaded = new Map<string, Promise<void>>();

function loadViewerScript(elementName: string, metaName: string, fallbackSrc: string): Promise<void> {
    if (typeof document === "undefined" || typeof customElements === "undefined") {
        return Promise.resolve();
    }
    if (customElements.get(elementName)) {
        return Promise.resolve();
    }
    const existing = loaded.get(elementName);
    if (existing) {
        return existing;
    }

    const meta = document.querySelector<HTMLMetaElement>(`meta[name="${metaName}"]`);
    const src = meta?.content?.trim() || fallbackSrc;
    if (!meta?.content?.trim()) {
        // Test environments (jsdom) without index.html register their own fake element.
        return Promise.resolve();
    }

    const pending = new Promise<void>((resolve, reject) => {
        const script = document.createElement("script");
        script.type = "module";
        script.src = src;
        script.async = true;
        script.onload = () => resolve();
        script.onerror = () => {
            loaded.delete(elementName);
            reject(new Error(`Failed to load ${src}`));
        };
        document.head.appendChild(script);
    });
    loaded.set(elementName, pending);
    return pending;
}

export function ensureEcadViewerLoaded(): Promise<void> {
    return loadViewerScript("ecad-viewer", "prism-ecad-viewer-src", "/ecad-viewer.js");
}

export function ensureSemanticViewerLoaded(): Promise<void> {
    return loadViewerScript("prism-semantic-viewer", "prism-semantic-viewer-src", "/prism-semantic-viewer.js");
}
