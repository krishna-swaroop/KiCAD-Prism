import type { ReactNode } from "react";
import { toast } from "sonner";

import { Input } from "@/components/ui/input";
import { ResizablePanel } from "@/components/ui/resizable-panel";

/** Shared right-hand inspector rail shell across SystemProperties, TracePanel, and HarnessInspector. */
export function SystemRail({ title, headerExtra, ariaLabel, bodyClassName = "min-h-0 flex-1 space-y-4 overflow-y-auto p-3", children }: {
  title: ReactNode; headerExtra?: ReactNode; ariaLabel?: string; bodyClassName?: string; children: ReactNode;
}) {
  return (
    <ResizablePanel side="right" storageKey="prism.systems.railWidth" defaultWidth={320} minWidth={280} maxWidth={640} className="bg-card">
      <aside className="flex min-h-0 flex-1 flex-col" aria-label={ariaLabel}>
        <div className="flex h-10 shrink-0 items-center justify-between gap-2 border-b px-3 text-sm font-semibold">
          <div className="flex min-w-0 flex-1 items-center gap-2 truncate">{title}</div>
          {headerExtra}
        </div>
        <div className={bodyClassName}>{children}</div>
      </aside>
    </ResizablePanel>
  );
}

/** Shared section heading inside System Builder rails. */
export function RailHeading({ children }: { children: ReactNode }) {
  return <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{children}</h3>;
}

/**
 * Uncontrolled commit-on-Enter/blur input: resets cleanly on Escape or external
 * value changes via `key={value}`, avoiding stale draft state.
 */
export function CommitInput({ value, onCommit, placeholder, ariaLabel, disabled, className = "h-7 text-xs", trim = true, type }: {
  value: string; onCommit: (next: string) => void; placeholder?: string; ariaLabel?: string;
  disabled?: boolean; className?: string; trim?: boolean; type?: string;
}) {
  const commit = (raw: string) => {
    const next = trim ? raw.trim() : raw;
    if (next !== value) onCommit(next);
  };
  return (
    <Input
      key={value}
      type={type}
      defaultValue={value}
      placeholder={placeholder}
      aria-label={ariaLabel}
      disabled={disabled}
      className={className}
      onBlur={(e) => commit(e.currentTarget.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter") { commit(e.currentTarget.value); e.currentTarget.blur(); }
        if (e.key === "Escape") { e.currentTarget.value = value; e.currentTarget.blur(); }
      }}
    />
  );
}

/** Bare net name after the last sheet/occurrence delimiter (`/` or `#`). */
export function shortNet(net: string | null | undefined): string {
  if (!net) return "";
  return net.slice(Math.max(net.lastIndexOf("/"), net.lastIndexOf("#")) + 1);
}

/** Whether a pin is marked Do-Not-Connect (no_connect / DNC). */
export function isDncPin(pin: { type?: string | null; name?: string | null }): boolean {
  return pin.type === "no_connect" || /^(dnc|nc)$/i.test(pin.name?.trim() ?? "");
}

/** Backoff polling configuration shared by System ICD and Harness Drawing jobs. */
export const JOB_POLL_OPTIONS = { intervalMs: 750, backoff: 1.5, maxIntervalMs: 4000 } as const;

/** Filename-safe slug fallback for downloaded artifacts. */
export function fileSafe(text: string, fallback = "system"): string {
  return text.replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "") || fallback;
}

/** Trigger a browser file download and toast confirmation. */
export function triggerDownload(href: string, filename: string, toastId?: string | number): void {
  const link = document.createElement("a");
  link.href = href;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  toast.success(filename, { id: toastId });
}
