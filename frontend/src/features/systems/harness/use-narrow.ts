import { useEffect, useState, type RefObject } from "react";

/** Whether the element is narrower than `px`, kept current as it resizes (a resized side panel, say). */
export function useNarrow(ref: RefObject<HTMLElement | null>, px: number): boolean {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setNarrow(entry.contentRect.width < px));
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, px]);
  return narrow;
}
