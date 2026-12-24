import { usePlotArea, useXAxisScale, useYAxisScale } from "recharts";

import { SERIES, TICK } from "./chart-parts";
import { spread } from "./curves";

/** What the suite's plots write on themselves, so that no legend has to: names at line ends, limits, and the points that matter. */

export const BAD = "hsl(var(--destructive))";
const INK = "hsl(var(--foreground))";
/** Keeps a label readable where it crosses a line. */
const HALO = { stroke: "hsl(var(--background))", strokeWidth: 4, strokeLinejoin: "round", paintOrder: "stroke" } as const;
/** Room at the right for names at line ends. */
export const NAMES = 118;

export interface EndName { key: string; name: string; value: number | null | undefined; color: string; strong?: boolean; onPick?: () => void }

/** Each line's name at its end, moved apart where ends meet and led back to its line. */
export function EndNames({ lines }: { lines: EndName[] }) {
    const plot = usePlotArea();
    const y = useYAxisScale();
    if (!plot || !y) return null;
    const inside = (at: number) => Math.min(plot.y + plot.height, Math.max(plot.y, at));
    const ends = lines.flatMap((line) => {
        const end = line.value === null || line.value === undefined ? NaN : Number(y(line.value));
        return Number.isFinite(end) ? [{ line, end: inside(end) }] : [];
    }).sort((a, b) => a.end - b.end);
    const places = spread(ends.map(({ end }) => end), plot.y + 4, plot.y + plot.height - 4);
    const edge = plot.x + plot.width;
    return (
        <g>
            {ends.map(({ line, end }, k) => (
                <g key={line.key} data-own-click={line.onPick ? "" : undefined} className={line.onPick && "cursor-pointer"} onClick={line.onPick && ((event) => { event.stopPropagation(); line.onPick!(); })}>
                    <path d={`M${edge + 2},${end} L${edge + 14},${places[k]}`} fill="none" stroke={line.color} strokeOpacity={0.6} />
                    <text x={edge + 18} y={places[k] + 4} fontSize={TICK.fontSize} fontWeight={line.strong ? 600 : 400}
                        fill={line.strong ? INK : TICK.fill} className={line.onPick && "hover:fill-foreground"}>{line.name}</text>
                </g>
            ))}
        </g>
    );
}

/** A limit's name, inside the plot on its line. */
export function LimitName({ value, text, side = "above", end = "right" }: { value: number; text: string; side?: "above" | "below"; end?: "left" | "right" }) {
    const plot = usePlotArea();
    const y = useYAxisScale();
    const at = y ? Number(y(value)) : NaN;
    if (!plot || !Number.isFinite(at)) return null;
    return (
        <text x={end === "right" ? plot.x + plot.width - 6 : plot.x + 6} y={side === "above" ? at - 6 : at + 14} textAnchor={end === "right" ? "end" : "start"}
            fontSize={TICK.fontSize} fill={BAD} {...HALO}>{text}</text>
    );
}

/** The name of a level that is no limit, on its line at the right. */
export function LevelName({ value, text }: { value: number; text: string }) {
    const plot = usePlotArea();
    const y = useYAxisScale();
    const at = y ? Number(y(value)) : NaN;
    if (!plot || !Number.isFinite(at)) return null;
    return <text x={plot.x + plot.width - 6} y={at - 6} textAnchor="end" fontSize={TICK.fontSize} fill={INK} {...HALO}>{text}</text>;
}

export interface Mark { key: string; x: number; y: number; name: string; value?: string; tone?: "bad" | "plain"; /** Named under the point if there is room: a low one. */ below?: boolean; onPick?: () => void }

/** Points worth a word, named where there is room: above the point, else below it (a low one the other way round), else only the dot. */
export function Marks({ marks }: { marks: Mark[] }) {
    const plot = usePlotArea();
    const [x, y] = [useXAxisScale(), useYAxisScale()];
    if (!plot || !x || !y) return null;
    const taken: { left: number; right: number; top: number; bottom: number }[] = [];
    const placed = marks.flatMap((mark) => {
        const [px, py] = [Number(x(mark.x)), Number(y(mark.y))];
        if (!Number.isFinite(px) || !Number.isFinite(py) || px < plot.x - 1 || px > plot.x + plot.width + 1) return [];
        const width = 6.4 * (mark.name.length + (mark.value ? mark.value.length + 1 : 0)) + 6;
        const left = Math.min(Math.max(px - width / 2, plot.x + 2), plot.x + plot.width - width);
        const box = (mark.below ? [py + 9, py - 22] : [py - 22, py + 9]).map((top) => ({ left, right: left + width, top, bottom: top + 14 }))
            .find((one) => one.top >= plot.y - 12 && one.bottom <= plot.y + plot.height && !taken.some((other) => one.left < other.right && other.left < one.right && one.top < other.bottom && other.top < one.bottom));
        if (box) taken.push(box);
        return [{ mark, px, py, box }];
    });
    return (
        <g>
            {placed.map(({ mark, px, py, box }) => (
                <g key={mark.key} data-own-click={mark.onPick ? "" : undefined} className={mark.onPick && "cursor-pointer"} onClick={mark.onPick && ((event) => { event.stopPropagation(); mark.onPick!(); })}>
                    <title>{[mark.name, mark.value].filter(Boolean).join(" ")}</title>
                    <circle cx={px} cy={py} r={10} fill="transparent" />
                    <circle cx={px} cy={py} r={4} fill={mark.tone === "bad" ? BAD : SERIES.board} stroke="hsl(var(--background))" strokeWidth={2} />
                    {box && (
                        <text x={box.left + 3} y={box.top + 11} fontSize={TICK.fontSize} fill={INK} {...HALO}>
                            {mark.name}{mark.value && <tspan fill={TICK.fill} dx={4}>{mark.value}</tspan>}
                        </text>
                    )}
                </g>
            ))}
        </g>
    );
}

/** What is plotted, written in the plot's own corner. */
export function PlotName({ children, note }: { children: string; note?: string }) {
    const plot = usePlotArea();
    if (!plot) return null;
    return (
        <g fontSize={TICK.fontSize} {...HALO}>
            <text x={plot.x + 6} y={plot.y + 12} fill={INK} {...HALO}>{children}</text>
            {note && <text x={plot.x + plot.width - 6} y={plot.y + 12} textAnchor="end" fill={TICK.fill} {...HALO}>{note}</text>}
        </g>
    );
}
