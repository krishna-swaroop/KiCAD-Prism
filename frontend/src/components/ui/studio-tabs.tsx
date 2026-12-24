import type { ComponentProps } from "react";

import { TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

/**
 * The studios' segmented tabs (Simulation Studio, Release Studio): a quiet
 * outlined group whose active segment is a neutral fill. The primary colour
 * stays with the page's one main action.
 */
export const SEGMENT_GROUP = "inline-flex items-center gap-0.5 rounded-md border bg-background p-0.5";

/** Classes for one segment; `active` fills it. */
export function segmentItem(active: boolean): string {
    return cn(
        "inline-flex h-7 items-center justify-center gap-1.5 rounded-sm px-2.5 text-xs font-medium transition-colors",
        active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
    );
}

export function StudioTabsList({ className, ...props }: ComponentProps<typeof TabsList>) {
    // TabsList pins a horizontal list to h-8 under a group variant, which a bare
    // h-auto cannot override; at h-8 the 28px segments overflow the padding and
    // the active fill sits unevenly inside the outline.
    return (
        <TabsList
            className={cn(SEGMENT_GROUP, "h-auto group-data-[orientation=horizontal]/tabs:h-auto", className)}
            {...props}
        />
    );
}

export function StudioTabsTrigger({ className, ...props }: ComponentProps<typeof TabsTrigger>) {
    return (
        <TabsTrigger
            className={cn(
                "h-7 flex-none rounded-sm border-0 px-2.5 text-muted-foreground hover:bg-muted/60 hover:text-foreground dark:text-muted-foreground",
                "data-[state=active]:bg-accent data-[state=active]:text-accent-foreground data-[state=active]:shadow-none",
                "dark:data-[state=active]:border-transparent dark:data-[state=active]:bg-accent dark:data-[state=active]:text-accent-foreground",
                className,
            )}
            {...props}
        />
    );
}
