import { cn } from "@/lib/utils";

const TONES = { plain: "bg-primary", quiet: "bg-muted-foreground/60", bad: "bg-destructive" } as const;

/** A length beside a number: `share` of the longest one in its column. */
export function Bar({ share, tone = "plain", className }: { share: number; tone?: keyof typeof TONES; className?: string }) {
    return (
        <span className={cn("block h-1.5", className)} aria-hidden>
            <span className={cn("block h-full min-w-px rounded-r-[2px]", TONES[tone])} style={{ width: `${100 * Math.min(1, Math.max(0, share))}%` }} />
        </span>
    );
}
