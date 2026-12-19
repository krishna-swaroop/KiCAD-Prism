import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ensureSemanticViewerLoaded } from "@/lib/viewer-scripts";
import type { PrismSemanticViewerElement } from "@/types/prism-semantic-viewer";

const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
// The scene expects Geometer's STEP conversion, which keeps STEP's Z-up axes.
// A committed GLB follows glTF and is Y-up: turn it a quarter about X to match.
const GLTF_Y_UP = [1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1];

/** Own the viewer and its temporary GLB URL for exactly this preview's lifetime. */
export function ModelViewport({ blob, name, yUp = false }: { blob: Blob; name: string; yUp?: boolean }) {
    const viewer = useRef<PrismSemanticViewerElement>(null);
    const [error, setError] = useState<string | null>(null);
    useEffect(() => {
        const node = viewer.current;
        if (!node) return;
        const url = URL.createObjectURL(blob);
        let cancelled = false;
        const onError = () => setError("The 3D viewer could not display this model.");
        node.addEventListener("prism-semantic-viewer:error", onError);
        void ensureSemanticViewerLoaded()
            .then(() => customElements.whenDefined("prism-semantic-viewer"))
            .then(() => {
                if (cancelled) return;
                node.setSystemScene({
                    schema: "prism.system_scene.a0", assets: [], harnesses: [],
                    occurrences: [{
                        path: "/model", kind: "body", name, worldMatrix: IDENTITY,
                        model: { glbKey: url, url, ...(yUp ? { matrixMm: GLTF_Y_UP } : {}) },
                    }],
                });
                node.setLabelsVisible(false);
            })
            .catch(() => { if (!cancelled) onError(); });
        return () => {
            cancelled = true;
            node.removeEventListener("prism-semantic-viewer:error", onError);
            URL.revokeObjectURL(url);
        };
    }, [blob, name, yUp]);
    return (
        <div className="relative h-full min-h-0" aria-label={`${name} 3D preview`}>
            <prism-semantic-viewer ref={viewer} mode="system" move-allowed="false" active="true"
                hide-panel="true" className="block h-full w-full" />
            <Button className="absolute left-3 top-3" variant="secondary" size="sm"
                onClick={() => viewer.current?.frameAll()}>Fit model</Button>
            {error && <p role="alert" className="absolute inset-x-3 bottom-3 bg-background p-3 text-destructive">{error}</p>}
        </div>
    );
}
