import { useEffect, useMemo, useRef, type RefObject } from "react";
import { toast } from "sonner";

import { useCommittedRef } from "@/hooks/use-committed-ref";
import { cn } from "@/lib/utils";
import type { PrismSemanticViewerElement } from "@/types/prism-semantic-viewer";

import type { Op, Pose, Spot, SystemDocument, SystemModel } from "../api";
import { useShown } from "../kept";
import { newConnector } from "../section-rail";
import { spotIn, viewerPoint } from "./scene";

/** A press that moved further turns the view. */
const CLICK_PX = 4;

/** What the next click on a shape places: one connector of `device`, a patch connector, or a new connector. */
export interface Pointing { device: string | null; name: string | null }

/** The op that puts a connector at `spot`, or why it cannot go there. */
export function placeConnector(document: SystemDocument, pointing: Pointing, path: string, spot: Spot): { op: Op; name: string } | { error: string } {
  const thing = document.occurrences?.find((o) => o.id === path);
  const patch = document.patches?.find((p) => p.id === path);
  if (pointing.device && pointing.device !== path) return { error: `Click ${[...(document.occurrences ?? []), ...(document.patches ?? [])].find((o) => o.id === pointing.device)?.name ?? "the device"}` };
  if (patch) return { op: { op: "set-patch", id: path, set: { at: spot } }, name: patch.name };
  if (!thing?.connectors) return { error: thing ? `${thing.name} has the connectors of its part` : "Click a device or patch connector" };
  const name = pointing.name ?? newConnector(new Set(thing.connectors.map((c) => c.name)));
  const connectors = thing.connectors.some((c) => c.name === name)
    ? thing.connectors.map((c) => (c.name === name ? { ...c, at: spot } : c)) : [...thing.connectors, { name, pinCount: 1, at: spot }];
  return { op: { op: "set-connectors", id: path, connectors }, name };
}

