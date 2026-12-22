#!/usr/bin/env node
// Camera controls and the 2D layer grid in headless Chrome, with real mouse
// input: 1:1 panning, the zoom limit, the Fit button, the pivot marker and
// the grid through a resize, on one board and in a system scene.
//
//   node tests/browser/camera/run.mjs [--board <bundle.prism | analytic dir | demo>] [--scale s] [--out dir]
//
// --out keeps a page capture of each step.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { launchChrome } from "../pixel-diff/chrome.mjs";
import { openBoard, serveMesh } from "../mesh/serve.mjs";

const flag = (name, fallback) => {
  const at = process.argv.indexOf(`--${name}`);
  return at < 0 ? fallback : process.argv[at + 1];
};
const out = flag("out", null);
const deviceScaleFactor = Number(flag("scale", 1));
const board = await openBoard(flag("board", "demo"));
const buildDir = mkdtempSync(join(tmpdir(), "camera-builds-"));
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
let failures = 0;
const ok = (name, condition, detail = "") => {
  if (!condition) failures += 1;
  console.log(`${condition ? "ok  " : "FAIL"} ${name}${detail ? ` — ${detail}` : ""}`);
};
if (out) mkdirSync(out, { recursive: true });

const server = await serveMesh({ board, packs: { list: () => [], read: () => null }, buildDir });
const chrome = await launchChrome({});
try {
  await checkBoard();
  await checkSystem();
} finally {
  await chrome.close();
  server.close();
  rmSync(buildDir, { recursive: true, force: true });
}
console.log(failures ? `FAIL: ${failures}` : "PASS");
process.exit(failures ? 1 : 0);

async function open(width, height, mountScript) {
  const page = await chrome.newPage({ width, height, deviceScaleFactor });
  await page.goto(`${server.origin}/harness/harness.html?build=candidate`);
  while (!(await page.evaluate("window.__vtElementLoaded === true"))) await sleep(100);
  await page.evaluate(`(() => {
    window.submits = 0;
    const submit = GPUQueue.prototype.submit;
    GPUQueue.prototype.submit = function (buffers) { window.submits += 1; return submit.call(this, buffers); };
  })()`);
  await page.evaluate(mountScript);
  const run = (code) => page.evaluate(`(() => { const E = window.E; const $ = (id) => E.shadowRoot.getElementById(id); ${code} })()`);
  const mouse = (type, x, y, more = {}) => page.send("Input.dispatchMouseEvent", { type, x, y, ...more });
  const settle = () => sleep(900);
  return {
    page, run, mouse, settle,
    key: (key) => run(`window.dispatchEvent(new KeyboardEvent("keydown", { key: ${JSON.stringify(key)}, bubbles: true }))`),
    marker: () => run(`const m = $("pivot-marker"); if (m.hasAttribute("hidden")) return null;
      const box = m.getBoundingClientRect(); return { x: box.x + box.width / 2, y: box.y + box.height / 2, opacity: Number(m.style.opacity) };`),
    async drag(from, by, button, { hold } = {}) {
      const buttons = button === "right" ? 2 : 1;
      await mouse("mousePressed", ...from, { button, buttons, clickCount: 1 });
      for (let step = 1; step <= 5; step += 1) await mouse("mouseMoved", from[0] + by[0] * step / 5, from[1] + by[1] * step / 5, { button, buttons });
      await settle();
      const held = await hold?.();
      await mouse("mouseReleased", from[0] + by[0], from[1] + by[1], { button, buttons: 0, clickCount: 1 });
      return held;
    },
    async wheel(deltaY, times, x = width / 2 + 60) {
      for (let i = 0; i < times; i += 1) await mouse("mouseWheel", x, height / 2, { deltaX: 0, deltaY });
      await settle();
    },
    async shot(name) {
      if (!out) return;
      const { data } = await page.send("Page.captureScreenshot", { format: "png" });
      writeFileSync(join(out, `${name}.png`), Buffer.from(data, "base64"));
    },
    async clickFit() {
      const at = await run(`const box = $("fit-view").getBoundingClientRect(); return [box.x + box.width / 2, box.y + box.height / 2];`);
      await mouse("mousePressed", ...at, { button: "left", buttons: 1, clickCount: 1 });
      await mouse("mouseReleased", ...at, { button: "left", buttons: 0, clickCount: 1 });
      await settle();
    },
  };
}

