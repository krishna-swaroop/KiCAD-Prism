// The 2D view's layer grid: how many columns show the visible layers largest.

/** Space between cells, as a share of the board's width and height. */
const GAP_X = 0.18;
const GAP_Y = 0.22;
/** Room around the whole grid. */
const MARGIN = 1.08;

/**
 * The grid for `count` layers of a board `width` by `height` in a viewport of
 * `aspect` (width over height). `scale` is the world height the view must show
 * to fit it, so the smallest scale gives the largest previews; between equal
 * ones the grid with the fewest empty cells wins, then the fewest columns.
 */
export function compareGrid(count, aspect, width, height) {
  const cells = Math.max(1, Math.floor(count) || 1);
  let best = null;
  for (let columns = 1; columns <= cells; columns += 1) {
    const rows = Math.ceil(cells / columns);
    const empty = rows * columns - cells;
    const scale = MARGIN * Math.max(
      height * (rows + (rows - 1) * GAP_Y),
      width * (columns + (columns - 1) * GAP_X) / aspect,
    );
    const tolerance = best ? best.scale * 1e-6 : 0;
    if (!best || scale < best.scale - tolerance || (scale <= best.scale + tolerance && empty < best.empty)) {
      best = { columns, rows, empty, scale };
    }
  }
  return { columns: best.columns, rows: best.rows, scale: best.scale, pitchX: width * (1 + GAP_X), pitchY: height * (1 + GAP_Y) };
}
