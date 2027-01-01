import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { queueComponentValidation } from "./catalog-client";
import { useCommittedRef } from "@/hooks/use-committed-ref";
import { isAbortError, watchPrismJob, type PrismJobStatus } from "@/lib/jobs";
import type { CatalogComponent } from "@/types/catalog";
import { isCatalogComponent } from "./library-component-guards";

/**
 * Catalog KLC validation is a resumable fenced job. The browser watches the
 * unified job endpoint and must never cancel backend work because a view
 * closed. `retry_wait` is not terminal — `watchPrismJob` keeps polling.
 */

export type CatalogValidationOutcome =
  | { kind: "completed"; component: CatalogComponent }
  | { kind: "completed_without_component"; error: string }
  | { kind: "failed"; error: string }
  | { kind: "cancelled"; message: string };

const MISSING_COMPONENT_ERROR = "Validation did not return an updated component.";

function readErrors(source: unknown): Array<{ error: string }> {
  if (!Array.isArray(source)) return [];
  return source.flatMap((entry) => {
    if (!entry || typeof entry !== "object") return [];
    const error = (entry as { error?: unknown }).error;
    return typeof error === "string" && error ? [{ error }] : [];
  });
}

function jobFailureMessage(job: PrismJobStatus, fallback: string): string {
  return job.error_message || job.message || fallback;
}

export function resolveCatalogValidationResult(job: PrismJobStatus): CatalogValidationOutcome {
  if (job.status === "cancelled") {
    return {
      kind: "cancelled",
      message: jobFailureMessage(job, "KLC validation was cancelled."),
    };
  }
  if (job.status === "failed") {
    return {
      kind: "failed",
      error: jobFailureMessage(job, "KLC validation failed."),
    };
  }

  const component = job.result_metadata?.component;
  if (isCatalogComponent(component)) return { kind: "completed", component };
  return {
    kind: "completed_without_component",
    error: readErrors(job.result_metadata?.errors)[0]?.error || MISSING_COMPONENT_ERROR,
  };
}

export async function watchCatalogValidationJob(
  jobId: string,
  {
    signal,
    intervalMs,
    onUpdate,
  }: {
    signal: AbortSignal;
    intervalMs?: number;
    onUpdate?: (job: PrismJobStatus) => void;
  },
): Promise<CatalogValidationOutcome> {
  const job = await watchPrismJob(jobId, { signal, intervalMs, onUpdate });
  return resolveCatalogValidationResult(job);
}

export function applyCatalogValidationOutcome(outcome: CatalogValidationOutcome): void {
  if (outcome.kind === "failed" || outcome.kind === "completed_without_component") {
    toast.error(outcome.error);
    return;
  }
  if (outcome.kind === "cancelled") {
    toast.warning(outcome.message);
    return;
  }
  if (outcome.component.validation.status === "failed") {
    toast.error("KLC validation found blocking errors.");
    return;
  }
  if (outcome.component.validation.status === "warning") {
    toast.warning("KLC validation completed with warnings.");
    return;
  }
  toast.success("KLC validation passed.");
}

export function useLibraryComponentValidation({
  componentId,
  onRefresh,
  intervalMs,
}: {
  componentId: string;
  onRefresh: () => void;
  intervalMs?: number;
}) {
  const [activeRun, setActiveRun] = useState<{ componentId: string; controller: AbortController } | null>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const runningControllerRef = useRef<AbortController | null>(null);
  const componentIdRef = useCommittedRef(componentId);
  const onRefreshRef = useCommittedRef(onRefresh);

  useEffect(() => {
    const controller = new AbortController();
    controllerRef.current = controller;
    return () => {
      // Close the browser watcher only. The backend job stays resumable.
      controller.abort();
      if (controllerRef.current === controller) controllerRef.current = null;
    };
  }, [componentId]);

  const runValidation = useCallback(async () => {
    const originatingId = componentId;
    const controller = controllerRef.current;
    if (!controller || controller.signal.aborted || runningControllerRef.current === controller) return;
    runningControllerRef.current = controller;
    setActiveRun({ componentId: originatingId, controller });
    try {
      const queued = await queueComponentValidation(originatingId, controller.signal);
      if (controller.signal.aborted || componentIdRef.current !== originatingId) return;
      toast.message("KLC validation started.");
      let lastNotice = "";
      const outcome = await watchCatalogValidationJob(queued.job_id, {
        signal: controller.signal,
        intervalMs,
        onUpdate: (job) => {
          if (controller.signal.aborted || componentIdRef.current !== originatingId) return;
          if (job.status === "completed" || job.status === "failed" || job.status === "cancelled") {
            return;
          }
          const notice = job.message || "KLC validation is still running.";
          if (notice === lastNotice) return;
          lastNotice = notice;
          toast.message(notice);
        },
      });
      if (controller.signal.aborted || componentIdRef.current !== originatingId) return;
      applyCatalogValidationOutcome(outcome);
      if (outcome.kind === "completed") onRefreshRef.current();
    } catch (reason) {
      if (isAbortError(reason) || controller.signal.aborted) return;
      if (componentIdRef.current !== originatingId) return;
      toast.error(reason instanceof Error ? reason.message : String(reason));
    } finally {
      // A late run must not clear a newer component's watcher or busy state.
      if (runningControllerRef.current === controller) {
        runningControllerRef.current = null;
        if (!controller.signal.aborted) setActiveRun(null);
      }
    }
  }, [componentId, componentIdRef, intervalMs, onRefreshRef]);

  return {
    runValidation,
    validationBusy: activeRun?.componentId === componentId && !activeRun.controller.signal.aborted,
  };
}
