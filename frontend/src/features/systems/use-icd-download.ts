import { useState } from "react";
import { toast } from "sonner";

import { useJobWatcher } from "@/hooks/use-job-watcher";
import { fetchBlob } from "@/lib/api";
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
  toast.success(filename);
}

/** A PDF ICD shown in the app: its title and a blob URL to revoke when closed. */
export interface IcdPreview { title: string; url: string }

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
  const [preview, setPreview] = useState<IcdPreview | null>(null);

  const closePreview = () => {
    if (preview) URL.revokeObjectURL(preview.url);
    setPreview(null);
  };

  /** Make the ICD, then save it, or with `show`, open the PDF in the app. */
  const download = async (format: IcdFormat, release: number | null, show = false) => {
    const key = `${release ?? "rev"}:${show ? "preview" : format}`;
    setBusy((current) => new Set([...current, key]));
    try {
      const { job_id: jobId } = await queueIcd(system.id, format, release, system.etag);
      const job = await watch(jobId, { intervalMs: 750, backoff: 1.5, maxIntervalMs: 4000 });
      throwIfJobFailed(job, "The ICD could not be made");
      const edition = release === null ? `rev${system.revision}` : `r${release}`;
      const filename = `${fileSafe(system.name)}-ICD-${edition}.${format}`;
      if (show) {
        const blob = await fetchBlob(jobArtifactUrl(jobId));
        const url = URL.createObjectURL(new Blob([blob], { type: "application/pdf" }));
        setPreview((current) => {
          if (current) URL.revokeObjectURL(current.url);
          return { title: filename, url };
        });
      } else save(jobId, filename);
    } catch (caught) {
      if (!isAbortError(caught)) toast.error(caught instanceof Error ? caught.message : String(caught));
    } finally {
      setBusy((current) => new Set([...current].filter((k) => k !== key)));
    }
  };

  return { busy, download, preview, closePreview };
}
