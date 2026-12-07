import { useState } from "react";

import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

import type { LogicalRequirements } from "./api";

const SIGNAL_PRESETS = ["Power", "CAN-FD", "RS-422", "RS-485", "SpaceWire", "LVDS", "Ethernet", "SPI", "I2C", "UART", "RF", "Analog", "GPIO"] as const;
const EMC_CLASSES = ["Power", "Digital", "Analog", "RF", "Pyro"] as const;
const NONE = "__none__";

function parseOptNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const n = Number(trimmed);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** Compact EE electrical intent editor for a logical connection (`set-connection-requirements`). */
export function LogicalRequirementsForm({ connectionId, requirements, canEdit, onApply }: {
  connectionId: string;
  requirements: LogicalRequirements | null | undefined;
  canEdit: boolean;
  onApply: (ops: Record<string, unknown>[]) => Promise<boolean>;
}) {
  const [signalClass, setSignalClass] = useState(requirements?.signalClass ?? "");
  const [maxCurrent, setMaxCurrent] = useState(requirements?.maxCurrentA != null ? String(requirements.maxCurrentA) : "");
  const [maxDrop, setMaxDrop] = useState(requirements?.maxDropMv != null ? String(requirements.maxDropMv) : "");
  const [emcClass, setEmcClass] = useState(requirements?.emcClass ?? "");
  const [shielded, setShielded] = useState(Boolean(requirements?.shielded));
  const [twistedPair, setTwistedPair] = useState(Boolean(requirements?.twistedPair));
  const [note, setNote] = useState(requirements?.note ?? "");

  const save = (overrides: Partial<{
    signalClass: string;
    maxCurrent: string;
    maxDrop: string;
    emcClass: string;
    shielded: boolean;
    twistedPair: boolean;
    note: string;
  }> = {}) => {
    if (!canEdit) return;
    const sc = (overrides.signalClass ?? signalClass).trim();
    const mc = parseOptNumber(overrides.maxCurrent ?? maxCurrent);
    const md = parseOptNumber(overrides.maxDrop ?? maxDrop);
    const emc = (overrides.emcClass ?? emcClass).trim();
    const sh = overrides.shielded ?? shielded;
    const tp = overrides.twistedPair ?? twistedPair;
    const nt = (overrides.note ?? note).trim();
    const next: LogicalRequirements = {
      ...(sc ? { signalClass: sc } : {}),
      ...(mc != null ? { maxCurrentA: mc } : {}),
      ...(md != null ? { maxDropMv: md } : {}),
      ...(sh ? { shielded: true } : {}),
      ...(tp ? { twistedPair: true } : {}),
      ...(emc ? { emcClass: emc } : {}),
      ...(nt ? { note: nt } : {}),
    };
    const isEmpty = Object.keys(next).length === 0;
    void onApply([{ op: "set-connection-requirements", id: connectionId, requirements: isEmpty ? null : next }]);
  };

  return (
    <div className="space-y-2 text-xs">
      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1">
          <span className="text-[11px] text-muted-foreground">Signal class</span>
          <Input
            aria-label="Signal class"
            list={`sig-presets-${connectionId}`}
            value={signalClass}
            disabled={!canEdit}
            placeholder="e.g. CAN-FD"
            className="h-7 text-xs"
            onChange={(e) => setSignalClass(e.target.value)}
            onBlur={() => save()}
          />
          <datalist id={`sig-presets-${connectionId}`}>
            {SIGNAL_PRESETS.map((s) => <option key={s} value={s} />)}
          </datalist>
        </label>
        <div className="space-y-1">
          <span className="text-[11px] text-muted-foreground">EMC class</span>
          <Select
            value={emcClass || NONE}
            disabled={!canEdit}
            onValueChange={(v) => {
              const next = v === NONE ? "" : v;
              setEmcClass(next);
              save({ emcClass: next });
            }}
          >
            <SelectTrigger aria-label="EMC class" className="h-7 text-xs">
              <SelectValue placeholder="None" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>None</SelectItem>
              {EMC_CLASSES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1">
          <span className="text-[11px] text-muted-foreground">Max current (A)</span>
          <Input
            aria-label="Max current (A)"
            type="number"
            min="0"
            step="any"
            value={maxCurrent}
            disabled={!canEdit}
            placeholder="—"
            className="h-7 font-mono text-xs"
            onChange={(e) => setMaxCurrent(e.target.value)}
            onBlur={() => save()}
          />
        </label>
        <label className="space-y-1">
          <span className="text-[11px] text-muted-foreground">Max ΔV (mV)</span>
          <Input
            aria-label="Max voltage drop (mV)"
            type="number"
            min="0"
            step="any"
            value={maxDrop}
            disabled={!canEdit}
            placeholder="—"
            className="h-7 font-mono text-xs"
            onChange={(e) => setMaxDrop(e.target.value)}
            onBlur={() => save()}
          />
        </label>
      </div>

      <div className="flex items-center justify-between gap-3 pt-0.5">
        <label className="flex items-center gap-2">
          <Switch
            aria-label="Shielded"
            checked={shielded}
            disabled={!canEdit}
            onCheckedChange={(checked) => {
              setShielded(checked);
              save({ shielded: checked });
            }}
          />
          <span>Shielded</span>
        </label>
        <label className="flex items-center gap-2">
          <Switch
            aria-label="Twisted pair"
            checked={twistedPair}
            disabled={!canEdit}
            onCheckedChange={(checked) => {
              setTwistedPair(checked);
              save({ twistedPair: checked });
            }}
          />
          <span>Twisted pair</span>
        </label>
      </div>

      <label className="block space-y-1">
        <span className="text-[11px] text-muted-foreground">Routing note</span>
        <Input
          aria-label="Routing note"
          value={note}
          disabled={!canEdit}
          placeholder="Keep away from noisy rails…"
          className="h-7 text-xs"
          onChange={(e) => setNote(e.target.value)}
          onBlur={() => save()}
        />
      </label>
    </div>
  );
}
