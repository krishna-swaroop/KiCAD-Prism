import { SCH } from "../sheet/theme";
import { HEADER, ROW, insulation, type Board, type BoardBundle, type BoardEnd, type BoardNode, type Point } from "./geometry";

const FONT = "Inter, ui-sans-serif, sans-serif";
const TEXT = 2.2;

function Label({ at, children, size = TEXT, anchor = "start", fill = SCH.labelLocal, weight = 400, halo = false }: {
  at: Point; children: string; size?: number; anchor?: "start" | "middle" | "end"; fill?: string; weight?: number;
  /** A paper-coloured outline, so a line under the text does not cut it. */
  halo?: boolean;
}) {
  return (
    <text x={at.x} y={at.y} fontSize={size} fontFamily={FONT} textAnchor={anchor} fill={fill} fontWeight={weight}
      dominantBaseline="central" {...(halo ? { stroke: SCH.sheetBackground, strokeWidth: 0.8, paintOrder: "stroke" } : {})}>
      {children}
    </text>
  );
}

function End({ end, selected, wireColours, hot }: {
  end: BoardEnd; selected: string | null; wireColours: Map<string, { base: string; stripe?: string }>; hot: string | null;
}) {
  const isSelected = selected === end.id;
  return (
    <g data-end={end.id}>
      {isSelected ? <rect x={end.x - 1} y={end.y - 1} width={end.w + 2} height={end.h + 2} rx={1.2} fill={SCH.shadow} /> : null}
      <rect x={end.x} y={end.y} width={end.w} height={end.h} rx={0.8} fill={SCH.componentBody} stroke={SCH.componentOutline} strokeWidth={0.25} />
      <Label at={{ x: end.x + 2, y: end.y + 2.6 }} weight={600} fill={SCH.reference}>{end.title}</Label>
      <Label at={{ x: end.x + 2, y: end.y + 5.8 }} size={TEXT * 0.8} fill={SCH.value}>{end.parts || (end.hidden ? `+${end.hidden}` : "")}</Label>
      <line x1={end.x} x2={end.x + end.w} y1={end.y + HEADER} y2={end.y + HEADER} stroke={SCH.componentOutline} strokeWidth={0.15} />
      {end.cavities.map((c) => {
        const colour = c.wire ? wireColours.get(c.wire) : undefined;
        const rowKey = `${end.id}:${c.number}`;
        const rowSelected = (c.wire && selected === c.wire) || hot === rowKey;
        return (
          <g key={c.number} data-cavity={rowKey}>
            {rowSelected ? <rect x={end.x + 0.3} y={c.at.y - ROW / 2} width={end.w - 0.6} height={ROW} fill={SCH.shadow} /> : null}
            <Label at={{ x: end.x + 2, y: c.at.y }} fill={SCH.pinNumber}>{c.number}</Label>
            <Label at={{ x: end.x + 11, y: c.at.y }} fill={SCH.pinName}>{(c.net ?? c.name).replace(/^\//, "").slice(0, 22)}</Label>
            {c.wire ? (
              <>
                <rect x={end.x + end.w - 13} y={c.at.y - 1.1} width={5} height={2.2} rx={0.4}
                  fill={insulation(colour?.base)} stroke={SCH.labelLocal} strokeWidth={0.1} />
                {colour?.stripe ? <rect x={end.x + end.w - 13} y={c.at.y - 0.35} width={5} height={0.7} fill={insulation(colour.stripe)} /> : null}
                <Label at={{ x: end.x + end.w - 2, y: c.at.y }} anchor="end" size={TEXT * 0.85} fill={SCH.fields}>{c.wire}</Label>
              </>
            ) : null}
          </g>
        );
      })}
    </g>
  );
}

function Node({ node, selected }: { node: BoardNode; selected: boolean }) {
  if (node.kind === "breakout") {
    const c = { x: node.x + node.w / 2, y: node.y + node.h / 2 };
    return (
      <g data-node={node.id}>
        {selected ? <circle cx={c.x} cy={c.y} r={node.w} fill={SCH.shadow} /> : null}
        <circle cx={c.x} cy={c.y} r={node.w / 2} fill={SCH.junction} />
        <Label at={{ x: c.x, y: c.y + 4 }} anchor="middle" fill={SCH.reference}>{node.title}</Label>
      </g>
    );
  }
  return (
    <g data-node={node.id}>
      {selected ? <rect x={node.x - 1} y={node.y - 1} width={node.w + 2} height={node.h + 2} rx={1.2} fill={SCH.shadow} /> : null}
      <rect x={node.x} y={node.y} width={node.w} height={node.h} rx={0.8} fill={SCH.sheetBackground} stroke={SCH.sheet}
        strokeWidth={0.35} strokeDasharray="1.2 0.6" />
      <Label at={{ x: node.x + node.w / 2, y: node.y + 3.6 }} anchor="middle" weight={600} fill={SCH.sheetName}>{node.title}</Label>
      <Label at={{ x: node.x + node.w / 2, y: node.y + 8 }} anchor="middle" size={TEXT * 0.8} fill={SCH.sheetFilename}>{node.parts}</Label>
    </g>
  );
}

function Bundle({ bundle, selected }: { bundle: BoardBundle; selected: boolean }) {
  const width = 1 + Math.min(bundle.wires, 40) * 0.08;
  return (
    <g data-bundle={bundle.id}>
      {selected ? <path d={bundle.path} fill="none" stroke={SCH.shadow} strokeWidth={width + 2.4} strokeLinecap="round" /> : null}
      <path d={bundle.path} fill="none" stroke="rgb(90, 90, 90)" strokeWidth={width} strokeLinecap="round" />
      <Label at={{ x: bundle.mid.x, y: bundle.mid.y - width / 2 - 2 }} anchor="middle" fill={SCH.fields} halo>{bundle.label}</Label>
    </g>
  );
}

/** The formboard, in its own millimetres; the caller sets the viewBox. */
export function FormboardSvg({ board, selected, wireColours, hot, drawing }: {
  board: Board;
  selected: string | null;
  wireColours: Map<string, { base: string; stripe?: string }>;
  /** `end:cavity` the Wire tool holds or hovers. */
  hot: string | null;
  /** A wire being drawn: from its first cavity to the cursor. */
  drawing: [Point, Point] | null;
}) {
  return (
    <g>
      {board.bundles.map((b) => <Bundle key={b.id} bundle={b} selected={selected === b.id} />)}
      {board.points.map((p) => (p.kind === "end"
        ? <End key={p.id} end={p} selected={selected} wireColours={wireColours} hot={hot} />
        : <Node key={p.id} node={p} selected={selected === p.id} />))}
      {drawing ? (
        <line x1={drawing[0].x} y1={drawing[0].y} x2={drawing[1].x} y2={drawing[1].y} stroke={SCH.wire} strokeWidth={0.4}
          strokeDasharray="1 0.6" />
      ) : null}
    </g>
  );
}
