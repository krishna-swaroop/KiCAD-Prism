/** The drawings of the side panel: the way from one connector to another, a connector's face, a bundle cut through, and how far
 *  something is from done. */
import { useMemo, type ReactNode } from "react";
import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

import { WIRE_COLOURS } from "./harness/model";
import { minPitch, type Cavity, type Disc } from "./rail-geometry";

type Look = { color?: string | null; stripe?: string | null };
const paint = (name: string | null | undefined) => (name ? WIRE_COLOURS[name.toLowerCase()] ?? name : null);

/** Where a drawing sits, under the head. */
export function Figure({ label, children, className }: { label?: string; children: ReactNode; className?: string }) {
  return <section aria-label={label} className={cn("border-b bg-muted/40 px-4 py-3", className)}>{children}</section>;
}

export interface Stop { key: string; name: ReactNode; detail?: ReactNode; onSelect?: () => void; action?: ReactNode }
/** What joins two stops: a wire in its colours, a harness, two connectors pushed together, or nothing yet. */
export interface Leg { look: "harness" | "mate" | "open" | Look; children?: ReactNode }

/** A way from stop to stop, down the panel. */
export function Way({ stops, legs }: { stops: Stop[]; legs: Leg[] }) {
  return (
    <ol className="text-xs">
      {stops.map((stop, i) => {
        const leg = legs[i];
        const wire = leg && typeof leg.look === "object" ? leg.look : null;
        return (
          <li key={stop.key} className="relative pl-7">
            {leg ? (
              <span aria-hidden className={cn("absolute -bottom-2.5 left-[5px] top-2.5 flex w-1.5 justify-center", leg.look === "harness" && "border-x border-jacket-edge bg-jacket", leg.look === "mate" && "bg-foreground/60")}
                style={wire ? { background: paint(wire.color) ?? "hsl(var(--muted-foreground))", boxShadow: "0 0 0 1px hsl(var(--foreground) / 0.35)" } : undefined}>
                {leg.look === "open" ? <span className="border-l-2 border-dashed border-muted-foreground/60" /> : null}
                {wire?.stripe ? <span className="w-0.5" style={{ background: paint(wire.stripe)! }} /> : null}
              </span>
            ) : null}
            <span aria-hidden className="absolute left-0 top-1.5 size-4 rounded-[4px] border-[1.5px] border-foreground/70 bg-connector" />
            <div className="flex min-h-7 items-start gap-1">
              <div className="min-w-0 flex-1 py-1.5 leading-4">
                {stop.onSelect ? <button type="button" className="text-left font-medium [overflow-wrap:anywhere] hover:underline" onClick={stop.onSelect}>{stop.name}</button> : <span className="font-medium [overflow-wrap:anywhere]">{stop.name}</span>}
                {stop.detail ? <div className="text-muted-foreground [overflow-wrap:anywhere]">{stop.detail}</div> : null}
              </div>
              {stop.action}
            </div>
            {leg ? <div className="flex min-h-7 flex-wrap items-center gap-1.5 py-1 text-muted-foreground">{leg.children}</div> : null}
          </li>
        );
      })}
    </ol>
  );
}

export interface Measure { label: string; done: number; of: number; /** Goes to the first that is left. */ onNext?: () => void }

/** How much of each is done. */
export function Progress({ rows }: { rows: Measure[] }) {
  const some = rows.filter((r) => r.of > 0);
  if (!some.length) return null;
  return (
    <ul aria-label="Progress">
      {some.map(({ label, done, of, onNext }) => {
        const whole = done >= of;
        const body = (
          <>
            <span className="w-24 shrink-0 truncate text-muted-foreground">{label}</span>
            <span aria-hidden className="h-1 flex-1 overflow-hidden rounded-full bg-foreground/10"><span className={cn("block h-full rounded-full", whole ? "bg-success" : "bg-kind-harness")} style={{ width: `${(100 * Math.min(done, of)) / of}%` }} /></span>
            <span className="min-w-14 shrink-0 whitespace-nowrap text-right tabular-nums">{done}<span className="text-muted-foreground">{` / ${of}`}</span></span>
            {whole ? <Check aria-label="Done" className="size-3.5 shrink-0 text-success" /> : <span className="size-3.5 shrink-0" />}
          </>
        );
        const row = "-mx-2 flex h-7 w-[calc(100%+1rem)] items-center gap-2 rounded px-2 text-left text-xs";
        return <li key={label}>{!whole && onNext ? <button type="button" className={cn(row, "hover:bg-accent")} onClick={onNext}>{body}</button> : <div className={row}>{body}</div>}</li>;
      })}
    </ul>
  );
}

/** The biggest a cavity is drawn, px. */
const CAVITY = 24;