/** Drag the point at the pivot's depth and compare its travel with the pointer's. */
async function panFollows(view, name, point) {
  const at = (await view.run(`return E.projectPoint(${JSON.stringify(point)});`));
  await view.drag([300, 500], [100, -40], "right");
  await view.settle();
  const to = await view.run(`return E.projectPoint(${JSON.stringify(point)});`);
  ok(`${name}: a pan follows the pointer`, Math.abs(to.x - at.x - 100) < 0.5 && Math.abs(to.y - at.y + 40) < 0.5, `${(to.x - at.x).toFixed(2)}, ${(to.y - at.y).toFixed(2)} px`);
}

async function checkBoard() {
  const view = await open(1280, 720, `window.__vtProbe.mount("/bundle/bundle.json", { width: 1280, height: 720 }).then(() => {
    window.E = window.__vtProbe.element;
    E.style.width = "100vw"; E.style.height = "100vh";
    E.setNavigationSensitivity(0.4);
  })`);
  const { run, settle, key, marker, shot } = view;
  const camera = () => run("return E.cameraState();");
  await sleep(2500);
  const fit = await camera();
  await shot("board-fit");
  ok("no marker at rest", (await marker()) === null);

  for (const [name, zoom] of [["fit", 0], ["close", -600]]) {
    if (zoom) await view.wheel(zoom, 2);
    await panFollows(view, `perspective, ${name}`, (await camera()).focus);
  }
  await key("5");
  await settle();
  await panFollows(view, "orthographic", (await camera()).focus);
  await key("5");

  const panned = await view.drag([300, 500], [60, 0], "right", { hold: async () => { await shot("board-pan"); return marker(); } });
  ok("the marker sits at the centre while panning", panned && Math.abs(panned.x - 640) < 1 && Math.abs(panned.y - 360) < 1 && panned.opacity === 1, JSON.stringify(panned));
  await view.clickFit();
  const back = await camera();
  ok("the Fit button frames the board", Math.abs(back.distance / fit.distance - 1) < 1e-6 && back.focus.every((value, k) => Math.abs(value - fit.focus[k]) < 1e-9));

  const orbited = await view.drag([700, 380], [80, 20], "left", { hold: async () => { await shot("board-orbit"); return marker(); } });
  ok("the marker sits on the pressed point while orbiting", orbited && Math.hypot(orbited.x - 700, orbited.y - 380) < 1.5, JSON.stringify(orbited));
  await settle();
  ok("the marker fades out", (await marker()) === null);
  await sleep(500);
  const before = await run("return window.submits;");
  await sleep(3000);
  const drawn = (await run("return window.submits;")) - before;
  ok("the view is idle after it", drawn <= 8, `${drawn} GPU submits in 3 s`);

  await view.clickFit();
  await view.wheel(240, 40);
  const far = await camera();
  ok("zooming out stops at 4 fits", Math.abs(far.distance / fit.distance - 4) < 0.01, `${(far.distance / fit.distance).toFixed(2)}`);
  await shot("board-zoomed-out");
  await run(`E.setCameraState({ ...E.cameraState(), distance: ${fit.distance * 10} });`);
  await view.wheel(-240, 1);
  const inward = (await camera()).distance / fit.distance;
  ok("a camera past the limit zooms back in", inward < 10 && inward > 4, inward.toFixed(2));

  await run(`E.setViewMode("layer"); E.applyLayerPreset("all");`);
  await sleep(1500);
  const labels = () => run(`return [...$("panel-labels").children].map((item) => { const box = item.getBoundingClientRect(); return [box.x, box.y + box.height / 2]; });`);
  const count = await run("return E.getViewState().layers.length;");
  const inside = (cells, width, height) => cells.length === count && cells.every(([x, y]) => x > 0 && y > 0 && x < width && y < height);
  ok("2D shows every layer", inside(await labels(), 1280, 720), JSON.stringify(await labels()));
  await shot("grid-wide");
  const grid = await camera();
  await panFollows(view, "2D", (await camera()).focus);
  const spot = async () => run(`return E.projectPoint(${JSON.stringify(grid.focus)});`);
  const travel = async (name, move) => {
    const from = await spot();
    await move();
    await settle();
    const to = await spot();
    ok(name, Math.abs(to.x - from.x - 60) < 0.5 && Math.abs(to.y - from.y - 20) < 0.5, `${(to.x - from.x).toFixed(2)}, ${(to.y - from.y).toFixed(2)} px`);
  };
  // Chrome divides an emulated wheel's deltas by the pixel ratio: ask for 60 by 20 CSS pixels.
  await travel("2D: a trackpad swipe follows the fingers", () => view.mouse("mouseWheel", 600, 400, { deltaX: -60 * deviceScaleFactor, deltaY: -20 * deviceScaleFactor }));
  const touch = (type, ...points) => view.page.send("Input.dispatchTouchEvent", { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) });
  await travel("2D: a touch drag follows the finger, whatever a second one does", async () => {
    await touch("touchStart", [300, 400]);
    await touch("touchMove", [330, 410]);
    await touch("touchStart", [330, 410], [700, 300]);
    await touch("touchMove", [360, 420], [750, 200]);
    await touch("touchEnd");
  });
  ok("2D has no marker", (await marker()) === null);
  await view.wheel(240, 40);
  ok("2D zooms out past the grid's fit", (await camera()).orthoScale >= grid.orthoScale * 0.999);
  await view.clickFit();
  ok("Fit shows the whole grid in 2D", Math.abs((await camera()).orthoScale / grid.orthoScale - 1) < 1e-6);
  await view.page.send("Emulation.setDeviceMetricsOverride", { width: 420, height: 720, deviceScaleFactor, mobile: false });
  await sleep(1500);
  ok("a narrow viewport keeps the whole grid in view", inside(await labels(), 420, 720), JSON.stringify(await labels()));
  await shot("grid-narrow");
  await view.page.send("Emulation.setDeviceMetricsOverride", { width: 380, height: 720, deviceScaleFactor, mobile: false });
  await sleep(1500);
  const narrower = (await camera()).orthoScale;
  ok("a resize that keeps the columns fits again", inside(await labels(), 380, 720), `${narrower}`);
  await view.wheel(-240, 2, 200);
  const zoomed = (await camera()).orthoScale;
  await view.page.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 720, deviceScaleFactor, mobile: false });
  await sleep(1500);
  ok("a resize keeps a view the user zoomed", zoomed < narrower * 0.9 && Math.abs((await camera()).orthoScale / zoomed - 1) < 1e-9);
  await run(`E.applyLayerPreset("none");`);
  await sleep(800);
  ok("2D with no layers stays usable", (await labels()).length === 0 && Number.isFinite((await camera()).orthoScale));
  ok("no page errors", !view.page.errors.length, view.page.errors.slice(0, 3).join(" | "));
  await view.page.close();
}

