import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

import type { Waiting } from "./waiting";

/** How many things wait for something, and a list of what each waits for. */
export function WaitingMenu({ label, rows, onGo }: { label: string; rows: readonly Waiting[]; onGo: (row: Waiting) => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild><Button size="xs" variant="ghost" className="text-warning-text">{label}</Button></DropdownMenuTrigger>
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
