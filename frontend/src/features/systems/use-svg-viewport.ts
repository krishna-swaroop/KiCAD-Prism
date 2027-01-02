import { useCallback, useEffect, useRef, useState } from "react";

import { useCommittedRef } from "@/hooks/use-committed-ref";

import { recall, remember } from "./remembered";

export interface SvgCamera { cx: number; cy: number; zoom: number }
export interface SvgBounds { x: number; y: number; w: number; h: number }

interface SvgViewportOptions {
  fitRequest: number;
  minZoom: number;
  maxZoom: number;
  /** Fraction of the viewport to fill on fit (e.g. 0.95 or 0.92). */
  fitPadding: number;
  /** Pixels at the bottom that what floats there covers; a fit stays clear of them. */
  below?: number;
  /** The same at the top. */
  above?: number;
  /** Optional upper cap on the auto-fitted zoom. */
  maxFitZoom?: number;
  /** Ignore wheel events inside elements matching this CSS selector. */
  ignoreWheelSelector?: string;
  /** What this draws, which finds the view where it was left. */
  place?: string;
  /** Bumped to bring something into view, once it is drawn: what matches a selector, or a place worked out. */
  reveal?: { request: number; at: string | (() => SvgBounds | null) };
  /** The right button pressed and let go in one place; dragging with it moves the view. */
  onMenu?: (event: MouseEvent) => void;
}

const ZOOM_SPEED = 0.005;
/** The last request to bring something into view that a drawing has met: the one asked may only just be opening. */
let revealed = 0;
let asked = 0;
/** A request no drawing has met yet. */
export const nextReveal = () => (asked += 1);
/** Pixels a press may wander and still count as a click. */
const SLOP = 4;

/**
 * A 2D SVG pan/zoom viewport: tracks host size via ResizeObserver, computes a fitted camera, maps client
 * coordinates to world coordinates, and binds a non-passive cursor-centered
 * wheel zoom listener (scaling Firefox line-mode deltas properly).
 *
 * The mouse moves the view as in KiCad: the wheel zooms, with Shift it goes up and down, and dragging with the
 * right or middle button pans. The left button is the drawing's own.
 */
