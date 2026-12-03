import { useState } from "react";
import { toast } from "sonner";

import { useJobWatcher } from "@/hooks/use-job-watcher";
import { isAbortError, throwIfJobFailed } from "@/lib/jobs";

import { jobArtifactUrl, queueIcd, type IcdFormat } from "./api";

/** Save a finished job's artifact under `filename`. */
function save(jobId: string, filename: string): void {
  const link = document.createElement("a");
  link.href = jobArtifactUrl(jobId);
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
}

function fileSafe(text: string): string {
  return text.replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "") || "system";
}

/**
 * The ICD of a release, or of the shown revision (`release` null): queue the
 * job, wait for it, then save the file. `busy` names the downloads running,
 * as `<release|rev>:<format>`.
 */
export function useIcdDownload(system: { id: string; name: string; revision: number; etag: string }) {
  const watch = useJobWatcher();
  const [busy, setBusy] = useState<ReadonlySet<string>>(new Set());

  const download = async (format: IcdFormat, release: number | null) => {
    const key = `${release ?? "rev"}:${format}`;
    setBusy((current) => new Set([...current, key]));
    try {
      const { job_id: jobId } = await queueIcd(system.id, format, release, system.etag);
      const job = await watch(jobId, { intervalMs: 750, backoff: 1.5, maxIntervalMs: 4000 });
      throwIfJobFailed(job, "The ICD could not be made");
      const edition = release === null ? `rev${system.revision}` : `r${release}`;
      save(jobId, `${fileSafe(system.name)}-ICD-${edition}.${format}`);
    } catch (caught) {
      if (!isAbortError(caught)) toast.error(caught instanceof Error ? caught.message : String(caught));
    } finally {
      setBusy((current) => new Set([...current].filter((k) => k !== key)));
    }
  };

  return { busy, download };
}
