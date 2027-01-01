import { escapeHtml } from "./escape-html.js";

/** The error for a page without `navigator.gpu`. Browsers hide it on an insecure (plain HTTP) origin. */
export function webGpuUnavailableError(secureContext = globalThis.isSecureContext) {
  return new Error(
    secureContext === false
      ? "WebGPU is unavailable because this page is not secure. Open it over trusted HTTPS."
      : "WebGPU is unavailable in this browser",
  );
}

/**
 * The error box's content. The message and the stack are separate: Firefox and
 * Safari stacks hold only frames, so a stack alone hides the message (#1446).
 */
export function viewerErrorHtml(error) {
  const message = error?.message || String(error);
  const stack = error?.stack ? `<details><summary>Details</summary><pre>${escapeHtml(error.stack)}</pre></details>` : "";
  return `<div class="box" role="alert"><p>${escapeHtml(message)}</p>${stack}</div>`;
}
