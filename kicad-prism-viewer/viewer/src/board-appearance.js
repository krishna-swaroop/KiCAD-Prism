import { FINISH_COLORS } from "./bundle-geometry.js";

// How the assembled board looks: solder mask, silkscreen and surface finish.
// The board's own values come from the `stackup` projection; a reader may
// preview KiCad's other choices over them (`setBoardAppearance`). An override
// is view state only: it is never written to the board or its bundle.
//
// The names are KiCad's stackup choices, in its order
// (pcbnew/board_stackup_manager/stackup_predefined_prms.cpp: gbrjobColors,
// copperFinishType), without "Not specified" and "User defined". The
// silkscreen and finish RGB are its 3D viewer's
// (3d-viewer/3d_canvas/board_adapter.cpp: g_SilkColors, g_FinishColors).
// Both read at KiCad 9.0.9.1; unchanged at 26c2468939 (10.99).

// Gold alone is not KiCad's (178, 156, 0): with no blue in it, it turns lime
// under this viewer's light. Gold finishes keep the viewer's own.

// Names as KiCad writes them -> 8-bit RGB.
const SILK_RGB = {
  Green: [20, 51, 36],
  Red: [181, 19, 21],
  Blue: [2, 59, 162],
  Purple: [32, 2, 53],
  Black: [11, 11, 11],
  White: [245, 245, 245],
  Yellow: [194, 195, 0],
};
const FINISH_RGB = {
  copper: [184, 115, 50],
  silver: [213, 213, 213],
  tin: [160, 160, 160],
};

/** What each part of the board can be previewed as. "None" is no choice: KiCad gives it no colour of its own. */
export const APPEARANCE_PRESETS = Object.freeze({
  soldermask: Object.freeze(Object.keys(SILK_RGB)),
  silkscreen: Object.freeze(Object.keys(SILK_RGB)),
  finish: Object.freeze([
    "ENIG", "ENEPIG", "HAL SnPb", "HAL lead-free", "Hard gold", "Immersion tin",
    "Immersion nickel", "Immersion silver", "Immersion gold", "HT_OSP", "OSP",
  ]),
});

// The mesh compiler's mask and paste looks (topology_compiler/board_looks.py): linear RGBA.
const MASK_LOOKS = {
  green: [0.06, 0.16, 0.11, 0.83],
  red: [0.52, 0.05, 0.05, 0.83],
  blue: [0.05, 0.12, 0.42, 0.83],
  black: [0.05, 0.05, 0.05, 0.85],
  white: [0.9, 0.9, 0.9, 0.83],
  purple: [0.3, 0.1, 0.4, 0.83],
  yellow: [0.7, 0.62, 0.1, 0.83],
};
const PASTE_LOOK = [0.62, 0.63, 0.65, 1.0];
// A board that names no silkscreen colour keeps this off-white.
const SILK_LOOK = [0.9, 0.9, 0.88, 1.0];

const linear = (channel) => {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
};
const rgba = (rgb) => [...rgb.map((channel) => channel / 255), 1];

/** A KiCad mask colour (a name or `#RRGGBB[AA]`) as linear RGBA; green when unknown. */
export function maskLook(color) {
  const value = String(color || "").trim().toLowerCase();
  const hex = /^#([0-9a-f]{6})([0-9a-f]{2})?$/.exec(value);
  if (hex) {
    const channels = [0, 2, 4].map((at) => parseInt(hex[1].slice(at, at + 2), 16));
    const alpha = hex[2] ? parseInt(hex[2], 16) / 255 : MASK_LOOKS.green[3];
    return [...channels.map((channel) => +linear(channel).toFixed(4)), +alpha.toFixed(4)];
  }
  return [...(MASK_LOOKS[value] || MASK_LOOKS.green)];
}

/**
 * A KiCad silkscreen colour (a name or `#RRGGBB[AA]`) as RGBA, off-white when
 * unset or unknown. Opaque whatever its alpha, as KiCad draws it.
 */
