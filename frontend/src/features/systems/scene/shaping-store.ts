/** What is being shaped in 3D now, for the panel beside it: it changes with every move of the pointer, and the page need not. */
import { useSyncExternalStore } from "react";

import type { Draft } from "./shaping";

interface State { /** The handle that is selected, as `b4:1` or `bp1`. */ chosen: string | null; draft: Draft | null; /** Handles are on show. */ on: boolean }
const NONE: State = { chosen: null, draft: null, on: false };

let state = NONE;
const listeners = new Set<() => void>();

export const shapingNow = () => state;
export function setShaping(change: Partial<State>) {
  const next = { ...state, ...change };
  if (next.chosen === state.chosen && next.draft === state.draft && next.on === state.on) return;
  state = next;
  for (const tell of listeners) tell();
}
const listen = (tell: () => void) => { listeners.add(tell); return () => listeners.delete(tell); };
export const useShaping = () => useSyncExternalStore(listen, shapingNow);
export const useChosen = () => useSyncExternalStore(listen, () => state.chosen);
