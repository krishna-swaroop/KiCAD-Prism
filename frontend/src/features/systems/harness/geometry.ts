/** Harness item keys and wire insulation colours, shared by the designer views and the inspector. */

/** A harness item's layout key: `harness/item`. */
export function layoutKey(harness: string, item: string): string {
  return `${harness}/${item}`;
}

/** CSS colour names for wire insulation; unknown names fall back to grey. */
const COLOURS: Record<string, string> = {
  black: "#111827", red: "#dc2626", white: "#f8fafc", grey: "#9ca3af", gray: "#9ca3af", yellow: "#facc15",
  orange: "#f97316", green: "#16a34a", blue: "#2563eb", violet: "#7c3aed", purple: "#7c3aed", brown: "#92400e",
  pink: "#ec4899",
};

/** The colour names the inspector offers, in the IEC 60757 order. */
export const WIRE_COLOURS = ["black", "brown", "red", "orange", "yellow", "green", "blue", "violet", "grey", "white", "pink"];

export function insulation(name: string | undefined | null): string {
  return (name && COLOURS[name.toLowerCase()]) || COLOURS.grey;
}

/** True when an insulation colour needs a subtle contrast outline (black on dark canvases, white/yellow on light). */
export function needsOutline(name: string | undefined | null): boolean {
  const key = name?.toLowerCase();
  return key === "black" || key === "white" || key === "yellow";
}

/** High-contrast foreground ink (`#111827` or `#f8fafc`) for text painted on top of an insulation colour. */
export function wireInk(name: string | undefined | null): string {
  const key = name?.toLowerCase();
  if (key === "white" || key === "yellow" || key === "grey" || key === "gray" || key === "orange" || key === "pink") {
    return "#111827";
  }
  return "#f8fafc";
}
