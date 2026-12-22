import assert from "node:assert/strict";
import test from "node:test";

import {
  APPEARANCE_PRESETS, analyticBoardLooks, appearanceView, applyAppearance, boardFinishColor, finishLook, maskLook, noAppearance, silkLook,
} from "./board-appearance.js";
import { FINISH_COLORS } from "./bundle-geometry.js";

const stackup = ({ silk = [], mask = {}, finish } = {}) => ({
  layers: [{ name: "F.SilkS", kind: "silkscreen", color: silk[0] }, { name: "B.SilkS", kind: "silkscreen", color: silk[1] }],
  maskColors: mask,
  settings: { copperFinish: finish },
});
const OFF_WHITE = [0.9, 0.9, 0.88, 1];
const rgb = (...channels) => [...channels.map((value) => value / 255), 1];

test("a board that names no silkscreen colour or finish looks as it always has", () => {
  for (const board of [null, {}, stackup(), stackup({ silk: ["Not specified", "User defined"], finish: "Not specified" })]) {
    const looks = analyticBoardLooks(board);
    assert.deepEqual(looks.silkscreen, { front: OFF_WHITE, back: OFF_WHITE });
    assert.deepEqual(looks.soldermask.front, [0.06, 0.16, 0.11, 0.83]);
    assert.deepEqual(boardFinishColor(board), FINISH_COLORS.gold);
  }
  assert.deepEqual(boardFinishColor(stackup({ finish: "None" })), FINISH_COLORS.gold, "None is KiCad's default finish");
});

test("the silkscreen takes each side's stackup colour, named or custom", () => {
  assert.deepEqual(analyticBoardLooks(stackup({ silk: ["Black", "Yellow"] })).silkscreen, { front: rgb(11, 11, 11), back: rgb(194, 195, 0) });
  assert.deepEqual(analyticBoardLooks(stackup({ silk: ["White"] })).silkscreen, { front: rgb(245, 245, 245), back: OFF_WHITE });
  assert.deepEqual(silkLook("#336699"), rgb(51, 102, 153));
  assert.deepEqual(silkLook("#33669900"), rgb(51, 102, 153), "KiCad draws silkscreen opaque");
});

test("the mask keeps its colours per side", () => {
  const looks = analyticBoardLooks(stackup({ mask: { front: "Red", back: "White" } }));
  assert.deepEqual(looks.soldermask, { front: maskLook("Red"), back: maskLook("White") });
  assert.deepEqual(analyticBoardLooks(stackup({ mask: { front: "Red" } })).soldermask.back, maskLook("Red"));
  assert.deepEqual(maskLook("#000000FF"), [0, 0, 0, 1]);
});

test("each KiCad finish has the colour of its 3D viewer, gold the viewer's own", () => {
  const gold = FINISH_COLORS.gold, tin = rgb(160, 160, 160), silver = rgb(213, 213, 213), copper = rgb(184, 115, 50);
  assert.deepEqual(APPEARANCE_PRESETS.finish.map((name) => [name, finishLook(name)]), [
    ["ENIG", gold], ["ENEPIG", gold], ["HAL SnPb", tin], ["HAL lead-free", tin], ["Hard gold", gold], ["Immersion tin", tin],
    ["Immersion nickel", tin], ["Immersion silver", silver], ["Immersion gold", gold], ["HT_OSP", copper], ["OSP", copper],
  ]);
});

test("an override covers both sides and leaves the stackup alone; reset returns to it", () => {
  const board = stackup({ silk: ["White", "Yellow"], mask: { front: "Green", back: "Red" }, finish: "ENIG" });
  const before = structuredClone(board);
  const picked = applyAppearance(applyAppearance(noAppearance(), { soldermask: "White", silkscreen: "Black" }), { finish: "OSP" });
  assert.deepEqual(picked, { soldermask: "White", silkscreen: "Black", finish: "OSP" });
  const looks = analyticBoardLooks(board, picked);
  assert.deepEqual(looks.soldermask, { front: maskLook("White"), back: maskLook("White") });
  assert.deepEqual(looks.silkscreen, { front: silkLook("Black"), back: silkLook("Black") });
  assert.deepEqual(boardFinishColor(board, picked), finishLook("OSP"));
  assert.deepEqual(board, before);

  assert.equal(applyAppearance(picked, { soldermask: null }).soldermask, null);
  assert.equal(applyAppearance(picked, { soldermask: null }).silkscreen, "Black");
  assert.deepEqual(applyAppearance(picked, null), noAppearance());
  assert.deepEqual(analyticBoardLooks(board, noAppearance()), analyticBoardLooks(board));
});

test("only KiCad's choices can be picked", () => {
  assert.deepEqual(APPEARANCE_PRESETS.soldermask, ["Green", "Red", "Blue", "Purple", "Black", "White", "Yellow"]);
  assert.deepEqual(applyAppearance(noAppearance(), { soldermask: "#123456", silkscreen: "Teal", finish: "None" }), noAppearance());
});

test("the host sees the board's own values beside the override", () => {
  const own = (board) => Object.values(appearanceView(board, noAppearance())).map((part) => part.board);
  assert.deepEqual(own(null), [null, null, null]);
  assert.deepEqual(own(stackup({ silk: ["White", "White"], mask: { front: "Green", back: "Black" }, finish: "None" })), ["Green / Black", "White", "None"]);
  assert.deepEqual(own(stackup({ silk: ["Not specified", "Black"], mask: { front: "#000000FF" } })), ["#000000", "Not specified / Black", null]);
  const view = appearanceView(null, applyAppearance(noAppearance(), { finish: "ENIG" }));
  assert.equal(view.finish.value, "ENIG");
  assert.deepEqual(view.finish.presets, APPEARANCE_PRESETS.finish);
});