/** A harness's connector from the side its wires go in, each cavity where its contact is. */
export function Face({ cavities, picked, onPick }: { cavities: (Cavity & { title: string; look: Look | null; /** A link asks for a wire here. */ asked?: boolean })[]; picked?: string | null; onPick?: (number: string) => void }) {
  const { scale, pad, r, width, height, text } = useMemo(() => {
    const pitch = minPitch(cavities, 5);
    let w = 0;
    let h = 0;
    for (let i = 0; i < cavities.length; i += 1) {
      if (cavities[i].x > w) w = cavities[i].x;
      if (cavities[i].y > h) h = cavities[i].y;
    }
    const s = Math.min(CAVITY / pitch, 272 / (w + 1.6 * pitch));
    const p = 0.8 * pitch * s;
    const rad = 0.42 * pitch * s;
    return { scale: s, pad: p, r: rad, width: w * s + 2 * p, height: h * s + 2 * p, text: rad >= 8 };
  }, [cavities]);
  return (
    <div className="flex flex-col items-center gap-1.5">
      <svg width={width} height={height} role="group" aria-label="Wire side" className="overflow-visible">
        <rect x={0.5} y={0.5} width={width - 1} height={height - 1} rx={Math.min(8, pad)} className="fill-connector stroke-foreground/60" />
        {cavities.map((c) => {
          const [x, y] = [c.x * scale + pad, c.y * scale + pad];
          const fill = c.look ? paint(c.look.color) ?? "hsl(var(--muted-foreground))" : null;
          const on = picked === c.number;
          return (
            <g key={c.number} role={onPick ? "button" : undefined} aria-label={`Pin ${c.title}`} className={cn(onPick && "cursor-pointer [&:hover>circle]:stroke-primary")} onClick={() => onPick?.(c.number)}>
              <title>{c.title}</title>
              <circle cx={x} cy={y} r={r} className={cn(on ? "stroke-primary" : c.asked ? "stroke-warning" : "stroke-foreground/50", !fill && "fill-background")} fill={fill ?? undefined} strokeWidth={on ? 2.5 : c.asked ? 1.5 : 1} strokeDasharray={c.asked ? "2 2" : undefined} />
              {c.look?.stripe ? <rect x={x - r} y={y - r / 5} width={2 * r} height={(2 * r) / 5} fill={paint(c.look.stripe)!} className="pointer-events-none" /> : null}
              {text ? <text x={x} y={y} dy="0.35em" textAnchor="middle" fontSize={9} className="pointer-events-none select-none font-mono" fill={fill ? (dark(fill) ? "#fff" : "#111") : "hsl(var(--muted-foreground))"}>{c.number}</text> : null}
            </g>
          );
        })}
      </svg>
      <span className="flex w-full justify-between text-[11px] text-muted-foreground" style={{ maxWidth: Math.max(width, 120) }}>
        {text ? null : <span className="font-mono">{cavities[0].number}–{cavities.at(-1)!.number}</span>}<span className={cn(text && "w-full text-center")}>Wire side</span>
      </span>
    </div>
  );
}

function dark(colour: string): boolean {
  const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(colour);
  if (!hex) return true;
  const [r, g, b] = hex.slice(1).map((v) => parseInt(v, 16));
  return 0.3 * r + 0.59 * g + 0.11 * b < 140;
}

const COVER: Record<string, string> = { braid: "#a9abb2", sleeve: "#4a4b52", "heat-shrink": "#26262a", boot: "#26262a", tape: "#5b5b62" };

/** A bundle, cable or twist cut through: every wire at its size, with what goes round them. */
export function CrossSection({ discs, diameterMm, covers = [], children, onPick }: {
  discs: (Disc & { title: string; look: Look })[]; /** Without what covers it. */ diameterMm: number; covers?: string[]; children?: ReactNode; onPick?: (id: string) => void;
}) {
  const ring = Math.max(0.35, diameterMm * 0.05);
  const outer = diameterMm / 2 + ring * covers.length;
  const view = outer * 1.04;
  return (
    <div className="flex items-center gap-5">
      <svg width={112} height={112} viewBox={`${-view} ${-view} ${2 * view} ${2 * view}`} role="group" aria-label="Cross section" className="shrink-0">
        {covers.map((kind, i) => ({ kind, i })).reverse().map(({ kind, i }) => <circle key={i} r={diameterMm / 2 + ring * (i + 1)} fill={COVER[kind] ?? COVER.tape} stroke="hsl(var(--background))" strokeWidth={ring * 0.12}><title>{kind.charAt(0).toUpperCase() + kind.slice(1)}</title></circle>)}
        <circle r={diameterMm / 2} className="fill-background" />
        {discs.map((d) => (d.group ? (
          <circle key={d.id} cx={d.x} cy={d.y} r={d.d / 2} className={d.group === "cable" ? "fill-muted stroke-foreground/70" : "fill-foreground/10"} strokeWidth={d.group === "cable" ? diameterMm * 0.025 : 0} />
        ) : (
          <g key={d.id} role={onPick ? "button" : undefined} aria-label={d.title} className={cn(onPick && "cursor-pointer [&:hover>circle]:stroke-primary")} onClick={() => onPick?.(d.id)}>
            <title>{d.title}</title>
            <circle cx={d.x} cy={d.y} r={d.d * 0.47} fill={paint(d.look.color) ?? "hsl(var(--muted-foreground))"} className="stroke-foreground/60" strokeWidth={diameterMm * 0.012} />
            {d.look.stripe ? <circle cx={d.x} cy={d.y} r={d.d * 0.16} fill={paint(d.look.stripe)!} className="pointer-events-none" /> : null}
          </g>
        )))}
      </svg>
      {children ? <dl className="min-w-0 space-y-2">{children}</dl> : null}
    </div>
  );
}

/** A number beside a drawing. */
export function Reading({ label, children }: { label: string; children: ReactNode }) {
  return <div><dt className="text-[11px] leading-4 text-muted-foreground">{label}</dt><dd className="text-sm font-medium leading-5 tabular-nums">{children}</dd></div>;
}
