/** Destination visibility and acknowledgement helpers for tracker settings (TR-38, C4/C8). */

import type { DestinationAcknowledgement, TrackerDestination, TrackerVisibility } from "@/types/trackers";

/** True when the server resolved the destination from the imported repository URL. */
export function isImportedDefaultDestination(
    destination: Pick<TrackerDestination, "remoteContainerId">,
): boolean {
    return destination.remoteContainerId.startsWith("pending:");
}

export function sameRepoPath(left?: string | null, right?: string | null): boolean {
    if (!left || !right) return false;
    return left.trim().toLowerCase() === right.trim().toLowerCase();
}

export function visibilityLabel(visibility?: TrackerVisibility | null): string {
    if (!visibility || visibility === "unknown") return "Unknown visibility";
    return visibility.charAt(0).toUpperCase() + visibility.slice(1);
}

export function visibilityBadgeVariant(
    visibility?: TrackerVisibility | null,
): "success" | "secondary" | "warning" {
    if (visibility === "public") return "warning";
    if (visibility === "private") return "success";
    return "secondary";
}

export type VisibilityAckState = "not_required" | "valid" | "stale" | "missing";

export function visibilityAckState(
    destination: Pick<TrackerDestination, "visibility">,
    acknowledgement?: DestinationAcknowledgement | null,
): VisibilityAckState {
    if (destination.visibility !== "public") return "not_required";
    if (!acknowledgement) return "missing";
    if (!acknowledgement.valid) return "stale";
    return "valid";
}
