import { useEffect, useMemo, useRef, useState } from "react";
import { Loader2, Maximize } from "lucide-react";

import { prismViewerThemeStyle } from "@/components/semantic-3d-controls";
import { Button } from "@/components/ui/button";
import type { Pose, SystemModel, SystemScene } from "@/features/systems/api";
import { ConnectorMarks, type Pointing } from "@/features/systems/scene/connector-marks";
import { NO_CHANGES, sceneDescriptor } from "@/features/systems/scene/scene";
import { ensureSemanticViewerLoaded } from "@/lib/viewer-scripts";
import { cn } from "@/lib/utils";
import type { PrismSemanticViewerElement } from "@/types/prism-semantic-viewer";

import type { CatalogModel } from "./library-component-models";
import { DEVICE, asDocument, withOps, type DeviceConnector } from "./library-device-record";

const HERE: Pose = { translationMm: [0, 0, 0], rotation: [0, 0, 0, 1] };
const POSES = new Map([[DEVICE, HERE]]);

/** A device's 3D model with its connectors marked on it. */
export function DeviceShape({ name, model, connectors, selected, pointing, onPlaced, onStop, onSelect }: {
  name: string; model: CatalogModel; connectors: DeviceConnector[]; selected: string | null;
  /** The connector the next click places: its name, "" for a new one, null for none. */ pointing: string | null;
  onPlaced: (connectors: DeviceConnector[], placed: string) => void; onStop: () => void; onSelect: (name: string) => void;
}) {
  const [element, setElement] = useState<PrismSemanticViewerElement | null>(null);
  const [failed, setFailed] = useState(false);
  const area = useRef<HTMLDivElement>(null);
  const glb = model.glb;
  const shape = useMemo((): SystemModel | null => (glb ? { key: glb.key, name: model.name, kind: "step", up: "z", boundsMm: glb.bounds, url: `/api/catalog/models/${glb.key}.glb` } : null), [glb, model.name]);
  const models = useMemo(() => new Map(shape ? [[DEVICE, shape]] : []), [shape]);
  const document = useMemo(() => asDocument(name, connectors), [name, connectors]);
  const what = useMemo((): Pointing | null => (pointing === null ? null : { device: DEVICE, name: pointing || null }), [pointing]);

  useEffect(() => {
    if (!element || !shape) return undefined;
    let open = true;
    const scene = { items: [{ path: DEVICE, parent: null, kind: "device", name, boundsMm: shape.boundsMm, restricted: false, asset: null, model: shape, opened: false, ...HERE }], assets: [] };
    void ensureSemanticViewerLoaded().then(() => customElements.whenDefined("prism-semantic-viewer")).then(() => {
      if (!open) return;
      element.setSystemScene(sceneDescriptor(scene as unknown as SystemScene, POSES, NO_CHANGES, new Map(), false) as Parameters<typeof element.setSystemScene>[0]);
      element.setLabelsVisible(false);
      element.frameAll();
    }).catch(() => { if (open) setFailed(true); });
    return () => { open = false; };
  }, [element, shape, name]);

  if (!shape || failed) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
        {failed ? "The 3D view could not start" : <Loader2 className="size-5 animate-spin" aria-label="Converting the 3D model" />}
      </div>
    );
  }
  return (
    <div ref={area} style={prismViewerThemeStyle()} className={cn("relative h-full overflow-hidden", what && "[&_prism-semantic-viewer]:cursor-crosshair")}>
      <prism-semantic-viewer ref={setElement} mode="system" hide-panel="true" active="true" move-allowed="false" className="block h-full min-h-0 w-full" />
      <Button size="icon-sm" variant="outline" className="absolute bottom-3 right-3" title="Fit" aria-label="Fit" onClick={() => element?.frameAll()}><Maximize /></Button>
      <ConnectorMarks viewer={element} host={area} document={document} poses={POSES} models={models} selected={selected} pointing={what} byName
        onPlaced={(op) => {
          const next = withOps(connectors, [op]);
          onPlaced(next, pointing || next.at(-1)!.name);
        }} onStop={onStop} onSelect={onSelect} />
    </div>
  );
}
