/**
 * The schematic colours of the viewer's `kicad_default` theme (ecad-viewer
 * `src/kicanvas/themes/kicad-default.ts`, `schematic`), so the system sheet
 * looks like the schematic tab. The viewer ships as a bundle, so the
 * values are mirrored here; keep them in step with that file.
 */
export const SCH = {
  background: "rgb(194, 194, 194)",
  sheetBackground: "rgb(255, 255, 255)",
  brightened: "rgb(255, 0, 255)",
  bus: "rgb(0, 0, 132)",
  componentBody: "rgb(255, 255, 194)",
  componentOutline: "rgb(132, 0, 0)",
  ercError: "rgba(230, 9, 13, 0.8)",
  ercWarning: "rgba(209, 146, 0, 0.8)",
  fields: "rgb(132, 0, 132)",
  hidden: "rgb(94, 194, 194)",
  junction: "rgb(0, 150, 0)",
  labelHier: "rgb(114, 86, 0)",
  labelLocal: "rgb(15, 15, 15)",
  pin: "rgb(132, 0, 0)",
  pinName: "rgb(0, 100, 100)",
  pinNumber: "rgb(169, 0, 0)",
  reference: "rgb(0, 100, 100)",
  shadow: "rgba(199, 235, 255, 0.8)",
  sheet: "rgb(132, 0, 0)",
  sheetFilename: "rgb(114, 86, 0)",
  sheetName: "rgb(0, 100, 100)",
  value: "rgb(0, 100, 100)",
  wire: "rgb(0, 150, 0)",
  worksheet: "rgb(132, 0, 0)",
} as const;
