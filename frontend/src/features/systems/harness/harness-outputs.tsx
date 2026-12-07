import { useState } from "react";
import { Check, Download } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useJobWatcher } from "@/hooks/use-job-watcher";
import { isAbortError, throwIfJobFailed } from "@/lib/jobs";

import {
  harnessCsvUrl, harnessNxUrl, jobArtifactUrl, listReleases, queueHarnessDrawing,
  type DrawingOptions, type SystemRecord, type SystemRelease,
} from "../api";
import { fileSafe, JOB_POLL_OPTIONS, triggerDownload } from "../systems-ui";
import { DrawingDialog, type DrawingNet } from "./drawing-dialog";

/** A harness's outputs at the working revision or a frozen release (PHASE2-DESIGN §5): wire list/BOM CSV, drawing PDF, NX zip. */
export function HarnessOutputs({ record, harness, nets }: {
  record: SystemRecord; harness: { id: string; name: string }; nets: DrawingNet[];
}) {
  const watch = useJobWatcher();
  const [busy, setBusy] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [releases, setReleases] = useState<SystemRelease[]>([]);
  const [selectedRelease, setSelectedRelease] = useState<number | null>(null);
  const versionTag = selectedRelease !== null ? `r${selectedRelease}` : `rev${record.revision}`;
  const stem = `${fileSafe(record.name, "harness")}-${fileSafe(harness.name, "harness")}-${versionTag}`;

  const loadReleases = async () => {
    try {
      const page = await listReleases(record.id);
      setReleases(page.items);
    } catch {
      // Non-fatal: working-revision outputs remain available.
    }
  };

  const drawing = async (options: DrawingOptions) => {
    setChoosing(false);
    setBusy(true);
    const id = toast.loading(selectedRelease !== null ? `Drawing PDF (r${selectedRelease})` : "Drawing PDF");
    try {
      const etag = selectedRelease === null ? record.etag : undefined;
      const { job_id: jobId } = await queueHarnessDrawing(record.id, harness.id, selectedRelease, etag, options);
      const job = await watch(jobId, JOB_POLL_OPTIONS);
      throwIfJobFailed(job, "The drawing could not be made");
      triggerDownload(jobArtifactUrl(jobId), `${stem}-drawing.pdf`, id);
    } catch (caught) {
      if (isAbortError(caught)) toast.dismiss(id);
      else toast.error(caught instanceof Error ? caught.message : String(caught), { id });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
    {choosing ? <DrawingDialog open nets={nets} onOpenChange={setChoosing} onMake={(options) => void drawing(options)} /> : null}
    <DropdownMenu onOpenChange={(open) => { if (open) void loadReleases(); }}>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5" disabled={busy}>
          <Download className="h-4 w-4" />
          {selectedRelease !== null ? `Outputs · r${selectedRelease}` : "Outputs"}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        {releases.length > 0 ? (
          <>
            <DropdownMenuLabel className="text-[11px] font-normal text-muted-foreground">Source edition</DropdownMenuLabel>
            <DropdownMenuItem onSelect={(event) => { event.preventDefault(); setSelectedRelease(null); }}>
              <Check className={`mr-1.5 h-3.5 w-3.5 ${selectedRelease === null ? "opacity-100" : "opacity-0"}`} />
              Working rev {record.revision} (draft)
            </DropdownMenuItem>
            {releases.slice(0, 6).map((rel) => (
              <DropdownMenuItem key={rel.number} onSelect={(event) => { event.preventDefault(); setSelectedRelease(rel.number); }}>
                <Check className={`mr-1.5 h-3.5 w-3.5 ${selectedRelease === rel.number ? "opacity-100" : "opacity-0"}`} />
                <span className="truncate">Release {rel.number}{rel.label ? ` · ${rel.label}` : ""}</span>
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
          </>
        ) : null}
        <DropdownMenuItem onSelect={() => triggerDownload(harnessCsvUrl(record.id, harness.id, "wirelist", selectedRelease), `${stem}-wirelist.csv`)}>
          Wire list CSV
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => triggerDownload(harnessCsvUrl(record.id, harness.id, "bom", selectedRelease), `${stem}-bom.csv`)}>
          BOM CSV
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => setChoosing(true)}>Drawing PDF…</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => triggerDownload(harnessNxUrl(record.id, harness.id, selectedRelease), `${stem}-nx.zip`)}>
          Export for NX
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
    </>
  );
}
