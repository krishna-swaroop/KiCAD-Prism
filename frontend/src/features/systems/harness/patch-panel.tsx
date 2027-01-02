import { useState } from "react";
import { ChevronDown, CircleDashed } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import { connectionName, type DocumentPatch, type Half } from "../api";
import { AssemblyFact, SectionField } from "../section-rail";
import { Figure, Way } from "../rail-figures";
import { AddMenu, Between, Fact, Head, Issues, Item, Section, Title } from "../rail-parts";
import { EndParts, SaverRow, fitSaver } from "./end-parts";
import { ChoiceField, NumberField, PartField } from "./fields";
import type { Wired } from "./harness-panel";
import { netBlocks, runMoves } from "./net-lines";
import { NetList, type WireLine } from "./net-list";
import { resizeOps } from "./patch";
import { PickList } from "./pick-list";
import { linkOf } from "./stretches";
import { linkTitle } from "./system-wiring";
import { netTitle } from "./wire-lines";

const KINDS = { "plug-socket": "Plug and socket", "feed-through": "Feed-through" };
const MOUNTINGS = { loose: "Loose", panel: "Panel" };

/** A patch connector: what it is, the harnesses on it, and which pin takes what. */
export function PatchPanel(props: Wired & { patch: DocumentPatch; onDelete: () => void; onHarness: (id: string) => void; onLink: (id: string) => void }) {
  const { document, view, pins, patch, canEdit, onApply, onDelete, onHarness, onLink } = props;
  const [moving, setMoving] = useState<string | null>(null);
  const shown = view.patches.find((p) => p.id === patch.id);
  const rows = shown?.pins ?? [];
  const used = new Set(rows.filter((r) => r.on.length || r.a.length || r.b.length).map((r) => r.number));
  const spare = rows.filter((r) => !used.has(r.number)).map((r) => ({ id: r.number, net: "Spare", look: "", stops: [{ pin: r.number }] }));
  const set = (what: object) => onApply([{ op: "set-patch", id: patch.id, set: what }]);
  const netOf = (row: (typeof rows)[number]) => row.net?.split("/").pop()?.split("#").pop() ?? row.on.map((x) => pins.get(x.link)?.find((p) => p.a === x.pin)?.net).find(Boolean) ?? "";
  const links = [...new Set(rows.flatMap((r) => r.on.map((x) => x.link)))];
  // Pins with wires that no link asks for.
  const loose = rows.filter((r) => used.has(r.number) && !r.on.length);
  const line = (row: (typeof rows)[number], a: string | null, b: string | null, net = netOf(row)): WireLine => ({ id: row.number, net, look: `${!!row.a.length} ${!!row.b.length}`, stops: [{ pin: row.number }, { pin: a }, { pin: b }] });
  /** The link as half `a` sees it: its near end first. */
  const turned = (link: string) => linkOf(document, link)?.through?.find((t) => t.patch === patch.id)?.half === "b";
  const list = (lines: WireLine[], label: string) => (
    <NetList label={label} lines={lines} lead={(own) => {
      const [first, last] = [own[0], own.at(-1)!];
      const row = rows.find((r) => r.number === first.id)!;
      const span = (i: number) => { const [p, q] = [first.stops[i].pin, last.stops[i].pin]; return p === q ? p : `${p}–${q}`; };
      const side = (half: Half, i: number) => <span className="flex items-center gap-1">{row[half].length ? null : <CircleDashed aria-label="Not wired" className="size-3" />}{span(i) ?? "—"}</span>;
      const button = (
        <Button size="xs" variant="ghost" className="min-w-12 justify-between bg-input/30 font-mono font-normal disabled:bg-transparent disabled:opacity-100" aria-label={`Pin ${span(0)}`} aria-haspopup="listbox" disabled={!canEdit} onClick={() => setMoving(first.id)}>
          {span(0)}{canEdit ? <ChevronDown className="text-muted-foreground" /> : null}
        </Button>
      );
      const run = own.map((l) => l.id);
      return (
        <div className="flex min-h-7 shrink-0 items-center gap-2 text-xs">
          {moving === first.id ? (
            <PickList label={`Move pin ${span(0)} to`} value={first.id} onClose={() => setMoving(null)}
              options={rows.filter((r) => runMoves(run, r.number, used, patch.pinCount)).map((r) => ({ value: r.number, code: r.number, label: used.has(r.number) ? netOf(r) || "—" : "", ...(run.includes(r.number) ? {} : { detail: used.has(r.number) ? "Swap" : "Spare" }) }))}
              onPick={(to) => {
                setMoving(null);
                const moves = runMoves(run, to, used, patch.pinCount);
                if (moves && Object.keys(moves).length) onApply([{ op: "move-patch-pins", id: patch.id, moves }]);
              }}>{button}</PickList>
          ) : button}
          <span className="flex items-center gap-1.5 font-mono text-muted-foreground">{side("a", 1)} → {side("b", 2)}</span>
        </div>
      );
    }} />
  );
  const halves = view.harnesses.flatMap((h) => h.ends.filter((e) => e.patch === patch.id).map((end) => ({ h, end })));
  const names = (ids: string[]) => ids.map((id, i) => <span key={id}>{i ? ", " : ""}<button type="button" className="hover:underline" onClick={() => onHarness(id)}>{document.harnesses?.find((h) => h.id === id)?.name}</button></span>);
  const [near, far] = shown?.harnesses ?? [[], []];
  return (
    <>
      <Head name={<Title label="Name" name={patch.name} canEdit={canEdit} onRename={(name) => set({ name })} />} type="patch" onDelete={canEdit ? onDelete : undefined} deleteLabel="Take out and join" />
      {near.length + far.length ? (
        <Figure><Way stops={[{ key: "a", name: near.length ? names(near) : "No harness" }, { key: "b", name: far.length ? names(far) : "No harness" }]} legs={[{ look: "mate", children: `${used.size} of ${patch.pinCount} pins used` }]} /></Figure>
      ) : null}
      <Issues findings={view.findings} about={(item) => item === patch.id} />
      <Section title="Connector" action={canEdit && !document.savers?.[patch.id] ? <AddMenu label="Add a part" choices={[{ key: "saver", name: "Connector saver" }]} onAdd={() => onApply([fitSaver(patch.id)])} /> : null}>
        <ChoiceField label="Kind" value={patch.kind ?? "plug-socket"} choices={KINDS} disabled={!canEdit} onSave={(kind) => set({ kind, ...(kind === "plug-socket" ? { part: null } : {}) })} />
        <ChoiceField label="Mounting" value={patch.mounting ?? "loose"} choices={MOUNTINGS} disabled={!canEdit} onSave={(mounting) => set({ mounting })} />
        <NumberField label="Pins" whole min={1} max={1000} value={patch.pinCount} disabled={!canEdit} onSave={(count) => {
          const made = count === null ? null : resizeOps(document, patch.id, count);
          if (made && "error" in made) toast.warning(made.error); else if (made) onApply(made.ops);
        }} />
        {patch.kind === "feed-through" ? <PartField label="Part" missing="No part" value={patch.part} disabled={!canEdit} onSave={(part) => set({ part })} /> : null}
        {spare.length ? <Fact label="Spare"><span className="font-mono">{netBlocks(spare)[0].runs.map((x) => x.stops[0].text).join(", ")}</span></Fact> : null}
        <SectionField id={patch.id} document={document} canEdit={canEdit} onApply={onApply} />
        <AssemblyFact id={patch.id} document={document} />
        <SaverRow document={document} at={patch.id} canEdit={canEdit} onApply={onApply} />
      </Section>
      {halves.map(({ h, end }) => <EndParts key={`${h.id}/${end.id}`} document={document} view={view} harness={h} end={end} title={`${h.name} · ${end.designator}`} saver={false} canEdit={canEdit} onApply={onApply} />)}
      {links.map((link) => (
        <Section key={link}>
          <Item wrap code={connectionName(link)} onClick={() => onLink(link)}><Between>{turned(link) ? linkTitle(document, link).split(" – ").reverse().join(" – ") : linkTitle(document, link)}</Between></Item>
          {list(rows.flatMap((row) => row.on.filter((x) => x.link === link).map((x) => {
            const asked = pins.get(link)?.find((p) => p.a === x.pin);
            const [near, far] = [x.pin, asked?.b ?? null];
            if (!turned(link)) return line(row, near, far, asked && netTitle(asked.ends, asked.net));
            return line(row, far, near, asked && netTitle(asked.ends && [asked.ends[1], asked.ends[0]], asked.net));
          })), `Pins of ${connectionName(link)}`)}
        </Section>
      ))}
      {loose.length ? <Section title="Not in a link">{list(loose.map((r) => line(r, null, null)), "Pins not in a link")}</Section> : null}
    </>
  );
}
