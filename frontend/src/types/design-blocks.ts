import type { WorkflowStage } from "@/types/catalog";

/** How a part of a design block links to the catalog (`/api/catalog/design-blocks`). */
/** The catalog placement statuses (``placement_status``), and a symbol no component matched. */
export type DesignBlockPartStatus =
  | "current"
  | "update_available"
  | "unreleased"
  | "retired"
  | "unknown_revision"
  | "unknown_component"
  | "not_in_catalog";

export interface DesignBlockPart {
  reference: string;
  symbol_uuid: string;
  lib_id: string;
  component_id: string;
  catalog_revision_id: string;
  basis: string;
  component_name: string;
  component_mpn: string;
  status: DesignBlockPartStatus;
}

export interface DesignBlockRevision {
  id: string;
  version: number;
  parent_revision_id: string;
  change_summary: string;
  workflow_stage: WorkflowStage;
  description: string;
  keywords: string;
  fields: Record<string, string>;
  has_board: boolean;
  schematic_sha256: string;
  board_sha256: string;
  manifest_hash: string;
  created_by: string;
  created_at: string;
  parts?: DesignBlockPart[] | null;
}

export interface DesignBlock {
  id: string;
  library: string;
  name: string;
  kicad_lib_id: string;
  released_revision_id: string;
  created_by: string;
  created_at: string;
  updated_at: string;
  etag: string;
  current_revision: DesignBlockRevision;
}

export interface DesignBlockSummary {
  id: string;
  library: string;
  name: string;
  kicad_lib_id: string;
  current_revision_id: string;
  released_revision_id: string;
  version: number;
  workflow_stage: WorkflowStage;
  description: string;
  keywords: string;
  has_board: boolean;
  updated_at: string;
}

export interface DesignBlockPage {
  items: DesignBlockSummary[];
  total: number;
}

export interface DesignBlockAuditEvent {
  id: string;
  sequence: number;
  revision_id: string;
  event_type: string;
  actor: string;
  details: Record<string, unknown>;
  previous_hash: string;
  event_hash: string;
  created_at: string;
}

export interface DesignBlockProjectUse {
  project_id: string;
  project_name: string;
  commit: string;
  scanned_at: string;
  documents: string[];
  groups: number;
}

export interface ComponentBlockUse {
  id: string;
  library: string;
  name: string;
  version: number;
  release_status: WorkflowStage;
  reference: string;
}

export type DesignBlockFileKind = "schematic" | "board" | "metadata";
