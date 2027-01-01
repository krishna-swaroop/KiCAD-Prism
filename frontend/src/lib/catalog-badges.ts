import type { AvailabilityState, CatalogValidationStatus, WorkflowStage } from "@/types/catalog";

type BadgeVariant = "default" | "secondary" | "destructive" | "success" | "warning" | "info" | "outline";

/**
 * Semantic colour for the catalog's state columns.
 *
 * These live in one place so the catalog, release queue, and component views can
 * never disagree about what a stage looks like. The variants map onto existing
 * theme tokens rather than literal colours, so they follow light and dark themes.
 *
 * The scheme is deliberately not "one colour per value": neutral means nothing is
 * owed, amber means someone is owed an action, red means something is wrong. That
 * way a long catalog page can be scanned for problems rather than read.
 *
 * Neutral is the filled "secondary" badge, never "outline": an outlined chip reads
 * as a button.
 */

export const AVAILABILITY_BADGE_VARIANT: Record<AvailabilityState, BadgeVariant> = {
  place_ready: "success",
  files_partial: "warning",
  metadata_only: "secondary",
};

export const WORKFLOW_BADGE_VARIANT: Record<WorkflowStage, BadgeVariant> = {
  open: "secondary",
  in_progress: "info",
  qa_review: "warning",
  done: "success",
  released: "default",
  archived: "secondary",
};

export const VALIDATION_BADGE_VARIANT: Record<CatalogValidationStatus, BadgeVariant> = {
  passed: "success",
  warning: "warning",
  failed: "destructive",
  skipped: "secondary",
  not_run: "secondary",
};

export const WORKFLOW_BADGE_TITLE: Record<WorkflowStage, string> = {
  open: "Not started",
  in_progress: "Being worked on",
  qa_review: "Waiting for a QA reviewer",
  done: "Approved, not yet released",
  released: "Released to the library",
  archived: "Retired from the library",
};

export const WORKFLOW_LABELS: Record<WorkflowStage, string> = {
  open: "Open",
  in_progress: "In progress",
  qa_review: "QA review",
  done: "Approved",
  released: "Released",
  archived: "Archived",
};

export const AVAILABILITY_LABELS: Record<AvailabilityState, string> = {
  place_ready: "CAD complete",
  files_partial: "Files partial",
  metadata_only: "Metadata only",
};

export const VALIDATION_LABELS: Record<CatalogValidationStatus, string> = {
  passed: "Passed",
  warning: "Warnings",
  failed: "Failed",
  skipped: "Skipped",
  not_run: "Not run",
};

/** Validation labels for places that do not already say "validation". */
export const KLC_VALIDATION_LABELS: Record<CatalogValidationStatus, string> = {
  passed: "KLC passed",
  warning: "KLC warnings",
  failed: "KLC failed",
  skipped: "KLC skipped",
  not_run: "KLC not run",
};

export const AVAILABILITY_BADGE_TITLE: Record<AvailabilityState, string> = {
  place_ready: "Symbol and footprint attached, ready to place",
  files_partial: "Some CAD assets are missing",
  metadata_only: "No CAD assets attached yet",
};

export const VALIDATION_BADGE_TITLE: Record<CatalogValidationStatus, string> = {
  passed: "KiCad Library Convention checks passed",
  warning: "KLC checks raised warnings",
  failed: "KLC checks failed",
  skipped: "KLC checks were skipped",
  not_run: "KLC checks have not been run",
};
