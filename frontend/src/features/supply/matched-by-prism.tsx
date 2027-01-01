import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";
import type { SupplyMatched } from "@/types/supply";
import { partHref } from "./supply-views";
import { CollapsibleSection } from "./collapsible-section";
import { acceptMatched, rejectSupplyListings, undoLearnedAlias, undoSettledPart } from "./supply-api";
import { useConnectorSubmit } from "./use-connector-submit";

function SettledRow({ part, canDecide, onDecided }: { part: SupplyMatched["parts"][number]; canDecide: boolean; onDecided: () => Promise<void> }) {
  const { busy, error, run } = useConnectorSubmit();
  return (
    <li className="flex flex-wrap items-center gap-3 px-3 py-2 text-sm">
      <Link to={partHref(part.part_id)} className="font-medium text-primary hover:underline">{part.mpn}</Link>
      <span className="flex-1 text-muted-foreground">made by {part.manufacturer}, from what distributors list</span>
      {canDecide ? (
        <span className="flex gap-1">
          <Button size="sm" variant="outline" disabled={busy} onClick={() => void run(async () => { await acceptMatched([], [part.part_id]); await onDecided(); })}>Accept</Button>
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => void run(async () => { await undoSettledPart(part.part_id); await onDecided(); })}>Undo</Button>
        </span>
      ) : null}
      {error ? <p role="alert" className="basis-full text-xs text-destructive">{error}</p> : null}
    </li>
  );
}

function LearnedRow({ alias, canDecide, onDecided }: { alias: SupplyMatched["aliases"][number]; canDecide: boolean; onDecided: () => Promise<void> }) {
  const { busy, error, run } = useConnectorSubmit();
  return (
    <li className="flex flex-wrap items-center gap-3 px-3 py-2">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{alias.alias_text} <span className="text-muted-foreground">is {alias.manufacturer}</span></p>
        <p className="text-xs text-muted-foreground">Learned from {alias.parts} {alias.parts === 1 ? "part" : "parts"}</p>
      </div>
      {canDecide ? (
        <span className="flex gap-1">
          <Button size="sm" variant="outline" disabled={busy} onClick={() => void run(async () => { await acceptMatched([alias.alias_key], []); await onDecided(); })}>Accept</Button>
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => void run(async () => { await undoLearnedAlias(alias.alias_key); await onDecided(); })}>Undo</Button>
        </span>
      ) : null}
      {error ? <p role="alert" className="basis-full text-xs text-destructive">{error}</p> : null}
    </li>
  );
}

function ListingsRow({ match, canDecide, onDecided }: { match: SupplyMatched["listings"][number]; canDecide: boolean; onDecided: () => Promise<void> }) {
  const { busy, error, run } = useConnectorSubmit();
  return (
    <li className="flex flex-wrap items-center gap-3 px-3 py-2 text-sm">
      <Link to={partHref(match.part_id)} className="font-medium text-primary hover:underline">{match.mpn}</Link>
      <span className="flex-1 text-muted-foreground">by {match.manufacturer}, listed as {match.listed_mpn} by {match.listed_manufacturer}</span>
      {canDecide ? (
        <span className="flex gap-1">
          <Button size="sm" variant="outline" disabled={busy} onClick={() => void run(async () => { await acceptMatched([], [], match.listing_ids); await onDecided(); })}>Accept</Button>
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => void run(async () => { await rejectSupplyListings(match.listing_ids); await onDecided(); })}>Undo</Button>
        </span>
      ) : null}
      {error ? <p role="alert" className="basis-full text-xs text-destructive">{error}</p> : null}
    </li>
  );
}

function AcceptAll({ matched, onDecided }: { matched: SupplyMatched; onDecided: () => Promise<void> }) {
  const { busy, error, run } = useConnectorSubmit();
  const accept = () => run(async () => {
    await acceptMatched(matched.aliases.map((alias) => alias.alias_key), matched.parts.map((part) => part.part_id), matched.listings.flatMap((match) => match.listing_ids));
    await onDecided();
  });
  return (
    <div className="flex items-center justify-end gap-3 px-3 py-2">
      {error ? <p role="alert" className="text-xs text-destructive">{error}</p> : null}
      <Button size="sm" variant="outline" disabled={busy} onClick={() => void accept()}>Accept all</Button>
    </div>
  );
}

/** What Prism settled by itself: the spellings it learned, the parts whose maker the distributors settled, and the listings it counts under another maker or number, each kept or undone, or all kept at once. */
export function MatchedByPrism({ matched, canDecide, onDecided }: { matched: SupplyMatched | undefined; canDecide: boolean; onDecided: () => Promise<void> }) {
  const count = matched ? matched.aliases.length + matched.parts.length + matched.listings.length : 0;
  if (!matched || count === 0) return null;
  return (
    <CollapsibleSection id="review-matched" title="Matched by Prism" count={count} startOpen={false}>
      {canDecide && count > 1 ? <AcceptAll matched={matched} onDecided={onDecided} /> : null}
      <ul className="divide-y">
        {matched.aliases.map((alias) => <LearnedRow key={alias.alias_key} alias={alias} canDecide={canDecide} onDecided={onDecided} />)}
        {matched.parts.map((part) => <SettledRow key={`${part.part_id}:${part.at}`} part={part} canDecide={canDecide} onDecided={onDecided} />)}
        {matched.listings.map((match) => <ListingsRow key={match.listing_ids[0]} match={match} canDecide={canDecide} onDecided={onDecided} />)}
      </ul>
    </CollapsibleSection>
  );
}
