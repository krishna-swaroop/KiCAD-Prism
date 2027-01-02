import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import type { ReviewDecision, SupplyChoice, SupplyChoiceOption } from "@/types/supply";
import { partHref } from "./supply-views";
import { CollapsibleSection } from "./collapsible-section";
import { chooseSupplyMaker, decideChoices, otherSupplyMaker, markPartNumbers } from "./supply-api";
import { useConnectorSubmit } from "./use-connector-submit";

function NumberQuestion({ choice, onDecided }: { choice: SupplyChoice; onDecided: () => Promise<void> }) {
  const { busy, error, run } = useConnectorSubmit();
  const [off, setOff] = useState<Set<string>>(new Set());
  const used = choice.options.filter((option) => !off.has(option.key));
  const toggle = (key: string) => setOff((current) => {
    const next = new Set(current);
    if (next.has(key)) next.delete(key); else next.add(key);
    return next;
  });
  return (
    <>
      <ul className="divide-y">
        {choice.options.map((option) => (
          <li key={option.key} className="flex items-center gap-3 px-3 py-2">
            <input type="checkbox" className="h-3.5 w-3.5" checked={!off.has(option.key)} onChange={() => toggle(option.key)} aria-label={`Use ${option.spelling}`} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{option.spelling}</p>
              <p className="truncate text-xs text-muted-foreground">{option.connectors.join(", ")}</p>
            </div>
          </li>
        ))}
      </ul>
      <div className="flex justify-end gap-2 px-3 py-2">
        <Button size="sm" disabled={busy || used.length === 0} onClick={() => void run(async () => { await markPartNumbers(choice.part_id, used.map((option) => option.key)); await onDecided(); })}>
          Use ({used.length})
        </Button>
      </div>
      {error ? <p role="alert" className="px-3 pb-2 text-xs text-destructive">{error}</p> : null}
    </>
  );
}

function Option({ choice, option, onDecided }: { choice: SupplyChoice; option: SupplyChoiceOption; onDecided: () => Promise<void> }) {
  const { busy, error, run } = useConnectorSubmit();
  const unlisted = choice.kind === "unlisted";
  return (
    <li className="flex flex-wrap items-center gap-3 px-3 py-2">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{option.spelling}</p>
        <p className="truncate text-xs text-muted-foreground">{option.connectors.join(", ")}</p>
      </div>
      <span className="bg-secondary px-2 py-0.5 text-xs tabular-nums">{option.listings} {option.listings === 1 ? "listing" : "listings"}</span>
      <div className="flex shrink-0 gap-2">
        <Button size="sm" disabled={busy} onClick={() => void run(async () => { await chooseSupplyMaker(choice.part_id, option.key); await onDecided(); })}>
          {unlisted ? "Same maker" : "This maker"}
        </Button>
        {unlisted ? (
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => void run(async () => { await otherSupplyMaker(choice.part_id, option.key); await onDecided(); })}>
            Different maker
          </Button>
        ) : null}
      </div>
      {error ? <p role="alert" className="basis-full text-xs text-destructive">{error}</p> : null}
    </li>
  );
}

const idOf = (choice: SupplyChoice) => `${choice.part_id}:${choice.kind}`;

/** The answer that takes what the distributors say, where there is only one: every number, or the one maker. */
function accepted(choice: SupplyChoice): ReviewDecision | null {
  if (choice.kind === "number") return { part_id: choice.part_id, action: "numbers", keys: choice.options.map((option) => option.key) };
  return choice.options.length === 1 ? { part_id: choice.part_id, action: "maker", keys: [choice.options[0].key] } : null;
}

// The most answers the server takes in one request.
const AT_ONCE = 500;

function BulkBar({ choices, selected, onSelect, onDecided }: {
  choices: readonly SupplyChoice[]; selected: ReadonlySet<string>; onSelect: (ids: Set<string>) => void; onDecided: () => Promise<void>;
}) {
  const { busy, error, run } = useConnectorSubmit();
  const picked = choices.filter((choice) => selected.has(idOf(choice)));
  const accepts = picked.map(accepted).filter((item): item is ReviewDecision => item !== null);
  const leaves = [...new Set(picked.map((choice) => choice.part_id))].map((part_id): ReviewDecision => ({ part_id, action: "leave" }));
  const decide = (decisions: ReviewDecision[]) => run(async () => {
    let failed = 0;
    for (let start = 0; start < decisions.length; start += AT_ONCE) {
      failed += (await decideChoices(decisions.slice(start, start + AT_ONCE))).failed.length;
    }
    if (failed) toast.error(`${failed.toLocaleString()} of ${decisions.length.toLocaleString()} not recorded`);
    onSelect(new Set());
    await onDecided();
  });
  const all = picked.length === choices.length;
  return (
    <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2">
      <Checkbox
        aria-label="Select all" checked={all ? true : picked.length > 0 ? "indeterminate" : false}
        onCheckedChange={() => onSelect(all ? new Set() : new Set(choices.map(idOf)))}
      />
      <span className="flex-1 text-xs tabular-nums text-muted-foreground">{picked.length.toLocaleString()} selected</span>
      <Button size="sm" disabled={busy || accepts.length === 0} onClick={() => void decide(accepts)}>Accept ({accepts.length.toLocaleString()})</Button>
      <Button size="sm" variant="outline" disabled={busy || leaves.length === 0} onClick={() => void decide(leaves)}>None of these ({leaves.length.toLocaleString()})</Button>
      {error ? <p role="alert" className="basis-full text-xs text-destructive">{error}</p> : null}
    </div>
  );
}

/** Parts whose maker the distributors' answers do not settle: one question each, answered one by one or several at once. */
export function MakerChoices({ choices, onDecided }: { choices: readonly SupplyChoice[]; onDecided: () => Promise<void> }) {
  const [picked, setPicked] = useState<Set<string>>(new Set());
  // Only what is still asked about counts as selected, whatever was answered since.
  const selected = useMemo(() => new Set(choices.map(idOf).filter((id) => picked.has(id))), [choices, picked]);
  const toggle = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id); else next.add(id);
    setPicked(next);
  };
  if (choices.length === 0) return null;
  return (
    <CollapsibleSection stickyHeader id="review-choices" title="Needs a choice" count={choices.length}>
      {choices.length > 1 ? <BulkBar choices={choices} selected={selected} onSelect={setPicked} onDecided={onDecided} /> : null}
      <ul className="divide-y">
        {choices.map((choice) => (
          <li key={idOf(choice)} aria-label={`Choice for ${choice.mpn}`}>
            <div className="flex flex-wrap items-center gap-2 bg-muted/20 px-3 py-2">
              {choices.length > 1 ? <Checkbox aria-label={`Select ${choice.mpn}`} checked={selected.has(idOf(choice))} onCheckedChange={() => toggle(idOf(choice))} /> : null}
              <Link to={partHref(choice.part_id)} className="text-sm font-medium text-primary hover:underline">{choice.mpn}</Link>
              <span className="text-xs text-muted-foreground">
                {choice.kind === "number"
                  ? "Not listed by its own number. Sold as:"
                  : choice.kind === "unlisted" ? `No distributor lists it under ${choice.manufacturer}` : `Written as ${choice.manufacturer}`}
              </span>
            </div>
            {choice.kind === "number" ? <NumberQuestion choice={choice} onDecided={onDecided} /> : (
              <ul className="divide-y">
                {choice.options.map((option) => <Option key={option.key} choice={choice} option={option} onDecided={onDecided} />)}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </CollapsibleSection>
  );
}
