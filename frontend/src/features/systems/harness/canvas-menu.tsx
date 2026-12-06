/** The Schematic view's right-click menu: on a wire, a card or splice, or the empty canvas. */
import { useState } from "react";
import { Cable } from "lucide-react";

import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

import type { DocumentHarness, SystemRecord, ViewHarness } from "../api";
import { AutowireDialog } from "./autowire-dialog";
import { addPortOps, removeOps, spliceOps } from "./ops";
import type { Point, Schematic } from "./schematic";
import { waypointsOp } from "./waypoints";

type Op = Record<string, unknown>;

export type Menu = { screen: Point; at: Point; target: { wire: string } | { end: string } | null };

export function CanvasMenu({ menu, onClose, record, harness, shown, sch, onApply }: {
  menu: Menu | null; onClose: () => void; record: SystemRecord; harness: DocumentHarness; shown: ViewHarness; sch: Schematic;
  onApply: (ops: Op[]) => Promise<boolean>;
}) {
  const menuTarget = menu?.target;
  const bound = harness.ends.filter((e) => e.occ);
  const pairs = bound.flatMap((a, i) => bound.slice(i + 1).map((b) => [a, b] as const));
  const [wiring, setWiring] = useState<[string, string] | null>(null);
  return (
  <>
  {wiring ? (
    <AutowireDialog record={record} harness={harness} shown={shown} pair={wiring} onApply={onApply} onClose={() => setWiring(null)} />
  ) : null}
  <DropdownMenu open={menu !== null} onOpenChange={(open) => !open && onClose()}>
    <DropdownMenuTrigger asChild>
      <span className="pointer-events-none absolute h-0 w-0" style={{ left: menu?.screen.x ?? 0, top: menu?.screen.y ?? 0 }} />
    </DropdownMenuTrigger>
    <DropdownMenuContent align="start">
      {menuTarget && "wire" in menuTarget ? (
        <>
          <DropdownMenuItem onSelect={() => void onApply([
            ...spliceOps(harness, menuTarget.wire, shown.wires.find((w) => w.id === menuTarget.wire)?.route?.[0] ?? null),
            // The wire's bends were for its whole run; split at the splice, it turns once into it.
            ...(sch.wires.find((w) => w.id === menuTarget.wire)?.waypoints.length
              ? [waypointsOp(record.document, harness.id, menuTarget.wire, [])] : []),
          ])}>Add splice</DropdownMenuItem>
          {sch.wires.find((w) => w.id === menuTarget.wire)?.waypoints.length ? (
            <DropdownMenuItem onSelect={() => void onApply([waypointsOp(record.document, harness.id, menuTarget.wire, [])])}>
              Straighten
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem onSelect={() => void onApply(removeOps(harness, menuTarget.wire))}>{`Delete ${menuTarget.wire}`}</DropdownMenuItem>
        </>
      ) : null}
      {menuTarget && "end" in menuTarget ? (
        <DropdownMenuItem onSelect={() => void onApply(removeOps(harness, menuTarget.end))}>{`Remove ${menuTarget.end}`}</DropdownMenuItem>
      ) : null}
      {!menuTarget ? (
        <>
          <DropdownMenuItem onSelect={() => void onApply(addPortOps(harness, "left"))}>Add port left</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => void onApply(addPortOps(harness, "right"))}>Add port right</DropdownMenuItem>
          {pairs.map(([a, b]) => (
            <DropdownMenuItem key={`${a.id}-${b.id}`} onSelect={() => setWiring([a.id, b.id])}>
              {`Autowire ${a.id} ↔ ${b.id}…`}
            </DropdownMenuItem>
          ))}
          {harness.wires.length ? (
            <DropdownMenuItem onSelect={() => void onApply([{ op: "colour-wires", harness: harness.id, policy: "function" }])}>
              Colour by function
            </DropdownMenuItem>
          ) : null}
        </>
      ) : null}
    </DropdownMenuContent>
  </DropdownMenu>
  </>
  );
}

/** The canvas bar's Wire menu (U-5): autowire any two bound ports, colour by function. */
export function WireMenu({ record, harness, shown, onApply }: {
  record: SystemRecord; harness: DocumentHarness; shown: ViewHarness; onApply: (ops: Op[]) => Promise<boolean>;
}) {
  const bound = harness.ends.filter((e) => e.occ);
  const pairs = bound.flatMap((a, i) => bound.slice(i + 1).map((b) => [a, b] as const));
  const [wiring, setWiring] = useState<[string, string] | null>(null);
  return (
    <>
    {wiring ? (
      <AutowireDialog record={record} harness={harness} shown={shown} pair={wiring} onApply={onApply} onClose={() => setWiring(null)} />
    ) : null}
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" title="Wire" aria-label="Wire" disabled={pairs.length === 0 && harness.wires.length === 0}>
          <Cable className="h-4 w-4" />
          Wire
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {pairs.map(([a, b]) => (
          <DropdownMenuItem key={`${a.id}-${b.id}`} onSelect={() => setWiring([a.id, b.id])}>
            {`Autowire ${a.id} ↔ ${b.id}…`}
          </DropdownMenuItem>
        ))}
        {harness.wires.length ? (
          <DropdownMenuItem onSelect={() => void onApply([{ op: "colour-wires", harness: harness.id, policy: "function" }])}>
            Colour by function
          </DropdownMenuItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
    </>
  );
}
