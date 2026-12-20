import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";

/** Below this many rows a table renders them all; windowing only pays off on long lists. */
export const WINDOW_FROM = 200;
const OVERSCAN = 30;
const FALLBACK_ROW_PX = 36;

export interface RowWindow {
  /** The rows to render, `start` to `end` (exclusive). */
  start: number;
  end: number;
  /** Space standing in for the rows above and below. */
  before: number;
  after: number;
}

function scrollParent(node: HTMLElement | null): HTMLElement | null {
  for (let parent = node?.parentElement ?? null; parent; parent = parent.parentElement) {
    const overflow = getComputedStyle(parent).overflowY;
    if (overflow === "auto" || overflow === "scroll") return parent;
  }
  return null;
}

function computeRange(top: number, height: number, count: number, per: number): { start: number; end: number } {
  const start = Math.max(0, Math.floor(top / per) - OVERSCAN);
  const end = Math.min(count, Math.ceil((top + Math.max(height, per)) / per) + OVERSCAN);
  return { start, end };
}

/**
 * Which of `count` table rows are near the visible part of the table's scrolling container, so a long table renders only
 * those and a spacer for the rest. `table` is the table element; rows carry `data-row` so their heights are measured on
 * layout changes, and a spacer of the average measured height stands in for each row not rendered. Under `WINDOW_FROM`
 * rows every row is rendered. `pinned` is a row index that stays rendered wherever the viewport is, for a row that must
 * mount to scroll itself into view.
 */
export function useWindowedRows(count: number, table: RefObject<HTMLElement | null>, pinned = -1): RowWindow {
  const windowed = count >= WINDOW_FROM;
  const rowPx = useRef(FALLBACK_ROW_PX);
  const containerRef = useRef<HTMLElement | null>(null);
  const [range, setRange] = useState<{ start: number; end: number }>({ start: 0, end: Math.min(count, OVERSCAN * 2) });

  const sampleRowHeight = useCallback((element: HTMLElement) => {
    const rows = element.querySelectorAll<HTMLElement>("[data-row]");
    if (rows.length === 0) return;
    const sampleCount = Math.min(rows.length, 16);
    let total = 0;
    for (let i = 0; i < sampleCount; i += 1) {
      total += rows[i].getBoundingClientRect().height;
    }
    if (total > 0) rowPx.current = total / sampleCount;
  }, []);

  const updateRange = useCallback((resampleRows: boolean) => {
    const element = table.current;
    if (!element) return;
    const container = containerRef.current ?? scrollParent(element);
    if (!container) return;
    containerRef.current = container;
    if (resampleRows) sampleRowHeight(element);
    const top = container.getBoundingClientRect().top - element.getBoundingClientRect().top;
    const next = computeRange(top, container.clientHeight, count, rowPx.current);
    setRange((current) => (current.start === next.start && current.end === next.end ? current : next));
  }, [count, sampleRowHeight, table]);

  useLayoutEffect(() => {
    if (windowed) updateRange(true);
  }, [windowed, count, updateRange]);

  useEffect(() => {
    if (!windowed) return undefined;
    const container = scrollParent(table.current);
    containerRef.current = container;
    if (!container) return undefined;
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        updateRange(false);
      });
    };
    const onResize = () => updateRange(true);
    container.addEventListener("scroll", onScroll, { passive: true });
    const resized = new ResizeObserver(onResize);
    resized.observe(container);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      container.removeEventListener("scroll", onScroll);
      resized.disconnect();
      containerRef.current = null;
    };
  }, [windowed, table, updateRange]);

  if (!windowed) return { start: 0, end: count, before: 0, after: 0 };
  const per = rowPx.current;
  let start = Math.min(range.start, count);
  let end = Math.min(range.end, count);
  if (pinned >= 0 && pinned < count) {
    start = Math.min(start, pinned);
    end = Math.max(end, pinned + 1);
  }
  return { start, end, before: start * per, after: (count - end) * per };
}
