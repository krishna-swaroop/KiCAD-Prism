import { Download, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";

import type { IcdFormat, SystemRelease } from "./api";

function IcdButtons({ edition, busy, onDownload }: {
  edition: number | null;
  busy: ReadonlySet<string>;
  onDownload: (format: IcdFormat, release: number | null) => void;
}) {
  return (
    <span className="flex shrink-0 gap-1">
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
  revision: number;
  releases: SystemRelease[] | undefined;
  busy: ReadonlySet<string>;
  onDownload: (format: IcdFormat, release: number | null) => void;
}

/** The ICD of the shown revision, and every release (newest first) with its ICD. */
export function SystemReleases({ revision, releases, busy, onDownload }: SystemReleasesProps) {
  return (
    <section className="space-y-1.5" aria-label="Releases">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">ICD</h3>
      <div className="flex items-center justify-between gap-2 py-1 text-xs">
        <span>{`rev ${revision}`}</span>
        <IcdButtons edition={null} busy={busy} onDownload={onDownload} />
      </div>
      <h3 className="pt-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {`Releases · ${releases?.length ?? "—"}`}
      </h3>
      <ul className="divide-y">
        {(releases ?? []).map((release) => (
          <li key={release.number} className="flex items-center justify-between gap-2 py-1.5 text-xs">
            <span className="min-w-0">
              <span className="font-medium">{`r${release.number}`}</span>
              {release.label ? <span className="ml-1.5">{release.label}</span> : null}
              <span className="block truncate text-muted-foreground" title={release.releasedBy}>
                {`rev ${release.revision ?? "—"} · ${release.releasedAt.slice(0, 10)} · ${release.releasedBy}`}
              </span>
            </span>
            <IcdButtons edition={release.number} busy={busy} onDownload={onDownload} />
          </li>
        ))}
      </ul>
    </section>
  );
}
