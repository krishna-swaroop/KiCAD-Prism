import type { SelectBox } from "./select-box";

/** The box being drawn, with how many things it takes. */
export const BoxMark = ({ box, zoom, count, one }: { box: SelectBox; zoom: number; count: number; one?: string }) => (
  <g pointerEvents="none">
    <rect x={box.x} y={box.y} width={box.w} height={box.h} strokeWidth={1 / zoom} strokeDasharray={box.touching ? `${5 / zoom} ${3 / zoom}` : undefined} className="fill-primary/10 stroke-primary" />
    {one ? <text x={box.x} y={box.y - 6 / zoom} fontSize={12 / zoom} strokeWidth={4 / zoom} strokeLinejoin="round" style={{ paintOrder: "stroke" }} className="select-none fill-foreground stroke-background font-medium">{`${count} ${count === 1 ? one : `${one}s`}`}</text> : null}
  </g>
);
