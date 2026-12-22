/** What the board is measured by when it is to scale: a grid in millimetres, and rulers along its edges. */
import type { SvgCamera } from "../use-svg-viewport";
import type { Point } from "./geometry";
import { gridSteps, ticks } from "./formboard";

export const RULER = 20;

interface GridProps { /** Drawing units per millimetre. */ scale: number; /** Where both rulers read 0. */ origin: Point; camera: SvgCamera; size: { w: number; h: number } }

/** Millimetres at the edges of the view. */
const reach = ({ scale, origin, camera, size }: GridProps) => ({
  x: [camera.cx - size.w / (2 * camera.zoom), camera.cx + size.w / (2 * camera.zoom)].map((v) => (v - origin.x) / scale) as [number, number],
  y: [camera.cy - size.h / (2 * camera.zoom), camera.cy + size.h / (2 * camera.zoom)].map((v) => (v - origin.y) / scale) as [number, number],
});

export function ScaleGrid(props: GridProps) {
  const { scale, origin, camera } = props;
  const { x, y } = reach(props);
  const [major, minor] = gridSteps(scale * camera.zoom);
  const [left, right, top, bottom] = [...x.map((v) => origin.x + v * scale), ...y.map((v) => origin.y + v * scale)];
  const lines = (step: number) => [
    ...ticks(x, step).map((v) => `M${origin.x + v * scale} ${top}V${bottom}`), ...ticks(y, step).map((v) => `M${left} ${origin.y + v * scale}H${right}`),
  ].join("");
  return (
    <g pointerEvents="none" fill="none">
      <path d={lines(minor)} vectorEffect="non-scaling-stroke" className="stroke-border/40" />
      <path d={lines(major)} vectorEffect="non-scaling-stroke" className="stroke-border" />
    </g>
  );
}

export function ScaleRulers(props: GridProps) {
  const { scale, origin, camera, size } = props;
  const { x, y } = reach(props);
  const pixels = scale * camera.zoom;
  const [major, minor] = gridSteps(pixels);
  const across = (v: number) => size.w / 2 + (origin.x + v * scale - camera.cx) * camera.zoom;
  const down = (v: number) => size.h / 2 + (origin.y + v * scale - camera.cy) * camera.zoom;
  return (
    <svg className="pointer-events-none absolute inset-0 size-full select-none text-[10px] tabular-nums" aria-hidden>
      <path d={`M0 0H${size.w}V${RULER}H${RULER}V${size.h}H0Z`} className="fill-card" />
      <path d={`M${size.w} ${RULER}H${RULER}V${size.h}`} fill="none" className="stroke-border" />
      <path fill="none" className="stroke-muted-foreground/60"
        d={[...ticks(x, minor).map((v) => [across(v), `V${RULER - 4}`] as const).filter(([p]) => p > RULER).map(([p, to]) => `M${p} ${RULER}${to}`),
          ...ticks(y, minor).map((v) => [down(v), `H${RULER - 4}`] as const).filter(([p]) => p > RULER).map(([p, to]) => `M${RULER} ${p}${to}`)].join("")} />
      <g className="fill-muted-foreground">
        {ticks(x, major).map((v) => (across(v) > RULER + 12 ? <text key={v} x={across(v)} y={12} textAnchor="middle">{v}</text> : null))}
        {ticks(y, major).map((v) => (down(v) > RULER + 12 ? <text key={v} transform={`translate(12 ${down(v)}) rotate(-90)`} textAnchor="middle">{v}</text> : null))}
        <text x={RULER / 2} y={13} textAnchor="middle">mm</text>
      </g>
    </svg>
  );
}
