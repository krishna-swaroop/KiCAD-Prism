import { BaseEdge, EdgeLabelRenderer, type EdgeProps } from "@xyflow/react";

/** The power tree's wires: level lines on and off the rails' bars, as thick as their share of the current. */

export interface WireData extends Record<string, unknown> {
    /** The height of a wire between two bars; any other runs at its element's. */
    y?: number;
    from: "bar" | "element";
    /** Ends in an arrow: what it feeds only takes. */
    arrow: boolean;
    /** The part on the wire between two rails. */
    part?: string;
}

/** A wire's width for its current, px: by the square root, so small ones still show beside the largest. */
export const wireWidth = (amps: number, largest: number) => 1.25 + 4.25 * Math.sqrt(largest > 0 ? Math.min(1, amps / largest) : 0);

export function WireEdge({ sourceX, sourceY, targetX, targetY, data, style }: EdgeProps) {
    const { y, from, arrow, part } = data as WireData;
    const level = y ?? (from === "bar" ? targetY : sourceY);
    const width = Number(style?.strokeWidth ?? 1.25);
    const half = 3 + width / 2;
    // The handles reach past the bar and past the elements' edges.
    const start = from === "bar" ? sourceX - 9 : sourceX - 4;
    const end = arrow ? targetX - 7 : targetX + 9;
    return (
        <>
            <BaseEdge path={`M ${start} ${level} H ${end}`} style={style} />
            {arrow && <path d={`M ${targetX - 8} ${level - half} L ${targetX - 1} ${level} L ${targetX - 8} ${level + half} Z`} fill={style?.stroke} />}
            {part && (
                <EdgeLabelRenderer>
                    <div className="absolute rounded-sm border border-foreground/50 bg-card px-1.5 py-0.5 font-mono text-[11px] font-semibold text-card-foreground"
                        style={{ transform: `translate(-50%, -50%) translate(${(start + end) / 2}px, ${level}px)` }}>{part}</div>
                </EdgeLabelRenderer>
            )}
        </>
    );
}

export const EDGE_TYPES = { wire: WireEdge };