async function checkSystem() {
  const at = (x) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, 0, 0, 1];
  const scene = {
    schema: "prism.system_scene.a0", harnesses: [],
    // An analytic board draws one occurrence: an asset each.
    assets: ["a0", "a1"].map((assetId) => ({ assetId, bundleUrl: `${server.origin}/bundle/bundle.json?${assetId}`, status: "ready" })),
    occurrences: [0, 400].map((x, k) => ({ path: `/b${k}`, kind: "board", assetId: `a${k}`, name: `Board ${k}`, boundsMm: { minMm: [-30, -30, 0], maxMm: [30, 30, 2] }, worldMatrix: at(x) })),
  };
  const view = await open(1280, 720, `(() => {
    const E = window.E = document.createElement("prism-semantic-viewer");
    E.style.cssText = "display:block;width:100vw;height:100vh";
    for (const [name, value] of [["mode", "system"], ["active", "true"], ["hide-panel", "true"]]) E.setAttribute(name, value);
    document.body.append(E);
    E.setSystemScene(${JSON.stringify(scene)});
  })()`);
  await sleep(5000);
  await view.shot("system-fit");
  const spots = () => view.run(`return ["/b0", "/b1"].map((key) => E.projectPoint([0, 0, 0], key));`);
  const fit = await spots();
  ok("the system scene places both boards", fit.every(Boolean), JSON.stringify(fit));
  const panned = await view.drag([300, 600], [100, 0], "right", { hold: view.marker });
  ok("system: the marker shows while panning", panned && Math.abs(panned.x - 640) < 1, JSON.stringify(panned));
  // The scene's centre is the pivot: the two boards' midpoint moves with the pointer.
  await view.run(`window.dispatchEvent(new KeyboardEvent("keydown", { key: "z", bubbles: true }))`);
  await view.clickFit();
  const from = await spots();
  await view.drag([300, 600], [100, 0], "right");
  await view.settle();
  const to = await spots();
  ok("system: a pan follows the pointer", to.every((spot, k) => Math.abs(spot.x - from[k].x - 100) < 1), to.map((spot, k) => (spot.x - from[k].x).toFixed(2)).join(", "));
  await view.wheel(240, 40);
  const far = await spots();
  const ratio = (from[1].x - from[0].x) / (far[1].x - far[0].x);
  ok("system: zooming out stops at 4 fits", Math.abs(ratio - 4) < 0.05, ratio.toFixed(2));
  await view.clickFit();
  const back = await spots();
  ok("system: the Fit button frames every board", back.every((spot, k) => Math.hypot(spot.x - from[k].x, spot.y - from[k].y) < 0.5));
  ok("system: no page errors", !view.page.errors.length, view.page.errors.slice(0, 3).join(" | "));
  await view.page.close();
}
