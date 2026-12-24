/** Revision sent (as `If-Match`) with catalog asset upload/link requests.

Omitted/empty is the backend's legacy skip. Current editors always send one.
A selection_required picker keeps the revision from the first POST so a later
loaded head cannot silently attach. That retained id is the session's open-time
revision; a stale revision (412 `revision_conflict`) cannot retry against it and
must close so the next open recaptures the head. 409s (referenced assets, stale
manifests) are not retryable that way either.
*/
export function assetMutationRevisionId(
  currentRevisionId: string,
  retainedFromSelection?: string,
): string {
  return retainedFromSelection || currentRevisionId;
}

export function isRevisionConflict(status: number | undefined, code?: string): boolean {
  return status === 412 && (!code || code === "revision_conflict");
}
