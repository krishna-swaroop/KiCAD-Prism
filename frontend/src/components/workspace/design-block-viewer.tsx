import { useLayoutEffect, useMemo, useState } from "react";
import { CircuitBoard, FileText } from "lucide-react";

import { StudioTabsList, StudioTabsTrigger } from "@/components/ui/studio-tabs";
import { Tabs } from "@/components/ui/tabs";
import { EcadViewer, type EcadSource, type EcadView } from "@/lib/ecad-viewer";
import { useServerState } from "@/lib/server-state";
import { readDesignBlockFile } from "./design-blocks-client";
import { EmptyState, LoadingState } from "./library-component-chrome";

interface DesignBlockViewerProps {
  blockId: string;
  revisionId: string;
  blockName: string;
  hasBoard: boolean;
}

/**
 * The block's schematic and, when it has one, its board, in the ECAD viewer.
 * A block revision is a library asset: its KiCad files are read directly.
 */
export function DesignBlockViewer({ blockId, revisionId, blockName, hasBoard }: DesignBlockViewerProps) {
  const [requested, setView] = useState<EcadView>("sch");
  const view: EcadView = hasBoard ? requested : "sch";
  return (
    <div className="flex h-full min-h-0 flex-col">
      <Tabs value={view} activationMode="manual" className="shrink-0 border-b px-2">
        <StudioTabsList aria-label="Design block view">
          <StudioTabsTrigger value="sch" className="gap-1.5" onClick={() => setView("sch")}>
            <FileText className="size-3.5" aria-hidden /> Schematic
          </StudioTabsTrigger>
          <StudioTabsTrigger value="pcb" className="gap-1.5" disabled={!hasBoard} onClick={() => setView("pcb")}
            title={hasBoard ? undefined : "This block has no board"}>
            <CircuitBoard className="size-3.5" aria-hidden /> Board
          </StudioTabsTrigger>
        </StudioTabsList>
      </Tabs>
      <div className="relative min-h-0 flex-1">
        <BlockFileView key={`${revisionId}:${view}`} blockId={blockId} revisionId={revisionId} blockName={blockName} view={view} />
      </div>
    </div>
  );
}

function BlockFileView({ blockId, revisionId, blockName, view }: { blockId: string; revisionId: string; blockName: string; view: EcadView }) {
  const kind = view === "sch" ? "schematic" : "board";
  const file = useServerState(
    ["catalog", "design-blocks", blockId, "files", revisionId, kind],
    (signal) => readDesignBlockFile(blockId, revisionId, kind, signal),
  );
  // The ref callback lets go of the element on unmount (attach(null)).
  const [viewer] = useState(() => new EcadViewer(view));
  const sources = useMemo<EcadSource[]>(
    () => (file.data === undefined ? [] : [{ filename: `${blockName}.${view === "sch" ? "kicad_sch" : "kicad_pcb"}`, content: file.data }]),
    [blockName, file.data, view],
  );
  useLayoutEffect(() => {
    viewer.load(`design-block:${revisionId}:${view}`, sources);
  }, [revisionId, sources, view, viewer]);

  if (file.error) return <EmptyState icon={FileText} title={`Could not read the ${kind}: ${file.error.message}`} />;
  return (
    <>
      {file.data === undefined ? <div className="absolute inset-0 z-10 bg-background"><LoadingState label={`Loading the ${kind}`} /></div> : null}
      <ecad-viewer
        ref={viewer.attach}
        style={{ width: "100%", height: "100%" }}
        show-header="false"
        show-selection-panel="false"
        hide-chrome="true"
        source-mode="host"
      />
    </>
  );
}