export function silkLook(color) {
  const value = String(color || "").trim();
  const hex = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(value);
  if (hex) return rgba([0, 2, 4].map((at) => parseInt(hex[1].slice(at, at + 2), 16)));
  const name = APPEARANCE_PRESETS.silkscreen.find((item) => item.toLowerCase() === value.toLowerCase());
  return name ? rgba(SILK_RGB[name]) : [...SILK_LOOK];
}

/**
 * The colour of finished copper, matched by name as KiCad's 3D viewer does
 * (BOARD_ADAPTER::GetLayerColors). The gold finishes, "None", KiCad's default,
 * and any other value have the viewer's gold. As in KiCad it covers the outer copper, the
 * barrels and (Prism only) plated edges.
 */
export function finishLook(finish) {
  const value = String(finish || "").trim();
  if (/OSP$/.test(value)) return rgba(FINISH_RGB.copper);
  if (/^HAL|(tin|nickel)$/.test(value)) return rgba(FINISH_RGB.tin);
  if (/silver$/.test(value)) return rgba(FINISH_RGB.silver);
  return [...FINISH_COLORS.gold];
}

/** A stackup value the board really sets, or "". */
function specified(value) {
  const text = String(value || "").trim();
  return /^not specified$/i.test(text) ? "" : text;
}

function silkColors(stackup) {
  const of = (name) => specified(stackup?.layers?.find((layer) => layer.name === name)?.color);
  return { front: of("F.SilkS"), back: of("B.SilkS") };
}

/**
 * The renderer's `stackupLooks` for an analytic board, from the `stackup`
 * projection: the mask and silkscreen per side, and the paste. `override`
 * (see `applyAppearance`) replaces both sides of what it names.
 */
export function analyticBoardLooks(stackup, override = null) {
  const front = override?.soldermask || stackup?.maskColors?.front || "";
  const back = override?.soldermask || stackup?.maskColors?.back || front;
  const silk = silkColors(stackup);
  return {
    soldermask: { front: maskLook(front), back: maskLook(back) },
    paste: [...PASTE_LOOK],
    silkscreen: {
      front: silkLook(override?.silkscreen || silk.front),
      back: silkLook(override?.silkscreen || silk.back),
    },
  };
}

/** The board's finish colour: the override's, else the stackup's. */
export function boardFinishColor(stackup, override = null) {
  return finishLook(override?.finish || stackup?.settings?.copperFinish);
}

/** No override: every part as the board states it. */
export function noAppearance() {
  return { soldermask: null, silkscreen: null, finish: null };
}

/**
 * `current` with the parts `change` names replaced. A value that is no preset
 * (null included) returns that part to the board's own; a null `change`
 * returns them all.
 */
export function applyAppearance(current, change) {
  const next = change ? { ...current } : noAppearance();
  for (const [part, presets] of Object.entries(APPEARANCE_PRESETS)) {
    if (change && part in change) next[part] = presets.includes(change[part]) ? change[part] : null;
  }
  return next;
}

/** One value for both sides, "front / back" where they differ, null when neither is set. */
function sidesLabel(front, back) {
  const label = (value) => (/^#[0-9a-f]{8}$/i.test(value) ? value.slice(0, 7) : value) || "Not specified";
  if (!front && !back) return null;
  return label(front) === label(back) ? label(front) : `${label(front)} / ${label(back)}`;
}

/** Per part, for the host's controls: the board's own value, the override and the presets. */
export function appearanceView(stackup, override) {
  const mask = stackup?.maskColors || {};
  // As drawn: a back mask the stackup does not list looks like the front's.
  const silk = silkColors(stackup);
  const own = {
    soldermask: sidesLabel(specified(mask.front), specified(mask.back || mask.front)),
    silkscreen: sidesLabel(silk.front, silk.back),
    finish: specified(stackup?.settings?.copperFinish) || null,
  };
  return Object.fromEntries(Object.entries(APPEARANCE_PRESETS).map(([part, presets]) => [
    part, { board: own[part], value: override[part], presets: [...presets] },
  ]));
}
