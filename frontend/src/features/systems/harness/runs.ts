/** Lengths and coverings when a bundle is cut in two or two become one. */
import type { Bundle, Fitting, OtherPart } from "../api";

type Run = Pick<Bundle, "lengthMm" | "coverings">;

export const sum = (p?: number, q?: number) => (p === undefined || q === undefined ? undefined : p + q);

/** Marks a length nobody measured or typed. */
export const guessed = (guess: boolean | undefined): { estimated?: true } => (guess ? { estimated: true } : {});

/** `mm` shared out by where the cut is, so the whole stays as it was. */
export function share(mm: number | undefined, t: number): [number | undefined, number | undefined] {
  if (mm === undefined) return [undefined, undefined];
  const first = mm < 2 ? mm / 2 : Math.min(mm - 1, Math.max(1, Math.round(mm * t)));
  return [first, mm - first];
}

/** What each half of a bundle cut at `t` keeps. */
export function halves(run: Run, t: number): [Run, Run] {
  const half = (side: 0 | 1): Run => ({ lengthMm: share(run.lengthMm, t)[side], coverings: run.coverings?.map((f) => ({ ...f, lengthMm: share(f.lengthMm, t)[side] })) });
  return [half(0), half(1)];
}

/** The first `t` of a run. */
export const part = (run: Run, t: number): Run => (t > 0.999 ? run : halves(run, t)[0]);

/** The coverings of two runs made one: each covers what it covered before. */
export function together(p: Run, q: Run): Fitting[] | undefined {
  const cut = (b: Run, f: Fitting) => f.lengthMm ?? b.lengthMm;
  const rest = [...(q.coverings ?? [])];
  const out = (p.coverings ?? []).map((f) => {
    const i = rest.findIndex((x) => x.kind === f.kind && x.part === f.part);
    const [twin] = i < 0 ? [] : rest.splice(i, 1);
    if (twin && f.lengthMm === undefined && twin.lengthMm === undefined) return f;
    const [x, y] = [cut(p, f), twin ? cut(q, twin) : 0];
    return { ...f, lengthMm: x === undefined || y === undefined ? undefined : x + y };
  });
  const all = [...out, ...rest.map((f) => ({ ...f, lengthMm: cut(q, f) }))];
  return all.length ? all : undefined;
}

/** The most of a part one line takes. */
const MOST = 1000;

/** The other parts of several runs made one: nothing that is bought gets lost. */
export function allParts(...runs: { parts?: OtherPart[] }[]): OtherPart[] | undefined {
  const out: OtherPart[] = [];
  for (const p of runs.flatMap((r) => r.parts ?? [])) {
    const both = (x: OtherPart) => (x.quantity ?? 1) + (p.quantity ?? 1);
    const i = out.findIndex((x) => x.part === p.part && both(x) <= MOST);
    if (i < 0) out.push(p); else out[i] = { ...p, quantity: both(out[i]) };
  }
  return out.length ? out : undefined;
}
