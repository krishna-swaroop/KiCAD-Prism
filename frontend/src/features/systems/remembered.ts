/** How each view was left, for as long as the app is open: where its drawing stood, and which of its switches were on. */
import { useState } from "react";

const left = new Map<string, unknown>();

export const recall = <T,>(key: string) => left.get(key) as T | undefined;
export const remember = (key: string, value: unknown) => { if (value === undefined || value === null) left.delete(key); else left.set(key, value); };

/** State that is still there when its view comes back. */
export function useRemembered<T>(key: string, initial: T): [T, (value: T) => void] {
  const [value, setValue] = useState<T>(() => recall<T>(key) ?? initial);
  return [value, (next) => { remember(key, next); setValue(next); }];
}
