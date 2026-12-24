import { useState } from "react";
import { ChevronDown, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { listProjectCommits } from "@/components/release-studio/api";
import { formatDate } from "@/lib/format-date";
import { useServerState } from "@/lib/server-state";

import type { Op } from "./api";
import { PickList } from "./harness/pick-list";
import { Fact, Row } from "./rail-parts";

/** Which commit of its project a board is at, and a list to choose another from. */
export function CommitField({ id, projectId, commit, canEdit, onApply }: { id: string; projectId?: string; commit: string; canEdit: boolean; onApply: (ops: Op[]) => void }) {
  const [open, setOpen] = useState(false);
  const { data, error } = useServerState(open && projectId ? ["systems", "commits", projectId] : null, () => listProjectCommits(projectId!, 500));
  const short = <span className="font-mono">{commit.slice(0, 7)}</span>;
  if (!canEdit || !projectId) return <Fact label="Commit">{short}</Fact>;
  const button = (
    <Button variant="ghost" size="sm" className="h-7 px-2.5 text-xs" aria-label={`Commit ${commit.slice(0, 7)}`} aria-haspopup="listbox" aria-expanded={open} aria-busy={open && !data && !error} onClick={() => setOpen(true)}>
      {short}{open && !data && !error ? <Loader2 className="animate-spin" /> : <ChevronDown />}
    </Button>
  );
  return (
    <>
      <Row label="Commit">
        {open && data ? (
          <PickList label="Commit" value={data.find((c) => c.full_hash.startsWith(commit))?.full_hash} onClose={() => setOpen(false)}
            options={data.map((c) => ({ value: c.full_hash, code: c.full_hash.slice(0, 7), label: c.message, detail: formatDate(c.date) }))}
            onPick={(to) => { setOpen(false); if (!to.startsWith(commit)) onApply([{ op: "accept-change", id, to }]); }}>{button}</PickList>
        ) : button}
      </Row>
      {open && error ? <p role="alert" className="text-xs text-destructive-text">{error.message}</p> : null}
    </>
  );
}
