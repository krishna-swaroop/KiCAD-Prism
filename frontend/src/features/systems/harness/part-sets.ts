/** Parts that finish a harness on a connector together, offered from the catalog while it has none. */
import type { HarnessEnd, Op, PartSet, ViewHarness } from "../api";
import { setItems } from "./model";

/** Its parts, in the order they are fitted. */
export const setParts = (s: PartSet): string[] => [s.housing, ...(s.contacts ?? []), ...(s.seals ?? []), s.plug, s.backshell].filter((p): p is string => !!p);

/** The op that gives an end a set's parts. What the end has already and the set does not name stays. */
export function partSetOp(harness: ViewHarness, end: HarnessEnd, set: PartSet): Op {
  const others = (end.accessories ?? []).filter((a) => a.kind !== "backshell");
  return setItems(harness, "ends", [end.id], {
    ...(set.housing ? { part: set.housing } : {}), ...(set.contacts?.length ? { contacts: set.contacts } : {}), ...(set.seals?.length ? { seals: set.seals } : {}),
    ...(set.plug ? { plug: set.plug } : {}), ...(set.backshell ? { accessories: [...others, { kind: "backshell", part: set.backshell }] } : {}),
  });
}
