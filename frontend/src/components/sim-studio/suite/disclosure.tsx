import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

/** What a result panel keeps folded: how the run was solved, what it assumed. */
export function Disclosure({ title, count, children }: { title: string; count?: number; children: ReactNode }) {
    return (
        <Collapsible>
            <CollapsibleTrigger className="group flex w-full items-center gap-1 font-medium text-muted-foreground hover:text-foreground">
                <ChevronRight className="size-3.5 transition-transform group-data-[state=open]:rotate-90" aria-hidden /> {title}
                {count !== undefined && <span className="ml-auto font-normal tabular-nums">{count}</span>}
            </CollapsibleTrigger>
            <CollapsibleContent className="space-y-3 pl-[18px] pt-2 tabular-nums">{children}</CollapsibleContent>
        </Collapsible>
    );
}