/** Where connectors are on the devices' shapes, over the 3D view, and the tool that puts them there. */
export function ConnectorMarks({ viewer, host, document, poses, models, selected, pointing, byName, onPlaced, onStop, onSelect }: {
  viewer: PrismSemanticViewerElement | null; host: RefObject<HTMLDivElement | null>; document: SystemDocument;
  /** Where each thing is drawn. */ poses: ReadonlyMap<string, Pose>; models: ReadonlyMap<string, SystemModel>;
  selected: string | null; pointing: Pointing | null; /** Selects single connectors, by name, rather than what they are on. */ byName?: boolean;
  onPlaced: (op: Op, device: string) => void; onStop: () => void; onSelect: (id: string) => void;
}) {
  const marks = useMemo(() => [
    ...(document.occurrences ?? []).flatMap((o) => (o.connectors ?? []).map((c) => ({ id: o.id, of: o.name, name: c.name, at: c.at }))),
    ...(document.patches ?? []).map((p) => ({ id: p.id, of: p.name, name: p.name, at: p.at })),
  ].flatMap(({ at, ...mark }) => {
    const model = models.get(mark.id);
    return at && model ? [{ ...mark, key: `${mark.id}/${mark.name}`, point: viewerPoint(at.pointMm, model.up) }] : [];
  }), [document.occurrences, document.patches, models]);
  const dots = useRef(new Map<string, HTMLButtonElement>());
  const hover = useRef<HTMLSpanElement>(null);
  const latest = useCommittedRef({ document, poses, pointing, onPlaced, onStop });

  const shown = useShown();
  useEffect(() => {
    const area = host.current;
    if (!viewer || !marks.length || !shown || !area) return undefined;
    let rect: DOMRect | null = area.getBoundingClientRect();
    let frame = 0;
    let activeUntil = performance.now() + 250;
    const lastPos = new Map<string, string>();
    const invalidateRect = () => {
      rect = area.getBoundingClientRect();
      lastPos.clear();
      kick(100);
    };
    const draw = () => {
      frame = 0;
      const box = rect ?? (rect = area.getBoundingClientRect());
      if (typeof viewer.projectPoint !== "function") return;
      for (const mark of marks) {
        const dot = dots.current.get(mark.key);
        if (!dot) continue;
        const at = viewer.projectPoint(mark.point, mark.id);
        const key = at ? `${(at.x - box.left).toFixed(1)},${(at.y - box.top).toFixed(1)}` : "hidden";
        if (lastPos.get(mark.key) === key) continue;
        lastPos.set(mark.key, key);
        dot.style.visibility = at ? "visible" : "hidden";
        if (at) dot.style.transform = `translate(${at.x - box.left}px, ${at.y - box.top}px)`;
      }
      if (performance.now() < activeUntil) frame = requestAnimationFrame(draw);
    };
    const kick = (ms = 400) => {
      activeUntil = Math.max(activeUntil, performance.now() + ms);
      if (!frame) frame = requestAnimationFrame(draw);
    };
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(invalidateRect) : null;
    ro?.observe(area);
    const onMove = (e: PointerEvent) => { if (e.buttons) kick(250); };
    const onWheel = () => kick(400);
    const onKey = () => kick(400);
    area.addEventListener("pointermove", onMove, { passive: true });
    area.addEventListener("pointerup", onWheel, { passive: true });
    area.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("resize", invalidateRect, { passive: true });
    window.addEventListener("keydown", onKey, { passive: true });
    draw();
    const drawn = dots.current;
    return () => {
      if (frame) cancelAnimationFrame(frame);
      ro?.disconnect();
      area.removeEventListener("pointermove", onMove);
      area.removeEventListener("pointerup", onWheel);
      area.removeEventListener("wheel", onWheel);
      window.removeEventListener("resize", invalidateRect);
      window.removeEventListener("keydown", onKey);
      // Each says for itself whether it shows, so it would show through a hidden view.
      for (const dot of drawn.values()) dot.style.visibility = "hidden";
    };
  }, [viewer, marks, host, shown]);

  const on = pointing !== null && shown;
  useEffect(() => {
    const area = host.current;
    if (!on || !viewer || !area) return undefined;
    let down: { x: number; y: number } | null = null;
    const show = (at: { x: number; y: number } | null) => {
      const box = area.getBoundingClientRect();
      if (!hover.current) return;
      hover.current.style.visibility = at ? "visible" : "hidden";
      if (at) hover.current.style.transform = `translate(${at.x - box.left}px, ${at.y - box.top}px)`;
    };
    const press = (event: PointerEvent) => { down = event.button === 0 ? { x: event.clientX, y: event.clientY } : null; };
    const move = (event: PointerEvent) => { if (!event.buttons) show(viewer.pickSurfaceAt(event.clientX, event.clientY) ? { x: event.clientX, y: event.clientY } : null); };
    const release = (event: PointerEvent) => {
      const start = down;
      down = null;
      const { document: now, poses: at, pointing: what, onPlaced: placed } = latest.current;
      if (!start || !what || Math.hypot(event.clientX - start.x, event.clientY - start.y) > CLICK_PX) return;
      const hit = viewer.pickSurfaceAt(event.clientX, event.clientY);
      const pose = hit && at.get(hit.occurrence);
      if (!hit || !pose) return;
      const made = placeConnector(now, what, hit.occurrence, spotIn(pose, hit.pointMm, hit.normal));
      if ("error" in made) toast.warning(made.error); else placed(made.op, hit.occurrence);
    };
    const key = (event: KeyboardEvent) => { if (event.key === "Escape") { event.stopPropagation(); latest.current.onStop(); } };
    area.addEventListener("pointerdown", press, true);
    area.addEventListener("pointermove", move, true);
    area.addEventListener("pointerup", release, true);
    window.addEventListener("keydown", key, true);
    return () => {
      area.removeEventListener("pointerdown", press, true);
      area.removeEventListener("pointermove", move, true);
      area.removeEventListener("pointerup", release, true);
      window.removeEventListener("keydown", key, true);
    };
  }, [on, viewer, host, latest]);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {marks.map((m) => (
        <button key={m.key} type="button" ref={(e) => { if (e) dots.current.set(m.key, e); else dots.current.delete(m.key); }} aria-label={m.of === m.name ? m.name : `${m.name} of ${m.of}`}
          className={cn("invisible absolute left-0 top-0 size-0", !on && "pointer-events-auto")} onClick={() => onSelect(byName ? m.name : m.id)}>
          <span className={cn("absolute -left-1.5 -top-1.5 size-3 rounded-full border-2 border-background", selected === (byName ? m.name : m.id) ? "bg-primary" : "bg-muted-foreground")} />
          {byName || selected === m.id || on ? <span className="absolute left-2.5 top-[-9px] rounded bg-background/90 px-1 font-mono text-xs text-foreground">{m.name}</span> : null}
        </button>
      ))}
      {on ? <span ref={hover} className="invisible absolute left-0 top-0 size-0"><span className="absolute -left-2 -top-2 size-4 rounded-full border-2 border-primary" /></span> : null}
    </div>
  );
}
