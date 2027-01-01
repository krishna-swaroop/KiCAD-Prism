import { useCallback, useEffect, useRef, useState } from "react";
import type { UIEvent } from "react";

/** Fallback height used until the element mounts and the observer reports a real one. */
const DEFAULT_VIEWPORT_HEIGHT = 640;

export type VirtualViewport = {
  /** Measured client height of the scroll container. */
  height: number;
  /** Latest observed (or row-quantized) scroll offset. */
  scrollTop: number;
};

export interface UseVirtualViewportOptions {
  /**
   * When provided, scroll updates are deduplicated by start row index
   * (`Math.floor(scrollTop / rowHeight)`) so sub-row scroll ticks do not
   * re-render the list.
   */
  rowHeight?: number;
}

export type UseVirtualViewportResult = VirtualViewport & {
  /** Attach to the scrolling element: `<div ref={viewportRef} onScroll={onScroll}>`. */
  viewportRef: (node: HTMLElement | null) => void;
  onScroll: (event: UIEvent<HTMLElement>) => void;
  /** Jump the container back to the top, e.g. after the filters or page change. */
  resetScroll: () => void;
};

function quantizeScrollTop(scrollTop: number, rowHeight?: number): number {
  if (!rowHeight || rowHeight <= 0) return scrollTop;
  return Math.floor(Math.max(0, scrollTop) / rowHeight) * rowHeight;
}

/**
 * Track the scroll offset and height of a virtualised list container.
 *
 * The scroll offset is read from `event.currentTarget` *synchronously*, before
 * scheduling a `requestAnimationFrame` commit. That ordering avoids both the
 * synthetic-event `currentTarget === null` crash during batched renders and
 * redundant per-wheel-tick renders within a single frame or within the same
 * row when `rowHeight` is provided.
 *
 * The element is tracked with a callback ref rather than `useRef` so the
 * observer attaches whenever the node actually mounts, including containers
 * that render only once their data arrives.
 */
export function useVirtualViewport(
  options?: UseVirtualViewportOptions,
): UseVirtualViewportResult {
  const rowHeight = options?.rowHeight;
  const [node, setNode] = useState<HTMLElement | null>(null);
  const [viewport, setViewport] = useState<VirtualViewport>({ height: DEFAULT_VIEWPORT_HEIGHT, scrollTop: 0 });
  // Mirrored into a ref so `resetScroll` keeps a stable identity: callers list
  // it in effect dependency arrays, and a new identity per node would re-run
  // those effects.
  const nodeRef = useRef<HTMLElement | null>(null);
  const frameRef = useRef<number>(0);
  const pendingScrollTopRef = useRef<number>(0);

  const viewportRef = useCallback((next: HTMLElement | null) => {
    nodeRef.current = next;
    setNode(next);
  }, []);

  useEffect(() => () => {
    if (frameRef.current) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = 0;
    }
  }, []);

  useEffect(() => {
    if (!node) {
      if (frameRef.current) {
        cancelAnimationFrame(frameRef.current);
        frameRef.current = 0;
      }
      return;
    }
    const initialScrollTop = quantizeScrollTop(node.scrollTop, rowHeight);
    pendingScrollTopRef.current = node.scrollTop;
    setViewport((current) => {
      const height = node.clientHeight || current.height;
      return current.height === height && current.scrollTop === initialScrollTop
        ? current
        : { height, scrollTop: initialScrollTop };
    });
    const updateHeight = () => setViewport((current) => {
      const height = node.clientHeight || current.height;
      return current.height === height ? current : { ...current, height };
    });
    const observer = new ResizeObserver(updateHeight);
    observer.observe(node);
    return () => observer.disconnect();
  }, [node, rowHeight]);

  const onScroll = useCallback((event: UIEvent<HTMLElement>) => {
    // Read before the frame callback: React clears currentTarget once the handler returns.
    pendingScrollTopRef.current = event.currentTarget.scrollTop;
    if (frameRef.current) return;
    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = 0;
      const quantized = quantizeScrollTop(pendingScrollTopRef.current, rowHeight);
      setViewport((current) => (current.scrollTop === quantized ? current : { ...current, scrollTop: quantized }));
    });
  }, [rowHeight]);

  const resetScroll = useCallback(() => {
    if (frameRef.current) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = 0;
    }
    pendingScrollTopRef.current = 0;
    if (nodeRef.current) nodeRef.current.scrollTop = 0;
    setViewport((current) => (current.scrollTop === 0 ? current : { ...current, scrollTop: 0 }));
  }, []);

  return { ...viewport, viewportRef, onScroll, resetScroll };
}
