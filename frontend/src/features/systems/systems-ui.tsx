import { PanelRightClose, PanelRightOpen } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ResizablePanel } from "@/components/ui/resizable-panel";

const RAIL_COLLAPSED_KEY = "prism.systems.railCollapsed";

function readRailCollapsed(): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(RAIL_COLLAPSED_KEY) === "1";
}

/** Shared right-hand inspector rail shell across SystemProperties, TracePanel, and HarnessInspector. */
export function SystemRail({ title, headerExtra, ariaLabel, bodyClassName = "min-h-0 flex-1 space-y-4 overflow-y-auto p-3", children }: {
  title: ReactNode; headerExtra?: ReactNode; ariaLabel?: string; bodyClassName?: string; children: ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(readRailCollapsed);
  const toggle = () => {
    const next = !collapsed;
    if (typeof window !== "undefined") window.localStorage.setItem(RAIL_COLLAPSED_KEY, next ? "1" : "0");
    setCollapsed(next);
  };
  if (collapsed) {
    return (
      <div className="flex h-full shrink-0 flex-col items-center border-l bg-card py-2">
        <Button variant="ghost" size="icon-sm" title={`Show ${ariaLabel ?? "inspector"}`}
          aria-label={`Show ${ariaLabel ?? "inspector"}`} onClick={toggle}>
          <PanelRightOpen className="h-4 w-4" />
        </Button>
      </div>
    );
  }
  return (
    <ResizablePanel side="right" storageKey="prism.systems.railWidth" defaultWidth={320} minWidth={260} maxWidth={640}
      aria-label={ariaLabel} className="bg-card">
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="flex h-10 shrink-0 items-center justify-between gap-1.5 border-b px-3 text-sm font-semibold">
          <div className="flex min-w-0 flex-1 items-center gap-2 truncate">{title}</div>
          {headerExtra}
          <Button variant="ghost" size="icon-sm" className="shrink-0" title={`Collapse ${ariaLabel ?? "inspector"}`}
            aria-label={`Collapse ${ariaLabel ?? "inspector"}`} onClick={toggle}>
            <PanelRightClose className="h-4 w-4" />
          </Button>
        </div>
        <div className={bodyClassName}>{children}</div>
      </div>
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
