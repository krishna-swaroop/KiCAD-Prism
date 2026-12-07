import { useEffect, useState } from "react";
import { Download, Eye, GitCompareArrows, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

import { eaitPackageUrl, firmwareManifestUrl, type IcdFormat, type SystemRelease } from "./api";
import { SystemDiffDialog } from "./system-diff-dialog";
import type { IcdPreview } from "./use-icd-download";

function IcdButtons({ edition, busy, onDownload }: {
  edition: number | null;
  busy: ReadonlySet<string>;
  onDownload: (format: IcdFormat, release: number | null, show?: boolean) => void;
}) {
  const previewing = busy.has(`${edition ?? "rev"}:preview`);
  return (
    <span className="flex shrink-0 gap-1">
      <Button variant="outline" size="xs" className="gap-1" disabled={previewing} title="Preview ICD"
        aria-label="Preview ICD" onClick={() => onDownload("pdf", edition, true)}>
        {previewing ? <Loader2 className="h-3 w-3 animate-spin" /> : <Eye className="h-3 w-3" />}
      </Button>
      {(["pdf", "csv"] as const).map((format) => {
        const running = busy.has(`${edition ?? "rev"}:${format}`);
        return (
          <Button key={format} variant="outline" size="xs" className="gap-1 uppercase" disabled={running}
            title={`ICD ${format.toUpperCase()}`} onClick={() => onDownload(format, edition)}>
            {running ? <Loader2 className="h-3 w-3 animate-spin" /> : <Download className="h-3 w-3" />}
            {format}
          </Button>
        );
      })}
    </span>
  );
}

interface SystemReleasesProps {
  systemId?: string;
  revision: number;
  releases: SystemRelease[] | undefined;
  busy: ReadonlySet<string>;
  onDownload: (format: IcdFormat, release: number | null, show?: boolean) => void;
  preview: IcdPreview | null;
  onClosePreview: () => void;
}

/** The ICD PDF shown in the app. */
function IcdPreviewDialog({ preview, onClose }: { preview: IcdPreview; onClose: () => void }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    const objectUrl = URL.createObjectURL(preview.pdf);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [preview.pdf]);
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="flex h-[90vh] max-w-5xl flex-col">
        <DialogHeader><DialogTitle className="truncate font-mono text-sm">{preview.title}</DialogTitle></DialogHeader>
        {/* react-doctor-disable-next-line react-doctor/iframe-missing-sandbox - unsandboxed by design: Chromium never loads its PDF viewer in a sandboxed frame, and src is a same-origin blob of the ICD PDF */}
        {url ? <iframe title={preview.title} src={url} className="min-h-0 w-full flex-1 border bg-preview-surface" /> : null}
      </DialogContent>
    </Dialog>
  );
}

function PackageLinks({ systemId, edition }: { systemId?: string; edition: number | null }) {
  if (!systemId) return null;
  return (
    <span className="flex shrink-0 gap-1">
      <Button variant="outline" size="xs" className="gap-1" title="EAIT Ring-Out / Safe-to-Mate PDF" asChild>
        <a href={eaitPackageUrl(systemId, "pdf", edition)} download>
          <Download className="h-3 w-3" />
          EAIT
        </a>
      </Button>
      <Button variant="outline" size="xs" className="gap-1" title="Firmware Hardware Manifest JSON" asChild>
        <a href={firmwareManifestUrl(systemId, edition)} download={`${systemId}${edition ? `-r${edition}` : ""}-firmware-manifest.json`}>
          <Download className="h-3 w-3" />
          FW
        </a>
      </Button>
    </span>
  );
}

/** The ICD of the shown revision, and every release (newest first) with its ICD, EAIT, and Firmware packages. */
export function SystemReleases({ systemId, revision, releases, busy, onDownload, preview, onClosePreview }: SystemReleasesProps) {
  const [diffBase, setDiffBase] = useState<string | null>(null);
  return (
    <section className="space-y-1.5" aria-label="Releases">
      {preview ? <IcdPreviewDialog preview={preview} onClose={onClosePreview} /> : null}
      {diffBase && systemId ? (
        <SystemDiffDialog systemId={systemId} initialBase={diffBase} releases={releases ?? []}
          onClose={() => setDiffBase(null)} />
      ) : null}
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Packages &amp; ICD</h3>
      <div className="flex flex-wrap items-center justify-between gap-1.5 py-1 text-xs">
        <span>{`rev ${revision}`}</span>
        <span className="flex flex-wrap items-center gap-1">
          <IcdButtons edition={null} busy={busy} onDownload={onDownload} />
          <PackageLinks systemId={systemId} edition={null} />
        </span>
      </div>
      <h3 className="pt-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {`Releases · ${releases?.length ?? "—"}`}
      </h3>
      <ul className="divide-y">
        {(releases ?? []).map((release) => (
          <li key={release.number} className="flex flex-wrap items-center justify-between gap-2 py-1.5 text-xs">
            <span className="min-w-0">
              <span className="font-medium">{`r${release.number}`}</span>
              {release.label ? <span className="ml-1.5">{release.label}</span> : null}
              <span className="block truncate text-muted-foreground" title={release.releasedBy}>
                {`rev ${release.revision ?? "—"} · ${release.releasedAt.slice(0, 10)} · ${release.releasedBy}`}
              </span>
            </span>
            <span className="flex flex-wrap shrink-0 items-center gap-1">
              {systemId ? (
                <Button variant="outline" size="xs" className="gap-1" title={`Diff r${release.number} vs working`}
                  aria-label={`Diff r${release.number}`} onClick={() => setDiffBase(String(release.number))}>
                  <GitCompareArrows className="h-3 w-3" />
                </Button>
              ) : null}
              <IcdButtons edition={release.number} busy={busy} onDownload={onDownload} />
              <PackageLinks systemId={systemId} edition={release.number} />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
