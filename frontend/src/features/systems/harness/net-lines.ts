/** Pins that belong together, as few lines as say everything: one block a net, one line a run of pins that count up on every side. */
interface PinStop { /** What the pin is on, when that has to be said. */ place?: string; /** Null where nothing is wired. */ pin: string | null }
export interface NetLine { id: string; net: string; /** The net with the sheets it is on, where `net` is only its last part: two of one short name stay apart. */ whole?: string; stops: PinStop[]; /** Lines that differ in this are never drawn as one. */ look: string }
interface NetRun<L extends NetLine> { lines: L[]; stops: { place?: string; text: string | null }[] }
interface NetBlock<L extends NetLine> { key: string; net: string; count: number; runs: NetRun<L>[] }

const split = (pin: string) => { const at = pin.search(/\d+$/); return at < 0 ? null : { head: pin.slice(0, at), n: Number(pin.slice(at)), wide: pin.length - at }; };
/** Whether `q` is the pin after `p`. */
export function follows(p: string | null, q: string | null): boolean {
  if (p === null || q === null) return p === q;
  const [a, b] = [split(p), split(q)];
  return !!a && !!b && a.head === b.head && b.n === a.n + 1 && (a.wide === b.wide || String(b.n).length === b.wide);
}
const spanOf = (first: string | null, last: string | null) => (first === last || first === null ? first : `${first}–${last}`);

export function netBlocks<L extends NetLine>(lines: readonly L[]): NetBlock<L>[] {
  const blocks = new Map<string, L[][]>();
  for (const line of lines) {
    const key = line.whole ?? line.net;
    const runs = blocks.get(key) ?? [];
    blocks.set(key, runs);
    const before = runs.at(-1)?.at(-1);
    const on = before && before.look === line.look && before.stops.length === line.stops.length
      && line.stops.every((s, i) => s.place === before.stops[i].place && follows(before.stops[i].pin, s.pin)) && line.stops.some((s) => s.pin !== null);
    if (on) runs.at(-1)!.push(line); else runs.push([line]);
  }
  return [...blocks].map(([key, runs]) => ({
    key, net: runs[0][0].net, count: runs.reduce((n, r) => n + r.length, 0),
    runs: runs.map((own) => ({ lines: own, stops: own[0].stops.map((s, i) => ({ place: s.place, text: spanOf(s.pin, own.at(-1)!.stops[i].pin) })) })),
  }));
}

/** Moves `run`, pins of a patch connector, to start at `start`; pins that were there take the places left. Null when it does not fit. */
export function runMoves(run: readonly string[], start: string, used: ReadonlySet<string>, count: number): Record<string, string> | null {
  const to = run.map((_, i) => String(Number(start) + i));
  if (Number(to.at(-1)) > count) return null;
  const left = run.filter((pin) => !to.includes(pin));
  const moves = Object.fromEntries(run.map((pin, i) => [pin, to[i]]));
  for (const pin of to) if (!run.includes(pin)) { const free = left.shift()!; if (used.has(pin)) moves[pin] = free; }
  return Object.fromEntries(Object.entries(moves).filter(([from, at]) => from !== at));
}
