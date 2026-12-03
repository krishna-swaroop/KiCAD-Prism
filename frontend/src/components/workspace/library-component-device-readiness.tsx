import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, ChevronRight, XCircle } from "lucide-react";

import { getDeviceInterface } from "./catalog-client";

export interface DeviceFinding {
  code: string;
  severity: "error" | "warning";
  connector: string | null;
  message: string;
}

export interface DeviceConnector {
  name: string;
  part: string;
  matingParts: string[];
  pins: Array<{ number: string; pin: string; name: string; type: string }>;
}

/** A part's System Builder device interface and its readiness findings (scope §9). */
export interface DeviceInterface {
  componentId: string;
  revisionId: string;
  isDevice: boolean;
  interface: { connectors: DeviceConnector[] } | null;
  findings: DeviceFinding[];
  errorCount: number;
  warningCount: number;
}

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

/**
 * The "System device" row of Release readiness. Shown only for a part whose
 * symbol declares `Prism.<conn>.*` fields; errors block the release.
 */
export function SystemDeviceEvidence({ componentId, revisionId }: { componentId: string; revisionId: string }) {
  const [device, setDevice] = useState<DeviceInterface | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    getDeviceInterface(componentId, revisionId, controller.signal)
      .then((body) => !controller.signal.aborted && setDevice(body))
      .catch(() => !controller.signal.aborted && setDevice(null));
    return () => controller.abort();
  }, [componentId, revisionId]);

  if (!device?.isDevice || device.revisionId !== revisionId) return null;
  const connectors = device.interface?.connectors ?? [];
  const passed = device.errorCount === 0;
  return (
    <details className="group py-3 first:pt-0 last:pb-0">
      <summary className="flex cursor-pointer list-none items-start gap-3 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        {passed ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium">System device</p>
          <p className="text-xs text-muted-foreground">
            {plural(connectors.length, "connector")} · {plural(device.errorCount, "error")} · {plural(device.warningCount, "warning")}
          </p>
        </div>
        <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-90" />
      </summary>
      <div className="mt-3 divide-y border-t text-xs">
        {connectors.map((connector) => (
          <div key={connector.name} className="flex h-8 items-center gap-2">
            <span className="w-12 shrink-0 font-mono font-medium">{connector.name}</span>
            <span className="min-w-0 flex-1 truncate">{connector.part || "—"}</span>
            <span className="hidden min-w-0 flex-1 truncate text-muted-foreground sm:inline">{connector.matingParts.join(", ")}</span>
            <span className="w-14 shrink-0 text-right tabular-nums text-muted-foreground">{plural(connector.pins.length, "pin")}</span>
          </div>
        ))}
        {device.findings.map((finding) => (
          <div key={`${finding.code}|${finding.connector ?? ""}|${finding.message}`} className="flex items-start gap-2 py-2">
            {finding.severity === "error"
              ? <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-destructive" aria-label="Error" />
              : <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-label="Warning" />}
            {finding.connector ? <span className="w-12 shrink-0 font-mono">{finding.connector}</span> : null}
            <span className="min-w-0 flex-1">{finding.message}</span>
            <span className="hidden shrink-0 font-mono text-muted-foreground sm:inline">{finding.code}</span>
          </div>
        ))}
      </div>
    </details>
  );
}
