/** The wires the links of a harness ask for that are not there. */
import { type Op, type SystemDocument, type ViewHarness, type WireEnd } from "../api";
import { preview } from "../working-copy";
import { wireOps, type LinkPins } from "./route";
import { endsOf } from "./stretches";
import type { Run } from "./system-wiring-geometry";

export interface Missing { id: string; /** The link's stretch it is part of. */ key: string; link: string; /** The pin of the link's first connector, which names the wire asked for. */ pin: string; net: string; a: WireEnd; b: WireEnd }

export function missingIn(document: SystemDocument, harness: ViewHarness, runs: readonly Run[], pins: LinkPins): Missing[] {
  return runs.filter((r) => r.harness === harness.id && !r.unread).flatMap((r) => {
    const [a, b] = endsOf(document, harness, r.stretch);
    const own = pins.get(r.link);
    if (!a || !b || !own) return [];
    return r.strands.flatMap((s, i): Missing[] => (s.done || s.a === null || s.b === null || !own[i] ? []
      : [{ id: `${r.key} ${own[i].a}`, key: r.key, link: r.link, pin: own[i].a, net: s.net, a: { at: a.id, cavity: s.a }, b: { at: b.id, cavity: s.b } }]));
  });
}

/** Makes these wires one after the other, so that each takes the next number. */
export function wireEach(document: SystemDocument, pins: LinkPins, wanted: readonly { link: string; pin: string }[], harness?: string): { ops: Op[]; refused: string[] } {
  const [ops, refused]: [Op[], string[]] = [[], []];
  let after = document;
  for (const { link, pin } of wanted) {
    const made = wireOps(after, pins, [link], { harness, pin });
    ops.push(...made.ops);
    refused.push(...made.refused);
    after = preview(after, made.ops);
  }
  return { ops, refused };
}
