import assert from "node:assert/strict";
import test from "node:test";

import { viewerErrorHtml, webGpuUnavailableError } from "./viewer-error.js";

test("the message shows when the stack holds only frames, as in Firefox", () => {
  const error = new Error("WebGPU <missing>");
  error.stack = "create@http://prism.lan/prism-semantic-viewer.js:1:2\n";
  const html = viewerErrorHtml(error);
  const [summary, details] = html.split("<details>");
  assert.match(summary, /<p>WebGPU &lt;missing&gt;<\/p>/);
  assert.match(details, /create@http/);
});

test("an error without a stack or a message still says something", () => {
  assert.match(viewerErrorHtml("plain text"), /<p>plain text<\/p>/);
  assert.doesNotMatch(viewerErrorHtml("plain text"), /<details>/);
  assert.match(viewerErrorHtml(new TypeError()), /<p>TypeError<\/p>/);
});

test("missing WebGPU names HTTPS only on an insecure page", () => {
  assert.match(webGpuUnavailableError(false).message, /HTTPS/);
  assert.doesNotMatch(webGpuUnavailableError(true).message, /HTTPS/);
  assert.doesNotMatch(webGpuUnavailableError(undefined).message, /HTTPS/);
});
