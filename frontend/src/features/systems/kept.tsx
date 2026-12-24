import { createContext, memo, useContext, useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";

const Shown = createContext(true);

/** Whether the view this is in is on screen: false behind another one, where it must neither draw nor poll. */
export const useShown = () => useContext(Shown);

/** Hidden, it stays as it last was: edits made meanwhile reach it when it is back. */
const Frozen = memo(({ children }: { shown: boolean; children: ReactNode }) => children, (_, next) => !next.shown);

/** A view that is slow to build: made when first shown, and from then on only hidden. */
export function Kept({ shown, children }: { shown: boolean; children: () => ReactNode }) {
  const [made, setMade] = useState(shown);
  if (shown && !made) setMade(true);
  if (!made && !shown) return null;
  return (
    <div className={cn("absolute inset-0 flex bg-background", shown ? "z-10" : "invisible")} aria-hidden={!shown}>
      <Shown.Provider value={shown}><Frozen shown={shown}>{shown ? children() : null}</Frozen></Shown.Provider>
    </div>
  );
}
