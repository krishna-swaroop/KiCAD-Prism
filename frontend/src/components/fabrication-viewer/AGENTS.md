# Fabrication viewer

The viewer knows nothing about where a package comes from: add a new source in
`sources.ts`, not inside the viewer. Key the viewer on `source.key` so a new
package is a new component and no state resets itself.

Reuse the Visualizer's and Design Comparison's parts (layer list, `Pane`,
`useBoardViewport`, Compare's toolbar layout); if they change, follow them.

## Traps

- Layers are fully opaque and never blended, stacked by `paintOrder`. Blend
  modes made overlapping layers stop matching their swatches. No opacity
  anywhere.
- Every layer that is on is drawn; nearer layers cover farther ones. Hiding the
  far side made "Show all" draw half the board.
- Part markers must not stop `pointerdown` propagation: on a dense board their
  hit areas cover most of it, and a stopped press never pans. A click still
  picks because the pane captures the pointer only once a press becomes a pan.
- A pan moves the artwork with a transform, with `will-change: transform` only
  while panning (a permanent layer makes every zoom repaint the whole board).
  Each zoom redraws at the new size; do not cover a zoom with a CSS `scale`.
- The rail and the parts table are memoised with stable callbacks; the camera
  changes on every pan frame.
- Marker colours are fixed, not theme tokens: the pane is dark in every theme.
- Wide tables need `min-w-0` all the way up, or they widen the whole viewer.
