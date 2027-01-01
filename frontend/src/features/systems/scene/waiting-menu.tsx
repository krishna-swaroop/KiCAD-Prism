import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

import type { Waiting } from "./waiting";

/** How many things wait for something, and a list of what each waits for. Nothing when none do. */
export function WaitingMenu({ label, quiet, rows, onGo }: { label: string; /** Nothing is wrong with them. */ quiet?: boolean; rows: readonly Waiting[]; onGo: (row: Waiting) => void }) {
  if (!rows.length) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild><Button size="xs" variant="ghost" className={quiet ? undefined : "text-warning-text"}>{label}</Button></DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="max-h-80 max-w-md overflow-y-auto">
        {rows.map((row) => (
          <DropdownMenuItem key={row.key} onSelect={() => onGo(row)}>
            <span className="min-w-0 truncate">{row.name}</span><span className="ml-auto shrink-0 pl-4 text-xs text-muted-foreground">{row.why}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
