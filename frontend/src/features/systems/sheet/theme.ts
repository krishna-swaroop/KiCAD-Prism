/**
 * KiCad's classic schematic colours, on its paper. What nothing is on is a paler shade of its own
 * colour, so that names in use and wires stand out. The paper is light in both themes, as in KiCad.
 */
export const SCH = {
  paper: "#f5f4ef",
  grid: "#d3d1c8",
  worksheet: "#840000",
  componentBody: "#ffffc2",
  sheetBody: "#ffffff",
  outline: "#840000",
  name: "#006464",
  value: "#006464",
  pinName: "#006464",
  pinNumber: "#a90000",
  /** A connector nothing is on. */
  idle: "#c08a8a",
  idleName: "#5f9a9a",
  wire: "#009600",
  link: "#000084",
  wireName: "#0f0f0f",
  label: "#725600",
  labelBody: "#f5f4ef",
  suggestion: "#3f9c9c",
  brightened: "#ff00ff",
  error: "#c8090d",
  warning: "#b47a00",
  select: "#2563eb",
  halo: "rgba(37, 99, 235, 0.22)",
} as const;
