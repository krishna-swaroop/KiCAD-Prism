/** A system body's GLB: catalog by default, or a same-origin repository preview. */
export function modelSource(model, baseUrl) {
  if (!model?.glbKey) return null;
  if (!model.url) {
    return { key: model.glbKey, url: new URL(`/api/catalog/models/${encodeURIComponent(model.glbKey)}.glb`, baseUrl).href };
  }
  const base = new URL(baseUrl);
  const url = new URL(model.url, base);
  if (url.origin !== base.origin || !["http:", "https:", "blob:"].includes(url.protocol)) {
    throw new Error("Model previews must use a same-origin URL");
  }
  // Two sources with the same label must never share geometry.
  return { key: `url:${url.href}`, url: url.href };
}
