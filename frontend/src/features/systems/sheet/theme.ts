/**
 * The colours of the system sheet: KiCad's schematic ones, a little quieter so that names and
 * wires stand out, on off-white paper. The paper is light in both themes, as in KiCad.
 */
export const SCH = {
  paper: "#fbfaf5",
  grid: "#dedbd0",
  worksheet: "#7a2b2b",
  componentBody: "#fffde0",
  sheetBody: "#ffffff",
  outline: "#8a1f1f",
  name: "#134e4a",
  value: "#6b7f7d",
  pinName: "#1d5c58",
  pinNumber: "#a34a4a",
  /** A connector nothing is on. */
  idle: "#a7a294",
  idleName: "#8d9a8c",
  wire: "#15803d",
  link: "#1e2f7a",
  wireName: "#6b2a6b",
  label: "#725600",
  labelBody: "#f6e9bd",
  suggestion: "#3f9c9c",
  brightened: "#d400d4",
  error: "#b91c1c",
  warning: "#b45309",
  select: "#2563eb",
  halo: "rgba(37, 99, 235, 0.22)",
} as const;
