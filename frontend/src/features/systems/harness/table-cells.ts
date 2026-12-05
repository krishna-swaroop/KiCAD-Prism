/** Shared cell styles and formatting for the harness tables. */
export const TH = "px-2 py-1.5 text-left font-medium text-muted-foreground";
export const TD = "px-2 py-1.5 whitespace-nowrap";

export function mm(value: number | null): string {
  return value === null ? "—" : String(Math.round(value));
}
