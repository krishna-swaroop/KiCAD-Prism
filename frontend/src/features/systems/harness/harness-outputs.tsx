import { useState } from "react";
import { Download } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useJobWatcher } from "@/hooks/use-job-watcher";
import { isAbortError, throwIfJobFailed } from "@/lib/jobs";

import { harnessCsvUrl, harnessNxUrl, jobArtifactUrl, queueHarnessDrawing, type DrawingOptions, type SystemRecord } from "../api";
import { fileSafe, JOB_POLL_OPTIONS, triggerDownload } from "../systems-ui";
import { DrawingDialog, type DrawingNet } from "./drawing-dialog";

/** A harness's outputs at the shown revision (PHASE2-DESIGN §5): wire list and BOM CSV, drawing PDF, NX exchange zip. */
export function HarnessOutputs({ record, harness, nets }: {
  record: SystemRecord; harness: { id: string; name: string }; nets: DrawingNet[];
}) {
  const watch = useJobWatcher();
  const [busy, setBusy] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const stem = `${fileSafe(record.name, "harness")}-${fileSafe(harness.name, "harness")}-rev${record.revision}`;

  const drawing = async (options: DrawingOptions) => {
    setChoosing(false);
    setBusy(true);
    const id = toast.loading("Drawing PDF");
    try {
      const { job_id: jobId } = await queueHarnessDrawing(record.id, harness.id, null, record.etag, options);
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
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5" disabled={busy}>
          <Download className="h-4 w-4" />
          Outputs
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => triggerDownload(harnessCsvUrl(record.id, harness.id, "wirelist"), `${stem}-wirelist.csv`)}>
          Wire list CSV
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => triggerDownload(harnessCsvUrl(record.id, harness.id, "bom"), `${stem}-bom.csv`)}>
          BOM CSV
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => setChoosing(true)}>Drawing PDF…</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => triggerDownload(harnessNxUrl(record.id, harness.id), `${stem}-nx.zip`)}>
          Export for NX
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
    </>
  );
}
