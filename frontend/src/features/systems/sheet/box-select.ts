import { takesBody, takesLine, type SelectBox } from "../select-box";
import type { SheetGeometry } from "./geometry";

/** The blocks, mates and links a box takes. */
export const itemsIn = (geometry: SheetGeometry, box: SelectBox): string[] => [
  ...geometry.items.filter((i) => takesBody(box, i)).map((i) => i.id),
  ...geometry.wires.filter((w) => takesLine(box, w.points)).map((w) => w.id),
];
