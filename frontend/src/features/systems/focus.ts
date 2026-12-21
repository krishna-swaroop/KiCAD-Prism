/** A ref for a field opened by a press on the sheet: focused after the press ends, which would otherwise take the focus away. */
export function focusSoon(element: HTMLInputElement | null) {
  if (element) requestAnimationFrame(() => element.focus());
}
