/** The Remote Symbol panel layout shared by the KiCad panel and Settings. */

export type PanelLevelMode = "browse" | "filter" | "off";

export interface PanelLevel {
  mode: PanelLevelMode;
  label: string;
}

export interface PanelLayout {
  version: number;
  levels: {
    family: PanelLevel;
    kind: PanelLevel;
    mounting: PanelLevel;
    size: PanelLevel;
  };
}

export const LAYOUT_LEVEL_KEYS = ["family", "kind", "mounting", "size"] as const;

export const LAYOUT_MODES: Record<(typeof LAYOUT_LEVEL_KEYS)[number], PanelLevelMode[]> = {
  family: ["browse"],
  kind: ["browse", "filter", "off"],
  mounting: ["filter", "off"],
  size: ["filter", "off"],
};

export const DEFAULT_PANEL_LAYOUT: PanelLayout = {
  version: 1,
  levels: {
    family: { mode: "browse", label: "Category" },
    kind: { mode: "browse", label: "Kind" },
    mounting: { mode: "filter", label: "Mounting" },
    size: { mode: "filter", label: "Size" },
  },
};
