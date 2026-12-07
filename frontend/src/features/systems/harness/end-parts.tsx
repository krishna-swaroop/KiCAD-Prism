/** A harness end's parts in the rail (F6): housing and contact, the accessories, and each wired cavity's contact. */
import { Input } from "@/components/ui/input";

import type { AccessoryKind, DocumentHarness, HarnessCovering, ViewHarness } from "../api";
import { Choice, Field, Heading, ROW_CLASS } from "./rail-fields";

type Op = Record<string, unknown>;
type End = DocumentHarness["ends"][number];
type Bundle = DocumentHarness["bundles"][number];

export const ACCESSORIES: [AccessoryKind, string][] = [
  ["backshell", "Backshell"], ["boot", "Boot"], ["dust-cover", "Dust cover"], ["lock", "Lock"], ["seal", "Seal"],
  ["cavity-plug", "Cavity plug"],
];

export const COVERINGS: HarnessCovering["kind"][] = ["sleeve", "heat-shrink", "tape", "conduit", "braid"];

/** An input that applies on Enter or blur when its value changed, optionally proposing catalog MPNs via datalist. */
function Cell({ label, value, placeholder, disabled, className, options, listId, onCommit }: {
  label: string; value: string | number | null | undefined; placeholder?: string; disabled: boolean; className: string;
  options?: string[]; listId?: string; onCommit: (value: string | null) => void;
}) {
  const shown = value === null || value === undefined ? "" : String(value);
  const commit = (text: string) => {
    const next = text.trim();
    if (next !== shown) onCommit(next === "" ? null : next);
  };
  return (
    <>
      <Input key={shown} defaultValue={shown} placeholder={placeholder} disabled={disabled} aria-label={label}
        list={options?.length ? listId : undefined}
        className={`h-7 text-xs ${className}`}
        onBlur={(event) => commit(event.currentTarget.value)}
        onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }} />
      {options?.length && listId ? (
        <datalist id={listId}>
          {options.map((mpn) => <option key={mpn} value={mpn} />)}
        </datalist>
      ) : null}
    </>
  );
}

export function EndParts({ end, shown, canEdit, apply }: {
  end: End; shown: ViewHarness["ends"][number] | undefined; canEdit: boolean; apply: (op: Op) => void;
}) {
  const accessory = (kind: AccessoryKind) => end.accessories?.find((a) => a.kind === kind);
  const plugs = shown?.accessories?.find((a) => a.kind === "cavity-plug")?.qty;
  const wired = (shown?.cavities ?? []).filter((c) => c.wire);
  const housingOptions = shown?.proposals.housing ?? [];
  const contactOptions = shown?.proposals.contact ?? [];
  return (
    <>
      <Heading>Parts</Heading>
      <div className={ROW_CLASS}>
        <span className="text-muted-foreground">Housing</span>
        <Cell label="Housing" value={end.housing} placeholder={housingOptions[0] ?? "MPN"} disabled={!canEdit}
          className="min-w-0 font-mono" options={housingOptions} listId={`housing-${end.id}`}
          onCommit={(housing) => apply({ op: "set-harness-end-parts", end: end.id, housing })} />
      </div>
      <div className={ROW_CLASS}>
        <span className="text-muted-foreground">Contact</span>
        <Cell label="Contact" value={end.contact} placeholder={contactOptions[0] ?? "MPN"} disabled={!canEdit}
          className="min-w-0 font-mono" options={contactOptions} listId={`contact-${end.id}`}
          onCommit={(contact) => apply({ op: "set-harness-end-parts", end: end.id, contact })} />
      </div>
      <Heading>Accessories</Heading>
      {ACCESSORIES.map(([kind, label]) => {
        const a = accessory(kind);
        return (
          <div key={kind} className={ROW_CLASS}>
            <span className="text-muted-foreground">{label}</span>
            <div className="flex min-w-0 items-center gap-1.5">
              <Cell label={label} value={a?.mpn} disabled={!canEdit} className="min-w-0 flex-1"
                onCommit={(mpn) => apply({ op: "set-end-accessory", end: end.id, kind, mpn })} />
              {kind === "cavity-plug" ? (
                <span className="w-12 text-right font-mono text-muted-foreground">{a ? `×${plugs ?? 0}` : ""}</span>
              ) : (
                <Cell label={`${label} qty`} value={a ? (a.qty ?? 1) : null} disabled={!canEdit || !a} className="w-12"
                  onCommit={(qty) => a && apply({ op: "set-end-accessory", end: end.id, kind, mpn: a.mpn, qty: qty === null ? null : Number(qty) })} />
              )}
            </div>
          </div>
        );
      })}
      {wired.length ? (
        <>
          <Heading>{`Contacts · ${wired.length}`}</Heading>
          {wired.map((c) => (
            <div key={c.number} className={ROW_CLASS}>
              <span className="truncate"><span className="font-mono">{c.number}</span> <span className="text-muted-foreground">{c.name}</span></span>
              <Cell label={`Cavity ${c.number} contact`} value={end.contacts?.[c.number]} placeholder={end.contact}
                disabled={!canEdit} className="min-w-0"
                onCommit={(contact) => apply({ op: "set-cavity-contact", end: end.id, cavity: c.number, contact })} />
            </div>
          ))}
        </>
      ) : null}
    </>
  );
}

export function BundleCovering({ bundle, canEdit, apply }: { bundle: Bundle; canEdit: boolean; apply: (op: Op) => void }) {
  const covering = bundle.covering;
  return (
    <>
      <Choice label="Covering" value={covering?.kind} options={COVERINGS} disabled={!canEdit}
        onChange={(kind) => apply({ op: "set-bundle-covering", bundle: bundle.id,
          covering: kind ? { kind, ...(covering?.mpn ? { mpn: covering.mpn } : {}) } : null })} />
      {covering ? (
        <Field label="Covering MPN" value={covering.mpn} disabled={!canEdit}
          onCommit={(mpn) => apply({ op: "set-bundle-covering", bundle: bundle.id, covering: { kind: covering.kind, ...(mpn ? { mpn } : {}) } })} />
      ) : null}
    </>
  );
}
