/** Where the tags over a board go: beside their dots, clear of each other and of every dot. */

export interface Tag { x: number; y: number; width: number; height: number }
export interface Place { left: number; top: number; slot: number }

/** Pixels from a dot to its tag, nearest first, and the sides tried at each. */
const REACH = [10, 24, 42, 64, 90];
const SIDES = [[1, 0], [-1, 0], [1, -1], [1, 1], [-1, -1], [-1, 1], [0, -1], [0, 1]];
/** A dot's half size, kept free. */
const DOT = 6;
const GAP = 2;

type Box = { left: number; top: number; right: number; bottom: number };
const meet = (a: Box, b: Box) => a.left < b.right + GAP && b.left < a.right + GAP && a.top < b.bottom + GAP && b.top < a.bottom + GAP;

function boxAt({ x, y, width, height }: Tag, slot: number): Box {
    const reach = REACH[Math.floor(slot / SIDES.length)];
    const [sx, sy] = SIDES[slot % SIDES.length];
    const left = sx > 0 ? x + reach : sx < 0 ? x - reach - width : x - width / 2;
    const top = sy > 0 ? y + reach : sy < 0 ? y - reach - height : y - height / 2;
    return { left, top, right: left + width, bottom: top + height };
}

/** A place for each tag, the first given served first; null where there is no room. `held` are the slots of the last call, kept while they still fit, so tags do not jump as the board turns. */
export function placeTags(tags: Tag[], dots: { x: number; y: number }[], size: { width: number; height: number }, held: (number | undefined)[] = []): (Place | null)[] {
    const taken: Box[] = [];
    const spots = dots.map(({ x, y }): Box => ({ left: x - DOT, right: x + DOT, top: y - DOT, bottom: y + DOT }));
    return tags.map((tag, k) => {
        const fits = (slot: number) => {
            const box = boxAt(tag, slot);
            return box.left >= 0 && box.top >= 0 && box.right <= size.width && box.bottom <= size.height && !taken.some((other) => meet(box, other)) && !spots.some((dot) => meet(box, dot));
        };
        const last = held[k];
        let slot = last !== undefined && fits(last) ? last : -1;
        for (let n = 0; slot < 0 && n < REACH.length * SIDES.length; n += 1) if (fits(n)) slot = n;
        if (slot < 0) return null;
        const box = boxAt(tag, slot);
        taken.push(box);
        return { left: box.left, top: box.top, slot };
    });
}

/** Where the line from a dot meets its tag: the nearest point of the tag's edge. */
export const nearestOn = ({ x, y, width, height }: Tag, { left, top }: Place) => ({ x: Math.min(left + width, Math.max(left, x)), y: Math.min(top + height, Math.max(top, y)) });
