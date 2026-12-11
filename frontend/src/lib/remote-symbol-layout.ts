/** The Remote Symbol panel layout shared by the KiCad panel and Settings. */

export type PanelLevelMode = "browse" | "filter" | "off";
export type PanelLevelDisplay = "list" | "buttons" | "dropdown";
export type PanelFilterKey = "kind" | "mounting" | "size";

export interface PanelLevel {
  mode: PanelLevelMode;
  label: string;
  display: PanelLevelDisplay;
  show_counts?: boolean;
  sort?: "name" | "count";
}

export interface PanelFilterDefinition {
  key: string;
  label: string;
  /** An existing field: ``category``, ``package_name`` or ``extra_fields.<key>``. */
  source: string;
  display: PanelLevelDisplay;
}

export interface PanelLayout {
  version: number;
  levels: {
    family: PanelLevel;
    kind: PanelLevel;
    mounting: PanelLevel;
    size: PanelLevel;
  };
  filters: PanelFilterDefinition[];
  order: string[];
}

export interface PanelPreset {
  name: string;
  layout: PanelLayout;
  /** Empty or omitted means every role sees the preset. */
  roles?: string[];
}

export interface PanelLayoutDocument {
  version: number;
  active: string;
  presets: PanelPreset[];
}

export const LAYOUT_LEVEL_KEYS = ["family", "kind", "mounting", "size"] as const;

export const LAYOUT_MODES: Record<(typeof LAYOUT_LEVEL_KEYS)[number], PanelLevelMode[]> = {
  family: ["browse"],
  kind: ["browse", "filter", "off"],
  mounting: ["filter", "off"],
  size: ["filter", "off"],
};

export const LAYOUT_DISPLAYS: Record<
  (typeof LAYOUT_LEVEL_KEYS)[number],
  PanelLevelDisplay[]
> = {
  family: ["list"],
  kind: ["list"],
  mounting: ["buttons", "dropdown"],
  size: ["buttons", "dropdown"],
};

export const DEFAULT_PANEL_LAYOUT: PanelLayout = {
  version: 3,
  levels: {
    family: { mode: "browse", label: "Category", display: "list" },
    kind: {
      mode: "browse",
      label: "Kind",
      display: "list",
      show_counts: true,
      sort: "count",
    },
    mounting: { mode: "filter", label: "Mounting", display: "buttons" },
    size: { mode: "filter", label: "Size", display: "buttons" },
  },
  filters: [],
  order: ["kind", "mounting", "size"],
};

export const DEFAULT_PANEL_LAYOUT_DOC: PanelLayoutDocument = {
  version: 3,
  active: "Default",
  presets: [{ name: "Default", layout: DEFAULT_PANEL_LAYOUT }],
};
