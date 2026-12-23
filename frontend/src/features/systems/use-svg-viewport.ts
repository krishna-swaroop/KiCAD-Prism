import { useEffect, useRef, useState } from "react";

import { useCommittedRef } from "@/hooks/use-committed-ref";

export interface SvgCamera { cx: number; cy: number; zoom: number }
export interface SvgBounds { x: number; y: number; w: number; h: number }

export interface SvgViewportOptions {
  fitRequest: number;
  minZoom: number;
  maxZoom: number;
  /** Fraction of the viewport to fill on fit (e.g. 0.95 or 0.92). */
  fitPadding: number;
  /** Optional upper cap on the auto-fitted zoom. */
  maxFitZoom?: number;
  /** Ignore wheel events inside elements matching this CSS selector. */
  ignoreWheelSelector?: string;
  /** Scrolling moves the view, and pinching or Ctrl+scroll zooms it; otherwise scrolling zooms. */
  scrollPans?: boolean;
}

const ZOOM_SPEED = 0.005;

/**
 * A 2D SVG pan/zoom viewport: tracks host size via ResizeObserver, computes a fitted camera, maps client
 * coordinates to world coordinates, and binds a non-passive cursor-centered
 * wheel zoom listener (scaling Firefox line-mode deltas properly).
 */
export function useSvgViewport(bounds: SvgBounds | null, options: SvgViewportOptions) {
  const { fitRequest, minZoom, maxZoom, fitPadding, maxFitZoom, ignoreWheelSelector, scrollPans = false } = options;
  const host = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [moved, setMoved] = useState<{ camera: SvgCamera; fit: number } | null>(null);

  const fitted: SvgCamera | null = bounds && size.w > 0 && size.h > 0
    ? {
      cx: bounds.x + bounds.w / 2,
      cy: bounds.y + bounds.h / 2,
      zoom: Math.min(size.w / bounds.w, size.h / bounds.h, maxFitZoom ?? Infinity) * fitPadding,
    }
    : null;
  const camera = moved && moved.fit === fitRequest ? moved.camera : fitted;
  const current = useCommittedRef({ camera, fitRequest });

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const last = { w: 0, h: 0 };
    const observer = new ResizeObserver(([entry]) => {
      const { width: w, height: h } = entry.contentRect;
      const { camera: cam, fitRequest: fit } = current.current;
      // What is on screen stays where it is; a panel opening only covers the edge it takes.
      if (cam && last.w > 0 && last.h > 0) {
        setMoved({ camera: { ...cam, cx: cam.cx + (w - last.w) / (2 * cam.zoom), cy: cam.cy + (h - last.h) / (2 * cam.zoom) }, fit });
      }
      Object.assign(last, { w, h });
      setSize({ w, h });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [current]);

  const setCamera = (value: SvgCamera) => setMoved({ camera: value, fit: fitRequest });
  const zoomBy = (by: number) => { if (camera) setCamera({ ...camera, zoom: Math.min(maxZoom, Math.max(minZoom, camera.zoom * by)) }); };

  const world = (event: { clientX: number; clientY: number }, cam = camera): { x: number; y: number } | null => {
    const box = host.current?.getBoundingClientRect();
    if (!box || !cam) return null;
    return {
      x: cam.cx + (event.clientX - box.left - box.width / 2) / cam.zoom,
      y: cam.cy + (event.clientY - box.top - box.height / 2) / cam.zoom,
    };
  };

  const fallback = useCommittedRef({ fitted, fitRequest, minZoom, maxZoom, ignoreWheelSelector, scrollPans });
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
        if (cfg.scrollPans && !event.ctrlKey && !event.metaKey) {
          const [px, py] = event.shiftKey && !event.deltaX ? [event.deltaY, 0] : [event.deltaX, event.deltaY];
          return { camera: { ...cam, cx: cam.cx + (px * line) / cam.zoom, cy: cam.cy + (py * line) / cam.zoom }, fit: cfg.fitRequest };
        }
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

  return { host, size, camera, setCamera, zoomBy, world, viewBox };
}