export function useSvgViewport(bounds: SvgBounds | null, options: SvgViewportOptions) {
  const { fitRequest, minZoom, maxZoom, fitPadding, maxFitZoom, below = 0, above = 0, ignoreWheelSelector, place, reveal } = options;
  const host = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [moved, setMoved] = useState<{ camera: SvgCamera; fit: number } | null>(() => {
    const camera = place ? recall<SvgCamera>(place) : undefined;
    return camera ? { camera, fit: fitRequest } : null;
  });

  const fit = (b: SvgBounds): SvgCamera => {
    const free = Math.max(size.h - below - above, size.h / 2);
    const zoom = Math.min(size.w / b.w, free / b.h, maxFitZoom ?? Infinity) * fitPadding;
    // In the middle of the whole view while it clears what floats at the top and bottom, between them otherwise.
    const half = (b.h * zoom) / 2;
    const [high, low] = [above + half, size.h - below - half];
    const most = (size.h - free) / 2;
    const up = size.h / 2 - Math.min(Math.max(size.h / 2, high), low);
    return { cx: b.x + b.w / 2, cy: b.y + b.h / 2 + Math.max(-most, Math.min(up, most)) / zoom, zoom };
  };
  const fitted = bounds && size.w > 0 && size.h > 0 ? fit(bounds) : null;
  const camera = moved && moved.fit === fitRequest ? moved.camera : fitted;
  const current = useCommittedRef({ camera, fitRequest });
  useEffect(() => { if (place && size.w) remember(place, moved?.fit === fitRequest ? moved.camera : null); }, [place, moved, fitRequest, size.w]);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const last = { w: 0, h: 0, page: "" };
    const observer = new ResizeObserver(([entry]) => {
      const { width: w, height: h } = entry.contentRect;
      const { camera: cam, fitRequest: fit } = current.current;
      const page = `${window.innerWidth} ${window.innerHeight}`;
      // What is on screen stays where it is; a panel opening only covers the edge it takes. A window made
      // smaller or larger keeps the middle in the middle, and all of it in view until someone has moved it.
      if (cam && last.w > 0 && last.h > 0 && page === last.page) {
        setMoved({ camera: { ...cam, cx: cam.cx + (w - last.w) / (2 * cam.zoom), cy: cam.cy + (h - last.h) / (2 * cam.zoom) }, fit });
      }
      Object.assign(last, { w, h, page });
      setSize({ w, h });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [current]);

  const panned = useRef<(dx: number, dy: number) => void>(() => {});
  useEffect(() => {
    panned.current = (dx, dy) => setMoved((prev) => {
      const { camera: cam, fitRequest: fit } = current.current;
      const from = prev && prev.fit === fit ? prev.camera : cam;
      return from ? { camera: { ...from, cx: from.cx - dx / from.zoom, cy: from.cy - dy / from.zoom }, fit } : prev;
    });
  }, [current]);
  /** Moves the view with this pointer until it is let go. */
  const [panning, setPanning] = useState(false);
  const pan = useCallback((event: PointerEvent, done?: (moved: boolean, last: PointerEvent) => void) => {
    const element = host.current;
    if (!element) return;
    element.setPointerCapture(event.pointerId);
    let [x, y, moved] = [event.clientX, event.clientY, false];
    const move = (next: PointerEvent) => {
      if (next.pointerId !== event.pointerId || (!moved && Math.hypot(next.clientX - x, next.clientY - y) < SLOP)) return;
      if (!moved) setPanning(true);
      moved = true;
      panned.current(next.clientX - x, next.clientY - y);
      [x, y] = [next.clientX, next.clientY];
    };
    const end = (next: PointerEvent) => {
      if (next.pointerId !== event.pointerId) return;
      element.removeEventListener("pointermove", move);
      element.removeEventListener("pointerup", end);
      element.removeEventListener("pointercancel", end);
      setPanning(false);
      if (next.type === "pointerup") done?.(moved, next);
    };
    element.addEventListener("pointermove", move);
    element.addEventListener("pointerup", end);
    element.addEventListener("pointercancel", end);
  }, []);

  const menu = useCommittedRef(options.onMenu);
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const over = (event: Event) => !element.contains(event.target as Node) || (event.target as Element).closest("[data-overlay]") !== null;
    // The browser asks for a menu as the button goes down on a Mac and as it comes up elsewhere.
    let right = false;
    const onDown = (event: PointerEvent) => {
      if (over(event)) return;
      // Once it is worked in, what is drawn growing no longer moves it.
      setMoved((prev) => { const { camera: cam, fitRequest: fit } = current.current; return prev?.fit === fit || !cam ? prev : { camera: cam, fit }; });
      right = event.button === 2;
      // After the browser's own menu event, which would open over ours.
      if (event.button === 1 || right) pan(event, (moved, last) => { if (last.button === 2 && !moved) setTimeout(() => menu.current?.(last)); });
    };
    const onContextMenu = (event: MouseEvent) => {
      if (over(event)) return;
      event.preventDefault();
      if (!right) menu.current?.(event);
    };
    // Otherwise the middle button starts the browser's own scrolling.
    const onMouseDown = (event: MouseEvent) => { if (event.button === 1 && !over(event)) event.preventDefault(); };
    element.addEventListener("pointerdown", onDown);
    element.addEventListener("mousedown", onMouseDown);
    element.addEventListener("contextmenu", onContextMenu);
    return () => { element.removeEventListener("pointerdown", onDown); element.removeEventListener("mousedown", onMouseDown); element.removeEventListener("contextmenu", onContextMenu); };
  }, [current, menu, pan]);

  const world = (event: { clientX: number; clientY: number }, cam = camera): { x: number; y: number } | null => {
    const box = host.current?.getBoundingClientRect();
    if (!box || !cam) return null;
    return {
      x: cam.cx + (event.clientX - box.left - box.width / 2) / cam.zoom,
      y: cam.cy + (event.clientY - box.top - box.height / 2) / cam.zoom,
    };
  };

  /** Where everything that matches `selector` is drawn. */
  const drawnBox = (element: HTMLElement, selector: string): SvgBounds | null => {
    const boxes = [...element.querySelectorAll(selector)].map((x) => x.getBoundingClientRect()).filter((b) => b.width || b.height);
    if (!boxes.length) return null;
    const [p, q] = [world({ clientX: Math.min(...boxes.map((b) => b.left)), clientY: Math.min(...boxes.map((b) => b.top)) }), world({ clientX: Math.max(...boxes.map((b) => b.right)), clientY: Math.max(...boxes.map((b) => b.bottom)) })];
    return p && q && { x: p.x, y: p.y, w: q.x - p.x, h: q.y - p.y };
  };

  const setCamera = (value: SvgCamera) => setMoved({ camera: value, fit: fitRequest });
  // After every change to the drawing, until what was asked for is in it.
  useEffect(() => {
    if (!reveal || reveal.request <= revealed || !host.current || !camera || !size.w) return;
    const box = typeof reveal.at === "string" ? drawnBox(host.current, reveal.at) : reveal.at();
    if (!box) return;
    revealed = reveal.request;
    const zoom = Math.max(minZoom, Math.min(maxFitZoom ?? maxZoom, (size.w / (box.w * 1.6)) || Infinity, (size.h / (box.h * 1.6)) || Infinity));
    setCamera({ cx: box.x + box.w / 2, cy: box.y + box.h / 2, zoom });
  });

  const zoomBy = (by: number) => { if (camera) setCamera({ ...camera, zoom: Math.min(maxZoom, Math.max(minZoom, camera.zoom * by)) }); };

  const fallback = useCommittedRef({ fitted, fitRequest, minZoom, maxZoom, ignoreWheelSelector });
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const onWheel = (event: WheelEvent) => {
      const cfg = fallback.current;
      if (cfg.ignoreWheelSelector && (event.target as Element | null)?.closest(cfg.ignoreWheelSelector)) return;
      event.preventDefault();
      const box = element.getBoundingClientRect();
      setMoved((prev) => {
        const cam = prev && prev.fit === cfg.fitRequest ? prev.camera : cfg.fitted;
        if (!cam) return prev;
        const line = event.deltaMode === 1 ? 16 : 1;
        const pinched = event.ctrlKey || event.metaKey;
        // A Mac turns the wheel sideways while Shift is held.
        if (event.shiftKey && !pinched) return { camera: { ...cam, cy: cam.cy + ((event.deltaY || event.deltaX) * line) / cam.zoom }, fit: cfg.fitRequest };
        if (!pinched && Math.abs(event.deltaX) > Math.abs(event.deltaY)) return { camera: { ...cam, cx: cam.cx + (event.deltaX * line) / cam.zoom }, fit: cfg.fitRequest };
        const dy = Math.sign(event.deltaY) * Math.min(24, Math.abs(event.deltaMode === 1 ? event.deltaY * 8 : event.deltaY));
        const zoom = Math.min(cfg.maxZoom, Math.max(cfg.minZoom, cam.zoom * Math.exp(-dy * ZOOM_SPEED)));
        const sx = event.clientX - box.left - box.width / 2;
        const sy = event.clientY - box.top - box.height / 2;
        return { camera: { zoom, cx: cam.cx + sx / cam.zoom - sx / zoom, cy: cam.cy + sy / cam.zoom - sy / zoom }, fit: cfg.fitRequest };
      });
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, [fallback]);

  const viewBox = camera && size.w > 0 && size.h > 0
    ? `${camera.cx - size.w / (2 * camera.zoom)} ${camera.cy - size.h / (2 * camera.zoom)} ${size.w / camera.zoom} ${size.h / camera.zoom}`
    : undefined;

  return { host, size, camera, setCamera, zoomBy, world, viewBox, pan, panning };
}
